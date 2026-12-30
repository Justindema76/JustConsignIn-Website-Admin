import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, Copy, ExternalLink, RefreshCw, Search } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import { usePhoneDetail } from '../../hooks/usePhoneDetail';
import { dayOf, phoneOf } from '../demo-requests/demoSteps';
import PartnerPage from './PartnerPage';
import { OTHER, PARTNER_PAGE, STEPS, inviteLink, isIn, personOf, statusLabel, statusOf } from './partnerSteps';
import { deleteBetaApplication, loadBetaApplications, updateBetaApplication } from './betaApplications.service';
import '../shop-emails/shopEmails.css';
import '../demo-requests/demoPage.css';
import './partnerPage.css';

function Card({ partner, onOpen }) {
  const facts = [['Shopify', partner.shopify_status], ['Items a month', partner.monthly_item_volume], ['Email', partner.email], ['Phone', phoneOf(partner.phone)]];
  return <article className="shop-card">
    <div className="shop-card-top"><h4>{partner.business_name || personOf(partner)}</h4><span className="shop-offer demo-step">{statusLabel(partner)}</span></div>
    <p className="shop-card-where">{personOf(partner)}, signed up {dayOf(partner.created_at)}</p>
    {partner.biggest_problem && <p className="shop-card-why demo-card-message">{partner.biggest_problem}</p>}
    <dl>{facts.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <div className="shop-card-foot"><button className="site-admin-btn" type="button" onClick={() => onOpen(partner.id)}>Open</button></div>
  </article>;
}

export default function BetaApplicationsAdmin() {
  const { accessToken } = useAuth();
  const { openId, open, close } = usePhoneDetail({ always: true });
  const [partners, setPartners] = useState([]);
  const [view, setView] = useState({ step: 'all', search: '' });
  const [notes, setNotes] = useState('');
  const [shop, setShop] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const refresh = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true); setError('');
    try { setPartners(await loadBetaApplications(accessToken)); }
    catch (err) { setError(err.message || 'Unable to load partner sign-ups.'); }
    finally { setLoading(false); }
  }, [accessToken]);
  useEffect(() => { refresh(); }, [refresh]);

  const selected = partners.find(partner => partner.id === openId) || null;
  const dirty = Boolean(selected) && notes !== (selected.admin_notes || '');
  useEffect(() => { setNotes(selected?.admin_notes || ''); }, [selected?.id, selected?.admin_notes]);
  useEffect(() => { if (openId) setSuccess(''); }, [openId]);
  // Coming back from someone who moved: stay on a list they are in.
  useEffect(() => { if (selected) setView(now => (now.search || isIn(selected, now.step) ? now : { step: [...STEPS, ...OTHER].find(step => step.has.includes(statusOf(selected)))?.key || 'all', search: '' })); }, [selected?.id, selected?.status]);

  const run = async work => {
    setBusy(true); setError(''); setSuccess('');
    try { await work(); } catch (err) { setError(err.message || 'That didn’t work. Try again.'); } finally { setBusy(false); }
  };
  // Moving to another step keeps the notes being typed. Saving only notes leaves the step and its date alone.
  const save = status => run(async () => {
    const updated = await updateBetaApplication(accessToken, { id: selected.id, ...(status && { status }), adminNotes: notes });
    setPartners(rows => rows.map(row => (row.id === updated.id ? updated : row)));
    setSuccess(status ? `Moved to ${statusLabel(updated)}.` : 'Saved.');
  });
  const remove = () => {
    if (!window.confirm(`Permanently delete ${selected.business_name || personOf(selected)}? This cannot be undone.`)) return;
    run(async () => {
      await deleteBetaApplication(accessToken, selected.id);
      setPartners(rows => rows.filter(row => row.id !== selected.id));
      close();
      setSuccess('Deleted.');
    });
  };
  const copyLink = async name => {
    const link = inviteLink(name);
    setError(''); setSuccess('');
    try { await navigator.clipboard.writeText(link); setSuccess(`Invite link for ${name.trim()} copied. Paste it in an email or text.`); }
    catch { window.prompt('Copy this link:', link); }
  };
  const backToList = () => { if (!dirty || window.confirm('Leave without saving your changes?')) close(); };

  const words = view.search.trim().toLowerCase();
  const matches = partner => [personOf(partner), partner.business_name, partner.email, partner.phone, partner.shopify_status, partner.current_system, partner.biggest_problem, partner.source_tag].join(' ').toLowerCase().includes(words);
  const shown = partners.filter(partner => (words ? matches(partner) : isIn(partner, view.step))).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const step = [...STEPS, ...OTHER].find(item => item.key === view.step);
  const count = key => partners.filter(partner => isIn(partner, key)).length;
  const button = (key, inside) => <button key={key} type="button" aria-pressed={!words && view.step === key} onClick={() => setView({ step: key, search: '' })}>{inside}</button>;

  return <div className={`shop-emails demo-leads partner-leads${selected ? ' phone-detail' : ''}`}>
    <div className="site-admin-page-head">
      <div>
        <p className="site-admin-eyebrow">Leads</p>
        <h1>Partner program</h1>
        <p>Shops that get the app free and tell you what to change. Invite one, or see who signed up on your website.</p>
      </div>
      <button className="site-admin-btn secondary" type="button" onClick={refresh} disabled={loading}><RefreshCw size={15}/> Refresh</button>
    </div>

    {error && <div className="site-admin-alert error" role="alert">{error}</div>}
    {success && <div className="site-admin-alert success" role="status">{success}</div>}

    {selected ? <>
      <button className="site-admin-back" type="button" onClick={backToList}><ChevronLeft size={18}/> All partners</button>
      <PartnerPage partner={selected} notes={notes} setNotes={setNotes} dirty={dirty} busy={busy} onMove={save} onSave={() => save()} onDelete={remove} onCopy={() => copyLink(selected.business_name || personOf(selected))}/>
    </> : <>
      <form className="partner-invite" onSubmit={event => { event.preventDefault(); if (shop.trim()) copyLink(shop); }}>
        <div><h2>Invite a shop</h2><p>Type its name and send them the link. The sign-up form opens with their name filled in.</p></div>
        <div className="partner-invite-row"><input value={shop} onChange={event => setShop(event.target.value)} placeholder="Shop name" aria-label="Shop name"/><button className="site-admin-btn secondary" disabled={!shop.trim()}><Copy size={16}/> Copy invite link</button></div>
        <a href={inviteLink(shop) || PARTNER_PAGE} target="_blank" rel="noreferrer">{shop.trim() ? 'See what they will see' : 'See the page on your website'} <ExternalLink size={14}/></a>
      </form>

      <div className="shop-steps" role="group" aria-label="Steps">{STEPS.map(({ key, label }) => button(key, <><strong>{count(key)}</strong><span>{label}</span></>))}</div>
      <div className="shop-tools">
        <div className="shop-other" role="group" aria-label="More lists">{OTHER.map(({ key, label }) => button(key, <>{label} <span>{count(key)}</span></>))}</div>
        <label className="shop-search"><Search size={16}/><input type="search" value={view.search} onChange={event => setView({ ...view, search: event.target.value })} placeholder="Search partners" aria-label="Search partners"/></label>
      </div>
      {loading && !partners.length ? <div className="site-admin-card site-admin-empty large">Loading…</div>
        : !partners.length ? <div className="site-admin-card site-admin-empty large"><h2>Nobody has signed up yet</h2><p>Invite a shop above. When they fill in the form, they show up here.</p></div>
        : <>
          <div className="shop-list-head"><h2>{words ? `Search: ${view.search.trim()}` : step.label}</h2><p>{words ? `${shown.length} found` : step.copy}</p></div>
          {shown.length ? <div className="shop-cards">{shown.map(partner => <Card key={partner.id} partner={partner} onOpen={open}/>)}</div> : <div className="site-admin-card site-admin-empty large">{words ? 'No partner matches that.' : 'Nobody here right now.'}</div>}
        </>}
    </>}
  </div>;
}
