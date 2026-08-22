import type { Request, Response } from 'express';
import type { HydratedDocument } from 'mongoose';
import bcrypt from 'bcryptjs';
import User, { EMAIL_PATTERN } from '../models/User.js';
import type { IUser } from '../types/models.js';
import { SESSION_COOKIE_NAME } from '../config.js';

const BCRYPT_COST = 10;
const MIN_PASSWORD_LENGTH = 8;

// Type guard for MongoDB's duplicate-key error (code 11000), same pattern as
// habitController. Registration relies on the schema's unique index, so this
// is how we detect "email already taken".
const isDuplicateKeyError = (err: unknown): boolean =>
  typeof err === 'object' && err !== null && 'code' in err && err.code === 11000;

// The only user shape allowed to leave the API. Never return the raw
// document - it would include timestamps and (if a caller used
// .select('+passwordHash')) the password hash.
const sanitizeUser = (user: HydratedDocument<IUser>) => ({
  id: user._id.toString(),
  email: user.email,
  displayName: user.displayName,
});

// Session regeneration must run before setting the new userId; reusing the
// attacker's pre-auth session id would enable session fixation.
const regenerateSession = (req: Request): Promise<void> =>
  new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });

const validateRegistration = (
  body: unknown,
): { email: string; password: string; displayName: string } | { error: string } => {
  const { email, password, displayName } = (body ?? {}) as Record<string, unknown>;

  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email)) {
    return { error: 'A valid email address is required' };
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` };
  }
  if (typeof displayName !== 'string' || !displayName.trim() || displayName.trim().length > 50) {
    return { error: 'Display name is required (max 50 characters)' };
  }

  return {
    email,
    password,
    displayName: displayName.trim(),
  };
};

// POST /api/auth/register
const register = async (req: Request, res: Response) => {
  const input = validateRegistration(req.body);
  if ('error' in input) {
    res.status(400).json({ error: input.error });
    return;
  }

  try {
    // Hashing happens here rather than a Mongoose pre-save hook so the
    // side effect is visible at the call site and easy to test.
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);
    const user = await User.create({
      email: input.email,
      displayName: input.displayName,
      passwordHash,
    });

    await regenerateSession(req);
    req.session.userId = user._id.toString();

    res.status(201).json(sanitizeUser(user));
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }
    console.error('Register failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/auth/login
const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = (req.body ?? {}) as Record<string, unknown>;

    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    // passwordHash is hidden by default; opt in only here.
    const user = await User.findOne({ email }).select('+passwordHash');

    // Identical response for unknown email and wrong password so the
    // endpoint can't be used to discover which emails have accounts.
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    await regenerateSession(req);
    req.session.userId = user._id.toString();

    res.status(200).json(sanitizeUser(user));
  } catch (err) {
    console.error('Login failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/auth/logout
const logout = (req: Request, res: Response) => {
  // Destroy server-side session data, then clear the client cookie.
  req.session.destroy(() => {
    res.clearCookie(SESSION_COOKIE_NAME);
    res.status(200).json({ message: 'Logged out' });
  });
};

// GET /api/auth/me
const getCurrentUser = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.session.userId);
    if (!user) {
      // Session points at a deleted account; treat as unauthenticated.
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    res.status(200).json(sanitizeUser(user));
  } catch (err) {
    console.error('Get current user failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export { register, login, logout, getCurrentUser };
