// Writes back to a shop that replied, from the same address the first email came from.
// Only shops that wrote to us: a first email still goes through the shop-emails function,
// with its daily limit, mailing address and unsubscribe link.

import nodemailer from 'nodemailer';
import MailComposer from 'nodemailer/lib/mail-composer/index.js';
import { clean, loadMailSettings, lower, rest, saveToSent } from './jciMailbox.js';

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const FIELDS = 'id,lead_id,created_at,kind,subject,body,from_email,attachments';
const stop = (message, status = 400) => Object.assign(new Error(message), { status });
const escapeHtml = value => value.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const get = path => rest(path, { method: 'GET' });

export function buildReply({ message, last, thread, from, to, messageId }) {
  const when = new Date(last.created_at).toLocaleString('en-CA', { timeZone: 'America/Toronto', dateStyle: 'medium', timeStyle: 'short' });
  const intro = `On ${when}, ${to} wrote:`;
  const subject = clean(last.subject, 230).replace(/[\r\n]+/g, ' ') || 'Your message';
  return {
    from, to, messageId,
    subject: /^re:/i.test(subject) ? subject : `Re: ${subject}`,
    inReplyTo: last.email_message_id,
    references: [...new Set([...thread, last.email_message_id])].join(' '),
    text: `${message}\n\n${intro}\n${last.body.split('\n').map(line => `> ${line}`).join('\n')}`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#202223">${escapeHtml(message).replace(/\n/g, '<br>')}<p style="margin-top:24px;color:#5c6470">${escapeHtml(intro)}</p><blockquote style="margin:0;padding-left:12px;border-left:3px solid #d7dce1;color:#5c6470">${escapeHtml(last.body).replace(/\n/g, '<br>')}</blockquote></div>`,
  };
}

export async function sendShopReply({ leadId, replyId, answers, message: typed }) {
  const message = clean(typed, 12000);
  if (!UUID.test(leadId || '') || !UUID.test(replyId || '')) throw stop('Choose a shop.');
  if (!message) throw stop('Write your reply first.');

  const [[lead], [last], first, [prefs], settings] = await Promise.all([
    get(`shop_leads?id=eq.${leadId}&select=id,email`),
    get(`shop_lead_messages?lead_id=eq.${leadId}&kind=eq.email_in&select=${FIELDS},email_message_id&order=created_at.desc&limit=1`),
    get(`shop_lead_emails?lead_id=eq.${leadId}&provider_message_id=not.is.null&select=provider_message_id&order=created_at.asc&limit=1`),
    get('shop_email_settings?id=eq.true&select=sender_name'),
    loadMailSettings().catch(error => { throw stop(`Can't send: ${error.message}`, 502); }),
  ]);
  if (!lead) throw stop('Shop not found.', 404);
  if (!last) throw stop('This shop has not written back yet.');
  if (answers !== last.id) throw stop('A newer reply came in. Read it, then send yours.', 409);
  const to = lower(last.from_email);
  const off = await get('shop_leads?unsubscribed_at=not.is.null&select=id,email&limit=1000');
  if (off.some(row => row.id === lead.id || [to, lower(lead.email)].includes(lower(row.email)))) throw stop('This shop unsubscribed, so it can’t be emailed.');

  // The page makes one replyId per reply. Saving it first means a double click or a retry can't send it twice.
  const address = lower(settings.smtp_from_email);
  const messageId = `<shop-reply-${replyId.toLowerCase()}@${address.split('@')[1]}>`;
  const mail = buildReply({ message, last, thread: first.map(row => row.provider_message_id), from: { name: clean(prefs?.sender_name, 120), address }, to, messageId });
  const [saved] = await rest(`shop_lead_messages?on_conflict=email_message_id&select=${FIELDS}`, {
    method: 'POST',
    headers: { Prefer: 'return=representation,resolution=ignore-duplicates' },
    body: JSON.stringify({ lead_id: lead.id, kind: 'email_out', subject: mail.subject, body: message, from_email: address, email_message_id: messageId }),
  });
  if (!saved) throw stop('This reply was already sent. Refresh to see it.', 409);

  const raw = await new MailComposer(mail).compile().build();
  try {
    await nodemailer.createTransport({
      host: settings.smtp_host, port: Number(settings.smtp_port), secure: Boolean(settings.smtp_secure),
      auth: { user: settings.smtp_username, pass: settings.smtp_password },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
    }).sendMail({ envelope: { from: address, to }, raw });
  } catch (error) {
    await rest(`shop_lead_messages?id=eq.${saved.id}`, { method: 'DELETE', headers: { Prefer: 'return=representation' } })
      .catch(err => console.error('[shop emails] unsent reply still saved', saved.id, err.message));
    throw stop(`Not sent: ${clean(error?.message, 300) || 'the mail server did not answer.'}`, 502);
  }
  // It has gone out. A missing Sent copy is not worth an error.
  const inSentFolder = await saveToSent(settings, raw).then(() => true, error => { console.error('[shop emails] no Sent copy', error?.message); return false; });
  return { message: saved, inSentFolder };
}
