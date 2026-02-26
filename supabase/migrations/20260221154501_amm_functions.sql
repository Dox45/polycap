-- AMM RPC FUNCTIONS
-- This file contains the atomic logic for executing trades to prevent race conditions.

CREATE OR REPLACE FUNCTION execute_amm_trade(
  p_market_id UUID,
  p_user_id UUID,
  p_side TEXT, -- 'yes' or 'no'
  p_direction TEXT, -- 'buy' or 'sell'
  p_amount_naira NUMERIC, -- amount to spend for buy
  p_shares_amount NUMERIC -- amount of shares to sell
) RETURNS JSONB 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  -- FIX #1: Named constant for share scaling factor (1 share = ₦50 par value).
  SHARE_SCALE CONSTANT NUMERIC := 50.0;
  
  -- FIX: Currency conversion rate (1 USD = 1500 NGN)
  -- Wallet balance is in USD, market is in Naira.
  v_rate CONSTANT NUMERIC := 1500.0;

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
  v_user_usd_balance NUMERIC;
  v_side_pool_total NUMERIC;
  v_user_invested_naira NUMERIC;
  v_user_invested_shares NUMERIC;
  v_invested_to_reduce NUMERIC := 0;
  v_max_allowed NUMERIC;
  -- FIX #2: Track pool deltas explicitly so both buy and sell accounting
  -- is symmetric.
  v_yes_pool_delta NUMERIC := 0;
  v_no_pool_delta NUMERIC := 0;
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
    -- Max stake check (20% of current side pool)
    v_side_pool_total := CASE WHEN p_side = 'yes' THEN v_market.yes_pool_total ELSE v_market.no_pool_total END;
    
    -- Check user's current position
    SELECT total_invested INTO v_user_invested_naira FROM amm_positions 
    WHERE user_id = p_user_id AND market_id = p_market_id AND side = p_side;
    IF v_user_invested_naira IS NULL THEN v_user_invested_naira := 0; END IF;

    v_max_allowed := v_side_pool_total * 0.20;
    IF (v_user_invested_naira + p_amount_naira > v_max_allowed) AND (v_side_pool_total > 0) THEN
      RETURN jsonb_build_object('success', false, 'error', 'Maximum stake per side is 20% of the pool');
    END IF;

    -- Wallet check (Balance is USD, p_amount_naira is Naira)
    SELECT balance INTO v_user_usd_balance FROM profiles WHERE id = p_user_id FOR UPDATE;
    IF v_user_usd_balance < (p_amount_naira / v_rate) THEN
      RETURN jsonb_build_object('success', false, 'error', 'Insufficient balance');
    END IF;

    -- Buy Logic: naira enters the opposing reserve, compressing it via k,
    -- and the delta of the target reserve becomes shares for the buyer.
    IF p_side = 'yes' THEN
      v_new_no_reserve  := v_no_reserve + p_amount_naira;
      v_new_yes_reserve := v_k / v_new_no_reserve;
      v_shares_received := (v_yes_reserve - v_new_yes_reserve) / SHARE_SCALE;
      v_yes_pool_delta  := p_amount_naira;
    ELSE
      v_new_yes_reserve := v_yes_reserve + p_amount_naira;
      v_new_no_reserve  := v_k / v_new_yes_reserve;
      v_shares_received := (v_no_reserve - v_new_no_reserve) / SHARE_SCALE;
      v_no_pool_delta   := p_amount_naira;
    END IF;

    v_proceeds := p_amount_naira; -- amount actually spent in Naira
  ELSE
    -- Sell Logic
    SELECT id, shares_held, total_invested 
    INTO v_position_id, v_user_invested_shares, v_user_invested_naira 
    FROM amm_positions 
    WHERE user_id = p_user_id AND market_id = p_market_id AND side = p_side;
    
    IF v_user_invested_shares IS NULL OR v_user_invested_shares < p_shares_amount THEN
      RETURN jsonb_build_object('success', false, 'error', 'Insufficient shares to sell');
    END IF;

    -- Reduce total_invested proportionally to maintain accurate avg_cost_price
    v_invested_to_reduce := (p_shares_amount / v_user_invested_shares) * v_user_invested_naira;

    -- Sell Logic: shares convert back to reserve units, compressing the
    -- opposing reserve via k, and that delta is the naira payout.
    IF p_side = 'yes' THEN
      v_new_yes_reserve := v_yes_reserve + (p_shares_amount * SHARE_SCALE);
      v_new_no_reserve  := v_k / v_new_yes_reserve;
      v_proceeds        := v_no_reserve - v_new_no_reserve;
      v_yes_pool_delta  := -v_proceeds;
    ELSE
      v_new_no_reserve  := v_no_reserve + (p_shares_amount * SHARE_SCALE);
      v_new_yes_reserve := v_k / v_new_no_reserve;
      v_proceeds        := v_yes_reserve - v_new_yes_reserve;
      v_no_pool_delta   := -v_proceeds;
    END IF;

    v_shares_received := p_shares_amount; -- shares actually sold
  END IF;

  v_yes_price_after := v_new_no_reserve / (v_new_yes_reserve + v_new_no_reserve);
  v_no_price_after  := v_new_yes_reserve / (v_new_yes_reserve + v_new_no_reserve);
  v_price_impact    := ABS(v_yes_price_after - v_yes_price_before) / v_yes_price_before * 100;

  -- 5. DB Updates (Market, Positions, Wallet, Trades, Transactions)
  
  -- Update Market
  UPDATE tradeable_markets SET
    yes_reserve    = v_new_yes_reserve,
    no_reserve     = v_new_no_reserve,
    yes_price      = v_yes_price_after,
    no_price       = v_no_price_after,
    yes_pool_total = yes_pool_total + v_yes_pool_delta,
    no_pool_total  = no_pool_total  + v_no_pool_delta,
    total_volume   = total_volume + (CASE WHEN p_direction = 'buy' THEN p_amount_naira ELSE v_proceeds END),
    updated_at     = NOW()
  WHERE id = p_market_id;

  -- Upsert Position
  INSERT INTO amm_positions (user_id, market_id, side, shares_held, total_invested, avg_cost_price)
  VALUES (
    p_user_id, p_market_id, p_side,
    CASE WHEN p_direction = 'buy' THEN v_shares_received ELSE -v_shares_received END,
    CASE WHEN p_direction = 'buy' THEN p_amount_naira    ELSE -v_invested_to_reduce END,
    0
  )
  ON CONFLICT (user_id, market_id, side) DO UPDATE SET
    shares_held    = amm_positions.shares_held    + EXCLUDED.shares_held,
    total_invested = amm_positions.total_invested + EXCLUDED.total_invested,
    avg_cost_price = CASE
      WHEN (amm_positions.shares_held + EXCLUDED.shares_held) > 0.0000000001
      THEN (amm_positions.total_invested + EXCLUDED.total_invested) 
           / (amm_positions.shares_held + EXCLUDED.shares_held)
      ELSE 0
    END,
    updated_at = NOW()
  RETURNING id INTO v_position_id;

  -- Reliable ID capture
  IF v_position_id IS NULL THEN
    SELECT id INTO v_position_id FROM amm_positions
    WHERE user_id = p_user_id AND market_id = p_market_id AND side = p_side;
  END IF;

  -- Wallet Update (Convert Naira to USD)
  IF p_direction = 'buy' THEN
    UPDATE profiles SET balance = balance - (p_amount_naira / v_rate), updated_at = NOW() WHERE id = p_user_id;
  ELSE
    UPDATE profiles SET balance = balance + (v_proceeds / v_rate),     updated_at = NOW() WHERE id = p_user_id;
  END IF;

  -- Trade Record (In Naira for market consistency)
  INSERT INTO amm_trades (
    market_id, user_id, position_id, trade_type, side, shares, amount_naira,
    price_per_share, yes_price_after, no_price_after, yes_reserve_after, no_reserve_after,
    price_impact_pct, yes_price_before, no_price_before
  ) VALUES (
    p_market_id, p_user_id, v_position_id, p_direction, p_side, v_shares_received, v_proceeds,
    CASE WHEN v_shares_received > 0 THEN v_proceeds / v_shares_received ELSE 0 END,
    v_yes_price_after, v_no_price_after, v_new_yes_reserve, v_new_no_reserve,
    v_price_impact, v_yes_price_before, v_no_price_before
  );

  -- Platform Transaction Record
  INSERT INTO transactions (
    user_id,
    market_id,
    type,
    amount,
    outcome,
    status,
    created_at
  ) VALUES (
    p_user_id,
    p_market_id,
    CASE WHEN p_direction = 'buy' THEN 'buy'::text ELSE 'sell'::text END,
    v_proceeds,
    p_side,
    'completed',
    NOW()
  );

  -- 6. Check Activation
  UPDATE tradeable_markets
  SET status = 'active'
  WHERE id = p_market_id AND status = 'pending'
    AND (yes_pool_total + no_pool_total) >= minimum_pool
    AND yes_pool_total > 0 AND no_pool_total > 0;

  RETURN jsonb_build_object(
    'success',       true,
    'shares',        v_shares_received,
    'proceeds',      v_proceeds,
    'price_after',   v_yes_price_after,
    'price_impact',  v_price_impact
  );
END;
$$;