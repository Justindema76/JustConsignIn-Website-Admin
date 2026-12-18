// Brings Marius's dispatch@ mailbox into the Admin: every customer email he receives and every
// email he sends from dispatch@ is saved on that customer's job. A customer with no job yet gets
// one (marked "Came from: dispatch@ email"), so every lead he handles shows on Justin's screen.
// Read-only: never marks mail read, moves or deletes anything.
//   SUNWINGS_DISPATCH_IMAP_PASSWORD  – dispatch@ mailbox password (set in Vercel by Justin)
//   SUNWINGS_DISPATCH_IMAP_USER      – optional, defaults to dispatch@sunwingstransport.ca

import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { supabaseRest } from './supabase.js';
import { clean, loadMailSettings, replyOnly, saveMessage } from './sunwingsMail.js';

const SITE_KEY = 'sunwings';
const USER = () => process.env.SUNWINGS_DISPATCH_IMAP_USER || 'dispatch@sunwingstransport.ca';
export const dispatchConfigured = () => Boolean(process.env.SUNWINGS_DISPATCH_IMAP_PASSWORD);

// Where a lead came from, by who sent it.
const PLATFORMS = [
  [/homestars/i, 'HomeStars'], [/yelp/i, 'Yelp'], [/thumbtack/i, 'Thumbtack'], [/bark\.com/i, 'Bark'],
  [/kijiji/i, 'Kijiji'], [/facebookmail|facebook\.com/i, 'Facebook'], [/business\.google|google\.com/i, 'Google'],
  [/angi|homeadvisor/i, 'Angi'], [/houzz/i, 'Houzz'], [/trustedpros/i, 'TrustedPros'], [/instagram/i, 'Instagram'],
];
// Senders that are never customers (system mail, newsletters, banks…).
const NOT_A_CUSTOMER = /(no-?reply|do-?not-?reply|mailer-daemon|postmaster|notifications?@|newsletter|marketing@|billing@|support@hostpapa|@hostpapa|@interac|@payments\.interac|@stripe|@paypal|@github|@vercel|@supabase)/i;
// Our own addresses (Justin, Sunwings) are never leads. Extra addresses: SUNWINGS_DISPATCH_IGNORE (comma list).
const OUR_DOMAINS = /@(sunwingstransport\.ca|justindematteis\.com|justconsignin\.com)$/i;
const IGNORE = () => new Set(String(process.env.SUNWINGS_DISPATCH_IGNORE || '').split(',').map(v => v.trim().toLowerCase()).filter(Boolean));
const LEADISH = /(quote|move|moving|mover|deliver|pick ?up|furniture|snow|junk|removal|truck|van|price|estimate|booking|book|available|transport)/i;

async function rest(path, options = {}) {
  const response = await supabaseRest(path, options);
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || `Database request failed (${response.status}).`);
  return data;
}

function platformOf(from, subject) {
  const hit = PLATFORMS.find(([re]) => re.test(from) || re.test(subject || ''));
  return hit ? hit[1] : '';
}

async function quoteForEmail(email) {
  const rows = await rest(`sunwings_quote_requests?site_key=eq.${SITE_KEY}&email=ilike.${encodeURIComponent(email)}&order=created_at.desc&select=id,status,lead_source&limit=1`, { method: 'GET' });
  return rows?.[0] || null;
}

async function createQuote({ email, name, subject, body, date, source, replied }) {
  const [row] = await rest('sunwings_quote_requests', {
    method: 'POST', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      site_key: SITE_KEY, request_type: 'contact', name: clean(name, 120) || email.split('@')[0], phone: '', email,
      service: clean(subject, 160) || 'Email to dispatch@', message: clean(body, 3000),
      status: replied ? 'marius_working' : 'forwarded', forwarded_at: date, created_at: date, status_changed_at: date,
      lead_source: `dispatch@ email · ${source}`, last_activity: 'Found in dispatch@ email', last_activity_at: new Date().toISOString(),
    }),
  });
  return row?.id;
}

function openClient(host, pass) {
  const client = new ImapFlow({ host, port: Number(process.env.SUNWINGS_IMAP_PORT || 993), secure: true, auth: { user: USER(), pass }, logger: false, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 30000 });
  client.on('error', error => console.error('[sunwings] dispatch connection error', error?.message));
  return client;
}

// An email a customer sent to dispatch@ (read from dispatch@, or forwarded into quotes@).
// Saves it on the customer's job, or makes a job if it looks like a lead. Returns 'saved', 'job' or ''.
export async function importDispatchEmail(mail, own = new Set()) {
  const messageId = clean(mail.messageId, 500);
  const party = mail.from?.value?.[0];
  const email = clean(party?.address, 320).toLowerCase();
  if (!messageId || !email || own.has(email) || NOT_A_CUSTOMER.test(email) || OUR_DOMAINS.test(email) || IGNORE().has(email)) return '';
  const subject = clean(mail.subject, 300);
  const body = replyOnly(mail.text || '');
  const date = (mail.date || new Date()).toISOString();
  let quote = await quoteForEmail(email);
  let made = false;
  if (!quote) {
    if (!(LEADISH.test(`${subject} ${body.slice(0, 400)}`) || platformOf(email, subject))) return '';
    const id = await createQuote({ email, name: party?.name, subject, body, date, source: platformOf(email, subject) || 'Direct email', replied: false });
    if (!id) return '';
    quote = { id }; made = true;
  }
  const row = await saveMessage(quote.id, { kind: 'email_in', author: 'Customer', subject, body, from_email: email, to_email: USER(), email_message_id: messageId, created_at: date, meta: { via: 'dispatch', attachments: (mail.attachments || []).map(a => a.filename).filter(Boolean).slice(0, 10) } });
  if (!row) return '';
  await rest(`sunwings_quote_requests?site_key=eq.${SITE_KEY}&id=eq.${encodeURIComponent(quote.id)}&or=(last_message_at.is.null,last_message_at.lt.${encodeURIComponent(date)})`, { method: 'PATCH', body: JSON.stringify({ customer_replied_at: date, customer_reply_unseen: Date.now() - Date.parse(date) < 2 * 86400000, last_message_at: date, last_message_by: 'Customer', last_activity: 'Customer emailed dispatch@', last_activity_at: date }) });
  return made ? 'job' : 'saved';
}

// True when the email was sent to dispatch@ (the forwarder keeps the original To/Cc).
export function sentToDispatch(mail) {
  const to = [...(mail.to?.value || []), ...(mail.cc?.value || [])].map(v => clean(v.address).toLowerCase());
  const delivered = String(mail.headers?.get?.('delivered-to') || '').toLowerCase();
  return to.includes(USER()) || delivered.includes(USER());
}

let lastCheck = 0;

// Reads dispatch@ Inbox (customer emails) and Sent (what Marius sent). First run looks back 90 days, then 7.
export async function checkDispatch({ force = false } = {}) {
  if (!dispatchConfigured()) return { configured: false };
  if (!force && Date.now() - lastCheck < 300000) return { skipped: true };
  lastCheck = Date.now();
  const settings = await loadMailSettings();
  const own = new Set([USER(), settings.smtp_from_email, settings.smtp_username].map(v => clean(v).toLowerCase()));
  const imported = await rest(`sunwings_quote_messages?meta->>via=eq.dispatch&select=id&limit=1`, { method: 'GET' });
  const since = new Date(Date.now() - (imported?.length ? 7 : 90) * 86400000);

  const client = openClient(process.env.SUNWINGS_IMAP_HOST || settings.smtp_host, process.env.SUNWINGS_DISPATCH_IMAP_PASSWORD);
  try { await client.connect(); }
  catch (error) {
    // Say plainly why, instead of the mail server's "Command failed".
    // No working dispatch@ password: fall back to the forwarder (quotes@ copy), quietly.
    if (error?.authenticationFailed) { console.warn('[sunwings] dispatch@ login refused; using the forwarder only'); return { configured: false }; }
    throw new Error(clean(error?.responseText || error?.serverResponseCode || error?.message, 200) || 'could not reach the mailbox');
  }
  const folders = await client.list();
  const sent = folders.find(f => f.specialUse === '\\Sent') || folders.find(f => /(^|\.|\/)sent( (items|messages|mail))?$/i.test(f.path));
  const stats = { inbox: 0, sent: 0, saved: 0, newJobs: 0, skipped: [] };
  const mails = [];
  try {
    for (const [path, kind] of [['INBOX', 'in'], ...(sent ? [[sent.path, 'out']] : [])]) {
      const lock = await client.getMailboxLock(path);
      try {
        for await (const msg of client.fetch({ since }, { source: true }, { uid: false })) {
          stats[kind === 'in' ? 'inbox' : 'sent'] += 1;
          mails.push({ kind, mail: await simpleParser(msg.source) });
        }
      } finally { lock.release(); }
    }
  } finally {
    await client.logout().catch(() => {});
  }

  // Customers Marius has written to: they count as leads even with no "quote" words.
  const emailedByMarius = new Set(mails.filter(m => m.kind === 'out').flatMap(m => (m.mail.to?.value || []).map(v => clean(v.address).toLowerCase())));
  mails.sort((a, b) => (a.mail.date || 0) - (b.mail.date || 0));

  for (const { kind, mail } of mails) {
    const messageId = clean(mail.messageId, 500);
    if (!messageId) continue;
    const party = kind === 'in' ? mail.from?.value?.[0] : mail.to?.value?.[0];
    const email = clean(party?.address, 320).toLowerCase();
    if (!email || own.has(email) || NOT_A_CUSTOMER.test(email) || OUR_DOMAINS.test(email) || IGNORE().has(email)) continue;
    const subject = clean(mail.subject, 300);
    const body = kind === 'in' ? replyOnly(mail.text || '') : clean(mail.text || '', 8000);
    const date = (mail.date || new Date()).toISOString();

    let quote = await quoteForEmail(email);
    if (!quote) {
      const looksLikeLead = kind === 'out' || emailedByMarius.has(email) || LEADISH.test(`${subject} ${body.slice(0, 400)}`) || platformOf(email, subject);
      if (!looksLikeLead) { stats.skipped.push(`${email}: ${subject.slice(0, 60)}`); continue; }
      const source = platformOf(email, subject) || (kind === 'in' ? 'Direct email' : 'Marius emailed them first (phone, text or older email)');
      const id = await createQuote({ email, name: party?.name, subject, body, date, source, replied: emailedByMarius.has(email) });
      if (!id) continue;
      quote = { id };
      stats.newJobs += 1;
    }
    const row = await saveMessage(quote.id, kind === 'in'
      ? { kind: 'email_in', author: 'Customer', subject, body, from_email: email, to_email: USER(), email_message_id: messageId, created_at: date, meta: { via: 'dispatch', attachments: (mail.attachments || []).map(a => a.filename).filter(Boolean).slice(0, 10) } }
      : { kind: 'email_out', author: 'Marius', subject, body, from_email: USER(), to_email: email, email_message_id: messageId, created_at: date, meta: { via: 'dispatch', attachments: (mail.attachments || []).map(a => a.filename).filter(Boolean).slice(0, 10) } });
    if (!row) continue;
    stats.saved += 1;
    const patch = kind === 'in'
      ? { customer_replied_at: date, customer_reply_unseen: Date.now() - Date.parse(date) < 2 * 86400000, last_message_at: date, last_message_by: 'Customer', last_activity: 'Customer emailed dispatch@', last_activity_at: date }
      : { last_message_at: date, last_message_by: 'Marius', partner_updated_at: date, last_activity: 'Marius emailed the customer from dispatch@', last_activity_at: date };
    // Only move the job's "last message" forward, never back to an older email.
    await rest(`sunwings_quote_requests?site_key=eq.${SITE_KEY}&id=eq.${encodeURIComponent(quote.id)}&or=(last_message_at.is.null,last_message_at.lt.${encodeURIComponent(date)})`, { method: 'PATCH', body: JSON.stringify(patch) });
  }
  console.log('[sunwings] dispatch checked', JSON.stringify({ ...stats, skipped: stats.skipped.slice(0, 15), sentFolder: sent?.path || null }));
  return { configured: true, inbox: stats.inbox, sent: stats.sent, saved: stats.saved, newJobs: stats.newJobs, sentFolder: sent?.path || null };
}
