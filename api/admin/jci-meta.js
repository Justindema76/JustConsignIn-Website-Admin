import { requireSiteAccess } from '../_lib/websiteAdmin.js';
import { readState } from '../_lib/jciGoogle.js';
import { connectUrl, connectedPage, finishConnect, graph, metaReady } from '../_lib/jciMeta.js';

// JustConsignIn Analytics: Facebook Page and Instagram numbers (read-only), from JustConsignIn's own Meta app.

const day = offset => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
const unix = date => Math.floor(new Date(`${date}T00:00:00Z`).getTime() / 1000);
const safe = promise => promise.catch(() => null);

// Page metrics change name often at Meta, so each is asked for on its own and skipped if Meta refuses it.
async function pageMetric(page, token, metric, since, until) {
  const data = await safe(graph(`${page}/insights?metric=${metric}&period=day&since=${unix(since)}&until=${unix(until)}`, token, 'Facebook insights'));
  const values = data?.data?.[0]?.values || [];
  return values.length ? { total: values.reduce((sum, v) => sum + (Number(v.value) || 0), 0), daily: values.map(v => ({ date: String(v.end_time).slice(0, 10), value: Number(v.value) || 0 })) } : null;
}

async function facebook(conn, days) {
  const now = [day(days), day(-1)];
  const before = [day(days * 2), day(days)];
  const [info, posts, videos] = await Promise.all([
    graph(`${conn.pageId}?fields=name,link,followers_count,fan_count`, conn.token, 'Facebook Page'),
    safe(graph(`${conn.pageId}/published_posts?fields=message,created_time,permalink_url,shares,reactions.summary(true).limit(0),comments.summary(true).limit(0)&limit=10`, conn.token, 'Facebook posts')),
    // Videos and reels are kept apart from ordinary posts at Facebook.
    safe(graph(`${conn.pageId}/videos?fields=description,title,created_time,permalink_url,likes.summary(true).limit(0),comments.summary(true).limit(0)&limit=10`, conn.token, 'Facebook videos')),
  ]);
  const metrics = ['page_media_view', 'page_post_engagements', 'page_daily_follows_unique', 'page_views_total'];
  const [cur, prev] = await Promise.all([now, before].map(([a, b]) => Promise.all(metrics.map(m => pageMetric(conn.pageId, conn.token, m, a, b)))));
  const pick = list => Object.fromEntries(metrics.map((m, i) => [m, list[i] ? list[i].total : null]));
  return {
    connected: true,
    page: { name: info.name, url: info.link, followers: Number(info.followers_count ?? info.fan_count ?? 0) },
    current: pick(cur), previous: pick(prev),
    daily: (cur[0]?.daily || []).map(d => ({ date: d.date, visitors: d.value })),
    posts: [
      ...(posts?.data || []).map(p => ({
        id: p.id, text: (p.message || '').split('\n')[0].slice(0, 90) || 'Post', url: p.permalink_url, date: p.created_time,
        reactions: p.reactions?.summary?.total_count || 0, comments: p.comments?.summary?.total_count || 0, shares: p.shares?.count || 0,
      })),
      ...(videos?.data || []).map(v => ({
        id: v.id, text: (v.title || v.description || 'Video').split('\n')[0].slice(0, 90), date: v.created_time,
        url: v.permalink_url ? (v.permalink_url.startsWith('http') ? v.permalink_url : `https://www.facebook.com${v.permalink_url}`) : '',
        reactions: v.likes?.summary?.total_count || 0, comments: v.comments?.summary?.total_count || 0, shares: 0,
      })),
    ].filter((p, i, all) => all.findIndex(q => q.text === p.text && q.date?.slice(0, 10) === p.date?.slice(0, 10)) === i)
      .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 10),
  };
}

async function instagram(conn, days) {
  if (!conn.igId) return { connected: false, reason: 'No Instagram business account is linked to the JustConsignIn Facebook Page.' };
  const range = (a, b) => `&since=${unix(a)}&until=${unix(b)}`;
  const totals = async (a, b) => {
    const data = await safe(graph(`${conn.igId}/insights?metric=reach,views,total_interactions,profile_views,follows_and_unfollows&period=day&metric_type=total_value${range(a, b)}`, conn.token, 'Instagram insights'));
    return Object.fromEntries((data?.data || []).map(m => [m.name, Number(m.total_value?.value || 0)]));
  };
  // Instagram allows at most 30 days per request.
  const span = Math.min(days, 30);
  const [info, media, cur, prev] = await Promise.all([
    graph(`${conn.igId}?fields=username,followers_count,media_count`, conn.token, 'Instagram account'),
    safe(graph(`${conn.igId}/media?fields=caption,like_count,comments_count,permalink,timestamp,media_type&limit=10`, conn.token, 'Instagram posts')),
    totals(day(span), day(-1)),
    totals(day(span * 2), day(span)),
  ]);
  return {
    connected: true, days: span,
    account: { username: info.username, url: `https://www.instagram.com/${info.username}/`, followers: Number(info.followers_count || 0), posts: Number(info.media_count || 0) },
    current: cur, previous: prev,
    posts: (media?.data || []).map(m => ({ id: m.id, text: (m.caption || '').split('\n')[0].slice(0, 90) || m.media_type, url: m.permalink, date: m.timestamp, likes: m.like_count || 0, comments: m.comments_count || 0 })),
  };
}

export default async function handler(req, res) {
  const finishing = req.method === 'POST' && req.query?.connect === 'finish';
  if (req.method !== 'GET' && !finishing) return res.status(405).json({ error: 'Method not allowed' });
  if (String(req.query?.site || '') !== 'justconsignin') return res.status(400).json({ error: 'Unknown site.' });
  const user = await requireSiteAccess(req, res, 'justconsignin');
  if (!user) return;
  res.setHeader('Cache-Control', 'no-store');

  if (req.query?.connect === '1') {
    if (user.role !== 'owner') return res.status(403).json({ error: 'Only the site owner can connect Facebook.' });
    if (!metaReady()) return res.status(200).json({ error: 'Facebook sign-in isn’t set up for this site yet.' });
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    return res.status(200).json({ authUrl: connectUrl(`https://${host}`, user.id) });
  }
  if (finishing) {
    if (user.role !== 'owner') return res.status(403).json({ error: 'Only the site owner can connect Facebook.' });
    const state = readState(req.body?.state);
    if (!state || state.p !== 'meta' || state.userId !== user.id) return res.status(400).json({ error: 'The Facebook sign-in link expired. Click Connect Facebook again.' });
    try {
      return res.status(200).json({ connected: true, account: await finishConnect(state.origin, String(req.body?.code || ''), user.accessToken) });
    } catch (error) {
      return res.status(200).json({ error: error.message || 'Facebook connection failed.' });
    }
  }

  const days = [7, 28, 90, 365].includes(Number(req.query?.days)) ? Number(req.query.days) : 28;
  const base = { canConnect: metaReady() && user.role === 'owner' };
  let conn = null;
  try { conn = await connectedPage(user.accessToken); } catch (error) { console.error('[justconsignin] facebook connection read failed', error); }
  if (!conn) {
    const off = { connected: false, reason: 'Facebook isn’t connected yet.' };
    return res.status(200).json({ ...base, metaConnected: false, facebook: off, instagram: off });
  }
  const fail = label => error => ({ connected: false, reason: `${label}: ${error.message || 'unavailable'}` });
  const [fb, ig] = await Promise.all([facebook(conn, days).catch(fail('Facebook')), instagram(conn, days).catch(fail('Instagram'))]);
  return res.status(200).json({ ...base, metaConnected: true, facebook: fb, instagram: ig });
}
