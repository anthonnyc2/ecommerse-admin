-- Migration: Allow 'human' role in chat_history (MVP-1 of soft-pause spec)
-- Date: 2026-06-30
-- Purpose: When the bot is paused and a human takes over via WhatsApp,
--          capture the human's outbound text and the customer's replies
--          during the pause window. The new 'human' role differentiates
--          admin-sent messages from customer and model messages.
--
-- Mirror of rb-ai-agent/migrations/002_add_human_role.sql.

ALTER TABLE chat_history DROP CONSTRAINT IF EXISTS chat_history_role_check;

ALTER TABLE chat_history ADD CONSTRAINT chat_history_role_check
    CHECK (role IN ('user', 'model', 'human'));
