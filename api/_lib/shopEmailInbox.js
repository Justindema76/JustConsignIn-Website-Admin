// Replies to Shop Emails, plus what the owner sent back from their own mail app.

import { clean, lower, readMailbox, replyOnly, rest } from './jciMailbox.js';

const CHECK_EVERY_MS = 120000;
const MAILER = /^(mailer-daemon|postmaster)@/i;

// The email it answers, else the shop with that address we emailed most recently before it arrived.
export function matchShop({ from, inReplyTo, date }, shops, known) {
  const answered = known.get(clean(inReplyTo, 1000));
  if (answered) return answered;
  const when = new Date(date || Date.now()).getTime();
  return shops
    .filter(shop => lower(shop.email) === from && new Date(shop.sent_at).getTime() <= when)
    .sort((a, b) => new Date(b.sent_at) - new Date(a.sent_at))[0]?.id || null;
}

async function saveMessage({ way, party, recordId, messageId, mail, createdAt, mailbox }) {
  // Bounces and out-of-office notes are shown, but never count as the shop replying.
  const auto = String(mail.headers?.get?.('auto-submitted') || 'no').toLowerCase();
  const kind = way === 'out' ? 'email_out' : MAILER.test(party) || !auto.startsWith('no') ? 'auto' : 'email_in';
  const [row] = await rest('shop_lead_messages?on_conflict=email_message_id', {
    method: 'POST',
    headers: { Prefer: 'return=representation,resolution=ignore-duplicates' },
    body: JSON.stringify({
      lead_id: recordId, kind, created_at: createdAt, subject: clean(mail.subject, 300) || null,
      body: replyOnly(mail.text) || '(No text in this email.)', from_email: way === 'out' ? mailbox : party,
      attachments: (mail.attachments || []).map(file => file.filename).filter(Boolean).slice(0, 10),
      email_message_id: messageId,
    }),
  }) || [];
  if (!row) return false;
  if (way === 'in') {
    // updated_at stays as it is, so notes being typed on the page are not reset.
    const patch = (query, values) => rest(`shop_leads?id=eq.${encodeURIComponent(recordId)}${query}`, {
      method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(values),
    });
    await patch('', { reply_unseen: true, ...(kind === 'email_in' ? { replied_at: createdAt } : {}) });
    if (kind === 'email_in') await patch('&status=eq.sent', { status: 'replied' });
  }
  return true;
}

let lastCheck = 0;

export async function checkShopInbox({ force = false } = {}) {
  if (!force && Date.now() - lastCheck < CHECK_EVERY_MS) return { skipped: true };
  lastCheck = Date.now();
  const [shops, sent, messages] = await Promise.all([
    rest('shop_leads?sent_at=not.is.null&select=id,email,sent_at&limit=1000', { method: 'GET' }),
    rest('shop_lead_emails?provider_message_id=not.is.null&select=lead_id,provider_message_id&order=created_at.desc&limit=1000', { method: 'GET' }),
    rest('shop_lead_messages?select=lead_id,email_message_id&order=created_at.desc&limit=1000', { method: 'GET' }),
  ]);
  if (!shops.length) return { saved: 0, savedSent: 0 };
  return readMailbox({
    known: new Map([...sent.map(row => [row.provider_message_id, row.lead_id]), ...messages.map(row => [row.email_message_id, row.lead_id])]),
    match: (email, known) => matchShop(email, shops, known),
    save: saveMessage,
  });
}
