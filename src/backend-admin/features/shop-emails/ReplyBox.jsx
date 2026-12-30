import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { sendShopReply } from './shopEmails.service';

// An unsent reply stays in this browser, so leaving the page never loses it. Its id goes with it:
// the server sends each id once, so trying again after a dropped connection can't send it twice.
const keyFor = id => `jci-shop-reply:${id}`;
const blank = () => ({ id: crypto.randomUUID(), text: '' });
function load(leadId) {
  try { const saved = JSON.parse(localStorage.getItem(keyFor(leadId))); return saved?.id && saved.text ? saved : blank(); } catch { return blank(); }
}
function keep(leadId, draft) {
  try { if (draft.text.trim()) localStorage.setItem(keyFor(leadId), JSON.stringify(draft)); else localStorage.removeItem(keyFor(leadId)); } catch { /* Storage is blocked: the box still works. */ }
}

export default function ReplyBox({ lead, accessToken, answering, onSent }) {
  const [draft, setDraft] = useState(() => load(lead.id));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const open = useRef(true);
  const busy = useRef(false); // Stops a fast double click before the button turns off.
  useEffect(() => { open.current = true; return () => { open.current = false; }; }, []);

  const type = text => { const next = { ...draft, text }; setDraft(next); keep(lead.id, next); };
  const send = async event => {
    event.preventDefault();
    if (busy.current || !draft.text.trim()) return;
    busy.current = true;
    setSending(true); setError('');
    try {
      const result = await sendShopReply(accessToken, { leadId: lead.id, replyId: draft.id, answers: answering.id, message: draft.text });
      const next = blank();
      keep(lead.id, next);
      if (open.current) { setDraft(next); onSent(result); }
    } catch (err) {
      if (open.current) setError(err.message);
    } finally {
      busy.current = false;
      if (open.current) setSending(false);
    }
  };

  return <form className="shop-reply-box" onSubmit={send}>
    <label><span>To {answering.from_email}</span><textarea rows="5" value={draft.text} disabled={sending} onChange={event => type(event.target.value)} placeholder="Write your reply"/></label>
    {error && <div className="site-admin-alert error" role="alert">{error}</div>}
    <div><button className="site-admin-btn" disabled={sending || !draft.text.trim()}><Send size={16}/> {sending ? 'Sending…' : 'Send reply'}</button></div>
  </form>;
}
