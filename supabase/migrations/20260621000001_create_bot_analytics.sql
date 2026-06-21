-- ==============================================================================
-- BOT ANALYTICS: Event tracking for the WhatsApp AI agent
-- ==============================================================================
-- Events written by rb-ai-agent/main.py at key moments in the conversation.
-- The admin panel reads this table to show bot performance stats.
--
-- event_type values:
--   'checkout_started'     – first time checkout_started=True appears in a session
--   'human_requested'      – request_human_assistance tool called
--   'product_queried'      – check_inventory tool called; metadata: {product_name}
--   'recommendation_shown' – get_recommendations tool called; metadata: {category, size}
--   'ad_interaction'       – incoming message had ad_metadata; metadata: {ad_title, source_type}
--
-- Note: 'checkout_completed' is intentionally absent — sale completion is done
-- by a human in admin-rb, not by the bot.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.bot_events (
    id          UUID        NOT NULL DEFAULT gen_random_uuid(),
    session_id  TEXT        NOT NULL,
    remote_jid  TEXT        NOT NULL,
    event_type  TEXT        NOT NULL CHECK (event_type IN (
                                'checkout_started',
                                'human_requested',
                                'product_queried',
                                'recommendation_shown',
                                'ad_interaction'
                            )),
    metadata    JSONB       NOT NULL DEFAULT '{}',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT bot_events_pkey PRIMARY KEY (id)
);

-- Index: date-range filtering (primary admin query pattern)
CREATE INDEX IF NOT EXISTS idx_bot_events_created_at
    ON public.bot_events(created_at DESC);

-- Index: filter by event type + date (stats breakdowns)
CREATE INDEX IF NOT EXISTS idx_bot_events_type_created
    ON public.bot_events(event_type, created_at DESC);

-- Index: deduplication check — has checkout_started been fired for this session?
CREATE INDEX IF NOT EXISTS idx_bot_events_session_type
    ON public.bot_events(session_id, event_type);

-- Index: ad-driven session counting
CREATE INDEX IF NOT EXISTS idx_bot_events_session_id
    ON public.bot_events(session_id);

-- GIN index: fast JSONB queries (top queried products by metadata->>'product_name')
CREATE INDEX IF NOT EXISTS idx_bot_events_metadata
    ON public.bot_events USING gin(metadata);

-- RLS
ALTER TABLE public.bot_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and service_role full access to bot_events"
    ON public.bot_events
    FOR ALL
    TO authenticated, service_role
    USING (true)
    WITH CHECK (true);

-- GRANTS (matches pattern from 20260613000000_fix_financial_and_bot_grants.sql)
GRANT ALL ON TABLE public.bot_events TO postgres, service_role, authenticated;

GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT ALL ON TABLES TO postgres, service_role, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT ALL ON SEQUENCES TO postgres, service_role, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT ON TABLES TO anon;
