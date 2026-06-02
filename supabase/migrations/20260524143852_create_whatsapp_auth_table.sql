-- Create the whatsapp_auth table to store Baileys session data
CREATE TABLE IF NOT EXISTS public.whatsapp_auth (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL
);

-- Enable Row Level Security
ALTER TABLE public.whatsapp_auth ENABLE ROW LEVEL SECURITY;

-- Allow unrestricted access for the service role (used by the bot)
-- but restrict public access.
CREATE POLICY "Enable all access for service role only" 
  ON public.whatsapp_auth 
  FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role')
  WITH CHECK (auth.jwt() ->> 'role' = 'service_role');
