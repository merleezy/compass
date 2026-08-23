// Shared server constants.

// Custom cookie name instead of the default 'connect.sid' so it doesn't
// advertise the session library; also lets logout clear the exact cookie.
export const SESSION_COOKIE_NAME = 'compass.sid';

export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
