-- Shop Emails: replies from shops. Additive only; nothing existing is changed.
begin;

alter table public.shop_leads add column if not exists replied_at timestamptz;
alter table public.shop_leads add column if not exists reply_unseen boolean not null default false;

create table if not exists public.shop_lead_messages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.shop_leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('email_in','email_out','auto')), -- auto: bounces and out-of-office notes
  subject text,
  body text not null default '',
  from_email text,
  attachments jsonb not null default '[]'::jsonb, -- file names only
  email_message_id text not null unique           -- stops the same email being saved twice
);
create index if not exists shop_lead_messages_lead_idx on public.shop_lead_messages (lead_id, created_at);

-- Only Website Admin's server reads and writes these, after checking it is the owner.
alter table public.shop_lead_messages enable row level security;
revoke all on public.shop_lead_messages from anon, authenticated;
grant select, insert on public.shop_lead_messages to service_role;

commit;
notify pgrst, 'reload schema';
