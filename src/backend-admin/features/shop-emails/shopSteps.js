// Where a shop is, from first look to customer. Every page part uses these same words.
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
const daysSince = value => Math.floor((Date.now() - new Date(value)) / 86400000);

export const STEPS = [
  { key: 'ready', label: 'Ready to email', copy: 'The email is written. Read it, then send it.' },
  { key: 'address', label: 'Needs an email address', copy: 'No email on their website. Call them, or use their contact form or Facebook.' },
  { key: 'check', label: 'Check first', copy: 'They may have closed. Check before you email.' },
  { key: 'waiting', label: 'Waiting for a reply', copy: 'You contacted them. Nothing back yet.' },
  { key: 'talking', label: 'Talking', copy: 'They wrote back or booked a demo.' },
  { key: 'won', label: 'Customers', copy: 'They signed up.' },
];
export const OTHER = [
  { key: 'all', label: 'All shops', copy: 'Every shop you are working on.' },
  { key: 'due', label: 'Follow up today', copy: 'You picked today or earlier to get back to them.' },
  { key: 'closed', label: 'Not interested', copy: 'Skipped, not interested, or unsubscribed.' },
];
const BY_STATUS = { draft: 'ready', sending: 'ready', sent: 'waiting', replied: 'talking', demo: 'talking', won: 'won', not_interested: 'closed', unsubscribed: 'closed' };
export const stepOf = lead => BY_STATUS[lead.status] || (lead.email && lead.draft_body ? 'check' : 'address');
export const stepLabel = lead => [...STEPS, ...OTHER].find(step => step.key === stepOf(lead)).label;
export const isDue = lead => Boolean(lead.follow_up_on) && lead.follow_up_on <= today() && !['won', 'closed'].includes(stepOf(lead));
export const isIn = (lead, key) => (key === 'all' ? stepOf(lead) !== 'closed' : key === 'due' ? isDue(lead) : stepOf(lead) === key);

// Close to home first.
export const AREAS = [
  ['hamilton', 'Hamilton'], ['burlington', 'Burlington & Oakville'], ['toronto', 'Toronto'], ['guelph', 'Guelph, Waterloo & area'],
  ['southwest', 'Southwestern Ontario'], ['east', 'Central & Eastern Ontario'], ['north', 'Northern Ontario'], ['away', 'Outside Ontario'],
];
export const areaOf = lead => (AREAS.some(([key]) => key === lead.area) ? lead.area : 'away');

// Everyone is offered the app. The label says whether they need a website too.
export const OFFERS = { redesign: 'Redesign + app', new_site: 'New website + app', app: 'App only' };

export const usesNow = lead => [
  lead.on_shopify ? 'Shopify' : lead.website && !lead.website.includes('facebook.com') ? 'Not on Shopify' : 'No website',
  lead.current_tool,
].filter(Boolean);

export const shortDate = value => new Date(value.length === 10 ? `${value}T12:00:00` : value).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
export function lastContact(lead) {
  if (!lead.sent_at) return stepOf(lead) === 'waiting' ? 'Contacted' : '';
  const days = daysSince(lead.sent_at);
  return `Emailed ${shortDate(lead.sent_at)}${stepOf(lead) === 'waiting' && days >= 7 ? `, no reply in ${days} days` : ''}`;
}
