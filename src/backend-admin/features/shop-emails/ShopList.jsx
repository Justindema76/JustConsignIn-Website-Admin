import { useState } from 'react';
import { ChevronRight } from 'lucide-react';

// What to offer a shop. The to-do list is split up this way.
export const OFFERS = {
  redesign: { label: 'Website redesign', title: 'Redesign their website', copy: 'They have a website, but it needs work. Offer the redesign first, then your app.' },
  new_site: { label: 'New website', title: 'Build them a website', copy: 'No website, or it doesn’t work.' },
  app: { label: 'Your app', title: 'Offer your app', copy: 'Their website is already good.' },
};

export const usesNow = lead => [
  lead.on_shopify ? 'Shopify' : lead.website && !lead.website.includes('facebook.com') ? 'Not on Shopify' : 'No website',
  lead.current_tool,
].filter(Boolean);

const isReady = lead => lead.status === 'draft';
// Ready ones first, then the ones close to home.
const byNext = (a, b) => isReady(b) - isReady(a) || Boolean(b.nearby) - Boolean(a.nearby) || b.score - a.score || a.name.localeCompare(b.name);
const byNewest = (a, b) => Boolean(b.reply_unseen) - Boolean(a.reply_unseen) || String(b.sent_at || '').localeCompare(String(a.sent_at || ''));
const date = value => new Date(value).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });

const SHOW = [
  ['all', 'All', () => true],
  ['ready', 'Ready to send', isReady],
  ['address', 'Needs an email address', lead => lead.status === 'new' && !lead.email],
  ['check', 'Check first', lead => lead.status === 'new' && Boolean(lead.email)],
  ['near', 'Near you', lead => lead.nearby],
];

function Table({ leads, showOffer, labelOf, onOpen }) {
  return <div className="site-admin-card shop-table">
    <div className="shop-line shop-line-head" aria-hidden="true"><span>Shop</span><span>What I found</span><span>They use now</span><span>How to reach them</span><span>Status</span><span/></div>
    {leads.map(lead => <button key={lead.id} type="button" className="shop-line" onClick={() => onOpen(lead.id)}>
      <span className="shop-line-name"><strong>{lead.name}</strong><small>{lead.city}{lead.nearby && <em>Near you</em>}</small><small>{lead.sells}</small></span>
      <span className="shop-line-why">{showOffer && <b>{OFFERS[lead.offer]?.label}</b>}{lead.why}</span>
      <span className="shop-line-uses" data-label="They use now">{usesNow(lead).map(item => <span key={item}>{item}</span>)}</span>
      <span className="shop-line-reach" data-label="How to reach them">{lead.email && <span>{lead.email}</span>}{lead.reach && <span>{lead.reach}</span>}{!lead.email && !lead.reach && 'Nothing found yet'}</span>
      <span className="shop-line-status">{lead.reply_unseen && <span className="shop-email-new">New mail</span>}<span className={`shop-email-status ${lead.status}`}>{labelOf(lead)}</span>{lead.sent_at && <small>{date(lead.sent_at)}</small>}</span>
      <ChevronRight size={18} className="shop-line-go"/>
    </button>)}
  </div>;
}

export default function ShopList({ leads, grouped, labelOf, onOpen }) {
  const [show, setShow] = useState('all');
  if (!grouped) return <Table leads={[...leads].sort(byNewest)} showOffer labelOf={labelOf} onOpen={onOpen}/>;
  const rows = leads.filter(SHOW.find(([key]) => key === show)[2]);
  return <>
    <div className="shop-show" role="group" aria-label="Show">{SHOW.map(([key, label, test]) => <button key={key} type="button" aria-pressed={show === key} onClick={() => setShow(key)}>{label} <span>{leads.filter(test).length}</span></button>)}</div>
    {Object.entries(OFFERS).map(([key, { title, copy }]) => {
      const group = rows.filter(lead => lead.offer === key).sort(byNext);
      return group.length > 0 && <section key={key} className="shop-group">
        <h2>{title} <span>{group.length}</span></h2><p>{copy}</p>
        <Table leads={group} labelOf={labelOf} onOpen={onOpen}/>
      </section>;
    })}
    {!rows.length && <div className="site-admin-card site-admin-empty large">No shops here.</div>}
  </>;
}
