import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import session from 'express-session';
import MongoDBStore from 'connect-mongo';
import rateLimit from 'express-rate-limit';
import habitRoutes from './routes/habits.js';
import taskRoutes from './routes/tasks.js';
import authRoutes from './routes/auth.js';
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_MS } from './config.js';

// Fail fast in production: an insecure fallback secret would let anyone
// forge session cookies. In dev/test a placeholder keeps local runs simple.
const SESSION_SECRET = process.env.SESSION_SECRET ?? 'dev-only-insecure-secret';
if (!process.env.SESSION_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('SESSION_SECRET is not set');
}

const app = express();

// Infrastructure

// Required behind hosting proxies (Render, etc.) for rate limiting by real
// client IP and for secure cookies to survive proxy termination.
app.set('trust proxy', 1);

app.use(helmet());
app.use(express.json());

// The Vercel frontend and the API live on different domains, so credentials
// are only sent when the origin is explicitly allowlisted (browsers reject
// wildcard origins with credentialed requests).
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
    credentials: true,
  }),
);

// Server-side sessions stored in Mongo. In production the frontend is
// cross-origin (Vercel), so the cookie must be SameSite=None + Secure.
// In dev/test both apps live on localhost, which browsers already treat as
// same-site and trustworthy: Lax + insecure keeps cookies working over
// plain HTTP. Critically, express-session refuses to emit a secure cookie
// over an unencrypted connection at all, so `secure: true` in dev would
// mean no session cookie is ever sent - the bug behind "logged in but all
// requests are 401".
// The store owns its connection via mongoUrl because app.ts loads before
// connectDB() resolves. Under vitest (NODE_ENV=test) we keep express-
// session's default MemoryStore: sessions only need to live for one test
// process, and it avoids a second Mongo connection.
app.use(
  session({
    name: SESSION_COOKIE_NAME,
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    ...(process.env.NODE_ENV !== 'test' && {
      store: new MongoDBStore({
        mongoUrl: process.env.MONGODB_URI,
        collectionName: 'sessions',
      }),
    }),
    cookie: {
      httpOnly: true,
      // Cross-origin frontend requires SameSite=None + Secure; see above for
      // why dev/test relaxes to Lax + insecure.
      ...(process.env.NODE_ENV === 'production'
        ? { sameSite: 'none', secure: true }
        : { sameSite: 'lax', secure: false }),
      maxAge: SESSION_MAX_AGE_MS,
    },
  }),
);

// Brute-force protection scoped to auth endpoints. Skipped under test so
// the suite can exercise register/login freely without tripping the limit.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
});

// Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/habits', habitRoutes);
app.use('/api/tasks', taskRoutes);

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'Compass API is running' });
});

export default app;
