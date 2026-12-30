import { requireWebsiteOwner } from '../_lib/websiteAdmin.js';
import { rest } from '../_lib/jciMailbox.js';
import { checkShopInbox } from '../_lib/shopEmailInbox.js';
import { sendShopReply } from '../_lib/shopEmailReply.js';

// GET              looks for new replies (used when Shop Emails opens)
// GET ?leadId=...  the replies for one shop, and marks them as seen
//     &check=now   looks in the mailbox first
// POST { leadId, replyId, answers, message }  writes back to a shop that replied

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

async function look(force) {
  try {
    return await checkShopInbox({ force });
  } catch (error) {
    console.error('[shop emails] inbox check failed', error);
    return { error: error?.message || 'the mailbox did not answer.' };
  }
}

export default async function handler(req, res) {
  const owner = await requireWebsiteOwner(req, res);
  if (!owner) return;
  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      return res.status(200).json(await sendShopReply(body));
    } catch (error) {
      if (!error.status) console.error('[shop emails] reply failed', error);
      return res.status(error.status || 500).json({ error: error.status ? error.message : 'Something went wrong. Check your Sent folder before you try again.' });
    }
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  try {
    const leadId = String(req.query?.leadId || '');
    if (!leadId) return res.status(200).json({ inbox: await look(false) });
    if (!UUID.test(leadId)) return res.status(400).json({ error: 'Choose a shop.' });
    const inbox = req.query?.check === 'now' ? await look(true) : null;
    const messages = await rest(`shop_lead_messages?lead_id=eq.${leadId}&select=id,lead_id,created_at,kind,subject,body,from_email,attachments&order=created_at.asc&limit=500`, { method: 'GET' });
    await rest(`shop_leads?id=eq.${leadId}&reply_unseen=is.true`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ reply_unseen: false }) });
    return res.status(200).json({ messages, inbox });
  } catch (error) {
    console.error('[shop emails] replies failed', error);
    return res.status(500).json({ error: 'Unable to load the replies.' });
  }
}
