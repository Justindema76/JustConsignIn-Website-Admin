import { requireSiteAccess } from '../_lib/websiteAdmin.js';
import { batch, byRange, googleJson, isoDate, rows } from '../_lib/ga4.js';
import { connectUrl, connectedToken, finishConnect, oauthReady, readState } from '../_lib/jciGoogle.js';

// JustConsignIn Analytics: website visitors (Google Analytics 4) and Google Search Console numbers for the site picked in the admin (clicks, impressions,
// ranking, top searches and top pages). Same keyless Google sign-in as the GA4 Analytics pages
// (Vercel OIDC -> Workload Identity Federation -> the read-only service account), with the
// Search Console read-only scope. JustConsignIn has its OWN Google project and reader account (JCI_* env vars);
// it shares no other site's Google sign-in. The site's reader account
// must be added as a user on that site's Search Console property ("Restricted" is enough).

const SITES = {
  justconsignin: { domain: 'justconsignin.com', env: 'JCI_' },
};

const SETTINGS = {
  projectNumber: 'GCP_PROJECT_NUMBER',
  poolId: 'GCP_WORKLOAD_IDENTITY_POOL_ID',
  providerId: 'GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID',
  serviceAccount: 'GCP_SERVICE_ACCOUNT_EMAIL',
};

function siteConfig(prefix) {
  const values = {};
  const missing = [];
  for (const [key, name] of Object.entries(SETTINGS)) {
    values[key] = String(process.env[prefix + name] || '').trim();
    if (!values[key]) missing.push(prefix + name);
  }
  return { values, missing };
}

const SCOPES = ['https://www.googleapis.com/auth/webmasters.readonly', 'https://www.googleapis.com/auth/analytics.readonly'];
const cached = {};

async function searchConsoleToken(req, cfg) {
  const hit = cached[cfg.serviceAccount];
  if (hit && hit.expires > Date.now() + 60_000) return hit.value;
  const oidc = String(req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || '');
  if (!oidc) throw new Error('Vercel OIDC token missing. Turn on OIDC Federation for this Vercel project.');
  const sts = await googleJson(await fetch('https://sts.googleapis.com/v1/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grantType: 'urn:ietf:params:oauth:grant-type:token-exchange',
      audience: `//iam.googleapis.com/projects/${cfg.projectNumber}/locations/global/workloadIdentityPools/${cfg.poolId}/providers/${cfg.providerId}`,
      scope: 'https://www.googleapis.com/auth/cloud-platform',
      requestedTokenType: 'urn:ietf:params:oauth:token-type:access_token',
      subjectToken: oidc,
      subjectTokenType: 'urn:ietf:params:oauth:token-type:jwt',
    }),
  }), 'Google sign-in (token exchange)');
  const impersonated = await googleJson(await fetch(
    `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(cfg.serviceAccount)}:generateAccessToken`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sts.access_token}` },
      body: JSON.stringify({ scope: SCOPES }),
    },
  ), 'Google sign-in (service account)');
  cached[cfg.serviceAccount] = { value: impersonated.accessToken, expires: new Date(impersonated.expireTime).getTime() || Date.now() + 30 * 60_000 };
  return impersonated.accessToken;
}

async function visitors(token, propertyId, days, page) {
  const current = { startDate: `${days - 1}daysAgo`, endDate: 'today', name: 'current' };
  const previous = { startDate: `${days * 2 - 1}daysAgo`, endDate: `${days}daysAgo`, name: 'previous' };
  const only = page ? { filter: { fieldName: 'pagePath', stringFilter: { matchType: 'BEGINS_WITH', value: page } } } : undefined;
  const top = (dimension, metric, limit) => ({ dateRanges: [current], dimensions: [{ name: dimension }], metrics: [{ name: metric }], orderBys: [{ metric: { metricName: metric }, desc: true }], limit, dimensionFilter: only });
  const [totals, trend, pages, channels, sources] = await batch(propertyId, token, [
    { dateRanges: [current, previous], metrics: ['activeUsers', 'newUsers', 'sessions', 'screenPageViews', 'engagementRate', 'averageSessionDuration'].map(name => ({ name })), dimensionFilter: only },
    { dateRanges: [current], dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }], orderBys: [{ dimension: { dimensionName: 'date' } }], limit: 400, dimensionFilter: only },
    top('pagePath', 'screenPageViews', 12),
    top('sessionDefaultChannelGroup', 'sessions', 8),
  ].concat([top('sessionSourceMedium', 'sessions', 8)]));
  const [more] = [await batch(propertyId, token, [top('deviceCategory', 'activeUsers', 5), top('city', 'activeUsers', 8)])];
  const names = ['visitors', 'newVisitors', 'sessions', 'pageViews', 'engagementRate', 'avgSessionSeconds'];
  const r = byRange(totals);
  const pick = list => Object.fromEntries(names.map((name, i) => [name, list?.[0]?.values[i] || 0]));
  return {
    current: pick(r.current), previous: pick(r.previous),
    daily: rows(trend).map(row => ({ date: isoDate(row.dims[0]), visitors: row.values[0], pageViews: row.values[1] })),
    pages: rows(pages).map(row => ({ name: row.dims[0], value: row.values[0] })),
    channels: rows(channels).map(row => ({ name: row.dims[0], value: row.values[0] })),
    sources: rows(sources).map(row => ({ name: row.dims[0], value: row.values[0] })),
    devices: rows(more[0]).map(row => ({ name: row.dims[0], visitors: row.values[0] })),
    cities: rows(more[1]).map(row => ({ name: row.dims[0], value: row.values[0] })),
  };
}

const day = offset => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);

async function search(token, site, days) {
  // Search Console data runs about two days behind.
  const current = { startDate: day(days + 1), endDate: day(2) };
  const previous = { startDate: day(days * 2 + 1), endDate: day(days + 2) };
  const list = await googleJson(await fetch('https://searchconsole.googleapis.com/webmasters/v3/sites', {
    headers: { Authorization: `Bearer ${token}` },
  }), 'Search Console sites');
  const seen = (list.siteEntry || []).map(entry => entry.siteUrl);
  const wanted = [`sc-domain:${site.domain}`, `https://${site.domain}/`, `https://www.${site.domain}/`, `http://${site.domain}/`];
  const property = wanted.find(url => seen.includes(url));
  if (!property) return { connected: false, reason: `The connected Google account can’t see ${site.domain} in Search Console.` };

  const pageFilter = site.page ? [{ filters: [{ dimension: 'page', operator: 'contains', expression: site.page }] }] : undefined;
  const query = (range, body) => fetch(
    `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/searchAnalytics/query`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...range, dataState: 'final', dimensionFilterGroups: pageFilter, ...body }),
    },
  ).then(r => googleJson(r, 'Search Console report')).then(data => data.rows || []);

  const [nowTotal, beforeTotal, daily, queries, pages, countries, devices] = await Promise.all([
    query(current, {}),
    query(previous, {}),
    query(current, { dimensions: ['date'], rowLimit: 500 }),
    query(current, { dimensions: ['query'], rowLimit: 25 }),
    query(current, { dimensions: ['page'], rowLimit: 15 }),
    query(current, { dimensions: ['country'], rowLimit: 8 }),
    query(current, { dimensions: ['device'], rowLimit: 5 }),
  ]);
  const total = row => ({ clicks: row?.clicks || 0, impressions: row?.impressions || 0, ctr: row?.ctr || 0, position: row?.position || 0 });
  const keyed = row => ({ name: row.keys[0], clicks: row.clicks, impressions: row.impressions, ctr: row.ctr, position: row.position });
  const sorted = items => items.map(keyed).sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);
  return {
    connected: true, property, range: current,
    current: total(nowTotal[0]), previous: total(beforeTotal[0]),
    daily: daily.map(row => ({ date: row.keys[0], visitors: row.clicks, impressions: row.impressions })),
    queries: sorted(queries), pages: sorted(pages), countries: sorted(countries),
    devices: devices.map(row => ({ name: row.keys[0].toLowerCase(), visitors: row.clicks })),
  };
}

const failed = (label, error) => ({ connected: false, reason: error.message || `Unable to reach ${label}.` });

export default async function handler(req, res) {
  const finishing = req.method === 'POST' && req.query?.connect === 'finish';
  if (req.method !== 'GET' && !finishing) return res.status(405).json({ error: 'Method not allowed' });
  const siteKey = String(req.query?.site || '').trim().toLowerCase();
  const site = SITES[siteKey];
  if (!site) return res.status(400).json({ error: 'Unknown site.' });
  const user = await requireSiteAccess(req, res, siteKey);
  if (!user) return;

  // "Connect Google": the owner signs in once with their own Google login (read-only).
  if (req.query?.connect === '1') {
    if (user.role !== 'owner') return res.status(403).json({ error: 'Only the site owner can connect Google.' });
    if (!oauthReady()) return res.status(200).json({ error: 'Google sign-in isn’t set up for this site yet.' });
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    return res.status(200).json({ authUrl: connectUrl(`https://${host}`, user.id) });
  }
  if (finishing) {
    if (user.role !== 'owner') return res.status(403).json({ error: 'Only the site owner can connect Google.' });
    const state = readState(req.body?.state);
    if (!state || state.userId !== user.id) return res.status(400).json({ error: 'The Google sign-in link expired. Click Connect Google again.' });
    try {
      const email = await finishConnect(state.origin, String(req.body?.code || ''), user.accessToken);
      return res.status(200).json({ connected: true, account: email });
    } catch (error) {
      return res.status(200).json({ error: error.message || 'Google connection failed.' });
    }
  }

  const days = [7, 28, 90, 365].includes(Number(req.query?.days)) ? Number(req.query.days) : 28;
  const { values: cfg, missing } = siteConfig(site.env);
  const propertyEnv = `${site.env}GA4_PROPERTY_ID`;
  const propertyId = String(process.env[propertyEnv] || '').trim();
  let owner = null;
  try { owner = await connectedToken(user.accessToken); } catch (error) { console.error(`[${siteKey}] connected Google sign-in failed`, error); }
  const account = owner?.account || cfg.serviceAccount;
  const base = { domain: site.domain, account, days, canConnect: oauthReady(), googleConnected: Boolean(owner) };
  if (!owner && missing.length) {
    const off = { connected: false, reason: 'Google isn’t connected for this site yet.', missing };
    return res.status(200).json({ ...base, web: off, search: off });
  }

  try {
    const token = owner ? owner.token : await searchConsoleToken(req, cfg);
    const [web, found] = await Promise.all([
      propertyId
        ? visitors(token, propertyId, days, site.page).then(data => ({ connected: true, ...data }), error => failed('Google Analytics', error))
        : Promise.resolve({ connected: false, reason: 'Google Analytics isn’t linked for this site yet.', missing: [propertyEnv] }),
      search(token, site, days).catch(error => failed('Search Console', error)),
    ]);
    return res.status(200).json({ ...base, web, search: found });
  } catch (error) {
    console.error(`[${siteKey}] google sign-in failed`, error);
    const off = failed('Google', error);
    return res.status(200).json({ ...base, web: off, search: off });
  }
}
