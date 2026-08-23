import rateLimit from 'express-rate-limit';

// Brute-force protection for endpoints that accept a password. Skipped under
// test so the suite can exercise register/login freely.
//
// Deliberately NOT mounted on the whole /api/auth router: that router also
// serves GET /me, which the client calls on every page load to restore the
// session. Counting those against the limit meant ~20 page refreshes in 15
// minutes returned 429 to the session-restore call, which AuthContext reads
// as "not signed in" - locking a legitimate user out of their own account.
// Only routes where an attacker could be guessing a credential belong here.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
});

export default authLimiter;
