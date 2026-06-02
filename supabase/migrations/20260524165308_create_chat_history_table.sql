-- Create the chat_history table to store WhatsApp conversations
CREATE TABLE IF NOT EXISTS public.chat_history (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    remote_jid text NOT NULL,
    role text NOT NULL CHECK (role IN ('user', 'model')),
    message text NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT chat_history_pkey PRIMARY KEY (id)
);

-- Index for fast lookup by phone number (remote_jid) and sorting by time
CREATE INDEX IF NOT EXISTS idx_chat_history_remote_jid_created_at 
ON public.chat_history(remote_jid, created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.chat_history ENABLE ROW LEVEL SECURITY;

-- Allow unrestricted access for the service role (used by the bot)
CREATE POLICY "Enable all access for service role only" 
    ON public.chat_history 
    FOR ALL 
    USING (auth.jwt() ->> 'role' = 'service_role')
    WITH CHECK (auth.jwt() ->> 'role' = 'service_role');
