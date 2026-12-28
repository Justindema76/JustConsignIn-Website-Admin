// Reads the JustConsignIn mailbox, using the login saved in Settings › Email: replies from the Inbox,
// and emails the owner sent from their own mail app from the Sent folder. Looks at names and subject
// lines first and opens only emails that belong to a demo request. Never marks mail as read, moves it or deletes it.

import { createHash } from 'node:crypto';
import { supabaseUserRest } from './supabase.js';
import { clean, lower, readJson, readMailbox, replyOnly, rest } from './jciMailbox.js';

export { replyOnly, rest };

const CHECK_EVERY_MS = 120000;

// Owner's sign-in: demo_requests and demo_request_emails do not allow the server key.
export const ownerRest = token => async (path, options = {}) => readJson(await supabaseUserRest(token, path, options));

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

// The same email always gets the same id, so two checks at once can't save it twice.
const idFor = messageId => {
  const hex = createHash('sha256').update(messageId).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
};

async function saveReply(item, asOwner) {
  const { mail, createdAt } = item;
  const [row] = await rest('demo_request_messages?on_conflict=email_message_id', {
    method: 'POST',
    headers: { Prefer: 'return=representation,resolution=ignore-duplicates' },
    body: JSON.stringify({
      demo_request_id: item.recordId, kind: 'email_in', created_at: createdAt,
      subject: clean(mail.subject, 300) || null, body: replyOnly(mail.text), from_email: item.party,
      attachments: (mail.attachments || []).map(file => file.filename).filter(Boolean).slice(0, 10),
      email_message_id: item.messageId,
    }),
  }) || [];
  if (!row) return false;
  await asOwner(`demo_requests?id=eq.${encodeURIComponent(item.recordId)}`, {
    method: 'PATCH', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ replied_at: createdAt, reply_unseen: true }),
  });
  return true;
}

async function saveSent(item, asOwner) {
  const { mail, createdAt, mailbox: from } = item;
  const [row] = await rest('demo_request_emails?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'return=representation,resolution=ignore-duplicates' },
    body: JSON.stringify({
      id: idFor(item.messageId), demo_request_id: item.recordId, created_at: createdAt, sent_at: createdAt,
      to_email: item.party, from_email: from, subject: clean(mail.subject, 240) || '(No subject)',
      body_text: replyOnly(mail.text) || '(No text in this email.)', delivery_status: 'sent', provider_message_id: item.messageId,
    }),
  }) || [];
  if (!row) return false;
  // Same as sending from the admin: a New request becomes Contacted.
  await asOwner(`demo_requests?id=eq.${encodeURIComponent(item.recordId)}&status=eq.new`, {
    method: 'PATCH', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ status: 'contacted', contacted_at: createdAt }),
  });
  return true;
}

let lastCheck = 0;

export async function checkDemoInbox({ token, force = false }) {
  if (!force && Date.now() - lastCheck < CHECK_EVERY_MS) return { skipped: true };
  lastCheck = Date.now();
  const asOwner = ownerRest(token);

  const [requests, sent, replies] = await Promise.all([
    asOwner('demo_requests?select=id,email,created_at&order=created_at.desc&limit=1000', { method: 'GET' }),
    asOwner('demo_request_emails?select=demo_request_id,provider_message_id&provider_message_id=not.is.null&order=created_at.desc&limit=1000', { method: 'GET' }),
    rest('demo_request_messages?kind=eq.email_in&select=demo_request_id,email_message_id&order=created_at.desc&limit=1000', { method: 'GET' }),
  ]);
  if (!requests.length) return { saved: 0, savedSent: 0 };
  const known = new Map([
    ...sent.map(row => [row.provider_message_id, row.demo_request_id]),
    ...replies.map(row => [row.email_message_id, row.demo_request_id]),
  ]);
  return readMailbox({
    known,
    match: (email, ids) => matchRequest(email, requests, ids),
    save: item => item.way === 'in' ? saveReply(item, asOwner) : saveSent(item, asOwner),
  });
}
