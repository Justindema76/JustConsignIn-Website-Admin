import { readState } from '../_lib/jciGoogle.js';

// Facebook sends the owner back here after "Connect Facebook" on the JustConsignIn Analytics page.
// The page then finishes the connection with the owner's own admin login (POST /api/admin/jci-meta?connect=finish).
function back(res, origin, params) {
  res.writeHead(302, { Location: `${origin || ''}/admin/jci-analytics?${new URLSearchParams(params)}`, 'Cache-Control': 'no-store' });
  res.end();
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const state = readState(req.query?.state);
  if (!state || state.p !== 'meta') return back(res, '', { meta: 'error', message: 'The Facebook sign-in link expired. Click Connect Facebook again.' });
  if (req.query?.error) return back(res, state.origin, { meta: 'error', message: String(req.query.error_description || req.query.error).slice(0, 200) });
  return back(res, state.origin, { meta: 'finish', code: String(req.query?.code || ''), state: String(req.query.state) });
}
