import crypto from 'node:crypto';
import { supabaseUserRest } from './supabase.js';
import { decrypt, encrypt, signState } from './jciGoogle.js';

// JustConsignIn's own "Connect TikTok" sign-in for the Analytics page (read-only profile stats and public videos).
// Uses JustConsignIn's own TikTok app (JCI_TIKTOK_CLIENT_KEY / JCI_TIKTOK_CLIENT_SECRET), shared with no other site.
// The refresh token is stored encrypted in social_integrations (site justconsignin, provider tiktok),
// read and written with the admin's own login. TikTok rotates refresh tokens, so each new one is saved back.

const SITE_KEY = 'justconsignin';
const PROVIDER = 'tiktok';
const SCOPES = 'user.info.basic,user.info.stats,video.list';
const CALLBACK_PATH = '/api/admin/jci-tiktok-callback';
const clientKey = () => String(process.env.JCI_TIKTOK_CLIENT_KEY || '').trim();
const clientSecret = () => String(process.env.JCI_TIKTOK_CLIENT_SECRET || '').trim();
export const tiktokReady = () => Boolean(clientKey() && clientSecret());
const callbackUrl = origin => `${origin}${CALLBACK_PATH}`;

export function connectUrl(origin, userId) {
  const url = new URL('https://www.tiktok.com/v2/auth/authorize/');
  url.searchParams.set('client_key', clientKey());
  url.searchParams.set('scope', SCOPES);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('redirect_uri', callbackUrl(origin));
  url.searchParams.set('state', signState({ origin, userId, p: 'tiktok', exp: Date.now() + 15 * 60_000, n: crypto.randomBytes(8).toString('hex') }));
  return url.toString();
}

async function token(params, step) {
  const response = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_key: clientKey(), client_secret: clientSecret(), ...params }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error || !data.access_token) throw new Error(`${step}: ${data.error_description || data.error || response.status}`);
  return data;
}

async function save(userToken, data, label) {
  const now = new Date().toISOString();
  const response = await supabaseUserRest(userToken, 'social_integrations?on_conflict=site_key,provider', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      site_key: SITE_KEY, provider: PROVIDER, connected: true, ...(label ? { account_label: label } : {}),
      external_user_id: data.open_id || '', external_brand_id: '', credentials: {}, ...encrypt(data.refresh_token),
      metadata: { scopes: String(data.scope || SCOPES).split(',') }, ...(label ? { connected_at: now } : {}), updated_at: now,
    }),
  });
  if (!response.ok) throw new Error((await response.json().catch(() => ({})))?.message || 'Unable to save the TikTok connection');
}

export async function api(path, accessToken, body) {
  const response = await fetch(`https://open.tiktokapis.com/v2/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${accessToken}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || (data.error && data.error.code && data.error.code !== 'ok')) throw new Error(`TikTok: ${data.error?.message || response.status}`);
  return data.data || {};
}

export async function finishConnect(origin, code, userToken) {
  const data = await token({ code, grant_type: 'authorization_code', redirect_uri: callbackUrl(origin) }, 'TikTok sign-in');
  let label = 'TikTok';
  try {
    const info = await api('user/info/?fields=display_name,username', data.access_token);
    label = info.user?.username ? `@${info.user.username}` : info.user?.display_name || label;
  } catch { /* the name is only a label */ }
  await save(userToken, data, label);
  cache.value = { token: data.access_token, expires: Date.now() + (Number(data.expires_in) || 3600) * 1000 };
  return label;
}

const cache = { value: null };

export async function connectedToken(userToken) {
  if (!tiktokReady()) return null;
  const response = await supabaseUserRest(userToken, `social_integrations?site_key=eq.${SITE_KEY}&provider=eq.${PROVIDER}&select=*&limit=1`, { method: 'GET' });
  const rows = await response.json().catch(() => []);
  if (!response.ok) throw new Error(rows?.message || 'Unable to read the TikTok connection');
  const row = rows[0];
  const refresh = row?.connected ? decrypt(row) : '';
  if (!refresh) return null;
  if (cache.value && cache.value.expires > Date.now() + 60_000) return { token: cache.value.token, account: row.account_label };
  const data = await token({ grant_type: 'refresh_token', refresh_token: refresh }, 'TikTok sign-in (refresh)');
  if (data.refresh_token && data.refresh_token !== refresh) await save(userToken, data, '');
  cache.value = { token: data.access_token, expires: Date.now() + (Number(data.expires_in) || 3600) * 1000 };
  return { token: data.access_token, account: row.account_label };
}
