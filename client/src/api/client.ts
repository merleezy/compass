import axios from 'axios';

// Single axios instance for the whole app. Requests default to the same-origin
// `/api` path (proxied by Vite in dev and Vercel in prod) so the session cookie
// stays first-party across mobile browsers like iOS Safari (ITP).
// `withCredentials` ensures cookies are still sent when an explicit cross-origin
// `VITE_API_URL` is configured.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

// Controllers return `{ error: string }` on failure. Axios wraps failures in
// an AxiosError and a caught error is `unknown` in TS, so this helper is the
// one place that proves the shape before reading `.message`.
export const getApiError = (err: unknown): string => {
  if (axios.isAxiosError(err)) {
    const data: unknown = err.response?.data;
    if (
      typeof data === 'object' &&
      data !== null &&
      'error' in data &&
      typeof data.error === 'string'
    ) {
      return data.error;
    }
    return err.message || 'Something went wrong';
  }
  return err instanceof Error ? err.message : String(err);
};

export default api;
