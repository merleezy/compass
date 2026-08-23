import axios from 'axios';

// Single axios instance for the whole app. `withCredentials` makes the
// browser send (and accept) the session cookie on every cross-origin
// request; without it, login would appear to succeed but the session
// cookie would never be stored, so every later call would be anonymous.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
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
