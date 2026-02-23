CREATE OR REPLACE FUNCTION public.increment_position(p_user_id uuid, p_market_id uuid, p_outcome text, p_amount numeric, p_base_unit numeric) RETURNS void
    LANGUAGE plpgsql AS $$
DECLARE
  v_is_new BOOLEAN;
BEGIN
  SELECT NOT EXISTS (
    SELECT 1 FROM positions
    WHERE user_id = p_user_id AND market_id = p_market_id AND outcome = p_outcome
  ) INTO v_is_new;

  INSERT INTO positions (user_id, market_id, outcome, stake_amount, weight, is_active, updated_at)
  VALUES (p_user_id, p_market_id, p_outcome, p_amount, p_amount / p_base_unit, true, NOW())
  ON CONFLICT (user_id, market_id, outcome)
  DO UPDATE SET
    stake_amount = positions.stake_amount + EXCLUDED.stake_amount,
    weight = (positions.stake_amount + EXCLUDED.stake_amount) / p_base_unit,
    updated_at = EXCLUDED.updated_at;

  UPDATE markets SET
    total_yes_stake = total_yes_stake + (CASE WHEN p_outcome = 'yes' THEN p_amount ELSE 0 END),
    total_no_stake = total_no_stake + (CASE WHEN p_outcome = 'no' THEN p_amount ELSE 0 END),
    yes_participants = yes_participants + (CASE WHEN p_outcome = 'yes' AND v_is_new THEN 1 ELSE 0 END),
    no_participants = no_participants + (CASE WHEN p_outcome = 'no' AND v_is_new THEN 1 ELSE 0 END)
  WHERE id = p_market_id;
END;
$$;
