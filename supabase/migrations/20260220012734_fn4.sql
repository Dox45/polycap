CREATE OR REPLACE FUNCTION public.increment_balance(user_id uuid, amount numeric) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    UPDATE profiles SET balance = balance + amount WHERE id = user_id;
END;
$$;
