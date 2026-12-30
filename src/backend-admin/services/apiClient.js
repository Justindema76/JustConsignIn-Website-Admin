const SESSION_KEY = 'justconsignin-website-admin-session-v1';
const TOKEN_KEY = 'justconsignin-website-admin-access-token-v1';
const REFRESH_KEY = 'justconsignin-website-admin-refresh-token-v1';

export function currentAccessToken(fallback = '') {
  if (typeof window === 'undefined') return fallback;
  return localStorage.getItem(TOKEN_KEY) || fallback;
}

function persistRefreshedSession(payload = {}) {
  if (typeof window === 'undefined') return;
  if (payload.accessToken) localStorage.setItem(TOKEN_KEY, payload.accessToken);
  if (payload.refreshToken) localStorage.setItem(REFRESH_KEY, payload.refreshToken);
  if (payload.user) localStorage.setItem(SESSION_KEY, JSON.stringify(payload.user));
  window.dispatchEvent(new CustomEvent('jci-admin-session-refreshed', { detail: payload }));
}

// A refresh token works once. Tabs share one login, so they take turns: if another tab renewed it
// while this one waited, use that instead of spending an old token, which signs every tab out.
const takeTurns = work => (navigator.locks ? navigator.locks.request('jci-admin-refresh', work) : work());

// Returns { payload } when renewed, { expired: true } when the login has really ended,
// and {} when it couldn't be checked (offline, server trouble), which is no reason to sign out.
export async function renewAdminSession() {
  if (typeof window === 'undefined') return {};
  const seen = localStorage.getItem(REFRESH_KEY) || '';
  if (!seen) return { expired: true };
  return takeTurns(async () => {
    const refreshToken = localStorage.getItem(REFRESH_KEY) || '';
    if (!refreshToken) return { expired: true };
    if (refreshToken !== seen) {
      const payload = { accessToken: currentAccessToken(), refreshToken, user: JSON.parse(localStorage.getItem(SESSION_KEY) || 'null') };
      window.dispatchEvent(new CustomEvent('jci-admin-session-refreshed', { detail: payload }));
      return { payload };
    }
    const response = await fetch('/api/auth/refresh?admin=1', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    }).catch(() => null);
    const payload = await response?.json().catch(() => ({}));
    if (response?.ok && payload.accessToken) {
      persistRefreshedSession(payload);
      return { payload };
    }
    return [400, 401, 403, 404].includes(response?.status) ? { expired: true } : {};
  });
}

export async function refreshAdminAccessToken() {
  return (await renewAdminSession()).payload?.accessToken || '';
}

export async function adminFetch(url, options = {}, accessToken = '') {
  const makeRequest = token => fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

  let response = await makeRequest(currentAccessToken(accessToken));
  if (response.status !== 401) return response;

  const refreshed = await refreshAdminAccessToken();
  if (!refreshed) return response;
  return makeRequest(refreshed);
}

export async function parseJsonResponse(response, fallbackMessage = 'Request failed') {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || payload.message || fallbackMessage);
  return payload;
}
