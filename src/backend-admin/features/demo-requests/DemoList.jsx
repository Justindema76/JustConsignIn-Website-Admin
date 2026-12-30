import { Phone, Search } from 'lucide-react';
import { isFollowUpDue } from './conversation';
import { OTHER, STEPS, dayOf, isIn, isStoreReview, personOf, phoneOf, statusLabel, timeOf } from './demoSteps';

function Card({ request, onOpen }) {
  const facts = [['Shopify', request.shopify_status], ['Wants to see', request.interest], ['Email', request.email]];
  return <article className="shop-card">
    <div className="shop-card-top"><h4>{request.business_name || personOf(request)}</h4><span className="shop-offer demo-step">{statusLabel(request)}</span></div>
    <p className="shop-card-where">{isStoreReview(request) ? `Store review, asked ${dayOf(request.created_at)}` : `${personOf(request)}, asked ${dayOf(request.created_at)}`}</p>
    {request.message && <p className="shop-card-why demo-card-message">{request.message}</p>}
    <dl>{facts.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {request.phone && <div className="shop-links"><a href={`tel:${request.phone}`}><Phone size={14}/> {phoneOf(request.phone)}</a></div>}
    <div className="shop-card-dates">
      {request.reply_unseen && <b className="shop-email-new">New mail</b>}
      {request.scheduled_at && <span>Demo {timeOf(request.scheduled_at)}</span>}
      {request.next_step && <span>Next: {request.next_step}</span>}
      {request.follow_up_due && <span className={isFollowUpDue(request) ? 'due' : ''}>Follow up {dayOf(request.follow_up_due)}</span>}
    </div>
    <div className="shop-card-foot"><button className="site-admin-btn" type="button" onClick={() => onOpen(request.id)}>{request.reply_unseen ? 'Read reply' : 'Open'}</button></div>
  </article>;
}

// The page keeps `view`, so it is still set when you come back from a person.
export default function DemoList({ requests, view, setView, onOpen }) {
  const words = view.search.trim().toLowerCase();
  const matches = request => [personOf(request), request.business_name, request.email, request.phone, request.shopify_status, request.interest, request.message].join(' ').toLowerCase().includes(words);
  const shown = requests.filter(request => (words ? matches(request) : isIn(request, view.step)))
    .sort((a, b) => Boolean(b.reply_unseen) - Boolean(a.reply_unseen) || Boolean(isFollowUpDue(b)) - Boolean(isFollowUpDue(a)) || new Date(b.created_at) - new Date(a.created_at));
  const step = [...STEPS, ...OTHER].find(item => item.key === view.step);
  const button = (key, inside) => <button key={key} type="button" aria-pressed={!words && view.step === key} onClick={() => setView({ step: key, search: '' })}>{inside}</button>;
  const count = key => requests.filter(request => isIn(request, key)).length;

  return <>
    <div className="shop-steps" role="group" aria-label="Steps">{STEPS.map(({ key, label }) => button(key, <><strong>{count(key)}</strong><span>{label}</span></>))}</div>
    <div className="shop-tools">
      <div className="shop-other" role="group" aria-label="More lists">{OTHER.map(({ key, label }) => button(key, <>{label} <span>{count(key)}</span></>))}</div>
      <label className="shop-search"><Search size={16}/><input type="search" value={view.search} onChange={event => setView({ ...view, search: event.target.value })} placeholder="Search everyone" aria-label="Search everyone"/></label>
    </div>
    <div className="shop-list-head"><h2>{words ? `Search: ${view.search.trim()}` : step.label}</h2><p>{words ? `${shown.length} found` : step.copy}</p></div>
    {shown.length ? <div className="shop-cards">{shown.map(request => <Card key={request.id} request={request} onOpen={onOpen}/>)}</div>
      : <div className="site-admin-card site-admin-empty large">{words ? 'Nobody matches that.' : 'Nobody here right now.'}</div>}
  </>;
}
