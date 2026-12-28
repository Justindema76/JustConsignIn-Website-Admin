// Reads replies to demo-request emails from the JustConsignIn mailbox, using the login saved in
// Settings › Email. Looks at sender and subject lines first and opens only emails that belong to a
// demo request. Never marks mail as read, moves it or deletes it.

import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { supabaseRest, supabaseUserRest } from './supabase.js';

const LOOK_BACK_DAYS = 90;
const CHECK_EVERY_MS = 120000;

const clean = (value, max = 8000) => String(value ?? '').trim().slice(0, max);
const lower = value => clean(value, 320).toLowerCase();

async function readJson(response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || `Database request failed (${response.status}).`);
  return data;
}

// Server key: demo_request_messages and the saved mail login.
export const rest = async (path, options = {}) => readJson(await supabaseRest(path, options));

// Owner's sign-in: demo_requests and demo_request_emails do not allow the server key.
export const ownerRest = token => async (path, options = {}) => readJson(await supabaseUserRest(token, path, options));

// Keep only the new reply, not the earlier email quoted under it.
export function replyOnly(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const onWrote = i => /^On\s/i.test(lines[i].trim()) && [1, 2, 3].some(n => /wrote:\s*$/i.test(lines.slice(i, i + n).join(' ').trim()));
  const cut = lines.findIndex((line, i) => onWrote(i) || /^-{2,}\s*Original Message/i.test(line.trim()) || /^From:\s.+/i.test(line.trim()) || /^>/.test(line));
  return (cut > 0 ? lines.slice(0, cut) : lines).join('\n').trim().slice(0, 8000);
}

// Which demo request an email belongs to: the email it answers, else the sender's newest
// request that was already there when the email arrived.
export function matchRequest({ from, inReplyTo, date }, requests, sentIds) {
  const answered = sentIds.get(clean(inReplyTo, 1000));
  if (answered) return answered;
  const when = new Date(date || Date.now()).getTime();
  return requests
    .filter(row => lower(row.email) === from && new Date(row.created_at).getTime() <= when)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0]?.id || null;
}

async function loadMailSettings() {
  const data = await rest('rpc/service_get_email_settings', { method: 'POST', body: JSON.stringify({ p_site_key: 'justconsignin' }) });
  const settings = Array.isArray(data) ? data[0] : data;
  if (!settings?.enabled) throw new Error('email is turned off in Settings › Email.');
  for (const key of ['smtp_host', 'smtp_username', 'smtp_password']) {
    if (!settings[key]) throw new Error('the mailbox login in Settings › Email is not complete.');
  }
  return settings;
}

let lastCheck = 0;

export async function checkDemoInbox({ token, force = false }) {
  if (!force && Date.now() - lastCheck < CHECK_EVERY_MS) return { skipped: true };
  lastCheck = Date.now();
  const asOwner = ownerRest(token);

  const [requests, sent] = await Promise.all([
    asOwner('demo_requests?select=id,email,created_at&order=created_at.desc&limit=1000', { method: 'GET' }),
    asOwner('demo_request_emails?select=demo_request_id,provider_message_id&provider_message_id=not.is.null&order=created_at.desc&limit=1000', { method: 'GET' }),
  ]);
  if (!requests.length) return { saved: 0 };
  const sentIds = new Map(sent.map(row => [row.provider_message_id, row.demo_request_id]));

  const settings = await loadMailSettings();
  const own = new Set([settings.smtp_from_email, settings.smtp_username].map(lower));
  const client = new ImapFlow({
    host: process.env.JCI_IMAP_HOST || settings.smtp_host, port: Number(process.env.JCI_IMAP_PORT || 993), secure: true,
    auth: { user: settings.smtp_username, pass: settings.smtp_password }, logger: false,
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 20000,
  });
  // Without a listener, a dropped mailbox connection crashes the whole request.
  client.on('error', error => console.error('[demo requests] inbox connection error', error?.message));

  let saved = 0;
  await client.connect();
  try {
    const lock = await client.getMailboxLock('INBOX', { readOnly: true });
    try {
      const matches = [];
      const since = new Date(Date.now() - LOOK_BACK_DAYS * 86400000);
      for await (const msg of client.fetch({ since }, { uid: true, envelope: true })) {
        const from = lower(msg.envelope?.from?.[0]?.address);
        const messageId = clean(msg.envelope?.messageId, 1000);
        if (!from || !messageId || own.has(from)) continue;
        const requestId = matchRequest({ from, inReplyTo: msg.envelope.inReplyTo, date: msg.envelope.date }, requests, sentIds);
        if (requestId) matches.push({ uid: msg.uid, from, messageId, requestId, date: msg.envelope.date });
      }

      const known = matches.length
        ? new Set((await rest('demo_request_messages?kind=eq.email_in&select=email_message_id&order=created_at.desc&limit=1000', { method: 'GET' })).map(row => row.email_message_id))
        : new Set();
      for (const match of matches.filter(item => !known.has(item.messageId))) {
        const message = await client.fetchOne(String(match.uid), { source: true }, { uid: true });
        if (!message?.source) continue;
        const mail = await simpleParser(message.source);
        const createdAt = new Date(match.date || Date.now()).toISOString();
        const [row] = await rest('demo_request_messages?on_conflict=email_message_id', {
          method: 'POST',
          headers: { Prefer: 'return=representation,resolution=ignore-duplicates' },
          body: JSON.stringify({
            demo_request_id: match.requestId, kind: 'email_in', created_at: createdAt,
            subject: clean(mail.subject, 300) || null, body: replyOnly(mail.text), from_email: match.from,
            attachments: (mail.attachments || []).map(file => file.filename).filter(Boolean).slice(0, 10),
            email_message_id: match.messageId,
          }),
        }) || [];
        if (!row) continue;
        saved += 1;
        await asOwner(`demo_requests?id=eq.${encodeURIComponent(match.requestId)}`, {
          method: 'PATCH', headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ replied_at: createdAt, reply_unseen: true }),
        });
      }
    } finally {
      lock.release();
    }
  } finally {
    await client.logout().catch(() => {});
  }
  return { saved };
}
