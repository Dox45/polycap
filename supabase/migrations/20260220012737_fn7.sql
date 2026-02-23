CREATE OR REPLACE FUNCTION public.update_profile_atomic(p_user_id uuid, p_balance_inc numeric, p_winnings_inc numeric) RETURNS void
    LANGUAGE plpgsql AS $$
BEGIN
  UPDATE profiles SET
    balance = COALESCE(balance, 0) + p_balance_inc,
    total_winnings = COALESCE(total_winnings, 0) + p_winnings_inc
  WHERE id = p_user_id;
END;
$$;
