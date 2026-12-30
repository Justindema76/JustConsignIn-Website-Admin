import { requireWebsiteOwner } from '../_lib/websiteAdmin.js';
import { supabaseAnon, supabaseUrl, supabaseUserRest } from '../_lib/supabase.js';

const LEAD_SELECT = 'id,legacy_key,name,website,city,email,email_source_url,email_checked_at,on_shopify,current_tool,why,area,offer,sells,phone,address,facebook_url,contact_url,follow_up_on,score,status,draft_subject,draft_body,sent_at,last_error,admin_notes,unsubscribed_at,updated_at,replied_at,reply_unseen';
const EDITABLE_STATUSES = new Set(['new', 'draft', 'sent', 'replied', 'demo', 'won', 'not_interested']);
const clean = (value, max = 4000) => String(value ?? '').trim().slice(0, max);
const validUuid = value => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);

async function rows(response) {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload?.message || 'Database request failed');
  return payload;
}

export default async function handler(req, res) {
  const owner = await requireWebsiteOwner(req, res);
  if (!owner) return;
  const token = owner.accessToken;
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const patch = (path, values) => supabaseUserRest(token, path, {
    method: 'PATCH', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ ...values, updated_at: new Date().toISOString() }),
  }).then(rows);

  try {
    if (req.method === 'GET') {
      const [leads, settings] = await Promise.all([
        supabaseUserRest(token, `shop_leads?select=${LEAD_SELECT}&order=score.desc,name.asc&limit=1000`, { method: 'GET' }).then(rows),
        supabaseUserRest(token, 'shop_email_settings?select=sender_name,mailing_address,daily_limit', { method: 'GET' }).then(rows),
      ]);
      return res.status(200).json({ leads, settings: settings[0] || {} });
    }

    if (req.method === 'PATCH' && body.settings) {
      const mailing_address = clean(body.settings.mailing_address, 300);
      if (!mailing_address) return res.status(400).json({ error: 'Enter your mailing address.' });
      const saved = await patch('shop_email_settings?id=eq.true&select=sender_name,mailing_address,daily_limit', { mailing_address });
      return res.status(200).json({ settings: saved[0] });
    }

    const id = clean(body.id, 80);
    if (!validUuid(id)) return res.status(400).json({ error: 'Choose a shop.' });

    if (req.method === 'PATCH') {
      const values = {};
      if ('draft_subject' in body) values.draft_subject = clean(body.draft_subject, 240);
      if ('draft_body' in body) values.draft_body = clean(body.draft_body, 12000);
      if ('admin_notes' in body) values.admin_notes = clean(body.admin_notes, 8000);
      if ('email' in body) values.email = clean(body.email, 320) || null;
      if ('email_source_url' in body) values.email_source_url = clean(body.email_source_url, 1000) || null;
      if ('offer' in body) {
        if (!['redesign', 'new_site', 'app'].includes(body.offer)) return res.status(400).json({ error: 'Choose what to offer.' });
        values.offer = body.offer;
      }
      if ('follow_up_on' in body) {
        values.follow_up_on = clean(body.follow_up_on, 10) || null;
        if (values.follow_up_on && !/^\d{4}-\d{2}-\d{2}$/.test(values.follow_up_on)) return res.status(400).json({ error: 'Enter a valid follow-up date.' });
      }
      if ('status' in body) {
        if (!EDITABLE_STATUSES.has(body.status)) return res.status(400).json({ error: 'Invalid status.' });
        values.status = body.status;
      }
      if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return res.status(400).json({ error: 'Enter a valid email address.' });
      if (!Object.keys(values).length) return res.status(400).json({ error: 'Nothing to save.' });
      // An unsubscribed shop, or one mid-send, can't be edited back into the queue.
      const saved = await patch(`shop_leads?id=eq.${id}&unsubscribed_at=is.null&status=neq.sending&select=${LEAD_SELECT}`, values);
      if (!saved[0]) return res.status(409).json({ error: 'This shop has unsubscribed or is being sent right now.' });
      return res.status(200).json({ lead: saved[0] });
    }

    if (req.method === 'POST') {
      const response = await fetch(`${supabaseUrl()}/functions/v1/shop-emails`, {
        method: 'POST',
        headers: { apikey: supabaseAnon(), Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId: id, email: body.email, subject: body.subject, message: body.message }),
      });
      const payload = await response.json().catch(() => ({}));
      return res.status(response.ok ? 200 : response.status).json(response.ok ? payload : { error: payload.error || 'Unable to send email.' });
    }
  } catch (error) {
    console.error('Shop emails failed', error);
    return res.status(500).json({ error: 'Something went wrong with Shop Emails. Try again.' });
  }
  res.setHeader('Allow', 'GET, PATCH, POST');
  return res.status(405).json({ error: 'Method not allowed.' });
}
