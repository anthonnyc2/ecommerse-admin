-- Enable RLS for inventory table to fix "Policy Exists RLS Disabled" warning
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
