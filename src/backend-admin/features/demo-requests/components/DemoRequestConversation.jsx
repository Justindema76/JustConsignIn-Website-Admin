import { useEffect, useMemo, useRef, useState } from 'react';
import { Mail, RefreshCw, Send, StickyNote } from 'lucide-react';
import { addDemoRequestNote, loadDemoRequestMessages, sendDemoRequestEmail } from '../demoRequests.service';
import { buildConversation, emailDraft } from '../conversation';
import { loadDraft, saveDraft } from '../drafts';
import './DemoRequestConversation.css';

function when(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' };
  return date.toLocaleString('en-CA', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', ...year });
}

function Message({ item }) {
  return <div className={`demo-chat-msg ${item.kind}${item.failed ? ' failed' : ''}`}>
    <div className="demo-chat-meta"><b>{item.author}</b><span>{item.label}</span><small>{when(item.at)}</small></div>
    {item.subject && <p className="demo-chat-subject">{item.subject}</p>}
    <p className="demo-chat-body">{item.body}</p>
    {item.copies?.length > 0 && <p className="demo-chat-extra">{item.copies.join(', ')}</p>}
    {item.files?.length > 0 && <p className="demo-chat-extra">Files: {item.files.join(', ')}</p>}
    {item.failed && item.error && <p className="demo-chat-extra">{item.error}</p>}
  </div>;
}

// Mounted fresh for each request, so a half-written email can never move to another person.
export default function DemoRequestConversation({ request, accessToken, emails, emailsLoading, focusEmail, onEmailSent, onRepliesSeen, onRepliesFound }) {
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
  const list = useRef(null);
  const messageBox = useRef(null);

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
      else if (check) setInfo(payload.inbox?.saved ? 'New replies added.' : 'No new replies.');
      if (payload.inbox?.saved) onRepliesFound?.();
    } catch (err) {
      setError(err?.message || 'Unable to load the conversation.');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => { load(false); }, [request.id, request.reply_unseen]);
  useEffect(() => { saveDraft(request.id, { edited, copies, note }); }, [request.id, edited, copies, note]);
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [items.length]);
  useEffect(() => {
    if (!focusEmail) return;
    setMode('email');
    window.setTimeout(() => messageBox.current?.focus(), 0);
  }, [focusEmail]);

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

  return <section className="demo-chat">
    <div className="demo-chat-head">
      <h3>Conversation</h3>
      <button className="site-admin-btn secondary small" type="button" onClick={() => load(true)} disabled={checking}><RefreshCw size={14}/> {checking ? 'Checking…' : 'Check for replies'}</button>
    </div>
    <p className="demo-chat-hint">Every email, reply and note, in order.</p>

    <div className="demo-chat-list" ref={list}>
      {items.map(item => <Message key={item.id} item={item}/>)}
      {emailsLoading && <p className="demo-chat-hint">Loading emails…</p>}
    </div>

    {error && <div className="site-admin-alert error">{error}</div>}
    {info && <p className="demo-chat-info" role="status">{info}</p>}

    <div className="demo-chat-tabs">
      <button type="button" className={mode === 'email' ? 'on' : ''} aria-pressed={mode === 'email'} onClick={() => setMode('email')}><Mail size={14}/> Email {first}</button>
      <button type="button" className={mode === 'note' ? 'on' : ''} aria-pressed={mode === 'note'} onClick={() => setMode('note')}><StickyNote size={14}/> Note</button>
    </div>

    <div className="demo-chat-compose">
      {mode === 'email' ? <>
        <input aria-label="Subject" value={email.subject} maxLength="240" onChange={event => setEdited({ ...email, subject: event.target.value })}/>
        {copies ? <div className="demo-chat-copies">
          <input aria-label="CC" placeholder="CC" value={copies.cc} autoCapitalize="none" onChange={event => setCopies({ ...copies, cc: event.target.value })}/>
          <input aria-label="BCC" placeholder="BCC" value={copies.bcc} autoCapitalize="none" onChange={event => setCopies({ ...copies, bcc: event.target.value })}/>
        </div> : <button type="button" className="demo-chat-link" onClick={() => setCopies({ cc: '', bcc: '' })}>Add CC or BCC</button>}
        <textarea ref={messageBox} aria-label="Message" rows="10" maxLength="12000" value={email.message} onChange={event => setEdited({ ...email, message: event.target.value })}/>
        {!unchanged && email.message.trim() && <p className="demo-chat-hint">Not sent yet. Saved in this browser.</p>}
      </> : <textarea aria-label="Note" rows="4" maxLength="8000" value={note} onChange={event => setNote(event.target.value)} placeholder={`Private note. ${first} never sees it. Phone call? Write what was said.`}/>}
      <button className="site-admin-btn demo-chat-send" type="button" onClick={send} disabled={busy || (mode === 'note' ? !note.trim() : unchanged || !email.subject.trim() || !email.message.trim())}>
        {mode === 'email' ? <Send size={14}/> : <StickyNote size={14}/>} {busy ? (mode === 'email' ? 'Sending…' : 'Saving…') : mode === 'email' ? `Send to ${request.email}` : 'Save note'}
      </button>
    </div>
  </section>;
}
