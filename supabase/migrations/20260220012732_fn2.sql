CREATE OR REPLACE FUNCTION public.generate_order_number() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    NEW.order_number := 'P2P' || TO_CHAR(NOW(), 'YYYYMMDD') || LPAD(NEXTVAL('p2p_order_seq')::TEXT, 6, '0');
    RETURN NEW;
END;
$$;
