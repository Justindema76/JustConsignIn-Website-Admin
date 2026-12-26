import { supabaseAnon, supabaseUrl } from '../_lib/supabase.js';

// GET only shows a button, so email link scanners can't unsubscribe someone by accident.
// POST does it (the button, or Gmail's own one-click unsubscribe).
const page = (title, copy, form = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head><body style="font:18px/1.5 Arial,sans-serif;color:#202223;max-width:520px;margin:12vh auto;padding:0 24px"><h1 style="font-size:28px">${title}</h1><p>${copy}</p>${form}</body></html>`;

export default async function handler(req, res) {
  const token = String(req.query?.token || '');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(token)) return res.status(400).send(page('This link is incomplete', 'Reply to the email with "unsubscribe" and we\'ll take you off the list.'));
  if (req.method === 'GET') return res.status(200).send(page('Stop emails from JustConsignIn?', 'We won\'t email this address about JustConsignIn again.', `<form method="post" action="?token=${token}"><button style="font:700 17px Arial;padding:14px 22px;background:#1f67b2;color:#fff;border:0;cursor:pointer">Unsubscribe</button></form>`));
  if (req.method !== 'POST') return res.status(405).send(page('Not allowed', 'Please use the link in the email.'));
  const response = await fetch(`${supabaseUrl()}/rest/v1/rpc/unsubscribe_shop_email`, {
    method: 'POST', headers: { apikey: supabaseAnon(), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_token: token }),
  }).catch(() => null);
  const done = response?.ok && await response.json().catch(() => false) === true;
  return done
    ? res.status(200).send(page('You\'re unsubscribed', 'JustConsignIn won\'t email this address again.'))
    : res.status(502).send(page('That didn\'t work', 'Please reply to the email with "unsubscribe" and we\'ll take you off the list.'));
}
