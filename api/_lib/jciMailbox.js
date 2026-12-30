// Reads the JustConsignIn mailbox for Demo Requests and Shop Emails, using the login saved in
// Settings › Email. Looks at names and subject lines first and opens only emails that match a record.
// Never marks mail as read, moves it or deletes it. The only thing it adds is a copy of a reply
// sent from the admin, in the Sent folder (saveToSent).

import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { supabaseRest } from './supabase.js';

const LOOK_BACK_DAYS = 90;

export const clean = (value, max = 8000) => String(value ?? '').trim().slice(0, max);
export const lower = value => clean(value, 320).toLowerCase();

export async function readJson(response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || `Database request failed (${response.status}).`);
  return data;
}

// Server key.
export const rest = async (path, options = {}) => readJson(await supabaseRest(path, options));

// Keep only the new reply, not the earlier email quoted under it.
export function replyOnly(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const onWrote = i => /^On\s/i.test(lines[i].trim()) && [1, 2, 3].some(n => /wrote:\s*$/i.test(lines.slice(i, i + n).join(' ').trim()));
  // Finnish mail apps write "ma 28.12.2026 klo 10.00 Justin kirjoitti:".
  const onWroteFi = i => /\d.*\sklo\s/i.test(lines[i]) && [1, 2, 3].some(n => /kirjoitti:\s*$/i.test(lines.slice(i, i + n).join(' ').trim()));
  const cut = lines.findIndex((line, i) => onWrote(i) || onWroteFi(i) || /^-{2,}\s*Original Message/i.test(line.trim()) || /^From:\s.+/i.test(line.trim()) || /^>/.test(line));
  return (cut > 0 ? lines.slice(0, cut) : lines).join('\n').trim().slice(0, 8000);
}

export async function loadMailSettings() {
  const data = await rest('rpc/service_get_email_settings', { method: 'POST', body: JSON.stringify({ p_site_key: 'justconsignin' }) });
  const settings = Array.isArray(data) ? data[0] : data;
  if (!settings?.enabled) throw new Error('email is turned off in Settings › Email.');
  for (const key of ['smtp_host', 'smtp_username', 'smtp_password']) {
    if (!settings[key]) throw new Error('the mailbox login in Settings › Email is not complete.');
  }
  return settings;
}

function mailboxClient(settings) {
  const client = new ImapFlow({
    host: process.env.JCI_IMAP_HOST || settings.smtp_host, port: Number(process.env.JCI_IMAP_PORT || 993), secure: true,
    auth: { user: settings.smtp_username, pass: settings.smtp_password }, logger: false,
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 20000,
  });
  // Without a listener, a dropped mailbox connection crashes the whole request.
  client.on('error', error => console.error('[jci mailbox] connection error', error?.message));
  return client;
}

const findSentFolder = list => list.find(f => f.specialUse === '\\Sent') || list.find(f => /(^|\.|\/)sent( (items|messages|mail))?$/i.test(f.path));

// Puts a copy of an email sent from the admin in the Sent folder, so the mail app shows it too.
export async function saveToSent(settings, raw) {
  const client = mailboxClient(settings);
  await client.connect();
  try {
    const folder = findSentFolder(await client.list());
    if (!folder) throw new Error('No Sent folder found.');
    await client.append(folder.path, raw, ['\\Seen']);
  } finally {
    await client.logout().catch(() => {});
  }
}

// known: message id -> record id, for emails already saved.
// match(email, known) gives the record an email belongs to. save(item) stores it and returns true if it was new.
export async function readMailbox({ known, match, save }) {
  const saved = new Set(known.keys());
  const settings = await loadMailSettings();
  const own = new Set([settings.smtp_from_email, settings.smtp_username].map(lower));
  const client = mailboxClient(settings);

  const count = { in: 0, out: 0 };
  await client.connect();
  try {
    const list = await client.list();
    const sentFolder = findSentFolder(list);
    const folders = [['INBOX', 'in'], ...(sentFolder ? [[sentFolder.path, 'out']] : [])];
    const since = new Date(Date.now() - LOOK_BACK_DAYS * 86400000);

    const found = [];
    for (const [path, way] of folders) {
      const lock = await client.getMailboxLock(path, { readOnly: true });
      try {
        for await (const msg of client.fetch({ since }, { uid: true, envelope: true })) found.push({ way, uid: msg.uid, envelope: msg.envelope || {} });
      } finally {
        lock.release();
      }
    }

    // Oldest first, so an answer can be matched to the email before it.
    const at = item => new Date(item.envelope.date || 0).getTime();
    const matches = [];
    for (const { way, uid, envelope } of found.sort((a, b) => at(a) - at(b))) {
      const messageId = clean(envelope.messageId, 1000);
      if (!messageId || saved.has(messageId)) continue;
      const people = (way === 'in' ? [envelope.from?.[0]] : [...(envelope.to || []), ...(envelope.cc || [])])
        .map(person => lower(person?.address)).filter(address => address && !own.has(address));
      for (const party of people) {
        const recordId = match({ from: party, inReplyTo: envelope.inReplyTo, date: envelope.date }, known);
        if (!recordId) continue;
        known.set(messageId, recordId);
        matches.push({ way, uid, party, messageId, recordId, date: envelope.date });
        break;
      }
    }

    for (const [path, way] of folders) {
      const mine = matches.filter(item => item.way === way);
      if (!mine.length) continue;
      const lock = await client.getMailboxLock(path, { readOnly: true });
      try {
        for (const item of mine) {
          const message = await client.fetchOne(String(item.uid), { source: true }, { uid: true });
          if (!message?.source) continue;
          const mail = await simpleParser(message.source);
          const createdAt = new Date(item.date || Date.now()).toISOString();
          if (await save({ ...item, mail, createdAt, mailbox: lower(settings.smtp_username) })) count[way] += 1;
        }
      } finally {
        lock.release();
      }
    }
    return { saved: count.in, savedSent: count.out, sentFolder: Boolean(sentFolder) };
  } finally {
    await client.logout().catch(() => {});
  }
}
