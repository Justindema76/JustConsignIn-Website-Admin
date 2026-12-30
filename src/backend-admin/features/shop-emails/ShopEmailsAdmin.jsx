import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, RefreshCw, Send } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import { usePhoneDetail } from '../../hooks/usePhoneDetail';
import ShopList, { ShopLinks } from './ShopList';
import { OFFERS, isIn, lastContact, stepLabel, stepOf, today, usesNow } from './shopSteps';
import ShopReplies from './ShopReplies';
import { checkShopReplies, loadShopEmails, saveShop, saveShopEmailSettings, sendShopEmail } from './shopEmails.service';
import './shopEmails.css';

const STATUSES = { draft: 'Ready to email', sent: 'Waiting for a reply', replied: 'They wrote back', demo: 'Demo booked', won: 'Customer', not_interested: 'Not interested' };
const EDIT_FIELDS = ['email', 'email_source_url', 'draft_subject', 'draft_body', 'admin_notes', 'follow_up_on', 'offer'];
const formOf = lead => Object.fromEntries(EDIT_FIELDS.map(key => [key, lead?.[key] || '']));
const day = value => new Date(value).toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

export default function ShopEmailsAdmin() {
  const { accessToken } = useAuth();
  const [leads, setLeads] = useState([]);
  const [settings, setSettings] = useState({});
  const [address, setAddress] = useState('');
  const [view, setView] = useState({ step: 'ready', area: 'all', offer: '', search: '', layout: 'cards' });
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState('loading');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { openId, open, close } = usePhoneDetail({ always: true });
  // Opened from a link: going back lands on the step that shop is in.
  const hasLeads = leads.length > 0;
  useEffect(() => { const lead = leads.find(row => row.id === openId); if (lead) setView(now => (now.search || isIn(lead, now.step) ? now : { ...now, step: stepOf(lead), area: 'all', offer: '' })); }, [hasLeads, openId]);

  const refresh = useCallback(async () => {
    if (!accessToken) return;
    setBusy('loading'); setError('');
    try {
      const data = await loadShopEmails(accessToken);
      setLeads(data.leads); setSettings(data.settings); setAddress(data.settings.mailing_address || '');
    } catch (err) { setError(err.message); } finally { setBusy(''); }
  }, [accessToken]);
  useEffect(() => { refresh(); }, [refresh]);

  // Settings links straight to the address.
  useEffect(() => { if (settings.mailing_address && window.location.hash === '#mailing-address') document.getElementById('mailing-address')?.scrollIntoView({ block: 'center' }); }, [settings.mailing_address]);

  // Only the shop list changes, so nothing being typed on the page is lost.
  const [mailChecks, setMailChecks] = useState(0);
  const refreshQuietly = useCallback(() => loadShopEmails(accessToken).then(data => setLeads(data.leads)).catch(() => {}), [accessToken]);
  const markSeen = useCallback(id => setLeads(rows => rows.map(row => row.id === id && row.reply_unseen ? { ...row, reply_unseen: false } : row)), []);
  useEffect(() => {
    if (!accessToken) return;
    checkShopReplies(accessToken)
      .then(({ inbox }) => { if (inbox?.saved || inbox?.savedSent) return refreshQuietly().then(() => setMailChecks(count => count + 1)); return null; })
      .catch(() => {});
  }, [accessToken, refreshQuietly]);

  const selected = leads.find(lead => lead.id === openId) || null;
  const sentToday = leads.filter(lead => lead.sent_at && day(lead.sent_at) === today()).length;
  const limit = settings.daily_limit || 5;
  useEffect(() => { setForm(formOf(selected)); }, [selected?.id, selected?.updated_at]);

  const dirty = selected && EDIT_FIELDS.some(key => (form[key] || '') !== (selected[key] || ''));
  const locked = !selected || ['sending', 'unsubscribed'].includes(selected.status);
  const canWrite = selected && ['new', 'draft'].includes(selected.status);
  const missing = !selected ? '' : !settings.mailing_address ? 'Add your mailing address above first.'
    : !form.email ? 'This shop has no email address. Use its contact form or phone.'
    : !form.email_source_url ? 'Add the page where the shop publishes this address.'
    : !form.draft_subject || !form.draft_body ? 'Write the email first.' : '';

  const replace = lead => setLeads(rows => rows.map(row => row.id === lead.id ? { ...row, ...lead } : row));
  const run = async (name, work, stay = false) => {
    setBusy(name); setError(''); setSuccess('');
    try { await work(); } catch (err) { setError(err.message); } finally { setBusy(''); if (!stay) window.scrollTo(0, 0); }
  };
  const backToList = () => { if (!dirty || window.confirm('Leave without saving your changes?')) close(); };
  // Called, visited or messaged them some other way. Unticking puts the shop back where it was.
  const before = useRef({});
  const contacted = (lead, ticked) => run('save', async () => {
    if (ticked) before.current[lead.id] = lead.status;
    const { lead: saved } = await saveShop(accessToken, { id: lead.id, status: ticked ? 'sent' : before.current[lead.id] || 'new' });
    replace(saved);
    setSuccess(ticked ? `${lead.name} moved to Waiting for a reply.` : `${lead.name} moved back to ${stepLabel(saved)}.`);
  }, true);
  const save = async () => {
    const ready = form.draft_subject && form.draft_body;
    const { lead } = await saveShop(accessToken, { id: selected.id, ...form, ...(canWrite ? { status: ready ? 'draft' : 'new' } : {}) });
    replace(lead);
    return lead;
  };
  const send = () => run('send', async () => {
    if (!window.confirm(`Send this email to ${selected.name} at ${form.email}?`)) return;
    const lead = dirty ? await save() : selected;
    try {
      const result = await sendShopEmail(accessToken, lead);
      replace({ id: lead.id, status: 'sent', sent_at: result.sentAt, last_error: null });
      setSuccess(`Sent to ${lead.name}.`);
      close();
    } catch (err) { await refresh(); throw err; }
  });
  const field = (key, label, props = {}) => <label className="wide">{label}<input value={form[key] || ''} disabled={locked} onChange={event => setForm({ ...form, [key]: event.target.value })} {...props}/></label>;

  const detail = selected && <section className="site-admin-card demo-request-detail">
        <div className="demo-request-detail-head"><div><h2>{selected.name}</h2><p>{selected.address ? `${selected.address}, ` : ''}{selected.city}</p></div><span className={`shop-step ${stepOf(selected)}`}>{stepLabel(selected)}</span></div>
        <dl className="shop-facts">
          <div className="wide"><dt>What I found</dt><dd>{selected.why}</dd></div>
          <div><dt>Sells</dt><dd>{selected.sells || 'Not known yet'}</dd></div>
          <div><dt>Uses now</dt><dd>{usesNow(selected).join(', ')}</dd></div>
          <div><dt>Last contact</dt><dd>{lastContact(selected) || 'Not contacted yet'}</dd></div>
        </dl>
        <ShopLinks lead={selected}/>
        <div className="demo-request-workflow">
          <label>Offer them<select value={form.offer || ''} disabled={locked} onChange={event => setForm({ ...form, offer: event.target.value })}>{Object.entries(OFFERS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label>Follow up on<input type="date" value={form.follow_up_on || ''} disabled={locked} onChange={event => setForm({ ...form, follow_up_on: event.target.value })}/></label>
          {!canWrite && !locked && <label>Step<select value={selected.status} onChange={event => run('save', async () => { const { lead } = await saveShop(accessToken, { id: selected.id, status: event.target.value }); replace(lead); })}>{Object.entries(STATUSES).filter(([key]) => key !== 'draft' || !selected.sent_at).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>}
          <label className="wide">Notes<textarea rows="3" value={form.admin_notes || ''} disabled={locked} onChange={event => setForm({ ...form, admin_notes: event.target.value })}/></label>
        </div>
        {selected.last_error && <div className="site-admin-alert error">Last try failed: {selected.last_error}</div>}
        {selected.sent_at && <ShopReplies key={selected.id} lead={selected} accessToken={accessToken} mailChecks={mailChecks} onSeen={markSeen} onFound={refreshQuietly}/>}
        <div className="demo-request-workflow">
          {field('email', 'To', { type: 'email', disabled: !canWrite })}
          {field('email_source_url', 'Where the shop publishes this address', { type: 'url', disabled: !canWrite })}
          {form.email_source_url && <p className="wide shop-email-source"><a href={form.email_source_url} target="_blank" rel="noreferrer">Open that page</a>{selected.email_checked_at ? ` · Checked ${selected.email_checked_at}` : ''}</p>}
          {field('draft_subject', 'Subject', { disabled: !canWrite })}
          <label className="wide">Email<textarea rows="16" value={form.draft_body || ''} disabled={!canWrite} onChange={event => setForm({ ...form, draft_body: event.target.value })}/></label>
          <p className="wide shop-email-source">Your mailing address and an unsubscribe link are added at the bottom.</p>
          {canWrite && missing && <p className="wide shop-email-missing">{missing}</p>}
          <div className="wide demo-request-save shop-email-actions">
            {canWrite && <button className="site-admin-btn" type="button" onClick={send} disabled={Boolean(busy) || Boolean(missing)}><Send size={14}/> {busy === 'send' ? 'Sending…' : 'Approve and send'}</button>}
            <button className="site-admin-btn secondary" type="button" onClick={() => run('save', async () => { await save(); setSuccess('Saved.'); })} disabled={Boolean(busy) || !dirty || locked}>Save changes</button>
            {canWrite && <button className="site-admin-btn secondary" type="button" disabled={Boolean(busy)} onClick={() => run('save', async () => { const { lead } = await saveShop(accessToken, { id: selected.id, status: 'not_interested' }); replace(lead); close(); })}>Skip this shop</button>}
          </div>
        </div>
      </section>;

  const addressForm = <form id="mailing-address" className="site-admin-card shop-email-address" onSubmit={event => { event.preventDefault(); run('address', async () => { const data = await saveShopEmailSettings(accessToken, { mailing_address: address }); setSettings(data.settings); setSuccess('Mailing address saved.'); }); }}>
      <label>Your business mailing address<small>Canadian law requires it at the bottom of every email. A PO box works.</small><input value={address} onChange={event => setAddress(event.target.value)} placeholder="Street or PO box, city, province, postal code"/></label>
      <button className="site-admin-btn" disabled={Boolean(busy) || !address.trim() || address === settings.mailing_address}>Save address</button>
    </form>;

  return <div className={`shop-emails${selected ? ' phone-detail' : ''}`}>
    <div className="site-admin-page-head">
      <div><p className="site-admin-eyebrow">Leads</p><h1>Shops to email</h1><p>Pick a step, then open a shop. Nothing goes out on its own. {hasLeads && `${sentToday} sent today, ${Math.max(0, limit - sentToday)} left.`}</p></div>
      <button className="site-admin-btn secondary" type="button" onClick={refresh} disabled={Boolean(busy)}><RefreshCw size={15}/> Refresh</button>
    </div>
    {error && <div className="site-admin-alert error" role="alert">{error}</div>}
    {success && <div className="site-admin-alert success" role="status">{success}</div>}

    {leads.filter(lead => lead.reply_unseen && lead.id !== openId).map(lead => <button key={lead.id} type="button" className="site-admin-alert success shop-new-mail" onClick={() => { if (dirty && !window.confirm('Leave without saving your changes?')) return; open(lead.id); }}>{lead.replied_at ? 'Reply' : 'Automatic reply'} from {lead.name}. Open it to read.</button>)}

    {!selected ? <>
    {!settings.mailing_address && busy !== 'loading' && addressForm}

    {busy === 'loading' && !leads.length ? <div className="site-admin-card site-admin-empty large">Loading shops…</div> : <ShopList leads={leads} view={view} setView={setView} onOpen={open} onContacted={contacted}/>}
    {settings.mailing_address && addressForm}
    </> : <><button className="site-admin-back" type="button" onClick={backToList}><ChevronLeft size={18}/> All shops</button>{detail}</>}
  </div>;
}
