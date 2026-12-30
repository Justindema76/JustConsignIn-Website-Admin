// The first six are the way through the program. The others sit beside it.
export const PATH = [['new', 'New'], ['contacted', 'Contacted'], ['demo', 'Demo'], ['accepted', 'Accepted'], ['installed', 'Installed'], ['active', 'Testing']];
export const STATUSES = [['new', 'New'], ['reviewing', 'Reviewing'], ...PATH.slice(1), ['completed', 'Finished'], ['waitlist', 'Waitlist'], ['declined', 'Declined']];
export const STEPS = [
  { key: 'new', label: 'New', copy: 'They signed up and are waiting for you.', has: ['new', 'reviewing'] },
  { key: 'talking', label: 'Talking', copy: 'You contacted them or booked a demo.', has: ['contacted', 'demo'] },
  { key: 'accepted', label: 'Accepted', copy: 'They have a free spot.', has: ['accepted', 'installed'] },
  { key: 'active', label: 'Testing', copy: 'They are using the app in their shop.', has: ['active'] },
];
export const OTHER = [
  { key: 'all', label: 'Everyone', copy: 'Everyone who signed up and isn’t finished or declined.', has: ['new', 'reviewing', 'contacted', 'demo', 'accepted', 'installed', 'active', 'waitlist'] },
  { key: 'waitlist', label: 'Waitlist', copy: 'Good shops to come back to.', has: ['waitlist'] },
  { key: 'done', label: 'Finished or declined', copy: 'Nothing left to do.', has: ['completed', 'declined'] },
];
export const statusOf = partner => partner.status || 'new';
export const statusLabel = partner => STATUSES.find(([key]) => key === statusOf(partner))?.[1] || statusOf(partner);
export const isIn = (partner, key) => [...STEPS, ...OTHER].find(step => step.key === key).has.includes(statusOf(partner));
export const personOf = partner => [partner.first_name, partner.last_name].filter(Boolean).join(' ');

export const PARTNER_PAGE = 'https://www.justconsignin.com/partner-program';
// The website reads these and fills in the shop's name on the form.
export function inviteLink(shop) {
  const business = String(shop || '').trim();
  if (!business) return '';
  const source = business.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
  return `${PARTNER_PAGE}?${new URLSearchParams({ invite: '1', business, source })}`;
}
