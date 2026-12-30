import { isFollowUpDue } from './conversation';

// Where a demo request is. The list, the banner and the counts all use these same words.
export const STEPS = [
  { key: 'new', label: 'New', copy: 'Nobody has answered these yet. Reply to them first.' },
  { key: 'contacted', label: 'Contacted', copy: 'You wrote or called. No demo booked yet.' },
  { key: 'scheduled', label: 'Demo booked', copy: 'They have a day and time.' },
  { key: 'completed', label: 'Demo done', copy: 'You showed them the app.' },
];
export const OTHER = [
  { key: 'all', label: 'Everyone', copy: 'Everyone who asked, newest first.' },
  { key: 'due', label: 'Follow up today', copy: 'You picked today or earlier to get back to them.' },
  { key: 'reviews', label: 'Store reviews', copy: 'Shops that sent their website from the Store redesign page for a free review.' },
  { key: 'archived', label: 'Archived', copy: 'Put away. You can bring them back.' },
];
export const statusOf = request => request.status || 'new';
export const statusLabel = request => [...STEPS, ...OTHER].find(step => step.key === statusOf(request))?.label || statusOf(request);
// Store review requests come from the Store redesign page on justconsignin.com (interest 'Store redesign').
export const isStoreReview = request => request.interest === 'Store redesign';
export const isIn = (request, key) => (key === 'all' ? statusOf(request) !== 'archived' : key === 'due' ? isFollowUpDue(request) : key === 'reviews' ? isStoreReview(request) && statusOf(request) !== 'archived' : statusOf(request) === key);
export const personOf = request => [request.first_name, request.last_name].filter(Boolean).join(' ');

// 4035550100 reads as 403-555-0100. Anything else is shown as typed.
export const phoneOf = value => String(value || '').replace(/^\s*(?:\+?1[\s.-]?)?\(?(\d{3})\)?[\s.-]?(\d{3})[\s.-]?(\d{4})\s*$/, '$1-$2-$3');

export const dayOf = value => {
  const date = new Date(String(value).length === 10 ? `${value}T12:00:00` : value);
  const year = date.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' };
  return date.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', ...year });
};
export const timeOf = value => `${dayOf(value)}, ${new Date(value).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' })}`;
