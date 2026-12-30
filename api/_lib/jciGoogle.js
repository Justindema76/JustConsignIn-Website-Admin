import crypto from 'node:crypto';
import { supabaseSecret, supabaseUserRest } from './supabase.js';
import { googleJson } from './ga4.js';

// JustConsignIn's own "Connect Google" sign-in for the Analytics page.
// The site owner signs in once with their Google login (read-only Analytics + Search Console);
// the refresh token is stored encrypted in social_integrations (site justconsignin, provider google).
// That table is granted to signed-in admins only (not the server key), so it is read and written with the admin's own login token.
// Uses JustConsignIn's own Google Cloud client (JCI_GOOGLE_OAUTH_* env vars), shared with no other site.

const SITE_KEY = 'justconsignin';
const PROVIDER = 'google';
export const YOUTUBE_SCOPES = ['https://www.googleapis.com/auth/youtube.readonly', 'https://www.googleapis.com/auth/yt-analytics.readonly'];
const SCOPES = ['openid', 'email', 'https://www.googleapis.com/auth/analytics.readonly', 'https://www.googleapis.com/auth/webmasters.readonly', ...YOUTUBE_SCOPES];
const CALLBACK_PATH = '/api/admin/jci-google-callback';

const clientId = () => String(process.env.JCI_GOOGLE_OAUTH_CLIENT_ID || '').trim();
const clientSecret = () => String(process.env.JCI_GOOGLE_OAUTH_CLIENT_SECRET || '').trim();
export const oauthReady = () => Boolean(clientId() && clientSecret());

const key = purpose => crypto.createHash('sha256').update(`justconsignin:google:${purpose}:${supabaseSecret()}`).digest();

function encrypt(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key('token'), iv);
  const data = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  return { secret_ciphertext: data.toString('base64'), secret_iv: iv.toString('base64'), secret_tag: cipher.getAuthTag().toString('base64') };
}

function decrypt(row) {
  if (!row?.secret_ciphertext || !row.secret_iv || !row.secret_tag) return '';
  const decipher = crypto.createDecipheriv('aes-256-gcm', key('token'), Buffer.from(row.secret_iv, 'base64'));
  decipher.setAuthTag(Buffer.from(row.secret_tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(row.secret_ciphertext, 'base64')), decipher.final()]).toString('utf8');
}

// Signed, short-lived state so the callback knows the sign-in was started by an owner from this admin.
function signState(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', key('state')).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function readState(state) {
  const [body, sig] = String(state || '').split('.');
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', key('state')).update(body).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  return payload.exp > Date.now() ? payload : null;
}

const callbackUrl = origin => `${origin}${CALLBACK_PATH}`;

export function connectUrl(origin, userId) {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', clientId());
  url.searchParams.set('redirect_uri', callbackUrl(origin));
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', SCOPES.join(' '));
  url.searchParams.set('access_type', 'offline');
  url.searchParams.set('prompt', 'consent');
  url.searchParams.set('include_granted_scopes', 'true');
  url.searchParams.set('state', signState({ origin, userId, exp: Date.now() + 15 * 60_000, n: crypto.randomBytes(8).toString('hex') }));
  return url.toString();
}

async function readRow(userToken) {
  const response = await supabaseUserRest(userToken, `social_integrations?site_key=eq.${SITE_KEY}&provider=eq.${PROVIDER}&select=*&limit=1`, { method: 'GET' });
  const rows = await response.json().catch(() => []);
  if (!response.ok) throw new Error(rows?.message || 'Unable to read the Google connection');
  return rows[0] || null;
}

export async function finishConnect(origin, code, userToken) {
  const tokens = await googleJson(await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: clientId(), client_secret: clientSecret(), redirect_uri: callbackUrl(origin), grant_type: 'authorization_code' }),
  }), 'Google sign-in');
  if (!tokens.refresh_token) throw new Error('Google did not return a lasting sign-in. Try Connect Google again.');
  let email = '';
  try {
    const info = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${tokens.access_token}` } }).then(r => r.json());
    email = info?.email || '';
  } catch { /* the email is only a label */ }
  const now = new Date().toISOString();
  const response = await supabaseUserRest(userToken, 'social_integrations?on_conflict=site_key,provider', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      site_key: SITE_KEY, provider: PROVIDER, connected: true, account_label: email || 'Google',
      external_user_id: '', external_brand_id: '', credentials: {}, ...encrypt(tokens.refresh_token),
      metadata: { scopes: String(tokens.scope || SCOPES.join(' ')).split(' ') }, connected_at: now, updated_at: now,
    }),
  });
  if (!response.ok) throw new Error((await response.json().catch(() => ({})))?.message || 'Unable to save the Google connection');
  cache.value = { token: tokens.access_token, account: email || 'Google', scopes: String(tokens.scope || '').split(' '), expires: Date.now() + (Number(tokens.expires_in) || 3000) * 1000 };
  return email;
}

const cache = { value: null };

// Access token from the owner's stored Google sign-in, or null when nobody has connected yet.
export async function connectedToken(userToken) {
  if (!oauthReady()) return null;
  if (cache.value && cache.value.expires > Date.now() + 60_000) return { token: cache.value.token, account: cache.value.account, scopes: cache.value.scopes || [] };
  const row = await readRow(userToken);
  const refresh = row?.connected ? decrypt(row) : '';
  if (!refresh) return null;
  const data = await googleJson(await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ refresh_token: refresh, client_id: clientId(), client_secret: clientSecret(), grant_type: 'refresh_token' }),
  }), 'Google sign-in (connected account)');
  cache.value = { token: data.access_token, account: row.account_label, scopes: String(data.scope || '').split(' '), expires: Date.now() + (Number(data.expires_in) || 3000) * 1000 };
  return { token: data.access_token, account: row.account_label, scopes: cache.value.scopes };
}
