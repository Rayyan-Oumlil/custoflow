-- CustoFlow tables, as created before per-visitor workspaces. Run this, then workspaces.sql, on an empty database.
CREATE ROLE service_role NOLOGIN;
CREATE SEQUENCE public.agent_refinements_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
CREATE TABLE public.agent_refinements (
    id bigint DEFAULT nextval('public.agent_refinements_id_seq'::regclass) NOT NULL,
    refinement_key character varying NOT NULL,
    agent_name character varying NOT NULL,
    refinement_type character varying NOT NULL,
    changes jsonb NOT NULL,
    feedback_sources jsonb,
    status character varying DEFAULT 'pending'::character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
CREATE SEQUENCE public.analytics_interactions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
CREATE TABLE public.analytics_interactions (
    id bigint DEFAULT nextval('public.analytics_interactions_id_seq'::regclass) NOT NULL,
    user_id character varying NOT NULL,
    session_id character varying,
    query text,
    response_length integer,
    agent_used character varying,
    response_time double precision,
    "timestamp" timestamp with time zone DEFAULT now()
);
CREATE TABLE public.auto_learning (
    learning_id character varying NOT NULL,
    learning_type character varying,
    agent_name character varying,
    feedback_id character varying,
    data jsonb,
    status character varying,
    user_input text,
    agent_response text,
    learning_reason text,
    session_id character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
CREATE SEQUENCE public.conversation_summaries_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
CREATE TABLE public.conversation_summaries (
    id bigint DEFAULT nextval('public.conversation_summaries_id_seq'::regclass) NOT NULL,
    summary_key character varying NOT NULL,
    user_id character varying NOT NULL,
    session_id character varying NOT NULL,
    ticket_id character varying,
    summary text NOT NULL,
    key_points jsonb,
    sentiment jsonb,
    action_items jsonb,
    next_steps jsonb,
    summary_length character varying DEFAULT 'medium'::character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
CREATE SEQUENCE public.feedback_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
CREATE TABLE public.feedback (
    id bigint DEFAULT nextval('public.feedback_id_seq'::regclass) NOT NULL,
    feedback_id character varying NOT NULL,
    session_id character varying,
    user_id character varying NOT NULL,
    ticket_id character varying,
    feedback_type character varying NOT NULL,
    rating integer,
    comment text,
    reason text,
    category character varying,
    agent_used character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT feedback_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);
CREATE SEQUENCE public.feedback_insights_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
CREATE TABLE public.feedback_insights (
    id bigint DEFAULT nextval('public.feedback_insights_id_seq'::regclass) NOT NULL,
    insight_key character varying NOT NULL,
    insight_type character varying NOT NULL,
    data jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
CREATE SEQUENCE public.kb_updates_from_feedback_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
CREATE TABLE public.kb_updates_from_feedback (
    id bigint DEFAULT nextval('public.kb_updates_from_feedback_id_seq'::regclass) NOT NULL,
    update_id character varying NOT NULL,
    feedback_id character varying,
    update_type character varying NOT NULL,
    content jsonb NOT NULL,
    status character varying DEFAULT 'pending'::character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
CREATE SEQUENCE public.messages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
CREATE TABLE public.messages (
    id integer DEFAULT nextval('public.messages_id_seq'::regclass) NOT NULL,
    user_id character varying NOT NULL,
    session_id character varying NOT NULL,
    role character varying NOT NULL,
    content text NOT NULL,
    metadata jsonb,
    "timestamp" timestamp without time zone DEFAULT now()
);
CREATE TABLE public.orders (
    order_id character varying NOT NULL,
    customer_id character varying NOT NULL,
    status character varying NOT NULL,
    total numeric NOT NULL,
    items jsonb NOT NULL,
    notes jsonb DEFAULT '[]'::jsonb,
    tracking_number character varying,
    estimated_delivery date,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);
CREATE SEQUENCE public.refunds_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
CREATE TABLE public.refunds (
    id bigint DEFAULT nextval('public.refunds_id_seq'::regclass) NOT NULL,
    refund_id character varying NOT NULL,
    order_id character varying NOT NULL,
    customer_id character varying NOT NULL,
    amount numeric NOT NULL,
    reason text,
    status character varying DEFAULT 'pending'::character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    requested_at timestamp with time zone
);
CREATE TABLE public.sessions (
    session_id character varying NOT NULL,
    user_id character varying NOT NULL,
    customer_id character varying,
    name character varying,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    message_count integer DEFAULT 0,
    is_active boolean DEFAULT true
);
CREATE TABLE public.tickets (
    ticket_id character varying NOT NULL,
    customer_id character varying,
    user_id character varying,
    session_id character varying,
    issue text NOT NULL,
    priority character varying DEFAULT 'normal'::character varying,
    status character varying DEFAULT 'open'::character varying,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);
ALTER TABLE ONLY public.agent_refinements
    ADD CONSTRAINT agent_refinements_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.agent_refinements
    ADD CONSTRAINT agent_refinements_refinement_key_key UNIQUE (refinement_key);
ALTER TABLE ONLY public.analytics_interactions
    ADD CONSTRAINT analytics_interactions_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.auto_learning
    ADD CONSTRAINT auto_learning_pkey PRIMARY KEY (learning_id);
ALTER TABLE ONLY public.conversation_summaries
    ADD CONSTRAINT conversation_summaries_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.conversation_summaries
    ADD CONSTRAINT conversation_summaries_summary_key_key UNIQUE (summary_key);
ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_feedback_id_key UNIQUE (feedback_id);
ALTER TABLE ONLY public.feedback_insights
    ADD CONSTRAINT feedback_insights_insight_key_key UNIQUE (insight_key);
ALTER TABLE ONLY public.feedback_insights
    ADD CONSTRAINT feedback_insights_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.kb_updates_from_feedback
    ADD CONSTRAINT kb_updates_from_feedback_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.kb_updates_from_feedback
    ADD CONSTRAINT kb_updates_from_feedback_update_id_key UNIQUE (update_id);
ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (order_id);
ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_refund_id_key UNIQUE (refund_id);
ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (session_id);
ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_pkey PRIMARY KEY (ticket_id);
CREATE INDEX idx_analytics_interactions_agent_used ON public.analytics_interactions USING btree (agent_used);
CREATE INDEX idx_analytics_interactions_session_id ON public.analytics_interactions USING btree (session_id);
CREATE INDEX idx_analytics_interactions_timestamp ON public.analytics_interactions USING btree ("timestamp");
CREATE INDEX idx_analytics_interactions_user_id ON public.analytics_interactions USING btree (user_id);
CREATE INDEX idx_conversation_summaries_session_id ON public.conversation_summaries USING btree (session_id);
CREATE INDEX idx_conversation_summaries_ticket_id ON public.conversation_summaries USING btree (ticket_id);
CREATE INDEX idx_conversation_summaries_user_id ON public.conversation_summaries USING btree (user_id);
CREATE INDEX idx_feedback_created_at ON public.feedback USING btree (created_at);
CREATE INDEX idx_feedback_session_id ON public.feedback USING btree (session_id);
CREATE INDEX idx_feedback_ticket_id ON public.feedback USING btree (ticket_id);
CREATE INDEX idx_feedback_type ON public.feedback USING btree (feedback_type);
CREATE INDEX idx_feedback_user_id ON public.feedback USING btree (user_id);
CREATE INDEX idx_messages_session_id ON public.messages USING btree (session_id);
CREATE INDEX idx_messages_timestamp ON public.messages USING btree ("timestamp");
CREATE INDEX idx_messages_user_id ON public.messages USING btree (user_id);
CREATE INDEX idx_orders_customer_id ON public.orders USING btree (customer_id);
CREATE INDEX idx_orders_status ON public.orders USING btree (status);
CREATE INDEX idx_refunds_order_id ON public.refunds USING btree (order_id);
CREATE INDEX idx_sessions_created_at ON public.sessions USING btree (created_at);
CREATE INDEX idx_sessions_user_id ON public.sessions USING btree (user_id);
CREATE INDEX idx_tickets_session_id ON public.tickets USING btree (session_id);
CREATE INDEX idx_tickets_status ON public.tickets USING btree (status);
CREATE INDEX idx_tickets_user_id ON public.tickets USING btree (user_id);
ALTER TABLE ONLY public.analytics_interactions
    ADD CONSTRAINT analytics_interactions_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.sessions(session_id);
ALTER TABLE ONLY public.conversation_summaries
    ADD CONSTRAINT conversation_summaries_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.sessions(session_id);
ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.sessions(session_id);
ALTER TABLE ONLY public.kb_updates_from_feedback
    ADD CONSTRAINT kb_updates_from_feedback_feedback_id_fkey FOREIGN KEY (feedback_id) REFERENCES public.feedback(feedback_id);
ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.sessions(session_id);
ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(order_id);
ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.sessions(session_id);
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON SEQUENCE public.agent_refinements_id_seq TO service_role;
GRANT ALL ON TABLE public.agent_refinements TO service_role;
GRANT ALL ON SEQUENCE public.analytics_interactions_id_seq TO service_role;
GRANT ALL ON TABLE public.analytics_interactions TO service_role;
GRANT ALL ON TABLE public.auto_learning TO service_role;
GRANT ALL ON SEQUENCE public.conversation_summaries_id_seq TO service_role;
GRANT ALL ON TABLE public.conversation_summaries TO service_role;
GRANT ALL ON SEQUENCE public.feedback_id_seq TO service_role;
GRANT ALL ON TABLE public.feedback TO service_role;
GRANT ALL ON SEQUENCE public.feedback_insights_id_seq TO service_role;
GRANT ALL ON TABLE public.feedback_insights TO service_role;
GRANT ALL ON SEQUENCE public.kb_updates_from_feedback_id_seq TO service_role;
GRANT ALL ON TABLE public.kb_updates_from_feedback TO service_role;
GRANT ALL ON SEQUENCE public.messages_id_seq TO service_role;
GRANT ALL ON TABLE public.messages TO service_role;
GRANT ALL ON TABLE public.orders TO service_role;
GRANT ALL ON SEQUENCE public.refunds_id_seq TO service_role;
GRANT ALL ON TABLE public.refunds TO service_role;
GRANT ALL ON TABLE public.sessions TO service_role;
GRANT ALL ON TABLE public.tickets TO service_role;
