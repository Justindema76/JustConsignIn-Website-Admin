import crypto from 'node:crypto';
import { supabaseUserRest } from './supabase.js';
import { decrypt, encrypt, signState } from './jciGoogle.js';

// JustConsignIn's own "Connect Facebook" sign-in for the Analytics page (read-only Page + Instagram numbers).
// Uses JustConsignIn's own Meta app (JCI_META_APP_ID / JCI_META_APP_SECRET / JCI_META_CONFIG_ID), shared with no other site.
// At connect time the owner's Page token for the JustConsignIn Page is stored encrypted in
// social_integrations (site justconsignin, provider meta), read and written with the admin's own login.

const SITE_KEY = 'justconsignin';
const PROVIDER = 'meta';
const GRAPH = 'https://graph.facebook.com/v23.0';
const CALLBACK_PATH = '/api/admin/jci-meta-callback';

const appId = () => String(process.env.JCI_META_APP_ID || '').trim();
const appSecret = () => String(process.env.JCI_META_APP_SECRET || '').trim();
const configId = () => String(process.env.JCI_META_CONFIG_ID || '').trim();
export const metaReady = () => Boolean(appId() && appSecret() && configId());
const callbackUrl = origin => `${origin}${CALLBACK_PATH}`;

export async function graph(path, token, step = 'Facebook') {
  const url = new URL(path.startsWith('http') ? path : `${GRAPH}/${path}`);
  if (token) url.searchParams.set('access_token', token);
  const response = await fetch(url);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) throw new Error(`${step}: ${data.error?.message || response.status}`);
  return data;
}

export function connectUrl(origin, userId) {
  const url = new URL('https://www.facebook.com/v23.0/dialog/oauth');
  url.searchParams.set('client_id', appId());
  url.searchParams.set('redirect_uri', callbackUrl(origin));
  url.searchParams.set('config_id', configId());
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('state', signState({ origin, userId, p: 'meta', exp: Date.now() + 15 * 60_000, n: crypto.randomBytes(8).toString('hex') }));
  return url.toString();
}

export async function finishConnect(origin, code, userToken) {
  const short = await graph(`oauth/access_token?client_id=${appId()}&redirect_uri=${encodeURIComponent(callbackUrl(origin))}&client_secret=${appSecret()}&code=${encodeURIComponent(code)}`, '', 'Facebook sign-in');
  const long = await graph(`oauth/access_token?grant_type=fb_exchange_token&client_id=${appId()}&client_secret=${appSecret()}&fb_exchange_token=${short.access_token}`, '', 'Facebook sign-in (lasting)');
  // A Page token made from a lasting user token does not expire.
  const pages = await graph('me/accounts?fields=id,name,link,access_token,instagram_business_account{id,username}&limit=100', long.access_token, 'Facebook Pages');
  const list = pages.data || [];
  const page = list.find(p => /just\s*consign/i.test(p.name || '')) || list[0];
  if (!page) throw new Error('No Facebook Page came back. Pick the JustConsignIn Page when Facebook asks.');
  const now = new Date().toISOString();
  const response = await supabaseUserRest(userToken, 'social_integrations?on_conflict=site_key,provider', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      site_key: SITE_KEY, provider: PROVIDER, connected: true, account_label: page.name,
      external_user_id: page.id, external_brand_id: page.instagram_business_account?.id || '', credentials: {},
      ...encrypt(page.access_token),
      metadata: { pageName: page.name, pageLink: page.link || '', instagram: page.instagram_business_account || null, pages: list.map(p => p.name) },
      connected_at: now, updated_at: now,
    }),
  });
  if (!response.ok) throw new Error((await response.json().catch(() => ({})))?.message || 'Unable to save the Facebook connection');
  return page.name;
}

export async function connectedPage(userToken) {
  const response = await supabaseUserRest(userToken, `social_integrations?site_key=eq.${SITE_KEY}&provider=eq.${PROVIDER}&select=*&limit=1`, { method: 'GET' });
  const rows = await response.json().catch(() => []);
  if (!response.ok) throw new Error(rows?.message || 'Unable to read the Facebook connection');
  const row = rows[0];
  const token = row?.connected ? decrypt(row) : '';
  if (!token) return null;
  return { token, pageId: row.external_user_id, igId: row.external_brand_id, meta: row.metadata || {} };
}
