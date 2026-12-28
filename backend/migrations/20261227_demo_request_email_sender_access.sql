-- The email sender (send-site-email, server key) could not read demo requests or log sent emails,
-- so new-request alerts never went out and sent emails were missing from the conversation.
-- Gives it only what it uses. Nothing changes for visitors or signed-in users.
grant select on public.demo_requests to service_role;
grant update (email_notification_attempted_at, email_notification_error, email_notified_at) on public.demo_requests to service_role;
grant select, insert on public.demo_request_emails to service_role;
