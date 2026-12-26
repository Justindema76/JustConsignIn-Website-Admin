import { supabaseUserRest } from '../_lib/supabase.js';
import { requireSiteAccess } from '../_lib/websiteAdmin.js';
import { callMetricoolTool, getMetricoolTools, metricoolToolText, refreshMetricoolOAuth } from '../_lib/metricoolMcp.js';

// JustConsignIn social media numbers, from JustConsignIn's own Metricool connection
// (the same one Social Automation posts through). Read-only: it only calls Metricool's analytics tools.
// Metricool's tool arguments are read from each tool's own schema, so renamed fields still line up.

const NETWORKS = ['instagram', 'facebook', 'tiktok', 'youtube'];
const SITES = new Set(['justconsignin']);
const day = offset => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);

async function connection(userToken, siteKey) {
  const response = await supabaseUserRest(userToken, `social_integrations?site_key=eq.${encodeURIComponent(siteKey)}&provider=eq.metricool&select=*&limit=1`, { method: 'GET' });
  const rows = await response.json();
  if (!response.ok) throw new Error(rows?.message || 'Unable to load the social connection.');
  return rows[0] || null;
}

async function saveCredentials(userToken, siteKey, row, credentials) {
  await supabaseUserRest(userToken, 'social_integrations?on_conflict=site_key,provider', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ ...row, credentials, site_key: siteKey, updated_at: new Date().toISOString() }),
  });
}

// Fill a tool's arguments from its schema: brand id, dates, network, metrics, timezone.
function argsFor(tool, { brandId, start, end, network, metrics }) {
  const props = tool?.inputSchema?.properties || {};
  const args = {};
  for (const [key, prop] of Object.entries(props)) {
    const k = key.toLowerCase();
    const numeric = prop.type === 'integer' || prop.type === 'number';
    if (/blog|brand/.test(k)) args[key] = numeric ? Number(brandId) : String(brandId);
    else if (/timezone/.test(k)) args[key] = 'America/Toronto';
    else if (/^(start|from|init|since|date_?from|startdate)/.test(k)) args[key] = start;
    else if (/^(end|to|until|date_?to|enddate)/.test(k)) args[key] = end;
    else if (/network|provider|platform|social/.test(k)) args[key] = network;
    else if (/connector/.test(k)) args[key] = 'evolution';
    else if (/metric/.test(k) && metrics) args[key] = prop.type === 'array' ? metrics : metrics.join(',');
  }
  return args;
}

function parse(result) {
  const text = metricoolToolText(result);
  try { return JSON.parse(text); } catch { return text; }
}

// Metric ids (Data Studio field ids such as IGPO01) and their names from the "available metrics" answer.
function metricList(data) {
  const found = [];
  const walk = node => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node && typeof node === 'object') {
      const id = node.id || node.fieldId || node.metricId || node.field_id || node.metric;
      if (typeof id === 'string' && /^[A-Z]{2,}[A-Z0-9]*\d{2,}$/.test(id)) found.push({ id, name: node.name || node.label || node.description || id });
      Object.values(node).forEach(walk);
    } else if (typeof node === 'string' && /^[A-Z]{2,}[A-Z0-9]*\d{2,}$/.test(node)) found.push({ id: node, name: node });
  };
  walk(data);
  const seen = new Set();
  return found.filter(m => !seen.has(m.id) && seen.add(m.id));
}

// Totals per metric: followers-type numbers use the latest value, everything else is added up.
function totals(data) {
  const out = {};
  const latest = name => /follower|fans|subscriber|audience|count$|EV0[12]$/i.test(name);
  const series = (name, values) => {
    const nums = values.map(v => (Array.isArray(v) ? Number(v[v.length - 1]) : typeof v === 'object' && v ? Number(v.value ?? v.y ?? v.total) : Number(v))).filter(Number.isFinite);
    if (nums.length) out[name] = latest(name) ? nums[nums.length - 1] : nums.reduce((a, b) => a + b, 0);
  };
  const walk = (node, name = '') => {
    if (Array.isArray(node)) return series(name, node);
    if (node && typeof node === 'object') {
      if (node.metric && (node.values || node.data)) return series(node.metric, node.values || node.data);
      for (const [key, value] of Object.entries(node)) {
        if (typeof value === 'number') out[key] = value;
        else walk(value, key);
      }
    }
  };
  // Metricool table answer: { headers: [{ columns: [...] }], rows: [[...], ...] } — one row per day or one total row.
  if (Array.isArray(data?.rows) && data?.headers?.[0]?.columns) {
    const cols = data.headers[0].columns;
    cols.forEach((col, i) => {
      if (/date/i.test(col)) return;
      series(col, data.rows.map(row => row[i]));
    });
    return out;
  }
  walk(data);
  return out;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const siteKey = String(req.query?.site || '').trim().toLowerCase();
  if (!SITES.has(siteKey)) return res.status(400).json({ error: 'Unknown site.' });
  const user = await requireSiteAccess(req, res, siteKey);
  if (!user) return;
  const days = [7, 28, 90, 365].includes(Number(req.query?.days)) ? Number(req.query.days) : 28;

  try {
    const [row, postsResponse] = await Promise.all([
      connection(user.accessToken, siteKey),
      supabaseUserRest(user.accessToken, `social_campaigns?site_key=eq.${encodeURIComponent(siteKey)}&select=status,platforms,scheduled_at`, { method: 'GET' }),
    ]);
    const campaigns = postsResponse.ok ? await postsResponse.json() : [];
    const posts = {
      total: campaigns.length,
      byStatus: campaigns.reduce((acc, c) => ({ ...acc, [c.status]: (acc[c.status] || 0) + 1 }), {}),
    };
    if (!row?.connected) return res.status(200).json({ connected: false, posts, reason: 'Social media isn’t connected for this site yet. Connect it in Social Automation.' });
    const brandId = row.external_brand_id;
    if (!brandId) return res.status(200).json({ connected: false, posts, reason: 'Pick this site’s brand in Social Automation first.' });

    let credentials = row.credentials || {};
    if (credentials.expiresAt && credentials.expiresAt < Date.now() + 60000 && credentials.refreshToken) {
      credentials = await refreshMetricoolOAuth(credentials);
      await saveCredentials(user.accessToken, siteKey, row, credentials);
    }
    const { tools } = await getMetricoolTools(credentials.accessToken);
    const metricsTool = tools.find(t => /available.?metrics|get_?metrics$/i.test(t.name));
    const dataTool = tools.find(t => /analytics.?data|get_?analytics$/i.test(t.name));
    if (!metricsTool || !dataTool) return res.status(200).json({ connected: false, posts, reason: 'The social account didn’t offer analytics.' });

    // Only JustConsignIn's own Metricool brand counts: never show another brand's numbers here.
    const settingsTool = tools.find(t => /brandSettings/i.test(t.name));
    const brand = settingsTool ? parse(await callMetricoolTool(credentials.accessToken, settingsTool.name, argsFor(settingsTool, { brandId })).catch(() => null)) : null;
    const brandName = (JSON.stringify(brand || '').match(/\\?"(?:label|name)\\?"\s*:\s*\\?"([^"\\]+)/) || [])[1]?.trim() || '';
    if (brandName && !/consign/i.test(brandName)) {
      return res.status(200).json({ connected: false, posts, brandName, reason: `The social account connected here is the Metricool brand “${brandName}”, not JustConsignIn. JustConsignIn needs its own brand in Metricool with its Instagram, Facebook, TikTok and YouTube connected; then pick it in Social Automation.` });
    }

    const range = { start: `${day(days)}T00:00:00-05:00`, end: `${day(0)}T23:59:59-05:00` };
    const networks = await Promise.all(NETWORKS.map(async network => {
      try {
        const available = parse(await callMetricoolTool(credentials.accessToken, metricsTool.name, argsFor(metricsTool, { brandId, ...range, network })));
        const list = metricList(available).filter(m => !/do not use/i.test(m.name)).slice(0, 12);
        const debug = req.query?.debug && user.role === 'owner';
        if (!list.length) return { network, connected: false, ...(debug ? { available } : {}) };
        const data = parse(await callMetricoolTool(credentials.accessToken, dataTool.name, argsFor(dataTool, { brandId, ...range, network, metrics: list.map(m => m.id) })));
        const names = Object.fromEntries(list.map(m => [m.id, m.name]));
        const raw = totals(data);
        const named = Object.fromEntries(Object.entries(raw).map(([key, value]) => [names[key] || key, value]));
        return { network, connected: true, totals: named, ...(debug ? { list, available, raw: data } : {}) };
      } catch (error) {
        return { network, connected: false, reason: error.message };
      }
    }));

    return res.status(200).json({
      connected: true, days, range, posts, networks, brandName,
      ...(req.query?.debug && user.role === 'owner' ? { schemas: { [metricsTool.name]: metricsTool.inputSchema, [dataTool.name]: dataTool.inputSchema } } : {}),
    });
  } catch (error) {
    console.error(`[${siteKey}] social analytics failed`, error);
    return res.status(200).json({ connected: false, reason: error.message || 'Unable to reach the social account.' });
  }
}
