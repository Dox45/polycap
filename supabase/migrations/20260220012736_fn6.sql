CREATE OR REPLACE FUNCTION public.update_agent_rating() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    UPDATE p2p_agents SET
        rating = (SELECT AVG(rating)::DECIMAL(3,2) FROM p2p_reviews WHERE agent_id = NEW.agent_id),
        total_reviews = (SELECT COUNT(*) FROM p2p_reviews WHERE agent_id = NEW.agent_id)
    WHERE id = NEW.agent_id;
    RETURN NEW;
END;
$$;
