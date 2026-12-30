import { useEffect, useMemo, useState } from 'react';
import { Mail, Paperclip, RefreshCw, Send, StickyNote } from 'lucide-react';
import { addDemoRequestNote, loadDemoRequestMessages, sendDemoRequestEmail } from '../demoRequests.service';
import { buildConversation, emailDraft } from '../conversation';
import { loadDraft, saveDraft } from '../drafts';

function when(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' };
  return date.toLocaleString('en-CA', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', ...year });
}

const LONG = 600;

// Your own long emails start folded, so their replies and the reply box stay close together.
function Message({ item }) {
  const long = item.kind === 'out' && item.body.length > LONG;
  const [whole, setWhole] = useState(false);
  const side = { in: 'email_in', out: 'email_out', note: 'note' }[item.kind];
  return <article className={`shop-msg ${side}${item.failed ? ' failed' : ''}`}>
    <header><strong>{item.kind === 'in' ? item.author : 'You'}</strong><span>{[item.label, when(item.at)].filter(Boolean).join(', ')}</span></header>
    {item.subject && <h4>{item.subject}</h4>}
    <div className={`shop-msg-body${long && !whole ? ' folded' : ''}`}>{item.body}</div>
    {long && <button type="button" className="demo-more" aria-expanded={whole} onClick={() => setWhole(!whole)}>{whole ? 'Show less' : 'Show the whole email'}</button>}
    {item.copies?.length > 0 && <p className="shop-msg-files">{item.copies.join(', ')}</p>}
    {item.files?.length > 0 && <p className="shop-msg-files"><Paperclip size={14}/> {item.files.join(', ')}</p>}
    {item.failed && item.error && <p className="shop-msg-files">{item.error}</p>}
  </article>;
}

// Mounted fresh for each request, so a half-written email can never move to another person.
export default function DemoRequestConversation({ request, accessToken, emails, emailsLoading, onEmailSent, onRepliesSeen, onRepliesFound }) {
  const first = request.first_name || 'Customer';
  const [kept] = useState(() => loadDraft(request.id));
  const [messages, setMessages] = useState([]);
  const [mode, setMode] = useState('email');
  const [edited, setEdited] = useState(kept.edited);
  const [copies, setCopies] = useState(kept.copies);
  const [note, setNote] = useState(kept.note);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const items = useMemo(() => buildConversation(request, emails, messages), [request, emails, messages]);
  const draft = useMemo(() => emailDraft(request, emails), [request, emails]);
  const email = edited || draft;
  const unchanged = email.message.trim() === draft.message.trim();

  const load = async check => {
    setError('');
    setInfo('');
    if (check) setChecking(true);
    try {
      const payload = await loadDemoRequestMessages(accessToken, request.id, check);
      setMessages(payload.messages || []);
      onRepliesSeen?.(request.id);
      if (payload.inbox?.error) setError(`Couldn’t check for replies: ${payload.inbox.error}`);
      else if (check) setInfo(payload.inbox?.saved ? 'New replies added.' : payload.inbox?.savedSent ? 'Added emails you sent from your mail app.' : 'No new replies.');
      if (payload.inbox?.saved || payload.inbox?.savedSent) onRepliesFound?.();
    } catch (err) {
      setError(err?.message || 'Unable to load the conversation.');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => { load(false); }, [request.id, request.reply_unseen]);
  useEffect(() => { saveDraft(request.id, { edited, copies, note }); }, [request.id, edited, copies, note]);

  const send = async () => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      if (mode === 'note') {
        const { message } = await addDemoRequestNote(accessToken, request.id, note);
        setMessages(current => [...current, message]);
        setNote('');
        saveDraft(request.id, { edited, copies, note: '' });
      } else {
        const payload = await sendDemoRequestEmail(accessToken, { requestId: request.id, subject: email.subject, message: email.message, ccEmails: copies?.cc || '', bccEmails: copies?.bcc || '' });
        setEdited(null);
        setCopies(null);
        saveDraft(request.id, { note });
        onEmailSent?.(payload);
      }
    } catch (err) {
      setError(err?.message || (mode === 'note' ? 'Unable to save the note.' : 'Unable to send the email.'));
    } finally {
      setBusy(false);
    }
  };

  const writing = mode === 'email';
  return <section className="shop-mail" aria-label="Conversation">
    <div className="shop-mail-head"><h3>Conversation</h3><button className="site-admin-btn secondary" type="button" onClick={() => load(true)} disabled={checking}><RefreshCw size={15}/> {checking ? 'Checking…' : 'Check for replies'}</button></div>
    <div className="shop-thread">
      {items.map(item => <Message key={item.id} item={item}/>)}
      {emailsLoading && <p className="shop-thread-note">Loading emails…</p>}
      {info && <p className="shop-thread-note" role="status">{info}</p>}
    </div>

    <div className="demo-compose">
      <div className="demo-tabs" role="group" aria-label="Write">
        <button type="button" aria-pressed={writing} onClick={() => setMode('email')}><Mail size={16}/> Email {first}</button>
        <button type="button" aria-pressed={!writing} onClick={() => setMode('note')}><StickyNote size={16}/> Private note</button>
      </div>
      {writing ? <>
        <div className="shop-mail-row demo-to"><span>To</span><b>{request.email}</b>{!copies && <button type="button" className="demo-more" onClick={() => setCopies({ cc: '', bcc: '' })}>Add CC or BCC</button>}</div>
        {copies && <>
          <label className="shop-mail-row"><span>CC</span><input value={copies.cc} autoCapitalize="none" onChange={event => setCopies({ ...copies, cc: event.target.value })}/></label>
          <label className="shop-mail-row"><span>BCC</span><input value={copies.bcc} autoCapitalize="none" onChange={event => setCopies({ ...copies, bcc: event.target.value })}/></label>
        </>}
        <label className="shop-mail-row"><span>Subject</span><input value={email.subject} maxLength="240" onChange={event => setEdited({ ...email, subject: event.target.value })}/></label>
        <textarea className="shop-mail-body" aria-label="Message" rows="8" maxLength="12000" value={email.message} onChange={event => setEdited({ ...email, message: event.target.value })}/>
      </> : <textarea className="shop-mail-body" aria-label="Note" rows="6" maxLength="8000" value={note} onChange={event => setNote(event.target.value)} placeholder={`${first} never sees this. Phone call? Write what was said.`}/>}
      {error && <div className="site-admin-alert error" role="alert">{error}</div>}
      <div className="shop-mail-actions">
        <button className="site-admin-btn" type="button" onClick={send} disabled={busy || (writing ? unchanged || !email.subject.trim() || !email.message.trim() : !note.trim())}>
          {writing ? <Send size={16}/> : <StickyNote size={16}/>} {busy ? (writing ? 'Sending…' : 'Saving…') : writing ? 'Send email' : 'Save note'}
        </button>
        {writing && !unchanged && email.message.trim() && <span>Not sent yet. Kept in this browser.</span>}
      </div>
    </div>
  </section>;
}
