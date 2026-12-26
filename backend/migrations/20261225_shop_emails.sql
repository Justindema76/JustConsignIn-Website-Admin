-- Shop Emails: consignment-shop outreach for JustConsignIn.
-- Shops, drafts and send history live here. Nothing sends without the owner approving that one email.

create table if not exists public.shop_email_settings (
  id boolean primary key default true check (id),
  sender_name text not null default 'Justin at JustConsignIn',
  mailing_address text not null default '',
  daily_limit integer not null default 5 check (daily_limit between 1 and 20),
  updated_at timestamptz not null default now()
);
insert into public.shop_email_settings (id) values (true) on conflict do nothing;

create table if not exists public.shop_leads (
  id uuid primary key default gen_random_uuid(),
  legacy_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null,
  website text not null default '',
  city text not null default '',
  email text,
  email_source_url text,
  email_checked_at date,
  on_shopify boolean not null default false,
  current_tool text,
  why text not null default '',
  score integer not null default 0,
  status text not null default 'new' check (status in ('new','draft','sending','sent','replied','demo','won','not_interested','unsubscribed')),
  draft_subject text,
  draft_body text,
  sent_at timestamptz,
  last_error text,
  admin_notes text,
  unsubscribe_token uuid not null default gen_random_uuid() unique,
  unsubscribed_at timestamptz
);

create table if not exists public.shop_lead_emails (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.shop_leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  to_email text not null,
  subject text not null,
  body_text text not null,
  delivery_status text not null check (delivery_status in ('sent','failed')),
  delivery_error text,
  provider_message_id text
);
create index if not exists shop_lead_emails_lead_idx on public.shop_lead_emails (lead_id, created_at desc);

alter table public.shop_email_settings enable row level security;
alter table public.shop_leads enable row level security;
alter table public.shop_lead_emails enable row level security;
revoke all on public.shop_email_settings, public.shop_leads, public.shop_lead_emails from anon, authenticated;
grant select on public.shop_email_settings, public.shop_leads, public.shop_lead_emails to authenticated;
grant update (mailing_address, daily_limit, sender_name, updated_at) on public.shop_email_settings to authenticated;
-- Send state (sent_at, unsubscribe) is only ever written by the shop-emails function.
grant update (email, email_source_url, email_checked_at, status, draft_subject, draft_body, admin_notes, updated_at) on public.shop_leads to authenticated;
grant all on public.shop_email_settings, public.shop_leads, public.shop_lead_emails to service_role;

drop policy if exists owner_shop_email_settings on public.shop_email_settings;
create policy owner_shop_email_settings on public.shop_email_settings for all to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'justindema76@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'justindema76@gmail.com');
drop policy if exists owner_shop_leads on public.shop_leads;
create policy owner_shop_leads on public.shop_leads for all to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'justindema76@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'justindema76@gmail.com');
drop policy if exists owner_shop_lead_emails on public.shop_lead_emails;
create policy owner_shop_lead_emails on public.shop_lead_emails for select to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'justindema76@gmail.com');

-- Claims one approved email so a double click or a second tab can never send it twice,
-- and holds the daily limit (Toronto day).
create or replace function public.claim_shop_email(p_lead_id uuid)
returns setof public.shop_leads language plpgsql security definer set search_path = '' as $$
declare v_limit integer; v_used integer;
begin
  select daily_limit into v_limit from public.shop_email_settings where id for update;
  select count(*) into v_used from public.shop_leads
   where status = 'sending' or (sent_at at time zone 'America/Toronto')::date = (now() at time zone 'America/Toronto')::date;
  if v_used >= v_limit then raise exception 'Daily limit of % emails reached.', v_limit; end if;
  return query update public.shop_leads set status = 'sending', last_error = null, updated_at = now()
   where id = p_lead_id and status = 'draft' and sent_at is null and unsubscribed_at is null returning *;
end $$;
revoke all on function public.claim_shop_email(uuid) from public, anon, authenticated;
grant execute on function public.claim_shop_email(uuid) to service_role;

-- Public unsubscribe. The random token is the only key, and it can only switch emails off.
-- Every record with the same address is switched off too.
create or replace function public.unsubscribe_shop_email(p_token uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_email text;
begin
  select lower(email) into v_email from public.shop_leads where unsubscribe_token = p_token;
  if not found then return false; end if;
  update public.shop_leads set status = 'unsubscribed', unsubscribed_at = coalesce(unsubscribed_at, now()), updated_at = now()
   where unsubscribe_token = p_token or lower(email) = v_email;
  return true;
end $$;
revoke all on function public.unsubscribe_shop_email(uuid) from public;
grant execute on function public.unsubscribe_shop_email(uuid) to anon, authenticated, service_role;

insert into public.shop_leads (legacy_key,name,website,city,email,email_source_url,email_checked_at,on_shopify,current_tool,why,score,status,draft_subject,draft_body) values
('s10','The Reloved Boutique','https://therelovedboutique.com/','Hamilton, ON',null,null,null,true,null,'The strongest local fit: a women’s consignment shop with scheduled intake, consignor accounts, store credit, requested payouts, and a newly live Shopify catalogue. Lead with eliminating its manual account checks and Tuesday payout requests.',70,'new',null,null),
('s12','Treasures and Trends','https://treasuresandtrends.ca/','Burlington, ON',null,null,null,false,null,'A local mixed-inventory consignment store. It is not currently on Shopify, so qualify its ecommerce plans before pitching the integrated tier.',30,'new',null,null),
('s13','Zoey''s Consignment','https://zoeys.ca/','Burlington, ON','info@zoeys.ca','https://zoeys.ca/pages/contact-us','2026-12-25',true,null,'A confirmed Shopify storefront and an especially strong integration prospect for higher-value furniture inventory.',90,'new',null,null),
('s14','Doorstep Consignment','https://doorstepconsignment.com/','Mitchell / St. Marys, ON','shop.info.dsc@gmail.com','https://doorstepconsignment.com/pages/consigner-portal','2026-12-25',true,null,'A confirmed Shopify consignment store that started as a Facebook group. Its online inventory and store-credit workflow make this a high-priority product-fit lead.',100,'draft','Consignor credit at Doorstep','Hi Doorstep team,

I saw on your consignor page that people can use their 40% as credit by choosing "pay at pickup" and emailing you the order number and the amount. That works, but it means someone has to look up each balance by hand.

I built JustConsignIn, a Shopify app that came out of a real consignment shop''s workflow. It ties each item to its consignor, so when something sells you can see what that person is owed and record it as store credit, e-transfer, cash or cheque.

Would a 15-minute walkthrough be useful? I can show you with a few items like yours, and there''s a free trial if you want to try it.

Thanks,
Justin DeMatteis
JustConsignIn
https://www.justconsignin.com/'),
('s15','CWK Consignment','https://cwkconsignment.ca/','Southwestern Ontario',null,null,null,true,null,'A very large catalogue spanning children, adults, housewares and local vendors. The volume and multi-location pickup workflow make it a high-value integration prospect.',70,'new',null,null),
('s16','The Dress Exchange','https://thedress-exchange.myshopify.com/','East Garafraxa, ON','TracyLCole@outlook.com',null,null,true,null,'An appointment-based bridal and formalwear consignment store selling unique, higher-value inventory online—well matched to item ownership and payout tracking.',70,'new',null,null),
('s17','KW Consignment Inc.','https://www.kwconsignment.com/','Waterloo, ON','info@kwconsignment.com','https://www.kwconsignment.com/pages/contact-us','2026-12-25',true,null,'An active multi-category consignment business covering luxury fashion, furniture, décor, collectibles and auctions. It is an excellent fit for linked consignor and inventory records.',90,'new',null,null),
('s18','Fashionably Yours','https://fashionablyyours.com/','Toronto, ON','sell@fashionablyyours.com','https://fashionablyyours.com/pages/contact-us','2026-12-25',true,'Has a consignor login','A mature luxury-consignment operation with online and physical sales, item-by-item inventory and consignor intake. Lead with workflow efficiency rather than basic ecommerce.',75,'new',null,null),
('s19','Closet Cravings Consignment','https://closetcravings.ca/','Tecumseh, ON','Closetcravingsinc@gmail.com','https://closetcravings.ca/pages/hours-1','2026-12-25',true,'ConsignTill','A verified Shopify consignment store with more than 1,200 products. Its public contact page confirms an existing ConsignTill account, making this a competitor-replacement lead rather than a greenfield prospect.',75,'new',null,null),
('s20','Designer Exchange Consignment','https://www.designerexchange.ca/','Toronto, ON',null,null,null,true,null,'An established luxury-consignment store with active online inventory and local pickup. Strong fit for accurate product ownership, sale status and payouts.',70,'new',null,null),
('s21','Of Things Past','https://www.ofthingspast.com/','Toronto, ON','sales@ofthingspast.com','https://www.ofthingspast.com/policies/contact-information','2026-12-25',true,'Has a consignor login','A large Shopify furniture and décor consignment showroom with online intake and a consignor login. Treat it as a replacement or integration lead and ask what currently powers the consignor account.',75,'new',null,null),
('s22','The Carson House','https://thecarsonhouse.ca/','Kingston, ON','sales@thecarsonhouse.ca','https://thecarsonhouse.ca/','2026-12-25',true,'ConsignorAccess','A major furniture and home-décor consignment store with live Shopify inventory and an external ConsignorAccess portal. This is a competitor-replacement lead, best approached around tighter Shopify synchronization.',75,'new',null,null),
('s23','Sacred Spaces Consignment','https://shopsacredspaces.ca/','Dryden, ON','sacredspaces999@outlook.com','https://shopsacredspaces.ca/pages/contact','2026-12-25',true,'Aravenda','A high-volume multi-category Shopify store whose public portal and FAQs confirm Aravenda. Keep it as a competitor-replacement prospect and focus on Shopify-native workflow simplicity.',75,'new',null,null),
('s24','Archives by BÉS','https://www.bes57.com/pages/contact','Fenelon Falls, ON','besfiftyseven@gmail.com','https://www.bes57.com/pages/contact','2026-12-25',true,null,'A Shopify fashion boutique building a curated consignment program with appointment intake and consignor accounts. It is a strong early-stage lead where JustConsignIn could prevent a separate manual workflow from taking hold.',100,'draft','Consignor accounts for Archives by BÉS','Hi BÉS team,

I came across Archives by BÉS and saw that you review pieces by appointment and set up each consignor''s account with them there.

I built JustConsignIn, a Shopify app that came out of a real consignment shop''s workflow. You add the consignor and their pieces at intake, publish the pieces to your Shopify store, and it keeps track of what each person is owed as things sell.

Would a 15-minute walkthrough be useful? There''s a free trial too, so you could try it with one appointment and see how it feels.

Thanks,
Justin DeMatteis
JustConsignIn
https://www.justconsignin.com/'),
('s25','1132 Consignment','https://1132consignment.com/','Toronto, ON','1132consignment@gmail.com','https://1132consignment.com/pages/contact','2026-12-25',true,null,'A Shopify luxury-consignment store with unique, high-value inventory, emailed price lists and monthly payouts by e-transfer or cheque. Its intake-to-payout workflow is a strong fit for linked consignor records.',100,'draft','Your payouts on the 1st','Hi 1132 team,

Your site says consignors are paid on the 1st of each month. I''m guessing the days before that involve a lot of matching sales to people.

I built JustConsignIn, a Shopify app that came out of a real consignment shop''s workflow. Each item stays linked to its consignor from intake to sale, so you can see who is owed what and record each payout in one place.

Would a 15-minute walkthrough be useful? If payout day already runs smoothly for you, I''d still like to hear how you do it.

Thanks,
Justin DeMatteis
JustConsignIn
https://www.justconsignin.com/'),
('s26','VSP Consignment','https://vspconsignment.com/','Toronto, ON','info@vspconsignment.com','https://vspconsignment.com/pages/contact','2026-12-25',true,null,'A large luxury-consignment operation with Shopify ecommerce and separate Toronto and Calgary consignor workflows. Its FAQ tells consignors to call, email or text for account balances, creating a clear automation opportunity.',90,'new',null,null),
('s27','The Comeback Consignment','https://www.thecomeback.ca/','Toronto, ON','info@thecomeback.ca','https://www.thecomeback.ca/pages/contact','2026-12-25',true,'ConsignorAccess','An established Shopify consignment store with online intake forms and an external ConsignorAccess portal. Treat it as a competitor-replacement lead and focus on native Shopify product, sale and payout synchronization.',75,'new',null,null),
('s28','Canopy Kids','https://canopykidsworld.com/','Toronto, ON','canopykidsworld@gmail.com','https://canopykidsworld.com/','2026-12-25',true,'Consignify','A busy Shopify secondhand store that publishes frequent product drops and pays consignors monthly. Its public dashboard runs on Consignify, so this is a competitor-replacement lead focused on tighter Shopify-native inventory and payout synchronization.',75,'new',null,null),
('s29','The Recollective','https://shoptherecollective.com/','Ottawa, ON','hello@shoptherecollective.com','https://shoptherecollective.com/pages/contact','2026-12-25',true,'ConsignCloud','An active Shopify consignment boutique with ConsignCloud account access. Its public process still requires a separate payout-request form and allows up to 30 days for e-transfer processing, creating a concrete Shopify-native automation pitch.',85,'draft','Payout requests at The Recollective','Hi Recollective team,

I noticed your consignors choose between a 30% payout and 40% store credit at drop-off, then ask for their payout through your site. That''s two rates and a request to keep straight for every person.

I built JustConsignIn, a Shopify app that came out of a real consignment shop''s workflow. It links each item to its consignor, shows what they''re owed once it sells, and records whether you paid by e-transfer, cash, cheque or store credit.

Would you be open to a 15-minute walkthrough? I''d like to see how your two-rate setup would fit, and I''ll tell you honestly if it doesn''t.

Thanks,
Justin DeMatteis
JustConsignIn
https://www.justconsignin.com/'),
('s30','Heritage Consignment Club','https://heritageconsignmentclub.com/','Toronto, ON','info@heritageconsignment.club','https://heritageconsignmentclub.com/pages/our-location','2026-12-25',true,null,'A Shopify luxury-consignment store with unique high-value inventory and both consignment and buyout terms. It is a strong fit for precise product ownership, commission and payout records.',100,'draft','Payout or store credit at Heritage','Hi Heritage team,

Your site says consignors can be paid or shop with store credit once a piece sells. With one-of-a-kind luxury items, I imagine it matters a lot that every piece, owner and payout matches up.

I built JustConsignIn, a Shopify app that came out of a real consignment shop''s workflow. Each piece stays linked to its consignor through the sale, and the payout is recorded as store credit, e-transfer, cash or cheque.

Would you be open to a 15-minute walkthrough? I''d be glad to show you with a couple of pieces like the ones you carry.

Thanks,
Justin DeMatteis
JustConsignIn
https://www.justconsignin.com/'),
('s4','Time after Time Furniture Consignment','https://www.facebook.com/profile.php?id=100080876462699','Guelph, ON',null,null,null,false,null,'Furniture consignment creates a distinct pitch around accuracy and accountability for fewer, higher-value items.',30,'new',null,null),
('s6','Sharafli Upscale Consignment Boutique','https://www.facebook.com/Sharafli.Upscale.Consignment.Boutique','Windsor, ON',null,null,null,false,null,'An upscale Windsor consignment lead. Use Facebook or phone because no current standalone website was found.',30,'new',null,null)
on conflict (legacy_key) do nothing;
