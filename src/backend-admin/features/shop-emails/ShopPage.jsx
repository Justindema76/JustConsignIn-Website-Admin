import { Send } from 'lucide-react';
import { ShopLinks } from './ShopList';
import ShopReplies from './ShopReplies';
import { OFFERS, lastContact, stepLabel, stepOf, usesNow } from './shopSteps';

const PATH = [['draft', 'Email'], ['sent', 'Waiting for a reply'], ['replied', 'They wrote back'], ['demo', 'Demo booked'], ['won', 'Customer']];

// How far along the shop is. Clicking a step moves the shop there.
function Path({ lead, movable, busy, onMove }) {
  const now = PATH.findIndex(([key]) => key === (lead.status === 'new' ? 'draft' : lead.status));
  return <div className="shop-path" role="group" aria-label="Step">{PATH.map(([key, label], index) => {
    const canClick = movable && index !== now && !(key === 'draft' && lead.sent_at);
    return <button key={key} type="button" className={index < now ? 'done' : ''} aria-current={index === now ? 'step' : undefined} disabled={!canClick || busy} onClick={() => onMove(key)}>{label}</button>;
  })}</div>;
}

// The first email, before it goes out.
function FirstEmail({ lead, form, setField, busy, missing, dirty, onSend, onSave, onSkip }) {
  const row = (key, label, type) => <label className="shop-mail-row"><span>{label}</span><input type={type} value={form[key] || ''} onChange={event => setField(key, event.target.value)}/></label>;
  return <section className="shop-mail" aria-label="First email">
    <div className="shop-mail-head"><h3>{form.draft_body ? 'Your first email' : 'Write the first email'}</h3></div>
    {row('email', 'To', 'email')}
    {row('email_source_url', 'Found on', 'url')}
    {row('draft_subject', 'Subject', 'text')}
    <textarea className="shop-mail-body" rows="16" aria-label="Email" value={form.draft_body || ''} onChange={event => setField('draft_body', event.target.value)}/>
    <p className="shop-mail-foot">Your mailing address and an unsubscribe link are added at the bottom.{form.email_source_url && <> <a href={form.email_source_url} target="_blank" rel="noreferrer">See where they list this address</a>{lead.email_checked_at ? `, checked ${lead.email_checked_at}.` : '.'}</>}</p>
    <div className="shop-mail-actions">
      <button className="site-admin-btn" type="button" onClick={onSend} disabled={busy || Boolean(missing)}><Send size={16}/> {busy === 'send' ? 'Sending…' : 'Approve and send'}</button>
      <button className="site-admin-btn secondary" type="button" onClick={onSave} disabled={busy || !dirty}>Save changes</button>
      <button className="site-admin-btn secondary" type="button" onClick={onSkip} disabled={busy}>Skip this shop</button>
      {missing && <p>{missing}</p>}
    </div>
  </section>;
}

export default function ShopPage({ lead, form, setField, busy, dirty, locked, canWrite, missing, onSend, onSave, onSkip, onMove, replies }) {
  // Back to the start: ready if an email is written, else still to be written.
  const start = lead.email && lead.draft_body ? 'draft' : 'new';
  const moveTo = status => onMove(status === 'draft' ? start : status);
  const closed = stepOf(lead) === 'closed';
  const facts = [['Sells', lead.sells || 'Not known yet'], ['Uses now', usesNow(lead).join(', ')], ['Email', lead.email], ['Last contact', lastContact(lead) || 'Not contacted yet']];
  return <div className="shop-page">
    <header className="shop-hero">
      <div className="shop-hero-top"><div><h2>{lead.name}</h2><p>{lead.address ? `${lead.address}, ` : ''}{lead.city}</p></div><span className={`shop-offer ${lead.offer}`}>{OFFERS[lead.offer]}</span></div>
      <ShopLinks lead={lead}/>
      {closed ? <div className="shop-closed"><strong>{lead.status === 'unsubscribed' ? 'Unsubscribed. They can’t be emailed.' : stepLabel(lead)}</strong>{!locked && <button type="button" className="site-admin-btn secondary" disabled={busy} onClick={() => moveTo(lead.sent_at ? 'sent' : 'draft')}>Bring back</button>}</div>
        : <Path lead={lead} movable={!locked} busy={Boolean(busy)} onMove={moveTo}/>}
    </header>

    <div className="shop-columns">
      <main>
        {lead.last_error && <div className="site-admin-alert error">Last try failed: {lead.last_error}</div>}
        {canWrite && <FirstEmail {...{ lead, form, setField, busy, missing, dirty, onSend, onSave, onSkip }}/>}
        {lead.sent_at && <ShopReplies key={lead.id} lead={lead} {...replies}/>}
        {!canWrite && !lead.sent_at && <section className="shop-mail shop-mail-none"><h3>No emails with this shop yet</h3><p>{closed ? 'You skipped this one.' : 'You contacted them another way. Keep what they said in your notes.'}</p></section>}
      </main>
      <aside className="shop-side">
        <section>
          <h3>Your notes</h3>
          <textarea rows="5" aria-label="Notes" placeholder="Who you spoke to, what they said" value={form.admin_notes || ''} disabled={locked} onChange={event => setField('admin_notes', event.target.value)}/>
          <label><span>Follow up on</span><input type="date" value={form.follow_up_on || ''} disabled={locked} onChange={event => setField('follow_up_on', event.target.value)}/></label>
          <label><span>Offer them</span><select value={form.offer || ''} disabled={locked} onChange={event => setField('offer', event.target.value)}>{Object.entries(OFFERS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          {dirty && !locked && <button className="site-admin-btn" type="button" onClick={onSave} disabled={busy}>Save changes</button>}
        </section>
        <section>
          <h3>About this shop</h3>
          <p className="shop-why">{lead.why}</p>
          <dl>{facts.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </section>
        {!canWrite && !locked && !closed && <button className="shop-stop" type="button" disabled={busy} onClick={() => onMove('not_interested')}>They’re not interested</button>}
      </aside>
    </div>
  </div>;
}
