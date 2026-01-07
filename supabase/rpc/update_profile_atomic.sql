-- RUN THIS IN SUPABASE SQL EDITOR
-- This function atomically increments user balance and winnings.
-- It prevents race conditions during payouts.

CREATE OR REPLACE FUNCTION update_profile_atomic(
  p_user_id UUID,
  p_balance_inc NUMERIC,
  p_winnings_inc NUMERIC
) RETURNS VOID AS $$
BEGIN
  UPDATE profiles
  SET 
    balance = COALESCE(balance, 0) + p_balance_inc,
    total_winnings = COALESCE(total_winnings, 0) + p_winnings_inc
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql;
