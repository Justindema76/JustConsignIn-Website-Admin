import { CalendarClock, Phone, Trash2 } from 'lucide-react';
import DemoRequestConversation from './components/DemoRequestConversation';
import DemoRequestScheduler from './components/DemoRequestScheduler';
import { STEPS, dayOf, personOf, phoneOf, statusOf, timeOf } from './demoSteps';

function Booked({ request }) {
  const place = request.scheduled_location;
  return <section className="demo-booked">
    <h3><CalendarClock size={18}/> Demo {timeOf(request.scheduled_at)}</h3>
    <p>{request.scheduled_duration_minutes || 30} minutes, {request.scheduled_timezone || 'America/Toronto'} time</p>
    {place && <p>{/^https?:\/\//i.test(place) ? <a href={place} target="_blank" rel="noreferrer">{place}</a> : place}</p>}
    {request.scheduled_notes && <p>You told them: {request.scheduled_notes}</p>}
  </section>;
}

export default function DemoPage({ request, accessToken, form, setField, dirty, busy, scheduling, setScheduling, onSave, onMove, onDelete, onScheduled, conversation }) {
  const now = STEPS.findIndex(step => step.key === statusOf(request));
  const archived = statusOf(request) === 'archived';
  const facts = [
    ['Wants to see', request.interest], ['Shopify', request.shopify_status], ['Email', request.email], ['Phone', phoneOf(request.phone)],
    ['Asked', timeOf(request.created_at)], ['Came from', [request.utm_campaign || request.utm_source, request.source_path === '/' ? 'Home page' : request.source_path].filter(Boolean).join(', ') || 'Not known'],
  ];
  return <div className="shop-page">
    <header className="shop-hero">
      <div className="shop-hero-top"><div><h2>{request.business_name || personOf(request)}</h2><p>{personOf(request)}, asked for a demo {dayOf(request.created_at)}</p></div></div>
      <div className="shop-links">
        {request.phone && <a href={`tel:${request.phone}`}><Phone size={14}/> {phoneOf(request.phone)}</a>}
        <button type="button" aria-expanded={scheduling} onClick={() => setScheduling(!scheduling)}><CalendarClock size={14}/> {scheduling ? 'Close booking' : request.scheduled_at ? 'Change demo time' : 'Book a demo'}</button>
      </div>
      {archived ? <div className="shop-closed"><strong>Archived</strong><button type="button" className="site-admin-btn secondary" disabled={busy} onClick={() => onMove(request.contacted_at ? 'contacted' : 'new')}>Bring back</button></div>
        : <div className="shop-path demo-path" role="group" aria-label="Step">{STEPS.map(({ key, label }, index) => <button key={key} type="button" className={index < now ? 'done' : ''} aria-current={index === now ? 'step' : undefined} disabled={busy || index === now} onClick={() => onMove(key)}>{label}</button>)}</div>}
    </header>

    <div className="shop-columns">
      <main className="demo-main">
        {scheduling && <DemoRequestScheduler request={request} accessToken={accessToken} onCancel={() => setScheduling(false)} onScheduled={onScheduled}/>}
        {request.scheduled_at && !scheduling && <Booked request={request}/>}
        <DemoRequestConversation key={request.id} request={request} accessToken={accessToken} {...conversation}/>
      </main>
      <aside className="shop-side">
        <section>
          <h3>What’s next</h3>
          <label><span>Next step</span><input value={form.next} maxLength="300" onChange={event => setField('next', event.target.value)} placeholder="Call, send demo times"/></label>
          <label><span>Follow up on</span><input type="date" value={form.due} onChange={event => setField('due', event.target.value)}/></label>
          {dirty && <button className="site-admin-btn" type="button" onClick={onSave} disabled={busy}>Save changes</button>}
        </section>
        <section>
          <h3>About them</h3>
          <dl>{facts.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </section>
        {!archived && <button className="demo-archive" type="button" disabled={busy} onClick={() => onMove('archived')}>Archive</button>}
        <button className="shop-stop" type="button" onClick={onDelete} disabled={busy}><Trash2 size={15}/> Delete forever</button>
      </aside>
    </div>
  </div>;
}
