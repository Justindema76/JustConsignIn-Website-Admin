// Sends ONE owner-approved email to ONE consignment shop. Separate from send-site-email on purpose,
// so changes here can never affect demo requests, quotes or Sunwings.
import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@^9';

const OWNER_EMAIL = 'justindema76@gmail.com';
const UNSUBSCRIBE_URL = 'https://admin.justindematteis.com/api/public/shop-email-unsubscribe';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;

function readKey(legacyName: string, modernName: string) {
  const legacy = Deno.env.get(legacyName);
  if (legacy) return legacy;
  try {
    const parsed = JSON.parse(Deno.env.get(modernName) || '{}');
    return parsed.default || Object.values(parsed)[0] || '';
  } catch { return ''; }
}
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(SUPABASE_URL, readKey('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEYS') as string, options);
const anon = createClient(SUPABASE_URL, readKey('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEYS') as string, options);

const clean = (value: unknown, max = 4000) => String(value ?? '').trim().slice(0, max);
const escapeHtml = (value: string) => value.replace(/[&<>'"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[ch] || ch));
const fail = (error: string, status = 400) => Response.json({ error }, { status });

async function isOwner(req: Request) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!token) return false;
  const { data, error } = await anon.auth.getUser(token);
  return !error && clean(data?.user?.email, 254).toLowerCase() === OWNER_EMAIL;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return fail('Method not allowed', 405);
  if (!await isOwner(req)) return fail('Not found', 404);
  const body = await req.json().catch(() => ({}));
  const leadId = clean(body.leadId, 80);
  if (!/^[0-9a-f-]{36}$/i.test(leadId)) return fail('Choose a shop.');

  const [{ data: prefs }, { data: lead }, { data: mail, error: mailError }] = await Promise.all([
    admin.from('shop_email_settings').select('*').eq('id', true).single(),
    admin.from('shop_leads').select('*').eq('id', leadId).maybeSingle(),
    admin.rpc('service_get_email_settings', { p_site_key: 'justconsignin' }),
  ]);
  const smtp = Array.isArray(mail) ? mail[0] : mail;
  if (!lead) return fail('Shop not found.', 404);
  if (!clean(prefs?.mailing_address)) return fail('Add your mailing address first. Canadian law requires it in these emails.');
  if (!lead.email || !lead.email_source_url) return fail('This shop needs an email address and the page where it is published.');
  if (!clean(lead.draft_subject) || !clean(lead.draft_body)) return fail('Write the email first.');
  // What was approved on screen must be exactly what is saved.
  if (body.subject !== lead.draft_subject || body.message !== lead.draft_body || body.email !== lead.email) return fail('This email changed since you opened it. Refresh and check it again.', 409);
  if (mailError || !smtp?.enabled || !smtp.smtp_password) return fail('Email is not set up in Settings.', 502);
  const { data: blocked } = await admin.from('shop_leads').select('id').ilike('email', lead.email.replace(/[\\%_]/g, '\\$&')).not('unsubscribed_at', 'is', null).limit(1);
  if (blocked?.length) return fail('This address has unsubscribed.');

  const { data: claimed, error: claimError } = await admin.rpc('claim_shop_email', { p_lead_id: leadId });
  if (claimError) return fail(claimError.message, 409);
  if (!claimed?.length) return fail('This email was already sent, or is not ready to send.', 409);

  const subject = clean(lead.draft_subject, 240).replace(/[\r\n]+/g, ' ');
  const text = clean(lead.draft_body, 12000);
  const link = `${UNSUBSCRIBE_URL}?token=${lead.unsubscribe_token}`;
  const footer = `JustConsignIn, ${clean(prefs.mailing_address, 300)}\nYou're getting this because your shop lists this address on its website.`;
  try {
    const info = await nodemailer.createTransport({
      host: smtp.smtp_host, port: Number(smtp.smtp_port), secure: Boolean(smtp.smtp_secure),
      auth: { user: smtp.smtp_username, pass: smtp.smtp_password },
    }).sendMail({
      from: { name: clean(prefs.sender_name, 120), address: smtp.smtp_from_email },
      to: lead.email, subject,
      text: `${text}\n\n--\n${footer}\nUnsubscribe: ${link}`,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#202223">${escapeHtml(text).replace(/\n/g, '<br>')}<p style="margin-top:28px;font-size:12px;color:#5c6470">${escapeHtml(footer).replace(/\n/g, '<br>')}<br><a href="${link}" style="color:#5c6470">Unsubscribe</a></p></div>`,
      headers: { 'List-Unsubscribe': `<${link}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    });
    const sentAt = new Date().toISOString();
    const { error: saveError } = await admin.from('shop_leads').update({ status: 'sent', sent_at: sentAt, updated_at: sentAt }).eq('id', leadId);
    // If this fails the shop stays on "sending", which can't be sent again.
    if (saveError) console.error('Sent but not marked sent', leadId, saveError.message);
    await admin.from('shop_lead_emails').insert({ lead_id: leadId, to_email: lead.email, subject, body_text: text, delivery_status: 'sent', provider_message_id: clean(info?.messageId, 1000) || null });
    return Response.json({ ok: true, sentAt });
  } catch (error) {
    const message = clean(error instanceof Error ? error.message : error, 1000) || 'Email delivery failed.';
    await admin.from('shop_leads').update({ status: 'draft', last_error: message }).eq('id', leadId);
    await admin.from('shop_lead_emails').insert({ lead_id: leadId, to_email: lead.email, subject, body_text: text, delivery_status: 'failed', delivery_error: message });
    return fail(message, 502);
  }
});
