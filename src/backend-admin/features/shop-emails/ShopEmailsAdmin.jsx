import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, RefreshCw, Send } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import { usePhoneDetail } from '../../hooks/usePhoneDetail';
import ShopReplies from './ShopReplies';
import { checkShopReplies, loadShopEmails, saveShop, saveShopEmailSettings, sendShopEmail } from './shopEmails.service';
import './shopEmails.css';

const LABELS = { new: 'No email yet', draft: 'Ready to check', sending: 'Sending', sent: 'Sent', replied: 'Replied', demo: 'Demo booked', won: 'Customer', not_interested: 'Not interested', unsubscribed: 'Unsubscribed' };
// Written, but there is no published address to send it to yet.
const labelOf = lead => lead.status === 'new' && lead.draft_body ? 'Needs an address' : LABELS[lead.status];
const FILTERS = { todo: ['new', 'draft', 'sending'], sent: ['sent', 'replied', 'demo', 'won'], closed: ['not_interested', 'unsubscribed'] };
const EDIT_FIELDS = ['email', 'email_source_url', 'draft_subject', 'draft_body', 'admin_notes'];
const formOf = lead => Object.fromEntries(EDIT_FIELDS.map(key => [key, lead?.[key] || '']));
const host = url => { try { return new URL(url).host.replace(/^www\./, ''); } catch { return url; } };

export default function ShopEmailsAdmin() {
  const { accessToken } = useAuth();
  const [leads, setLeads] = useState([]);
  const [settings, setSettings] = useState({});
  const [address, setAddress] = useState('');
  const [filter, setFilter] = useState('todo');
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState('loading');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { phone, openId, linkedId, open, close } = usePhoneDetail();
  // Opened from a link: show that shop, on the tab it sits in.
  const show = lead => { setFilter(Object.keys(FILTERS).find(key => FILTERS[key].includes(lead.status)) || 'todo'); setSelectedId(lead.id); };
  const hasLeads = leads.length > 0;
  useEffect(() => { const lead = leads.find(row => row.id === linkedId); if (lead) show(lead); }, [hasLeads, linkedId]);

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

  const shown = leads.filter(lead => FILTERS[filter].includes(lead.status));
  const selected = phone ? leads.find(lead => lead.id === openId) || null : shown.find(lead => lead.id === selectedId) || shown[0] || null;
  useEffect(() => { setForm(formOf(selected)); }, [selected?.id, selected?.updated_at]);

  const dirty = selected && EDIT_FIELDS.some(key => (form[key] || '') !== (selected[key] || ''));
  const locked = !selected || ['sending', 'unsubscribed'].includes(selected.status);
  const canWrite = selected && ['new', 'draft'].includes(selected.status);
  const missing = !selected ? '' : !settings.mailing_address ? 'Add your mailing address above first.'
    : !form.email ? 'This shop has no email address. Use its contact form or phone.'
    : !form.email_source_url ? 'Add the page where the shop publishes this address.'
    : !form.draft_subject || !form.draft_body ? 'Write the email first.' : '';

  const replace = lead => setLeads(rows => rows.map(row => row.id === lead.id ? { ...row, ...lead } : row));
  const run = async (name, work) => {
    setBusy(name); setError(''); setSuccess('');
    try { await work(); } catch (err) { setError(err.message); } finally { setBusy(''); if (phone) window.scrollTo(0, 0); }
  };
  const choose = id => {
    if (dirty && !window.confirm('Leave without saving your changes?')) return;
    setSelectedId(id);
    open(id);
  };
  const backToList = () => { if (!dirty || window.confirm('Leave without saving your changes?')) close(); };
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
      if (phone) close();
    } catch (err) { await refresh(); throw err; }
  });
  const field = (key, label, props = {}) => <label className="wide">{label}<input value={form[key] || ''} disabled={locked} onChange={event => setForm({ ...form, [key]: event.target.value })} {...props}/></label>;

  const detail = selected && <section className="site-admin-card demo-request-detail">
        <div className="demo-request-detail-head"><div><h2>{selected.name}</h2><p>{selected.city} · <a href={selected.website} target="_blank" rel="noreferrer">{host(selected.website)}</a></p></div><span className={`shop-email-status ${selected.status}`}>{labelOf(selected)}</span></div>
        <p>{selected.why}</p>
        {selected.current_tool && <p><strong>Uses now:</strong> {selected.current_tool}</p>}
        {selected.last_error && <div className="site-admin-alert error">Last try failed: {selected.last_error}</div>}
        {selected.sent_at && <ShopReplies key={selected.id} lead={selected} accessToken={accessToken} mailChecks={mailChecks} onSeen={markSeen} onFound={refreshQuietly}/>}
        <div className="demo-request-workflow">
          {field('email', 'To', { type: 'email', disabled: !canWrite })}
          {field('email_source_url', 'Where the shop publishes this address', { type: 'url', disabled: !canWrite })}
          {form.email_source_url && <p className="wide shop-email-source"><a href={form.email_source_url} target="_blank" rel="noreferrer">Open that page</a>{selected.email_checked_at ? ` · Checked ${selected.email_checked_at}` : ''}</p>}
          {field('draft_subject', 'Subject', { disabled: !canWrite })}
          <label className="wide">Email<textarea rows="16" value={form.draft_body || ''} disabled={!canWrite} onChange={event => setForm({ ...form, draft_body: event.target.value })}/></label>
          <p className="wide shop-email-source">Your mailing address and an unsubscribe link are added at the bottom.</p>
          {!canWrite && !locked && <label>Status<select value={selected.status} onChange={event => run('save', async () => { const { lead } = await saveShop(accessToken, { id: selected.id, status: event.target.value }); replace(lead); })}>{(selected.sent_at ? ['sent', 'replied', 'demo', 'won', 'not_interested'] : ['draft', 'not_interested']).map(key => <option key={key} value={key}>{LABELS[key]}</option>)}</select></label>}
          <label className="wide">Notes<textarea rows="3" value={form.admin_notes || ''} disabled={locked} onChange={event => setForm({ ...form, admin_notes: event.target.value })}/></label>
          {canWrite && missing && <p className="wide shop-email-missing">{missing}</p>}
          <div className="wide demo-request-save shop-email-actions">
            {canWrite && <button className="site-admin-btn" type="button" onClick={send} disabled={Boolean(busy) || Boolean(missing)}><Send size={14}/> {busy === 'send' ? 'Sending…' : 'Approve and send'}</button>}
            <button className="site-admin-btn secondary" type="button" onClick={() => run('save', async () => { await save(); setSuccess('Saved.'); })} disabled={Boolean(busy) || !dirty || locked}>Save changes</button>
            {canWrite && <button className="site-admin-btn secondary" type="button" disabled={Boolean(busy)} onClick={() => run('save', async () => { const { lead } = await saveShop(accessToken, { id: selected.id, status: 'not_interested' }); replace(lead); if (phone) close(); })}>Skip this shop</button>}
          </div>
        </div>
      </section>;

  const addressForm = <form id="mailing-address" className="site-admin-card shop-email-address" onSubmit={event => { event.preventDefault(); run('address', async () => { const data = await saveShopEmailSettings(accessToken, { mailing_address: address }); setSettings(data.settings); setSuccess('Mailing address saved.'); }); }}>
      <label>Your business mailing address<small>Canadian law requires it at the bottom of every email. A PO box works.</small><input value={address} onChange={event => setAddress(event.target.value)} placeholder="Street or PO box, city, province, postal code"/></label>
      <button className="site-admin-btn" disabled={Boolean(busy) || !address.trim() || address === settings.mailing_address}>Save address</button>
    </form>;

  return <div className={`shop-emails${phone && selected ? ' phone-detail' : ''}`}>
    <div className="site-admin-page-head">
      <div><p className="site-admin-eyebrow">Leads</p><h1>Shops to email</h1><p>Consignment shops that could use your app. Check each email, then send it. Nothing goes out on its own. Limit: {settings.daily_limit || 5} a day.</p></div>
      <button className="site-admin-btn secondary" type="button" onClick={refresh} disabled={Boolean(busy)}><RefreshCw size={15}/> Refresh</button>
    </div>
    {error && <div className="site-admin-alert error" role="alert">{error}</div>}
    {success && <div className="site-admin-alert success" role="status">{success}</div>}

    {leads.filter(lead => lead.reply_unseen && lead.id !== openId).map(lead => <button key={lead.id} type="button" className="site-admin-alert success shop-new-mail" onClick={() => { if (dirty && !window.confirm('Leave without saving your changes?')) return; show(lead); open(lead.id); }}>{lead.replied_at ? 'Reply' : 'Automatic reply'} from {lead.name}. Tap to read it.</button>)}

    {!selected || !phone ? <>
    {!settings.mailing_address && busy !== 'loading' && addressForm}

    <div className="shop-email-filters">{[['todo', 'To do'], ['sent', 'Sent'], ['closed', 'Closed']].map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} className={`site-admin-btn ${filter === key ? '' : 'secondary'}`} onClick={() => setFilter(key)}>{label} ({leads.filter(lead => FILTERS[key].includes(lead.status)).length})</button>)}</div>

    {busy === 'loading' && !leads.length ? <div className="site-admin-card site-admin-empty large">Loading shops…</div> : !shown.length ? <div className="site-admin-card site-admin-empty large">No shops here.</div> : <div className="demo-request-admin-grid">
      <section className="site-admin-card demo-request-list" aria-label="Shops">{shown.map(lead => <button key={lead.id} type="button" className={`demo-request-row${lead.id === selected?.id ? ' selected' : ''}`} onClick={() => choose(lead.id)}>
        <div className="demo-request-row-main"><strong>{lead.name}</strong><span>{lead.city}</span><small>{lead.email || 'No email address'}</small></div>
        <div className="demo-request-row-meta">{lead.reply_unseen && <span className="shop-email-new">New mail</span>}<span className={`shop-email-status ${lead.status}`}>{labelOf(lead)}</span></div>
      </button>)}</section>

      {!phone && detail}
    </div>}
    {settings.mailing_address && addressForm}
    </> : <><button className="site-admin-back" type="button" onClick={backToList}><ChevronLeft size={18}/> All shops</button>{detail}</>}
  </div>;
}
