import { createContext, useContext, useEffect, useState } from 'react';
import { api, tokens } from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session on page load
  useEffect(() => {
    if (!tokens.access) return setLoading(false);
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => tokens.clear())
      .finally(() => setLoading(false));
  }, []);

  // api.js fires this when the refresh token is rejected
  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const authenticate = async (path, body) => {
    const data = await api(path, { method: 'POST', body });
    tokens.set(data);
    setUser(data.user);
  };

  const value = {
    user,
    loading,
    login: (email, password) => authenticate('/auth/login', { email, password }),
    register: (form) => authenticate('/auth/register', form),
    logout: async () => {
      try { await api('/auth/logout', { method: 'POST' }); } catch { /* already logged out */ }
      tokens.clear();
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
