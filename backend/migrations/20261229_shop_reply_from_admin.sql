-- Replying to a shop from the admin: the reply is saved before it is sent, and removed if sending fails.
grant delete on public.shop_lead_messages to service_role;
