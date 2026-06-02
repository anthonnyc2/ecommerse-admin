CREATE TABLE bot_settings (
  phone_number TEXT PRIMARY KEY,
  is_paused BOOLEAN DEFAULT false,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enable Row Level Security
ALTER TABLE public.bot_settings ENABLE ROW LEVEL SECURITY;

-- Allow unrestricted access for the service role (used by the bot)
CREATE POLICY "Enable all access for service role only" 
    ON public.bot_settings 
    FOR ALL 
    USING (auth.jwt() ->> 'role' = 'service_role')
    WITH CHECK (auth.jwt() ->> 'role' = 'service_role');
