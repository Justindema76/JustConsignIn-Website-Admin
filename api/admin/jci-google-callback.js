import { readState } from '../_lib/jciGoogle.js';

// Google sends the owner back here after "Connect Google" on the JustConsignIn Analytics page.
// The page then finishes the connection with the owner's own admin login (POST /api/admin/jci-analytics?connect=finish),
// because the stored connection may only be written by a signed-in admin.
function back(res, origin, params) {
  res.writeHead(302, { Location: `${origin || ''}/admin/jci-analytics?${new URLSearchParams(params)}`, 'Cache-Control': 'no-store' });
  res.end();
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const state = readState(req.query?.state);
  if (!state) return back(res, '', { google: 'error', message: 'The Google sign-in link expired. Click Connect Google again.' });
  if (req.query?.error) return back(res, state.origin, { google: 'error', message: String(req.query.error_description || req.query.error).slice(0, 200) });
  return back(res, state.origin, { google: 'finish', code: String(req.query?.code || ''), state: String(req.query.state) });
}
