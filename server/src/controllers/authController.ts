import type { Request, Response } from 'express';
import type { HydratedDocument } from 'mongoose';
import bcrypt from 'bcryptjs';
import User, { EMAIL_PATTERN } from '../models/User.js';
import type { IUser } from '../types/models.js';
import { SESSION_COOKIE_BASE_OPTIONS, SESSION_COOKIE_NAME } from '../config.js';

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

const DISPLAY_NAME_MAX = 50;
const DISPLAY_NAME_ERROR = `Display name is required (max ${DISPLAY_NAME_MAX} characters)`;

// Shared by registration and profile edits so the two can't drift apart.
// Returns the trimmed name, or null when the value fails the schema's rule.
const cleanDisplayName = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > DISPLAY_NAME_MAX) return null;
  return trimmed;
};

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

  const cleanName = cleanDisplayName(displayName);
  if (!cleanName) {
    return { error: DISPLAY_NAME_ERROR };
  }

  return {
    email,
    password,
    displayName: cleanName,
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

    // No explicit lowercasing here: the schema declares `lowercase: true` and
    // `trim: true` on email, and Mongoose applies those setters to query
    // filters as well as to saved documents. Normalising again in the
    // controller would only duplicate it. See the email normalisation tests.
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
    res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_BASE_OPTIONS);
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

// PATCH /api/auth/me
// Edits the signed-in user's own profile. Display name only for now: changing
// an email is a credential change that needs a verification round trip, which
// is deferred to V2 with the rest of the email flows.
const updateProfile = async (req: Request, res: Response) => {
  const { displayName: rawName } = (req.body ?? {}) as Record<string, unknown>;

  const displayName = cleanDisplayName(rawName);
  if (!displayName) {
    res.status(400).json({ error: DISPLAY_NAME_ERROR });
    return;
  }

  try {
    // findByIdAndUpdate is safe here, unlike in the habit/task controllers:
    // the only document this can ever touch is the session's own user, so
    // there is no ownership filter for it to silently drop.
    const user = await User.findByIdAndUpdate(
      req.session.userId,
      { displayName },
      { returnDocument: 'after', runValidators: true },
    );

    if (!user) {
      // Session points at a deleted account; treat as unauthenticated.
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    res.status(200).json(sanitizeUser(user));
  } catch (err) {
    console.error('Update profile failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// PATCH /api/auth/password
// Changes the password for the signed-in user, re-proving the current one
// first so a hijacked session can't lock the real owner out.
const updatePassword = async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = (req.body ?? {}) as Record<string, unknown>;

  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    res.status(400).json({ error: 'Current and new passwords are required' });
    return;
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
    return;
  }
  if (newPassword === currentPassword) {
    res.status(400).json({ error: 'New password must be different from the current one' });
    return;
  }

  try {
    const user = await User.findById(req.session.userId).select('+passwordHash');
    if (!user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      // 403, deliberately not 401: the session is perfectly valid, it's the
      // re-authentication that failed. A future global 401 interceptor that
      // signs the user out would otherwise boot them for a typo.
      res.status(403).json({ error: 'Current password is incorrect' });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
    await user.save();

    // Rotate this session's id now that the credential behind it changed.
    // Note this only rotates the *current* session - revoking the user's other
    // sessions needs a store-wide sweep and ships with the V2 email flows.
    await regenerateSession(req);
    req.session.userId = user._id.toString();

    res.status(200).json({ message: 'Password updated' });
  } catch (err) {
    console.error('Update password failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export { register, login, logout, getCurrentUser, updateProfile, updatePassword };
