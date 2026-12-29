-- One private copy of the demo data per visitor.
--
-- The API sends the visitor's ID as the X-Workspace header; row-level security then
-- limits every query to that workspace. The rows of workspace 'seed' are the template each
-- new visitor receives (scripts/seed_demo_data.py writes them). Safe to run again.
--
--     psql -v ON_ERROR_STOP=1 -1 -U postgres -d custoflow -f db/workspaces.sql

CREATE TABLE IF NOT EXISTS public.workspaces (
    id text PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now(),
    last_seen timestamptz NOT NULL DEFAULT now()
);
-- 'legacy' keeps the rows from before workspaces existed; nobody can open it from the site
INSERT INTO public.workspaces (id) VALUES ('legacy') ON CONFLICT DO NOTHING;
CREATE INDEX IF NOT EXISTS idx_workspaces_last_seen ON public.workspaces (last_seen);

-- Photos customers attach to a message (base64 JPEG, made small by the API)
CREATE TABLE IF NOT EXISTS public.attachments (
    attachment_id text NOT NULL,
    session_id character varying NOT NULL,
    jpeg text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.attachments TO service_role;

CREATE OR REPLACE FUNCTION public.current_workspace() RETURNS text
LANGUAGE sql STABLE AS $$
    SELECT nullif(nullif(current_setting('request.headers', true), '')::json ->> 'x-workspace', '')
$$;

DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['sessions', 'orders', 'tickets', 'messages', 'feedback', 'refunds',
        'conversation_summaries', 'analytics_interactions', 'auto_learning',
        'kb_updates_from_feedback', 'feedback_insights', 'agent_refinements', 'attachments']
    LOOP
        EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS workspace text NOT NULL DEFAULT ''legacy''', t);
        EXECUTE format('ALTER TABLE public.%I ALTER COLUMN workspace SET DEFAULT public.current_workspace()', t);
        EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT IF EXISTS %I', t, t || '_workspace_fkey');
        EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (workspace) REFERENCES public.workspaces (id) ON DELETE CASCADE', t, t || '_workspace_fkey');
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
        EXECUTE format('DROP POLICY IF EXISTS own_workspace ON public.%I', t);
        EXECUTE format('CREATE POLICY own_workspace ON public.%I USING (workspace = public.current_workspace()) WITH CHECK (workspace = public.current_workspace())', t);
    END LOOP;
END $$;

-- The same order, session or ticket ID now exists once per workspace
ALTER TABLE public.analytics_interactions DROP CONSTRAINT IF EXISTS analytics_interactions_session_id_fkey;
ALTER TABLE public.conversation_summaries DROP CONSTRAINT IF EXISTS conversation_summaries_session_id_fkey;
ALTER TABLE public.attachments DROP CONSTRAINT IF EXISTS attachments_session_id_fkey;
ALTER TABLE public.feedback DROP CONSTRAINT IF EXISTS feedback_session_id_fkey;
ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_session_id_fkey;
ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_session_id_fkey;
ALTER TABLE public.refunds DROP CONSTRAINT IF EXISTS refunds_order_id_fkey;
ALTER TABLE public.kb_updates_from_feedback DROP CONSTRAINT IF EXISTS kb_updates_from_feedback_feedback_id_fkey;

ALTER TABLE public.sessions DROP CONSTRAINT IF EXISTS sessions_pkey, ADD CONSTRAINT sessions_pkey PRIMARY KEY (workspace, session_id);
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_pkey, ADD CONSTRAINT orders_pkey PRIMARY KEY (workspace, order_id);
ALTER TABLE public.attachments DROP CONSTRAINT IF EXISTS attachments_pkey, ADD CONSTRAINT attachments_pkey PRIMARY KEY (workspace, attachment_id);
ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_pkey, ADD CONSTRAINT tickets_pkey PRIMARY KEY (workspace, ticket_id);
ALTER TABLE public.auto_learning DROP CONSTRAINT IF EXISTS auto_learning_pkey, ADD CONSTRAINT auto_learning_pkey PRIMARY KEY (workspace, learning_id);
ALTER TABLE public.feedback DROP CONSTRAINT IF EXISTS feedback_feedback_id_key, ADD CONSTRAINT feedback_feedback_id_key UNIQUE (workspace, feedback_id);
ALTER TABLE public.refunds DROP CONSTRAINT IF EXISTS refunds_refund_id_key, ADD CONSTRAINT refunds_refund_id_key UNIQUE (workspace, refund_id);
ALTER TABLE public.conversation_summaries DROP CONSTRAINT IF EXISTS conversation_summaries_summary_key_key, ADD CONSTRAINT conversation_summaries_summary_key_key UNIQUE (workspace, summary_key);
ALTER TABLE public.kb_updates_from_feedback DROP CONSTRAINT IF EXISTS kb_updates_from_feedback_update_id_key, ADD CONSTRAINT kb_updates_from_feedback_update_id_key UNIQUE (workspace, update_id);
ALTER TABLE public.feedback_insights DROP CONSTRAINT IF EXISTS feedback_insights_insight_key_key, ADD CONSTRAINT feedback_insights_insight_key_key UNIQUE (workspace, insight_key);
ALTER TABLE public.agent_refinements DROP CONSTRAINT IF EXISTS agent_refinements_refinement_key_key, ADD CONSTRAINT agent_refinements_refinement_key_key UNIQUE (workspace, refinement_key);

ALTER TABLE public.analytics_interactions ADD CONSTRAINT analytics_interactions_session_id_fkey FOREIGN KEY (workspace, session_id) REFERENCES public.sessions ON DELETE CASCADE;
ALTER TABLE public.conversation_summaries ADD CONSTRAINT conversation_summaries_session_id_fkey FOREIGN KEY (workspace, session_id) REFERENCES public.sessions ON DELETE CASCADE;
ALTER TABLE public.attachments ADD CONSTRAINT attachments_session_id_fkey FOREIGN KEY (workspace, session_id) REFERENCES public.sessions ON DELETE CASCADE;
ALTER TABLE public.feedback ADD CONSTRAINT feedback_session_id_fkey FOREIGN KEY (workspace, session_id) REFERENCES public.sessions ON DELETE CASCADE;
ALTER TABLE public.messages ADD CONSTRAINT messages_session_id_fkey FOREIGN KEY (workspace, session_id) REFERENCES public.sessions ON DELETE CASCADE;
ALTER TABLE public.tickets ADD CONSTRAINT tickets_session_id_fkey FOREIGN KEY (workspace, session_id) REFERENCES public.sessions ON DELETE CASCADE;
ALTER TABLE public.refunds ADD CONSTRAINT refunds_order_id_fkey FOREIGN KEY (workspace, order_id) REFERENCES public.orders ON DELETE CASCADE;
ALTER TABLE public.kb_updates_from_feedback ADD CONSTRAINT kb_updates_from_feedback_feedback_id_fkey FOREIGN KEY (workspace, feedback_id) REFERENCES public.feedback (workspace, feedback_id) ON DELETE CASCADE;

-- Runs as the owner because service_role cannot see the template rows.
CREATE OR REPLACE FUNCTION public.open_workspace(ws uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    shift interval;
    shift_days integer;
BEGIN
    INSERT INTO workspaces (id) VALUES (ws::text) ON CONFLICT (id) DO NOTHING;
    IF NOT FOUND THEN
        UPDATE workspaces SET last_seen = now() WHERE id = ws::text;
        RETURN;
    END IF;

    -- Move the template's dates forward, so the demo looks as fresh as on the day it was seeded
    SELECT now() - created_at, current_date - created_at::date INTO STRICT shift, shift_days
        FROM workspaces WHERE id = 'seed';

    INSERT INTO sessions (workspace, session_id, user_id, customer_id, name, created_at, updated_at, message_count, is_active)
        SELECT ws, session_id, user_id, customer_id, name, created_at + shift, updated_at + shift, message_count, is_active
        FROM sessions WHERE workspace = 'seed';
    INSERT INTO orders (workspace, order_id, customer_id, status, total, items, notes, tracking_number, estimated_delivery, created_at, updated_at)
        SELECT ws, order_id, customer_id, status, total, items, notes, tracking_number, estimated_delivery + shift_days, created_at + shift, updated_at + shift
        FROM orders WHERE workspace = 'seed';
    INSERT INTO messages (workspace, user_id, session_id, role, content, metadata, "timestamp")
        SELECT ws, user_id, session_id, role, content, metadata, "timestamp" + shift
        FROM messages WHERE workspace = 'seed' ORDER BY id;
    INSERT INTO tickets (workspace, ticket_id, customer_id, user_id, session_id, issue, priority, status, created_at, updated_at)
        SELECT ws, ticket_id, customer_id, user_id, session_id, issue, priority, status, created_at + shift, updated_at + shift
        FROM tickets WHERE workspace = 'seed';
    INSERT INTO feedback (workspace, feedback_id, session_id, user_id, ticket_id, feedback_type, rating, comment, reason, category, agent_used, created_at, updated_at)
        SELECT ws, feedback_id, session_id, user_id, ticket_id, feedback_type, rating, comment, reason, category, agent_used, created_at + shift, updated_at + shift
        FROM feedback WHERE workspace = 'seed';
    INSERT INTO refunds (workspace, refund_id, order_id, customer_id, amount, reason, status, created_at, updated_at)
        SELECT ws, refund_id, order_id, customer_id, amount, reason, status, created_at + shift, updated_at + shift
        FROM refunds WHERE workspace = 'seed';

    -- Visitors get a random ID per browser, so old copies are never opened again
    DELETE FROM workspaces WHERE id NOT IN ('seed', 'legacy') AND (
        last_seen < now() - interval '14 days'
        OR id IN (SELECT id FROM workspaces WHERE id NOT IN ('seed', 'legacy') ORDER BY last_seen DESC OFFSET 2000)
    );
END $$;

REVOKE ALL ON FUNCTION public.open_workspace(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.open_workspace(uuid) TO service_role;
NOTIFY pgrst, 'reload schema';
