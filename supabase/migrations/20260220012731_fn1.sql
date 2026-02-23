CREATE OR REPLACE FUNCTION public.close_expired_markets() RETURNS void
    LANGUAGE plpgsql AS $$
BEGIN
    UPDATE markets SET status = 'closed'
    WHERE status = 'active' AND end_date < NOW() AND status != 'resolved';
END;
$$;
