import { readState } from '../_lib/jciGoogle.js';

// TikTok sends the owner back here after "Connect TikTok" on the JustConsignIn Analytics page.
// The page then finishes the connection with the owner's own admin login (POST /api/admin/jci-tiktok?connect=finish).
function back(res, origin, params) {
  res.writeHead(302, { Location: `${origin || ''}/admin/jci-analytics?${new URLSearchParams(params)}`, 'Cache-Control': 'no-store' });
  res.end();
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const state = readState(req.query?.state);
  if (!state || state.p !== 'tiktok') return back(res, '', { tiktok: 'error', message: 'The TikTok sign-in link expired. Click Connect TikTok again.' });
  if (req.query?.error) return back(res, state.origin, { tiktok: 'error', message: String(req.query.error_description || req.query.error).slice(0, 200) });
  return back(res, state.origin, { tiktok: 'finish', code: String(req.query?.code || ''), state: String(req.query.state) });
}
