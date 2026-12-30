import { Facebook, Globe, LayoutGrid, List, Mail, MessageSquare, Phone, Search } from 'lucide-react';
import { AREAS, OFFERS, OTHER, STEPS, areaOf, isDue, isIn, lastContact, shortDate, stepLabel, stepOf, usesNow } from './shopSteps';

const LINKS = [
  ['website', 'Website', Globe, lead => (lead.website?.includes('facebook.com') ? '' : lead.website)],
  ['facebook', 'Facebook', Facebook, lead => lead.facebook_url],
  ['contact', 'Contact form', MessageSquare, lead => lead.contact_url],
];
export function ShopLinks({ lead }) {
  return <div className="shop-links">
    {LINKS.map(([key, label, Icon, url]) => url(lead) && <a key={key} href={url(lead)} target="_blank" rel="noreferrer"><Icon size={14}/> {label}</a>)}
    {lead.phone && <a href={`tel:${lead.phone}`}><Phone size={14}/> {lead.phone}</a>}
  </div>;
}

const NEXT = { ready: 'Read and send', talking: 'Read replies' };
const nextOf = lead => NEXT[stepOf(lead)] || 'Open';
const byOrder = (a, b) => Boolean(b.reply_unseen) - Boolean(a.reply_unseen) || Boolean(isDue(b)) - Boolean(isDue(a)) || b.score - a.score || a.name.localeCompare(b.name);

function Dates({ lead }) {
  const contact = lastContact(lead);
  return <>{lead.reply_unseen && <b className="shop-email-new">New mail</b>}{contact && <span>{contact}</span>}{lead.follow_up_on && <span className={isDue(lead) ? 'due' : ''}>Follow up {shortDate(lead.follow_up_on)}</span>}</>;
}

function Card({ lead, showStep, onOpen, onContacted }) {
  const step = stepOf(lead);
  return <article className="shop-card">
    <div className="shop-card-top"><h4>{lead.name}</h4><span className={`shop-offer ${lead.offer}`}>{OFFERS[lead.offer]}</span></div>
    <p className="shop-card-where">{lead.address ? `${lead.address}, ` : ''}{lead.city}</p>
    <p className="shop-card-why">{lead.why}</p>
    <dl><div><dt>Sells</dt><dd>{lead.sells || 'Not known yet'}</dd></div><div><dt>Uses now</dt><dd>{usesNow(lead).join(', ')}</dd></div>{lead.email && <div><dt>Email</dt><dd>{lead.email}</dd></div>}</dl>
    <ShopLinks lead={lead}/>
    <div className="shop-card-dates">{showStep && <b>{stepLabel(lead)}</b>}<Dates lead={lead}/></div>
    <div className="shop-card-foot">
      <button className={`site-admin-btn ${step === 'ready' ? '' : 'secondary'}`} type="button" onClick={() => onOpen(lead.id)}>{step === 'ready' && <Mail size={14}/>} {nextOf(lead)}</button>
      {!['closed', 'won'].includes(step) && <label><input type="checkbox" checked={['waiting', 'talking'].includes(step)} disabled={Boolean(lead.sent_at) || step === 'talking'} onChange={event => onContacted(lead, event.target.checked)}/> Contacted</label>}
    </div>
  </article>;
}

function Table({ leads, onOpen }) {
  return <div className="site-admin-card shop-table">
    <div className="shop-line shop-line-head" aria-hidden="true"><span>Shop</span><span>Offer them</span><span>What I found</span><span>Uses now</span><span>Reach them</span><span>Step</span></div>
    {leads.map(lead => <button key={lead.id} type="button" className="shop-line" onClick={() => onOpen(lead.id)}>
      <span><strong>{lead.name}</strong><small>{lead.city}</small></span>
      <span>{OFFERS[lead.offer]}</span>
      <span className="shop-line-why">{lead.why}</span>
      <span data-label="Uses now">{usesNow(lead).map(item => <span key={item}>{item}</span>)}</span>
      <span data-label="Reach them">{[lead.email, lead.phone].filter(Boolean).map(item => <span key={item}>{item}</span>)}{!lead.email && !lead.phone && (lead.contact_url ? 'Contact form' : 'Nothing found yet')}</span>
      <span className="shop-line-step"><b>{stepLabel(lead)}</b><Dates lead={lead}/></span>
    </button>)}
  </div>;
}

// The page keeps `view` so it is still set when you come back from a shop.
export default function ShopList({ leads, view, setView, onOpen, onContacted }) {
  const set = values => setView(now => ({ ...now, ...values }));
  const count = key => leads.filter(lead => isIn(lead, key)).length;
  const words = view.search.trim().toLowerCase();
  // A search looks through every shop, whatever step or area is picked.
  const matches = lead => [lead.name, lead.city, lead.address, lead.sells, lead.why, lead.current_tool, lead.email, lead.phone].join(' ').toLowerCase().includes(words);
  const inStep = leads.filter(lead => (words ? matches(lead) : isIn(lead, view.step)) && (!view.offer || lead.offer === view.offer));
  const shown = words || view.area === 'all' ? inStep : inStep.filter(lead => areaOf(lead) === view.area);
  const step = [...STEPS, ...OTHER].find(item => item.key === view.step);
  const pick = key => set({ step: key, area: 'all', search: '' });

  return <>
    <div className="shop-steps" role="group" aria-label="Steps">{STEPS.map(({ key, label }) => <button key={key} type="button" aria-pressed={!words && view.step === key} onClick={() => pick(key)}><strong>{count(key)}</strong><span>{label}</span></button>)}</div>

    <div className="shop-tools">
      <div className="shop-other" role="group" aria-label="More lists">{OTHER.map(({ key, label }) => <button key={key} type="button" aria-pressed={!words && view.step === key} onClick={() => pick(key)}>{label} <span>{count(key)}</span></button>)}</div>
      <label className="shop-search"><Search size={16}/><input type="search" value={view.search} onChange={event => set({ search: event.target.value })} placeholder="Search all shops" aria-label="Search all shops"/></label>
      <select value={view.offer} onChange={event => set({ offer: event.target.value })} aria-label="What to offer"><option value="">Any offer</option>{Object.entries(OFFERS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
      <div className="shop-layout" role="group" aria-label="Show as"><button type="button" aria-pressed={view.layout === 'cards'} onClick={() => set({ layout: 'cards' })}><LayoutGrid size={15}/> Cards</button><button type="button" aria-pressed={view.layout === 'list'} onClick={() => set({ layout: 'list' })}><List size={15}/> List</button></div>
    </div>

    {!words && <div className="shop-areas" role="group" aria-label="Area">{[['all', 'All areas'], ...AREAS].map(([key, label]) => {
      const total = key === 'all' ? inStep.length : inStep.filter(lead => areaOf(lead) === key).length;
      return (total > 0 || key === 'all' || key === view.area) && <button key={key} type="button" aria-pressed={view.area === key} onClick={() => set({ area: key })}>{label} <span>{total}</span></button>;
    })}</div>}

    <div className="shop-list-head"><h2>{words ? `Search: ${view.search.trim()}` : step.label}</h2><p>{words ? `${shown.length} found` : step.copy}</p></div>
    {!shown.length && <div className="site-admin-card site-admin-empty large">{words ? 'No shop matches that.' : 'No shops here right now.'}</div>}
    {AREAS.map(([key, label]) => {
      const group = shown.filter(lead => areaOf(lead) === key).sort(byOrder);
      return group.length > 0 && <section key={key} className="shop-area">
        <h3>{label}</h3>
        {view.layout === 'list' ? <Table leads={group} onOpen={onOpen}/> : <div className="shop-cards">{group.map(lead => <Card key={lead.id} lead={lead} showStep={Boolean(words) || ['all', 'due'].includes(view.step)} onOpen={onOpen} onContacted={onContacted}/>)}</div>}
      </section>;
    })}
  </>;
}
