-- Migration: Add session management and shopping context tracking
-- Date: 2026-05-28
-- Purpose:
--   1. Track active conversation sessions so the bot starts fresh after pause/resume.
--   2. Store the AI agent's shopping context (cart, customer info, checkout state)
--      per message so it can resume mid-conversation without losing state.

-- ============================================================
-- Step 1: Add session tracking columns to bot_settings
-- ============================================================
-- current_session_id: UUID-format string identifying the active conversation session.
-- paused_at: When the bot was paused. NULL means the bot is currently active.
ALTER TABLE bot_settings ADD COLUMN IF NOT EXISTS current_session_id TEXT;
ALTER TABLE bot_settings ADD COLUMN IF NOT EXISTS paused_at TIMESTAMPTZ;

-- ============================================================
-- Step 2: Add session grouping and context columns to chat_history
-- ============================================================
-- session_id: Groups messages by conversation session for replay and context retrieval.
-- context: JSONB storing the active shopping context maintained by the AI agent.
--   Structure:
--   {
--     "confirmed_products": [{"name": "...", "size": "...", "price": 150, "qty": 1}],
--     "customer_name": "...",
--     "location": "...",
--     "address": "...",
--     "payment_method": "...",
--     "bank_selected": "...",
--     "checkout_started": false
--   }
ALTER TABLE chat_history ADD COLUMN IF NOT EXISTS session_id TEXT;
ALTER TABLE chat_history ADD COLUMN IF NOT EXISTS context JSONB;

-- ============================================================
-- Step 3: Backfill existing rows with defaults so old queries don't break
-- ============================================================
-- Use a sentinel UUID for pre-session messages so they're queryable.
UPDATE chat_history SET session_id = '00000000-0000-0000-0000-000000000000' WHERE session_id IS NULL;
-- Set empty JSON object for pre-context messages.
UPDATE chat_history SET context = '{}'::jsonb WHERE context IS NULL;

-- ============================================================
-- Step 4: Indexes for performance
-- ============================================================
-- Composite index for fetching a user's messages within a specific session,
-- ordered chronologically (the most common query pattern for the bot).
CREATE INDEX IF NOT EXISTS idx_chat_history_session ON chat_history(remote_jid, session_id, created_at);

-- Partial index: only rows that actually carry context data.
-- Used when the bot needs to find the latest shopping context for a user.
CREATE INDEX IF NOT EXISTS idx_chat_history_context ON chat_history(remote_jid) WHERE context IS NOT NULL;
