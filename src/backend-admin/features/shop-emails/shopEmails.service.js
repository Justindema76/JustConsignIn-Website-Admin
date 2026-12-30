import { adminFetch, parseJsonResponse } from '../../services/apiClient';

const call = async (token, method, body) => parseJsonResponse(await adminFetch('/api/admin/shop-emails', {
  method,
  ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
}, token), 'Shop Emails request failed');

const replies = async (token, query) => parseJsonResponse(await adminFetch(`/api/admin/shop-email-replies${query}`, { method: 'GET' }, token), 'Unable to load the replies');

export const checkShopReplies = token => replies(token, '');
export const loadShopReplies = (token, leadId, checkNow = false) => replies(token, `?leadId=${leadId}${checkNow ? '&check=now' : ''}`);
export const sendShopReply = async (token, values) => parseJsonResponse(await adminFetch('/api/admin/shop-email-replies', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values),
}, token), 'Unable to send the reply');
export const loadShopEmails = token => call(token, 'GET');
export const saveShop = (token, values) => call(token, 'PATCH', values);
export const saveShopEmailSettings = (token, settings) => call(token, 'PATCH', { settings });
export const sendShopEmail = (token, lead) => call(token, 'POST', { id: lead.id, email: lead.email, subject: lead.draft_subject, message: lead.draft_body });
