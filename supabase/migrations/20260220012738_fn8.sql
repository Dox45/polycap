CREATE OR REPLACE FUNCTION public.update_user_winnings(user_id uuid, amount numeric) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    UPDATE profiles SET total_winnings = total_winnings + amount WHERE id = user_id;
END;
$$;
