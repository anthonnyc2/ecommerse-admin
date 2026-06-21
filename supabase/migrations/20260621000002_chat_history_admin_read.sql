-- Allow authenticated admin users to read chat_history for analytics.
-- Write access remains restricted to service_role (the WhatsApp bot).
CREATE POLICY "Authenticated users can read chat_history"
    ON public.chat_history
    FOR SELECT
    TO authenticated
    USING (true);
