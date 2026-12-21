import type { CookieOptions } from 'express';

// Shared server constants.

// Custom cookie name instead of the default 'connect.sid' so it doesn't
// advertise the session library; also lets logout clear the exact cookie.
export const SESSION_COOKIE_NAME = 'compass.sid';

export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// Shared attributes for setting and clearing the session cookie. Browsers
// (especially Safari) require clearCookie to match the original cookie's
// flags to delete it reliably.
// Production traffic is proxied same-origin via Vercel (/api/* -> Railway),
// so SameSite=Lax works on iOS Safari (ITP) and gives stronger CSRF defense
// than SameSite=None. In dev/test, secure stays false over plain HTTP.
export const SESSION_COOKIE_BASE_OPTIONS: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
};
