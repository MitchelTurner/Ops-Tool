/** Resolved API base for browser requests. */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api';

export const appName = 'Ops Tool';
