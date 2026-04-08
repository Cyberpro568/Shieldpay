import { createContext, useContext, useMemo, useState, useEffect } from 'react';
import api from '../api/client.js';

const AuthContext = createContext(null);

const STORAGE_USER = 'shieldpay_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(STORAGE_USER);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    if (user) localStorage.setItem(STORAGE_USER, JSON.stringify(user));
    else localStorage.removeItem(STORAGE_USER);
  }, [user]);

  useEffect(() => {
    let active = true;
    api
      .get('/auth/session')
      .then((res) => {
        if (!active) return;
        setUser(res.data.user || null);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
      })
      .finally(() => {
        if (!active) return;
        setBootstrapped(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      bootstrapped,
      login(nextTokenOrUser, maybeUser) {
        const nextUser = maybeUser ?? nextTokenOrUser;
        setUser(nextUser || null);
      },
      logout() {
        api.post('/auth/logout').catch(() => {});
        setUser(null);
      },
    }),
    [user, bootstrapped],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
