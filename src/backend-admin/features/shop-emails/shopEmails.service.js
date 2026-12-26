import { adminFetch, parseJsonResponse } from '../../services/apiClient';

const call = async (token, method, body) => parseJsonResponse(await adminFetch('/api/admin/shop-emails', {
  method,
  ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
}, token), 'Shop Emails request failed');

export const loadShopEmails = token => call(token, 'GET');
export const saveShop = (token, values) => call(token, 'PATCH', values);
export const saveShopEmailSettings = (token, settings) => call(token, 'PATCH', { settings });
export const sendShopEmail = (token, lead) => call(token, 'POST', { id: lead.id, email: lead.email, subject: lead.draft_subject, message: lead.draft_body });
