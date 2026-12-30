import { requireSiteAccess } from '../_lib/websiteAdmin.js';
import { readState } from '../_lib/jciGoogle.js';
import { api, connectUrl, connectedToken, finishConnect, tiktokReady } from '../_lib/jciTikTok.js';

// JustConsignIn Analytics: TikTok profile totals and recent videos (read-only), from JustConsignIn's own TikTok app.
// TikTok gives lifetime counts, not daily ones, so "this period" means videos posted in the period.

export default async function handler(req, res) {
  const finishing = req.method === 'POST' && req.query?.connect === 'finish';
  if (req.method !== 'GET' && !finishing) return res.status(405).json({ error: 'Method not allowed' });
  if (String(req.query?.site || '') !== 'justconsignin') return res.status(400).json({ error: 'Unknown site.' });
  const user = await requireSiteAccess(req, res, 'justconsignin');
  if (!user) return;
  res.setHeader('Cache-Control', 'no-store');

  if (req.query?.connect === '1') {
    if (user.role !== 'owner') return res.status(403).json({ error: 'Only the site owner can connect TikTok.' });
    if (!tiktokReady()) return res.status(200).json({ error: 'TikTok sign-in isn’t set up for this site yet.' });
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    return res.status(200).json({ authUrl: connectUrl(`https://${host}`, user.id) });
  }
  if (finishing) {
    if (user.role !== 'owner') return res.status(403).json({ error: 'Only the site owner can connect TikTok.' });
    const state = readState(req.body?.state);
    if (!state || state.p !== 'tiktok' || state.userId !== user.id) return res.status(400).json({ error: 'The TikTok sign-in link expired. Click Connect TikTok again.' });
    try {
      return res.status(200).json({ connected: true, account: await finishConnect(state.origin, String(req.body?.code || ''), user.accessToken) });
    } catch (error) {
      return res.status(200).json({ error: error.message || 'TikTok connection failed.' });
    }
  }

  const days = [7, 28, 90, 365].includes(Number(req.query?.days)) ? Number(req.query.days) : 28;
  const base = { canConnect: tiktokReady() && user.role === 'owner' };
  let conn = null;
  try { conn = await connectedToken(user.accessToken); } catch (error) {
    console.error('[justconsignin] tiktok sign-in failed', error);
    return res.status(200).json({ ...base, tiktokConnected: false, tiktok: { connected: false, reason: `${error.message}. Click Connect TikTok again.` } });
  }
  if (!conn) return res.status(200).json({ ...base, tiktokConnected: false, tiktok: { connected: false, reason: 'TikTok isn’t connected yet.' } });
  try {
    const fields = 'id,title,video_description,create_time,share_url,view_count,like_count,comment_count,share_count';
    const [info, list] = await Promise.all([
      api('user/info/?fields=display_name,follower_count,following_count,likes_count,video_count', conn.token),
      api(`video/list/?fields=${fields}`, conn.token, { max_count: 20 }),
    ]);
    const since = Date.now() / 1000 - days * 86400;
    const videos = (list.videos || []).map(v => ({
      id: v.id, title: (v.title || v.video_description || 'Video').split('\n')[0].slice(0, 90), url: v.share_url, date: new Date(v.create_time * 1000).toISOString(),
      views: Number(v.view_count || 0), likes: Number(v.like_count || 0), comments: Number(v.comment_count || 0), shares: Number(v.share_count || 0), recent: v.create_time >= since,
    }));
    const recent = videos.filter(v => v.recent);
    const sum = (items, key) => items.reduce((total, v) => total + v[key], 0);
    const u = info.user || {};
    // The username comes from a video link (the profile fields need a permission this app doesn't ask for).
    const handle = (videos.map(v => String(v.url || '').match(/tiktok\.com\/@([^/?]+)/)?.[1]).find(Boolean)) || '';
    return res.status(200).json({
      ...base, tiktokConnected: true,
      tiktok: {
        connected: true,
        account: { name: handle ? `@${handle}` : u.display_name, url: handle ? `https://www.tiktok.com/@${handle}` : 'https://www.tiktok.com/', followers: Number(u.follower_count || 0), likes: Number(u.likes_count || 0), videos: Number(u.video_count || 0) },
        period: { videos: recent.length, views: sum(recent, 'views'), likes: sum(recent, 'likes'), comments: sum(recent, 'comments'), shares: sum(recent, 'shares') },
        recentViews: sum(videos, 'views'),
        videos,
      },
    });
  } catch (error) {
    return res.status(200).json({ ...base, tiktokConnected: true, tiktok: { connected: false, reason: error.message } });
  }
}
