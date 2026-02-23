-- AMM RPC FUNCTIONS
-- This file contains the atomic logic for executing trades to prevent race conditions.

CREATE OR REPLACE FUNCTION execute_amm_trade(
  p_market_id UUID,
  p_user_id UUID,
  p_side TEXT, -- 'yes' or 'no'
  p_direction TEXT, -- 'buy' or 'sell'
  p_amount_naira NUMERIC, -- amount to spend for buy
  p_shares_amount NUMERIC -- amount of shares to sell
) RETURNS JSONB AS $$
DECLARE
  v_market RECORD;
  v_yes_reserve NUMERIC;
  v_no_reserve NUMERIC;
  v_k NUMERIC;
  v_new_yes_reserve NUMERIC;
  v_new_no_reserve NUMERIC;
  v_shares_received NUMERIC;
  v_proceeds NUMERIC;
  v_yes_price_before NUMERIC;
  v_no_price_before NUMERIC;
  v_yes_price_after NUMERIC;
  v_no_price_after NUMERIC;
  v_price_impact NUMERIC;
  v_position_id UUID;
  v_user_naira_balance NUMERIC;
  v_side_pool_total NUMERIC;
  v_user_invested NUMERIC;
  v_max_allowed NUMERIC;
BEGIN
  -- 1. Lock market row
  SELECT * INTO v_market FROM tradeable_markets WHERE id = p_market_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Market not found');
  END IF;

  -- 2. Basic validations
  IF v_market.status != 'active' AND v_market.status != 'pending' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Market not open for trading');
  END IF;

  IF v_market.status = 'pending' AND p_direction = 'sell' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Cannot sell in a pending market');
  END IF;

  IF NOW() > v_market.closes_at THEN
    RETURN jsonb_build_object('success', false, 'error', 'Market has closed');
  END IF;

  -- 3. AMM Pre-calculation
  v_yes_reserve := v_market.yes_reserve;
  v_no_reserve := v_market.no_reserve;
  v_k := v_market.k_constant;
  v_yes_price_before := v_no_reserve / (v_yes_reserve + v_no_reserve);
  v_no_price_before := v_yes_reserve / (v_yes_reserve + v_no_reserve);

  -- 4. Execute Logic
  IF p_direction = 'buy' THEN
    -- Max stake check (20%)
    v_side_pool_total := CASE WHEN p_side = 'yes' THEN v_market.yes_pool_total ELSE v_market.no_pool_total END;
    
    -- Check user's current position
    SELECT total_invested INTO v_user_invested FROM amm_positions 
    WHERE user_id = p_user_id AND market_id = p_market_id AND side = p_side;
    IF v_user_invested IS NULL THEN v_user_invested := 0; END IF;

    v_max_allowed := v_side_pool_total * 0.20;
    IF (v_user_invested + p_amount_naira > v_max_allowed) AND (v_side_pool_total > 0) THEN
      RETURN jsonb_build_object('success', false, 'error', 'Maximum stake per side is 20% of the pool');
    END IF;

    -- Wallet check
    SELECT naira_balance INTO v_user_naira_balance FROM amm_wallets WHERE user_id = p_user_id FOR UPDATE;
    IF v_user_naira_balance < p_amount_naira THEN
      RETURN jsonb_build_object('success', false, 'error', 'Insufficient balance');
    END IF;

    -- Buy Logic
    IF p_side = 'yes' THEN
      v_new_no_reserve := v_no_reserve + p_amount_naira;
      v_new_yes_reserve := v_k / v_new_no_reserve;
      -- Scaling: Swap units * 2 (prob model) / 100 (Naira)
      v_shares_received := (v_yes_reserve - v_new_yes_reserve) * 2 / 100.0;
    ELSE
      v_new_yes_reserve := v_yes_reserve + p_amount_naira;
      v_new_no_reserve := v_k / v_new_yes_reserve;
      v_shares_received := (v_no_reserve - v_new_no_reserve) * 2 / 100.0;
    END IF;
    
    v_proceeds := p_amount_naira; -- Actually spent
  ELSE
    -- Sell Logic
    -- Check held shares
    SELECT id, shares_held INTO v_position_id, v_user_invested FROM amm_positions 
    WHERE user_id = p_user_id AND market_id = p_market_id AND side = p_side;
    IF v_user_invested IS NULL OR v_user_invested < p_shares_amount THEN
      RETURN jsonb_build_object('success', false, 'error', 'Insufficient shares to sell');
    END IF;

    IF p_side = 'yes' THEN
      -- In: shares_payout. Out: reserve_units.
      -- s_payout = s_units * 2 / 100 => s_units = s_payout * 100 / 2
      v_new_yes_reserve := v_yes_reserve + (p_shares_amount * 100.0 / 2.0);
      v_new_no_reserve := v_k / v_new_yes_reserve;
      v_proceeds := v_no_reserve - v_new_no_reserve;
    ELSE
      v_new_no_reserve := v_no_reserve + (p_shares_amount * 100.0 / 2.0);
      v_new_yes_reserve := v_k / v_new_no_reserve;
      v_proceeds := v_yes_reserve - v_new_yes_reserve;
    END IF;
    
    v_shares_received := p_shares_amount; -- Actually sold
  END IF;

  v_yes_price_after := v_new_no_reserve / (v_new_yes_reserve + v_new_no_reserve);
  v_no_price_after := v_new_yes_reserve / (v_new_yes_reserve + v_new_no_reserve);
  v_price_impact := ABS(v_yes_price_after - v_yes_price_before) / v_yes_price_before * 100;

  -- 5. DB Updates
  
  -- Update Market
  UPDATE tradeable_markets SET
    yes_reserve = v_new_yes_reserve, 
    no_reserve = v_new_no_reserve,
    yes_price = v_yes_price_after, 
    no_price = v_no_price_after,
    yes_pool_total = yes_pool_total + (CASE WHEN p_direction = 'buy' AND p_side = 'yes' THEN p_amount_naira ELSE 0 END),
    no_pool_total = no_pool_total + (CASE WHEN p_direction = 'buy' AND p_side = 'no' THEN p_amount_naira ELSE 0 END),
    total_volume = total_volume + p_amount_naira,
    updated_at = NOW()
  WHERE id = p_market_id;

  -- Upsert Position
  INSERT INTO amm_positions (user_id, market_id, side, shares_held, total_invested, avg_cost_price)
  VALUES (
    p_user_id, p_market_id, p_side, 
    CASE WHEN p_direction = 'buy' THEN v_shares_received ELSE -v_shares_received END,
    CASE WHEN p_direction = 'buy' THEN p_amount_naira ELSE 0 END,
    CASE WHEN p_direction = 'buy' THEN p_amount_naira / v_shares_received ELSE 0 END
  )
  ON CONFLICT (user_id, market_id, side) DO UPDATE SET
    shares_held = amm_positions.shares_held + EXCLUDED.shares_held,
    total_invested = amm_positions.total_invested + EXCLUDED.total_invested,
    avg_cost_price = CASE WHEN (amm_positions.shares_held + EXCLUDED.shares_held) > 0 
                     THEN (amm_positions.total_invested + EXCLUDED.total_invested) / (amm_positions.shares_held + EXCLUDED.shares_held)
                     ELSE 0 END,
    updated_at = NOW()
  RETURNING id INTO v_position_id;

  -- Wallet Update
  IF p_direction = 'buy' THEN
    UPDATE amm_wallets SET naira_balance = naira_balance - p_amount_naira, updated_at = NOW() WHERE user_id = p_user_id;
  ELSE
    UPDATE amm_wallets SET naira_balance = naira_balance + v_proceeds, updated_at = NOW() WHERE user_id = p_user_id;
  END IF;

  -- Trade Record
  INSERT INTO amm_trades (
    market_id, user_id, position_id, trade_type, side, shares, amount_naira, 
    price_per_share, yes_price_after, no_price_after, yes_reserve_after, no_reserve_after,
    price_impact_pct, yes_price_before, no_price_before
  ) VALUES (
    p_market_id, p_user_id, v_position_id, p_direction, p_side, v_shares_received, v_proceeds,
    v_proceeds / v_shares_received, v_yes_price_after, v_no_price_after, v_new_yes_reserve, v_new_no_reserve,
    v_price_impact, v_yes_price_before, v_no_price_before
  );

  -- 6. Check Activation (Status update)
  UPDATE tradeable_markets 
  SET status = 'active'
  WHERE id = p_market_id AND status = 'pending' 
    AND (yes_pool_total + no_pool_total) >= minimum_pool
    AND yes_pool_total > 0 AND no_pool_total > 0;

  RETURN jsonb_build_object(
    'success', true, 
    'shares', v_shares_received, 
    'proceeds', v_proceeds,
    'price_after', v_yes_price_after,
    'price_impact', v_price_impact
  );
END;
$$ LANGUAGE plpgsql;
