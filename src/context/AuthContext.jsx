import {
  useEffect, useMemo, useState, useCallback,
} from 'react';
import api, { tokenStore } from '../api/client.js';
import { AuthContext } from './authContext.js';

export function AuthProvider({ children }) {
  const [member, setMember] = useState(null);
  // Start in "loading" only when there is a session to restore, so the no-token
  // path needs no synchronous setState inside the effect.
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()?.accessToken));

  useEffect(() => {
    const tokens = tokenStore.get();
    if (!tokens?.accessToken) return undefined;

    let active = true;
    api.get('/auth/me')
      .then(({ data }) => { if (active) setMember(data.member); })
      .catch(() => tokenStore.clear())
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    tokenStore.set({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    setMember(data.member);
    return data.member;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* ignore */
    }
    tokenStore.clear();
    setMember(null);
  }, []);

  // Permission check mirrors the backend matrix (spec 10.2). UI hint only —
  // the backend is always the real gate.
  const can = useCallback(
    (permission) => {
      if (!member) return false;
      if (member.permissions?.includes('*')) return true;
      return member.permissions?.includes(permission);
    },
    [member],
  );

  const value = useMemo(
    () => ({ member, loading, login, logout, can }),
    [member, loading, login, logout, can],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
