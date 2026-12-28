import { finishConnect, readState } from '../_lib/jciGoogle.js';

// Google sends the owner back here after "Connect Google" on the JustConsignIn Analytics page.
function back(res, origin, params) {
  res.writeHead(302, { Location: `${origin || ''}/admin/jci-analytics?${new URLSearchParams(params)}`, 'Cache-Control': 'no-store' });
  res.end();
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const state = readState(req.query?.state);
  if (!state) return back(res, '', { google: 'error', message: 'The Google sign-in link expired. Click Connect Google again.' });
  if (req.query?.error) return back(res, state.origin, { google: 'error', message: String(req.query.error_description || req.query.error).slice(0, 200) });
  try {
    await finishConnect(state.origin, String(req.query?.code || ''));
    return back(res, state.origin, { google: 'connected' });
  } catch (error) {
    return back(res, state.origin, { google: 'error', message: String(error.message || 'Google connection failed').slice(0, 200) });
  }
}
