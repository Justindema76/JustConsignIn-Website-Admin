import { useCallback, useEffect, useRef, useState } from 'react';
import { Paperclip, RefreshCw } from 'lucide-react';
import ReplyBox from './ReplyBox';
import { loadShopReplies } from './shopEmails.service';

const when = value => new Date(value).toLocaleString('en-CA', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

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

  const who = { email_in: lead.name, email_out: 'You', auto: 'Automatic message' };

  return <section className="shop-mail" aria-label="Conversation">
    <div className="shop-mail-head"><h3>Conversation</h3><button className="site-admin-btn secondary" type="button" onClick={() => load(true)} disabled={checking}><RefreshCw size={15}/> {checking ? 'Checking…' : 'Check for replies'}</button></div>
    <div className="shop-thread">
      <details className="shop-msg email_out" open={Boolean(messages) && !answering}>
        <summary><strong>You</strong><span>First email, {when(lead.sent_at)}</span></summary>
        <h4>{lead.draft_subject}</h4>
        <div className="shop-msg-body">{lead.draft_body}</div>
      </details>
      {messages?.map(message => <article key={message.id} className={`shop-msg ${message.kind}`}>
        <header><strong>{who[message.kind]}</strong><span>{when(message.created_at)}</span></header>
        <div className="shop-msg-body">{message.body}</div>
        {message.attachments?.length > 0 && <p className="shop-msg-files"><Paperclip size={14}/> {message.attachments.join(', ')} (open in your mail app)</p>}
      </article>)}
      {messages && !answering && <p className="shop-thread-note">Nothing back from them yet.</p>}
      {error && <div className="site-admin-alert error" role="alert">{error}</div>}
      {info && <p className="shop-thread-note" role="status">{info}</p>}
    </div>
    {answering && lead.status !== 'unsubscribed' && <ReplyBox lead={lead} accessToken={accessToken} answering={answering} onSent={sent}/>}
  </section>;
}
