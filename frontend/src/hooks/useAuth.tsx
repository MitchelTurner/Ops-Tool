import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../lib/api';
import type { AuthResponse } from '../types';

interface AuthContextValue {
  auth: AuthResponse | null;
  token: string | null;
  isAuthenticated: boolean;
  canWrite: boolean;
  isOwner: boolean;
  login: (payload: { email: string; password: string }) => Promise<void>;
  register: (payload: { orgName: string; userName: string; email: string; password: string }) => Promise<void>;
  acceptInvite: (payload: { token: string; name: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  setAuth: (auth: AuthResponse | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const AUTH_KEY = 'ops-tool-auth';
const TOKEN_KEY = 'ops-tool-token';
const REFRESH_KEY = 'ops-tool-refresh';

const persistAuth = (data: AuthResponse | null) => {
  if (data) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(data));
    localStorage.setItem(TOKEN_KEY, data.accessToken);
    localStorage.setItem(REFRESH_KEY, data.refreshToken);
  } else {
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [auth, setAuthState] = useState<AuthResponse | null>(() => {
    const stored = localStorage.getItem(AUTH_KEY);
    if (!stored) return null;
    try {
      return JSON.parse(stored) as AuthResponse;
    } catch {
      return null;
    }
  });

  const setAuth = (data: AuthResponse | null) => {
    setAuthState(data);
    persistAuth(data);
  };

  useEffect(() => {
    if (auth) {
      persistAuth(auth);
    }
  }, [auth]);

  const logout = async () => {
    const refreshToken = auth?.refreshToken || localStorage.getItem(REFRESH_KEY);
    try {
      await api.post('/auth/logout', { refreshToken: refreshToken || undefined });
    } catch {
      // Best-effort revoke; always clear local session.
    }
    setAuth(null);
  };

  const login = async (payload: { email: string; password: string }) => {
    const { data } = await api.post<AuthResponse>('/auth/login', payload);
    setAuth(data);
  };

  const register = async (payload: { orgName: string; userName: string; email: string; password: string }) => {
    const { data } = await api.post<AuthResponse>('/auth/register', payload);
    setAuth(data);
  };

  const acceptInvite = async (payload: { token: string; name: string; password: string }) => {
    const { data } = await api.post<AuthResponse>('/auth/accept-invite', payload);
    setAuth(data);
  };

  const role = auth?.user.role;
  const canWrite = role === 'OWNER' || role === 'ADMIN';
  const isOwner = role === 'OWNER';

  const value = useMemo(
    () => ({
      auth,
      token: auth?.accessToken ?? localStorage.getItem(TOKEN_KEY),
      isAuthenticated: Boolean(auth?.accessToken ?? localStorage.getItem(TOKEN_KEY)),
      canWrite,
      isOwner,
      login,
      register,
      acceptInvite,
      logout,
      setAuth,
    }),
    [auth, canWrite, isOwner],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
