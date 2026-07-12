import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from './config';

const TOKEN_KEY = 'ops-tool-token';
const REFRESH_KEY = 'ops-tool-refresh';
const AUTH_KEY = 'ops-tool-auth';

const api = axios.create({
  baseURL: API_BASE_URL,
});

let refreshPromise: Promise<string | null> | null = null;

const clearAuthStorage = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(AUTH_KEY);
};

const redirectToLogin = () => {
  clearAuthStorage();
  if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/accept-invite')) {
    window.location.href = '/login';
  }
};

const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  if (!refreshToken) return null;

  try {
    const { data } = await axios.post<{
      accessToken: string;
      refreshToken: string;
      user: unknown;
      organization: unknown;
    }>(`${API_BASE_URL}/auth/refresh`, { refreshToken });

    localStorage.setItem(TOKEN_KEY, data.accessToken);
    localStorage.setItem(REFRESH_KEY, data.refreshToken);
    localStorage.setItem(
      AUTH_KEY,
      JSON.stringify({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
        organization: data.organization,
      }),
    );
    return data.accessToken;
  } catch {
    return null;
  }
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = 'Bearer ' + token;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const url = original?.url || '';
    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/accept-invite');

    if (error.response?.status === 401 && original && !original._retry && !isAuthEndpoint) {
      original._retry = true;

      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      const newToken = await refreshPromise;
      if (newToken) {
        original.headers.Authorization = 'Bearer ' + newToken;
        return api(original);
      }

      redirectToLogin();
      return Promise.reject(error);
    }

    if (
      error.response?.status === 401 &&
      isAuthEndpoint &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/register')
    ) {
      redirectToLogin();
    }

    return Promise.reject(error);
  },
);

export default api;
