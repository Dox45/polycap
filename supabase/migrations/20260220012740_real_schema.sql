

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: deposits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.deposits (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    payment_id text NOT NULL,
    payment_status text DEFAULT 'waiting'::text,
    pay_address text NOT NULL,
    pay_amount numeric(20,8) NOT NULL,
    pay_currency text DEFAULT 'USDC'::text,
    price_amount numeric(20,8) NOT NULL,
    price_currency text DEFAULT 'USD'::text,
    actually_paid numeric(20,8) DEFAULT 0,
    network text DEFAULT 'base'::text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    email text NOT NULL,
    full_name text,
    avatar_url text,
    is_admin boolean DEFAULT false,
    balance numeric(20,8) DEFAULT 0,
    total_trades integer DEFAULT 0,
    total_winnings numeric(20,8) DEFAULT 0,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);


--
-- Name: leaderboard; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.leaderboard AS
 SELECT id,
    full_name,
    email,
    avatar_url,
    total_trades,
    total_winnings,
    rank() OVER (ORDER BY total_winnings DESC) AS rank
   FROM public.profiles p
  WHERE (total_trades > 0)
  ORDER BY total_winnings DESC
 LIMIT 100;


--
-- Name: markets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.markets (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    title text NOT NULL,
    description text,
    category text NOT NULL,
    status text DEFAULT 'active'::text,
    resolution text,
    resolved_at timestamp with time zone,
    created_by uuid,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    platform_fee numeric DEFAULT 3 NOT NULL,
    school text,
    creator_stake numeric DEFAULT 5000,
    base_unit numeric DEFAULT 1000,
    min_pool numeric DEFAULT 10000,
    total_yes_stake numeric DEFAULT 0,
    total_no_stake numeric DEFAULT 0,
    open_time timestamp with time zone DEFAULT now(),
    close_time timestamp with time zone,
    resolution_time timestamp with time zone,
    yes_participants integer DEFAULT 0,
    no_participants integer DEFAULT 0,
    CONSTRAINT markets_category_check CHECK ((category = ANY (ARRAY['School'::text, 'Politics'::text, 'Business'::text, 'Entertainment'::text]))),
    CONSTRAINT markets_resolution_check CHECK ((resolution = ANY (ARRAY['yes'::text, 'no'::text, 'invalid'::text, NULL::text]))),
    CONSTRAINT markets_status_check CHECK ((status = ANY (ARRAY['active'::text, 'closed'::text, 'resolved'::text])))
);


--
-- Name: p2p_agent_stats; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.p2p_agent_stats AS
SELECT
    NULL::uuid AS id,
    NULL::text AS agent_name,
    NULL::text AS phone_number,
    NULL::text AS bank_name,
    NULL::text AS account_number,
    NULL::text AS account_name,
    NULL::numeric(10,4) AS rate,
    NULL::numeric(10,2) AS min_amount,
    NULL::numeric(10,2) AS max_amount,
    NULL::numeric(20,8) AS available_balance,
    NULL::integer AS total_trades,
    NULL::numeric(5,2) AS success_rate,
    NULL::boolean AS is_active,
    NULL::boolean AS is_verified,
    NULL::text AS verification_level,
    NULL::numeric(3,2) AS rating,
    NULL::integer AS total_reviews,
    NULL::bigint AS completed_orders,
    NULL::numeric AS total_volume,
    NULL::timestamp with time zone AS created_at;


--
-- Name: p2p_agents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.p2p_agents (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    agent_name text NOT NULL,
    phone_number text NOT NULL,
    whatsapp_number text,
    bank_name text NOT NULL,
    account_number text NOT NULL,
    account_name text NOT NULL,
    rate numeric(10,4) DEFAULT 1.0,
    min_amount numeric(10,2) DEFAULT 5000,
    max_amount numeric(10,2) DEFAULT 500000,
    available_balance numeric(20,8) DEFAULT 0,
    total_trades integer DEFAULT 0,
    success_rate numeric(5,2) DEFAULT 100.00,
    is_active boolean DEFAULT true,
    is_verified boolean DEFAULT false,
    verification_level text DEFAULT 'basic'::text,
    rating numeric(3,2) DEFAULT 5.0,
    total_reviews integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    CONSTRAINT p2p_agents_verification_level_check CHECK ((verification_level = ANY (ARRAY['basic'::text, 'verified'::text, 'premium'::text])))
);


--
-- Name: p2p_order_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.p2p_order_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: p2p_orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.p2p_orders (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    order_number text NOT NULL,
    buyer_id uuid NOT NULL,
    agent_id uuid NOT NULL,
    amount_ngn numeric(10,2) NOT NULL,
    amount_usd numeric(10,2) NOT NULL,
    rate numeric(10,4) NOT NULL,
    status text DEFAULT 'pending'::text,
    payment_proof text,
    payment_reference text,
    buyer_bank_name text,
    buyer_account_name text,
    notes text,
    agent_notes text,
    completed_at timestamp with time zone,
    cancelled_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    CONSTRAINT p2p_orders_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'paid'::text, 'confirmed'::text, 'completed'::text, 'disputed'::text, 'cancelled'::text])))
);


--
-- Name: p2p_reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.p2p_reviews (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    order_id uuid NOT NULL,
    agent_id uuid NOT NULL,
    reviewer_id uuid NOT NULL,
    rating integer NOT NULL,
    comment text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    CONSTRAINT p2p_reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);


--
-- Name: positions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.positions (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    market_id uuid NOT NULL,
    outcome text NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    stake_amount numeric DEFAULT 0,
    weight numeric DEFAULT 0,
    CONSTRAINT positions_outcome_check CHECK ((outcome = ANY (ARRAY['yes'::text, 'no'::text])))
);


--
-- Name: price_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.price_history (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    market_id uuid NOT NULL,
    "timestamp" timestamp with time zone DEFAULT timezone('utc'::text, now()),
    total_yes numeric DEFAULT 0,
    total_no numeric DEFAULT 0,
    total_volume numeric DEFAULT 0
);


--
-- Name: transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.transactions (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    market_id uuid,
    type text NOT NULL,
    amount numeric(20,8) NOT NULL,
    outcome text,
    status text DEFAULT 'pending'::text,
    tx_hash text,
    payment_id text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    CONSTRAINT transactions_outcome_check CHECK ((outcome = ANY (ARRAY['yes'::text, 'no'::text, NULL::text]))),
    CONSTRAINT transactions_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'completed'::text, 'failed'::text]))),
    CONSTRAINT transactions_type_check CHECK ((type = ANY (ARRAY['deposit'::text, 'withdraw'::text, 'stake'::text, 'unstake'::text, 'payout'::text, 'refund'::text, 'market_creation_fee'::text])))
);


--
-- Name: deposits deposits_payment_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deposits
    ADD CONSTRAINT deposits_payment_id_key UNIQUE (payment_id);


--
-- Name: deposits deposits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deposits
    ADD CONSTRAINT deposits_pkey PRIMARY KEY (id);


--
-- Name: markets markets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.markets
    ADD CONSTRAINT markets_pkey PRIMARY KEY (id);


--
-- Name: p2p_agents p2p_agents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.p2p_agents
    ADD CONSTRAINT p2p_agents_pkey PRIMARY KEY (id);


--
-- Name: p2p_orders p2p_orders_order_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.p2p_orders
    ADD CONSTRAINT p2p_orders_order_number_key UNIQUE (order_number);


--
-- Name: p2p_orders p2p_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.p2p_orders
    ADD CONSTRAINT p2p_orders_pkey PRIMARY KEY (id);


--
-- Name: p2p_reviews p2p_reviews_order_id_reviewer_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.p2p_reviews
    ADD CONSTRAINT p2p_reviews_order_id_reviewer_id_key UNIQUE (order_id, reviewer_id);


--
-- Name: p2p_reviews p2p_reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.p2p_reviews
    ADD CONSTRAINT p2p_reviews_pkey PRIMARY KEY (id);


--
-- Name: positions positions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.positions
    ADD CONSTRAINT positions_pkey PRIMARY KEY (id);


--
-- Name: positions positions_user_id_market_id_outcome_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.positions
    ADD CONSTRAINT positions_user_id_market_id_outcome_key UNIQUE (user_id, market_id, outcome);


--
-- Name: price_history price_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_history
    ADD CONSTRAINT price_history_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_email_key UNIQUE (email);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: transactions transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_pkey PRIMARY KEY (id);


--
-- Name: idx_deposits_payment_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_deposits_payment_id ON public.deposits USING btree (payment_id);


--
-- Name: idx_deposits_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_deposits_user_id ON public.deposits USING btree (user_id);


--
-- Name: idx_markets_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_markets_category ON public.markets USING btree (category);


--
-- Name: idx_markets_close_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_markets_close_time ON public.markets USING btree (close_time);


--
-- Name: idx_markets_resolution_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_markets_resolution_time ON public.markets USING btree (resolution_time);


--
-- Name: idx_markets_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_markets_status ON public.markets USING btree (status);


--
-- Name: idx_p2p_agents_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_p2p_agents_active ON public.p2p_agents USING btree (is_active);


--
-- Name: idx_p2p_agents_verified; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_p2p_agents_verified ON public.p2p_agents USING btree (is_verified);


--
-- Name: idx_p2p_orders_agent; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_p2p_orders_agent ON public.p2p_orders USING btree (agent_id);


--
-- Name: idx_p2p_orders_buyer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_p2p_orders_buyer ON public.p2p_orders USING btree (buyer_id);


--
-- Name: idx_p2p_orders_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_p2p_orders_status ON public.p2p_orders USING btree (status);


--
-- Name: idx_p2p_reviews_agent; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_p2p_reviews_agent ON public.p2p_reviews USING btree (agent_id);


--
-- Name: idx_positions_market_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_positions_market_id ON public.positions USING btree (market_id);


--
-- Name: idx_positions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_positions_user_id ON public.positions USING btree (user_id);


--
-- Name: idx_price_history_market_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_price_history_market_id ON public.price_history USING btree (market_id);


--
-- Name: idx_transactions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_transactions_user_id ON public.transactions USING btree (user_id);


--
-- Name: one_stake_per_user_per_market; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX one_stake_per_user_per_market ON public.transactions USING btree (user_id, market_id) WHERE ((type = 'stake'::text) AND (status = 'completed'::text));


--
-- Name: p2p_agent_stats _RETURN; Type: RULE; Schema: public; Owner: -
--

CREATE OR REPLACE VIEW public.p2p_agent_stats AS
 SELECT pa.id,
    pa.agent_name,
    pa.phone_number,
    pa.bank_name,
    pa.account_number,
    pa.account_name,
    pa.rate,
    pa.min_amount,
    pa.max_amount,
    pa.available_balance,
    pa.total_trades,
    pa.success_rate,
    pa.is_active,
    pa.is_verified,
    pa.verification_level,
    pa.rating,
    pa.total_reviews,
    COALESCE(count(DISTINCT po.id) FILTER (WHERE (po.status = 'completed'::text)), (0)::bigint) AS completed_orders,
    COALESCE(sum(po.amount_usd) FILTER (WHERE (po.status = 'completed'::text)), (0)::numeric) AS total_volume,
    pa.created_at
   FROM (public.p2p_agents pa
     LEFT JOIN public.p2p_orders po ON ((pa.id = po.agent_id)))
  GROUP BY pa.id;


--
-- Name: p2p_orders generate_order_number_trigger; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER generate_order_number_trigger BEFORE INSERT ON public.p2p_orders FOR EACH ROW EXECUTE FUNCTION public.generate_order_number();


--
-- Name: p2p_reviews update_agent_rating_trigger; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_agent_rating_trigger AFTER INSERT ON public.p2p_reviews FOR EACH ROW EXECUTE FUNCTION public.update_agent_rating();


--
-- Name: deposits deposits_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deposits
    ADD CONSTRAINT deposits_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: markets markets_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.markets
    ADD CONSTRAINT markets_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id);


--
-- Name: p2p_agents p2p_agents_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.p2p_agents
    ADD CONSTRAINT p2p_agents_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: p2p_orders p2p_orders_agent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.p2p_orders
    ADD CONSTRAINT p2p_orders_agent_id_fkey FOREIGN KEY (agent_id) REFERENCES public.p2p_agents(id) ON DELETE CASCADE;


--
-- Name: p2p_orders p2p_orders_buyer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.p2p_orders
    ADD CONSTRAINT p2p_orders_buyer_id_fkey FOREIGN KEY (buyer_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: p2p_reviews p2p_reviews_agent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.p2p_reviews
    ADD CONSTRAINT p2p_reviews_agent_id_fkey FOREIGN KEY (agent_id) REFERENCES public.p2p_agents(id) ON DELETE CASCADE;


--
-- Name: p2p_reviews p2p_reviews_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.p2p_reviews
    ADD CONSTRAINT p2p_reviews_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.p2p_orders(id) ON DELETE CASCADE;


--
-- Name: p2p_reviews p2p_reviews_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.p2p_reviews
    ADD CONSTRAINT p2p_reviews_reviewer_id_fkey FOREIGN KEY (reviewer_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: positions positions_market_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.positions
    ADD CONSTRAINT positions_market_id_fkey FOREIGN KEY (market_id) REFERENCES public.markets(id) ON DELETE CASCADE;


--
-- Name: positions positions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.positions
    ADD CONSTRAINT positions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: price_history price_history_market_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_history
    ADD CONSTRAINT price_history_market_id_fkey FOREIGN KEY (market_id) REFERENCES public.markets(id) ON DELETE CASCADE;


--
-- Name: profiles profiles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: transactions transactions_market_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_market_id_fkey FOREIGN KEY (market_id) REFERENCES public.markets(id) ON DELETE SET NULL;


--
-- Name: transactions transactions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: markets Authenticated users can update market totals; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can update market totals" ON public.markets FOR UPDATE TO authenticated USING (true) WITH CHECK (true);


--
-- Name: p2p_orders Buyers and agents can update orders; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Buyers and agents can update orders" ON public.p2p_orders FOR UPDATE USING (((auth.uid() = buyer_id) OR (auth.uid() IN ( SELECT p2p_agents.user_id
   FROM public.p2p_agents
  WHERE (p2p_agents.id = p2p_orders.agent_id)))));


--
-- Name: markets Markets are viewable by everyone; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Markets are viewable by everyone" ON public.markets FOR SELECT USING (true);


--
-- Name: markets Only admins can create markets; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Only admins can create markets" ON public.markets FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM public.profiles
  WHERE (profiles.id = auth.uid()))));


--
-- Name: markets Only admins can update markets; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Only admins can update markets" ON public.markets FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM public.profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.is_admin = true)))));


--
-- Name: p2p_agents P2P agents are viewable by everyone; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "P2P agents are viewable by everyone" ON public.p2p_agents FOR SELECT USING ((is_active = true));


--
-- Name: price_history Price history is viewable by everyone; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Price history is viewable by everyone" ON public.price_history FOR SELECT USING (true);


--
-- Name: profiles Public profiles are viewable by everyone; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);


--
-- Name: p2p_reviews Reviews are viewable by everyone; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Reviews are viewable by everyone" ON public.p2p_reviews FOR SELECT USING (true);


--
-- Name: p2p_orders Users can create orders; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create orders" ON public.p2p_orders FOR INSERT WITH CHECK ((auth.uid() = buyer_id));


--
-- Name: p2p_agents Users can create own agent profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create own agent profile" ON public.p2p_agents FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: deposits Users can create own deposits; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create own deposits" ON public.deposits FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: positions Users can create own positions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create own positions" ON public.positions FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: transactions Users can create own transactions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create own transactions" ON public.transactions FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: p2p_reviews Users can create reviews for completed orders; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create reviews for completed orders" ON public.p2p_reviews FOR INSERT WITH CHECK (((auth.uid() = reviewer_id) AND (EXISTS ( SELECT 1
   FROM public.p2p_orders
  WHERE ((p2p_orders.id = p2p_reviews.order_id) AND (p2p_orders.buyer_id = auth.uid()) AND (p2p_orders.status = 'completed'::text))))));


--
-- Name: positions Users can manage own positions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can manage own positions" ON public.positions TO authenticated USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));


--
-- Name: transactions Users can read own transactions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can read own transactions" ON public.transactions FOR SELECT TO authenticated USING ((auth.uid() = user_id));


--
-- Name: p2p_agents Users can update own agent profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update own agent profile" ON public.p2p_agents FOR UPDATE USING ((auth.uid() = user_id));


--
-- Name: positions Users can update own positions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update own positions" ON public.positions FOR UPDATE USING ((auth.uid() = user_id));


--
-- Name: profiles Users can update own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING ((auth.uid() = id));


--
-- Name: deposits Users can view own deposits; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view own deposits" ON public.deposits FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: p2p_orders Users can view own orders; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view own orders" ON public.p2p_orders FOR SELECT USING (((auth.uid() = buyer_id) OR (auth.uid() IN ( SELECT p2p_agents.user_id
   FROM public.p2p_agents
  WHERE (p2p_agents.id = p2p_orders.agent_id)))));


--
-- Name: positions Users can view own positions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view own positions" ON public.positions FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: transactions Users can view own transactions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view own transactions" ON public.transactions FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: transactions allow read of completed stakes for markets; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "allow read of completed stakes for markets" ON public.transactions FOR SELECT USING (((type = 'stake'::text) AND (status = 'completed'::text)));


--
-- Name: deposits; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;

--
-- Name: markets; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.markets ENABLE ROW LEVEL SECURITY;

--
-- Name: p2p_agents; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.p2p_agents ENABLE ROW LEVEL SECURITY;

--
-- Name: p2p_orders; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.p2p_orders ENABLE ROW LEVEL SECURITY;

--
-- Name: p2p_reviews; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.p2p_reviews ENABLE ROW LEVEL SECURITY;

--
-- Name: positions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.positions ENABLE ROW LEVEL SECURITY;

--
-- Name: price_history; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.price_history ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: transactions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--

