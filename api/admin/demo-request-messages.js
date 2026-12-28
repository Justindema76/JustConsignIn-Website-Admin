import { requireWebsiteOwner } from '../_lib/websiteAdmin.js';
import { checkDemoInbox, ownerRest, rest } from '../_lib/demoRequestInbox.js';

// GET                 looks for new replies (used when the Demo Requests list opens)
// GET ?requestId=...  notes and replies for one request, and marks its reply as seen
//     &check=now      looks in the mailbox first
// POST                adds a private note
// Emails are still sent through /api/admin/demo-request-emails.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SELECT = 'id,demo_request_id,created_at,kind,subject,body,from_email,attachments';

function readBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return req.body;
}

async function lookForReplies(token, force) {
  try {
    return await checkDemoInbox({ token, force });
  } catch (error) {
    console.error('[demo requests] inbox check failed', error);
    return { error: error?.message || 'the mailbox did not answer.' };
  }
}

export default async function handler(req, res) {
  const owner = await requireWebsiteOwner(req, res);
  if (!owner) return;

  try {
    if (req.method === 'GET') {
      const requestId = String(req.query?.requestId || '');
      if (!requestId) return res.status(200).json({ inbox: await lookForReplies(owner.accessToken, false) });
      if (!UUID.test(requestId)) return res.status(400).json({ error: 'A valid request ID is required.' });

      const inbox = req.query?.check === 'now' ? await lookForReplies(owner.accessToken, true) : null;
      const messages = await rest(`demo_request_messages?demo_request_id=eq.${requestId}&select=${SELECT}&order=created_at.asc&limit=500`, { method: 'GET' });
      await ownerRest(owner.accessToken)(`demo_requests?id=eq.${requestId}&reply_unseen=is.true`, {
        method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ reply_unseen: false }),
      });
      return res.status(200).json({ messages, inbox });
    }

    if (req.method === 'POST') {
      const body = readBody(req);
      const requestId = String(body.requestId || '');
      const note = String(body.note || '').trim().slice(0, 8000);
      if (!UUID.test(requestId)) return res.status(400).json({ error: 'A valid request ID is required.' });
      if (!note) return res.status(400).json({ error: 'Write a note first.' });
      const [message] = await rest(`demo_request_messages?select=${SELECT}`, {
        method: 'POST', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ demo_request_id: requestId, kind: 'note', body: note }),
      });
      return res.status(200).json({ message });
    }
  } catch (error) {
    console.error('[demo requests] messages failed', error);
    return res.status(500).json({ error: req.method === 'POST' ? 'Unable to save the note.' : 'Unable to load the conversation.' });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed.' });
}
