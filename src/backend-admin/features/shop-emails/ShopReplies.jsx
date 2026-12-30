import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import ReplyBox from './ReplyBox';
import { loadShopReplies } from './shopEmails.service';

const when = value => new Date(value).toLocaleString('en-CA', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const TITLES = { email_in: 'Reply', email_out: 'You wrote back', auto: 'Automatic message' };

// What came back after the first email: the shop's replies, and what the owner sent back from here or their mail app.
export default function ShopReplies({ lead, accessToken, mailChecks, onSeen, onFound }) {
  const [messages, setMessages] = useState(null);
  const [checking, setChecking] = useState(false);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const open = useRef(true);
  useEffect(() => { open.current = true; return () => { open.current = false; }; }, []);

  const load = useCallback(async checkNow => {
    setError(''); setInfo('');
    if (checkNow) setChecking(true);
    try {
      const { messages: rows, inbox } = await loadShopReplies(accessToken, lead.id, checkNow);
      // Any shop may have new mail, not just this one.
      if (inbox?.saved || inbox?.savedSent) await onFound();
      if (!open.current) return;
      setMessages(rows); onSeen(lead.id);
      if (inbox?.error) setError(`Couldn't check for replies: ${inbox.error}`);
      else if (checkNow) setInfo(inbox?.saved || inbox?.savedSent ? 'New mail added.' : 'No new replies.');
    } catch (err) {
      if (open.current) setError(err.message);
    } finally {
      if (open.current) setChecking(false);
    }
  }, [accessToken, lead.id, onSeen, onFound]);
  useEffect(() => { load(false); }, [load, mailChecks]);

  const answering = messages?.findLast(message => message.kind === 'email_in');
  const sent = ({ message, inSentFolder }) => {
    setMessages(rows => [...rows, message]); setError('');
    setInfo(inSentFolder ? 'Reply sent.' : 'Reply sent, but a copy couldn’t be put in your Sent folder.');
  };

  return <section className="shop-replies" aria-label="Replies">
    <div className="shop-replies-head"><h3>Replies</h3><button className="site-admin-btn secondary" type="button" onClick={() => load(true)} disabled={checking}><RefreshCw size={14}/> {checking ? 'Checking…' : 'Check for replies'}</button></div>
    {error && <div className="site-admin-alert error" role="alert">{error}</div>}
    {messages && !messages.length && <p className="shop-email-source">No replies yet. Email sent {when(lead.sent_at)}</p>}
    {messages?.map(message => <article key={message.id} className={`shop-reply ${message.kind}`}>
      <header><strong>{TITLES[message.kind]}</strong><span>{message.from_email} · {when(message.created_at)}</span></header>
      {message.subject && <p className="shop-reply-subject">{message.subject}</p>}
      <div className="shop-reply-body">{message.body}</div>
      {message.attachments?.length > 0 && <small>Attached (open it in your mail app): {message.attachments.join(', ')}</small>}
    </article>)}
    {info && <p className="shop-email-source" role="status">{info}</p>}
    {answering && lead.status !== 'unsubscribed' && <ReplyBox lead={lead} accessToken={accessToken} answering={answering} onSent={sent}/>}
  </section>;
}
