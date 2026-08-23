import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import api from '../api/client';
import type { AuthUser } from '../types';

interface AuthContextValue {
  // null while the session is being restored, then user or null
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// The provider owns auth state; pages and components only consume it. This
// keeps "who is signed in" in exactly one place instead of every page
// re-fetching /me on mount.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore an existing session on first load. A 401 here just means
  // nobody is signed in - it's expected, not an error worth surfacing.
  useEffect(() => {
    api
      .get<AuthUser>('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  // Registering auto-logs-in server-side (the session cookie comes back with
  // the response), so all we do locally is record who signed in.
  const register = async (email: string, password: string, displayName: string) => {
    const res = await api.post<AuthUser>('/auth/register', {
      email,
      password,
      displayName,
    });
    setUser(res.data);
  };

  const login = async (email: string, password: string) => {
    const res = await api.post<AuthUser>('/auth/login', { email, password });
    setUser(res.data);
  };

  const logout = async () => {
    await api.post('/auth/logout');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook so consumers never touch the raw context object; this also
// gives a helpful error if a component uses it outside the provider.
// The eslint-disable is deliberate: co-locating the hook with its provider
// is the standard context pattern, and splitting it would hurt readability.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
