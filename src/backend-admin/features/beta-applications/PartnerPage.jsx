import { Copy, ExternalLink, Globe, Mail, Phone, Trash2 } from 'lucide-react';
import { dayOf, phoneOf, timeOf } from '../demo-requests/demoSteps';
import { PATH, STATUSES, personOf, statusLabel, statusOf } from './partnerSteps';

const web = value => (/^https?:\/\//i.test(value) ? value : `https://${value}`);

export default function PartnerPage({ partner, notes, setNotes, dirty, busy, onMove, onSave, onDelete, onCopy }) {
  const status = statusOf(partner);
  const now = status === 'reviewing' ? 0 : PATH.findIndex(([key]) => key === status);
  const answers = [['What they use now', partner.current_system], ['Their biggest problem', partner.biggest_problem], ['What they want from the app', partner.beta_goal]];
  const facts = [
    ['Email', partner.email], ['Phone', phoneOf(partner.phone)], ['Shopify', partner.shopify_status], ['Shopify store', partner.shopify_store_url],
    ['Items a month', partner.monthly_item_volume], ['Came from', partner.source_tag || partner.utm_source || 'The website'], ['Emails about offers', partner.marketing_consent ? 'Yes' : 'No'],
    ['Signed up', timeOf(partner.created_at)], ['Contacted', partner.contacted_at && dayOf(partner.contacted_at)], ['Accepted', partner.accepted_at && dayOf(partner.accepted_at)], ['Installed', partner.installed_at && dayOf(partner.installed_at)],
    ['Email alert to you', partner.email_notified_at ? `Sent ${timeOf(partner.email_notified_at)}` : partner.email_notification_error || 'Not sent yet'],
  ];
  return <div className="shop-page">
    <header className="shop-hero">
      <div className="shop-hero-top"><div><h2>{partner.business_name || personOf(partner)}</h2><p>{personOf(partner)}, signed up {dayOf(partner.created_at)}</p></div></div>
      <div className="shop-links">
        <a href={`mailto:${partner.email}`}><Mail size={14}/> Email {partner.first_name || 'them'}</a>
        {partner.phone && <a href={`tel:${partner.phone}`}><Phone size={14}/> {phoneOf(partner.phone)}</a>}
        {partner.business_website && <a href={web(partner.business_website)} target="_blank" rel="noreferrer"><Globe size={14}/> Website</a>}
        <button type="button" onClick={onCopy}><Copy size={14}/> Copy invite link</button>
      </div>
      {now < 0 ? <div className="shop-closed"><strong>{statusLabel(partner)}</strong><button type="button" className="site-admin-btn secondary" disabled={busy} onClick={() => onMove(partner.accepted_at ? 'accepted' : partner.contacted_at ? 'contacted' : 'new')}>Bring back</button></div>
        : <div className="shop-path partner-path" role="group" aria-label="Step">{PATH.map(([key, label], index) => <button key={key} type="button" className={index < now ? 'done' : ''} aria-current={index === now ? 'step' : undefined} disabled={busy || index === now} onClick={() => onMove(key)}>{label}</button>)}</div>}
    </header>

    <div className="shop-columns">
      <main>
        <section className="shop-mail" aria-label="What they told you">
          <div className="shop-mail-head"><h3>What they told you</h3></div>
          <dl className="partner-answers">{answers.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'They left this empty.'}</dd></div>)}</dl>
        </section>
      </main>
      <aside className="shop-side">
        <section>
          <h3>Your notes</h3>
          <textarea rows="5" aria-label="Notes" placeholder="What they said, what to do next" value={notes} onChange={event => setNotes(event.target.value)}/>
          <label><span>Step</span><select value={status} disabled={busy} onChange={event => onMove(event.target.value)}>{STATUSES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          {dirty && <button className="site-admin-btn" type="button" onClick={onSave} disabled={busy}>Save changes</button>}
        </section>
        <section>
          <h3>About them</h3>
          <dl>{facts.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{/^https?:\/\//i.test(value) ? <a href={value} target="_blank" rel="noreferrer">{value} <ExternalLink size={13}/></a> : value}</dd></div>)}</dl>
        </section>
        <button className="shop-stop" type="button" onClick={onDelete} disabled={busy}><Trash2 size={15}/> Delete forever</button>
      </aside>
    </div>
  </div>;
}
