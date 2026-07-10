import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../lib/api';
import type { AuthResponse } from '../types';

interface AuthContextValue {
  auth: AuthResponse | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (payload: { email: string; password: string }) => Promise<void>;
  register: (payload: { orgName: string; userName: string; email: string; password: string }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const AUTH_KEY = 'ops-tool-auth';
const TOKEN_KEY = 'ops-tool-token';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [auth, setAuth] = useState<AuthResponse | null>(() => {
    const stored = localStorage.getItem(AUTH_KEY);
    return stored ? (JSON.parse(stored) as AuthResponse) : null;
  });

  useEffect(() => {
    if (auth) {
      localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
      localStorage.setItem(TOKEN_KEY, auth.accessToken);
    }
  }, [auth]);

  const logout = () => {
    setAuth(null);
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(TOKEN_KEY);
  };

  const login = async (payload: { email: string; password: string }) => {
    const { data } = await api.post<AuthResponse>('/auth/login', payload);
    setAuth(data);
  };

  const register = async (payload: { orgName: string; userName: string; email: string; password: string }) => {
    const { data } = await api.post<AuthResponse>('/auth/register', payload);
    setAuth(data);
  };

  const value = useMemo(
    () => ({
      auth,
      token: auth?.accessToken ?? localStorage.getItem(TOKEN_KEY),
      isAuthenticated: Boolean(auth?.accessToken ?? localStorage.getItem(TOKEN_KEY)),
      login,
      register,
      logout,
    }),
    [auth],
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
