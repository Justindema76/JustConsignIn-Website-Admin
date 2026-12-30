import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { renewAdminSession } from '../services/apiClient';

const SESSION_KEY = 'justconsignin-website-admin-session-v1';
const TOKEN_KEY = 'justconsignin-website-admin-access-token-v1';
const REFRESH_KEY = 'justconsignin-website-admin-refresh-token-v1';
const AdminAuthContext = createContext(null);

function readJson(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); }
  catch { return null; }
}

export function AdminAuthProvider({ children }) {
  const [user, setUser] = useState(() => readJson(SESSION_KEY));
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [refreshToken, setRefreshToken] = useState(() => localStorage.getItem(REFRESH_KEY) || '');
  const [checking, setChecking] = useState(true);

  const persist = ({ user: nextUser, accessToken: nextAccessToken, refreshToken: nextRefreshToken }) => {
    if (nextUser) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(nextUser));
      setUser(nextUser);
    }
    if (nextAccessToken) {
      localStorage.setItem(TOKEN_KEY, nextAccessToken);
      setAccessToken(nextAccessToken);
    }
    if (typeof nextRefreshToken === 'string') {
      if (nextRefreshToken) localStorage.setItem(REFRESH_KEY, nextRefreshToken);
      else localStorage.removeItem(REFRESH_KEY);
      setRefreshToken(nextRefreshToken);
    }
  };

  const clear = () => {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    setUser(null);
    setAccessToken('');
    setRefreshToken('');
  };

  useEffect(() => {
    const syncRefreshedSession = event => {
      const payload = event?.detail || {};
      if (payload.accessToken) persist(payload);
    };
    window.addEventListener('jci-admin-session-refreshed', syncRefreshedSession);
    return () => window.removeEventListener('jci-admin-session-refreshed', syncRefreshedSession);
  }, []);

  useEffect(() => {
    let active = true;

    const validateStoredSession = async () => {
      const oauthParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      if (window.location.pathname === '/admin-login' && oauthParams.has('access_token')) {
        if (active) setChecking(false);
        return;
      }

      const storedAccessToken = localStorage.getItem(TOKEN_KEY) || '';

      try {
        const response = storedAccessToken && await fetch('/api/auth/login?session=1&admin=1', {
          headers: { Authorization: `Bearer ${storedAccessToken}` },
        });
        const payload = response ? await response.json().catch(() => ({})) : {};
        if (response?.ok && payload.user?.isAdmin) {
          // Another tab may have renewed the login meanwhile: keep the newest one.
          if (active) persist({ user: payload.user, accessToken: localStorage.getItem(TOKEN_KEY) || storedAccessToken, refreshToken: localStorage.getItem(REFRESH_KEY) || '' });
          return;
        }
        const renewed = await renewAdminSession();
        if (active && renewed.expired) clear();
      } catch {
        // Offline or the server didn't answer: stay signed in. Every request is still checked by the server.
      } finally {
        if (active) setChecking(false);
      }
    };

    validateStoredSession();
    return () => { active = false; };
  }, []);

  const startGoogleSignIn = () => {
    clear();
    window.location.assign('/api/auth/login?provider=google&callback=%2Fadmin-login');
  };

  const completeGoogleSession = async ({ accessToken: oauthAccessToken, refreshToken: oauthRefreshToken }) => {
    if (!oauthAccessToken) throw new Error('Missing Google session token.');
    const response = await fetch('/api/auth/login?session=1&admin=1', {
      headers: { Authorization: `Bearer ${oauthAccessToken}` },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || 'Unable to open website admin session.');
    persist({ user: payload.user, accessToken: oauthAccessToken, refreshToken: oauthRefreshToken || '' });
    return payload.user;
  };

  const refreshSession = async () => {
    const renewed = await renewAdminSession();
    if (renewed.expired) {
      clear();
      throw new Error('Admin session expired.');
    }
    return renewed.payload?.user || null;
  };

  useEffect(() => {
    if (checking || !refreshToken || !user?.isAdmin) return;
    const timer = setInterval(() => { refreshSession().catch(() => {}); }, 45 * 60_000);
    return () => clearInterval(timer);
  }, [checking, refreshToken, user?.id]);

  const value = useMemo(() => ({
    user,
    accessToken,
    refreshToken,
    checking,
    startGoogleSignIn,
    completeGoogleSession,
    refreshSession,
    signOut: clear,
  }), [user, accessToken, refreshToken, checking]);

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const value = useContext(AdminAuthContext);
  if (!value) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return value;
}

export const useAuth = useAdminAuth;
