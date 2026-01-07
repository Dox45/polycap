-- OR ALTERNATIVELY, RUN THIS UPDATED VERSION IN SUPABASE SQL EDITOR
-- This function atomically updates positions AND the market record itself.
-- Consolidation ensures aggregate fields (total_yes_stake, yes_participants, etc)
-- are always physically in sync with the underlying positions.

CREATE OR REPLACE FUNCTION increment_position(
  p_user_id UUID,
  p_market_id UUID,
  p_outcome TEXT,
  p_amount NUMERIC,
  p_base_unit NUMERIC
) RETURNS VOID AS $$
DECLARE
  v_is_new BOOLEAN;
BEGIN
  -- 1. Check if this is a new participant for this specific side
  -- Use a subquery to check current existence
  SELECT NOT EXISTS (
    SELECT 1 FROM positions 
    WHERE user_id = p_user_id AND market_id = p_market_id AND outcome = p_outcome
  ) INTO v_is_new;

  -- 2. Upsert position
  INSERT INTO positions (user_id, market_id, outcome, stake_amount, weight, is_active, updated_at)
  VALUES (p_user_id, p_market_id, p_outcome, p_amount, p_amount / p_base_unit, true, NOW())
  ON CONFLICT (user_id, market_id, outcome)
  DO UPDATE SET
    stake_amount = positions.stake_amount + EXCLUDED.stake_amount,
    weight = (positions.stake_amount + EXCLUDED.stake_amount) / p_base_unit,
    updated_at = EXCLUDED.updated_at;

  -- 3. Update market totals atomically
  UPDATE markets
  SET 
    total_yes_stake = total_yes_stake + (CASE WHEN p_outcome = 'yes' THEN p_amount ELSE 0 END),
    total_no_stake = total_no_stake + (CASE WHEN p_outcome = 'no' THEN p_amount ELSE 0 END),
    yes_participants = yes_participants + (CASE WHEN p_outcome = 'yes' AND v_is_new THEN 1 ELSE 0 END),
    no_participants = no_participants + (CASE WHEN p_outcome = 'no' AND v_is_new THEN 1 ELSE 0 END)
  WHERE id = p_market_id;
END;
$$ LANGUAGE plpgsql;
