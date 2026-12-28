-- Demo Requests: private notes, email replies and follow-ups.
-- Additive only. Existing requests, admin_notes and demo_request_emails are not changed.

begin;

alter table public.demo_requests add column if not exists next_step text;
alter table public.demo_requests add column if not exists follow_up_due date;
alter table public.demo_requests add column if not exists replied_at timestamptz;
alter table public.demo_requests add column if not exists reply_unseen boolean not null default false;

-- Emails we send stay in demo_request_emails. This holds notes and the replies that come back.
create table if not exists public.demo_request_messages (
  id uuid primary key default gen_random_uuid(),
  demo_request_id uuid not null references public.demo_requests(id) on delete cascade,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('note','email_in')),
  subject text,
  body text not null default '',
  from_email text,
  attachments jsonb not null default '[]'::jsonb,  -- file names only
  email_message_id text unique                      -- stops the same reply being saved twice
);
create index if not exists demo_request_messages_request_idx
  on public.demo_request_messages (demo_request_id, created_at);

-- Only Website Admin's server reads and writes these, after checking it is the owner.
alter table public.demo_request_messages enable row level security;
revoke all on public.demo_request_messages from anon, authenticated;
grant select, insert, delete on public.demo_request_messages to service_role;

commit;

notify pgrst, 'reload schema';
