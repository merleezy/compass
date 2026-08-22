import 'express-session';

// Augment express-session's SessionData with the fields Compass stores.
// Without this, TypeScript only knows the default empty session shape and
// req.session.userId would be a compile error.
declare module 'express-session' {
  interface SessionData {
    userId?: string;
  }
}
