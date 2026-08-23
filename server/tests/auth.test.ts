import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

const GENERIC_AUTH_ERROR = 'Invalid email or password';

const VALID_USER = {
  email: 'test@example.com',
  password: 'password123',
  displayName: 'Test User',
};

type Agent = ReturnType<typeof request.agent>;

// A fresh agent keeps its own cookie jar, simulating one browser session.
const newAgent = (): Agent => request.agent(app);

// Registering also starts a session (auto-login), so the returned agent is
// already authenticated.
const registeredAgent = async (overrides: Record<string, unknown> = {}): Promise<Agent> => {
  const agent = newAgent();
  await agent.post('/api/auth/register').send({ ...VALID_USER, ...overrides });
  return agent;
};

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('creates the user, starts a session, and never leaks the password hash', async () => {
      const res = await newAgent().post('/api/auth/register').send(VALID_USER);

      expect(res.statusCode).toBe(201);
      expect(res.body).toEqual({
        id: expect.any(String),
        email: VALID_USER.email,
        displayName: VALID_USER.displayName,
      });
      expect(JSON.stringify(res.body)).not.toContain('passwordHash');
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('rejects a duplicate email with 409', async () => {
      const agent = newAgent();

      await agent.post('/api/auth/register').send(VALID_USER);
      const res = await agent.post('/api/auth/register').send({
        ...VALID_USER,
        email: VALID_USER.email.toUpperCase(), // uniqueness must be case-insensitive
      });

      expect(res.statusCode).toBe(409);
      expect(res.body.error).toBe('Email already registered');
    });

    it.each([
      ['invalid email', { email: 'not-an-email' }],
      ['short password', { password: 'short' }],
      ['missing display name', { displayName: '' }],
      ['oversized display name', { displayName: 'x'.repeat(51) }],
    ])('rejects %s with 400', async (_label, overrides) => {
      const res = await newAgent().post('/api/auth/register').send({ ...VALID_USER, ...overrides });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('email normalisation', () => {
    const MIXED = 'Isaac@Example.COM';
    const CANONICAL = 'isaac@example.com';

    it('stores a registered address in canonical form', async () => {
      const res = await newAgent().post('/api/auth/register').send({ ...VALID_USER, email: MIXED });

      expect(res.statusCode).toBe(201);
      expect(res.body.email).toBe(CANONICAL);
    });

    // The regression this guards: normalising at only one of the two ends
    // silently locks the account out, and the login response is deliberately
    // generic, so it looks like a wrong password rather than a bug.
    it.each([
      ['the same casing used at registration', MIXED],
      ['all lowercase', CANONICAL],
      ['surrounding whitespace', `  ${MIXED}  `],
    ])('logs in when the address is given with %s', async (_label, email) => {
      await newAgent().post('/api/auth/register').send({ ...VALID_USER, email: MIXED });

      const res = await newAgent()
        .post('/api/auth/login')
        .send({ email, password: VALID_USER.password });

      expect(res.statusCode).toBe(200);
      expect(res.body.email).toBe(CANONICAL);
    });

    it('treats addresses differing only in case as the same account', async () => {
      await newAgent().post('/api/auth/register').send({ ...VALID_USER, email: CANONICAL });

      const res = await newAgent().post('/api/auth/register').send({ ...VALID_USER, email: MIXED });

      expect(res.statusCode).toBe(409);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with correct credentials and sets the session cookie', async () => {
      await registeredAgent();

      const res = await newAgent().post('/api/auth/login').send(VALID_USER);

      expect(res.statusCode).toBe(200);
      expect(res.body.email).toBe(VALID_USER.email);
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('returns the same generic error for a wrong password as for an unknown email', async () => {
      await registeredAgent();

      const wrongPassword = await newAgent()
        .post('/api/auth/login')
        .send({ ...VALID_USER, password: 'wrong-password' });
      const unknownEmail = await newAgent().post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: VALID_USER.password,
      });

      expect(wrongPassword.statusCode).toBe(401);
      expect(unknownEmail.statusCode).toBe(401);
      // Identical messages prevent account enumeration.
      expect(wrongPassword.body.error).toBe(GENERIC_AUTH_ERROR);
      expect(unknownEmail.body.error).toBe(GENERIC_AUTH_ERROR);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns 401 without a session', async () => {
      const res = await request(app).get('/api/auth/me');

      expect(res.statusCode).toBe(401);
    });

    it('returns the signed-in user for a session cookie', async () => {
      const agent = await registeredAgent();

      const res = await agent.get('/api/auth/me');

      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({
        id: expect.any(String),
        email: VALID_USER.email,
        displayName: VALID_USER.displayName,
      });
    });
  });

  describe('PATCH /api/auth/me', () => {
    it('returns 401 without a session', async () => {
      const res = await request(app).patch('/api/auth/me').send({ displayName: 'New Name' });

      expect(res.statusCode).toBe(401);
    });

    it('updates the display name and reflects it on /me', async () => {
      const agent = await registeredAgent();

      const res = await agent.patch('/api/auth/me').send({ displayName: '  Renamed  ' });
      const me = await agent.get('/api/auth/me');

      expect(res.statusCode).toBe(200);
      // Whitespace is trimmed before it is stored, same as registration.
      expect(res.body.displayName).toBe('Renamed');
      expect(me.body.displayName).toBe('Renamed');
    });

    it('never lets the email be changed through the profile endpoint', async () => {
      const agent = await registeredAgent();

      const res = await agent
        .patch('/api/auth/me')
        .send({ displayName: 'Renamed', email: 'attacker@example.com' });

      expect(res.statusCode).toBe(200);
      expect(res.body.email).toBe(VALID_USER.email);
    });

    it.each([
      ['empty', ''],
      ['whitespace only', '   '],
      ['oversized', 'x'.repeat(51)],
      ['not a string', 42],
    ])('rejects a %s display name with 400', async (_label, displayName) => {
      const agent = await registeredAgent();

      const res = await agent.patch('/api/auth/me').send({ displayName });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('PATCH /api/auth/password', () => {
    const NEW_PASSWORD = 'brand-new-password';

    it('returns 401 without a session', async () => {
      const res = await request(app)
        .patch('/api/auth/password')
        .send({ currentPassword: VALID_USER.password, newPassword: NEW_PASSWORD });

      expect(res.statusCode).toBe(401);
    });

    it('changes the password so only the new one logs in afterwards', async () => {
      const agent = await registeredAgent();

      const res = await agent
        .patch('/api/auth/password')
        .send({ currentPassword: VALID_USER.password, newPassword: NEW_PASSWORD });

      const withNew = await newAgent()
        .post('/api/auth/login')
        .send({ email: VALID_USER.email, password: NEW_PASSWORD });
      const withOld = await newAgent().post('/api/auth/login').send(VALID_USER);

      expect(res.statusCode).toBe(200);
      expect(withNew.statusCode).toBe(200);
      expect(withOld.statusCode).toBe(401);
    });

    it('keeps the caller signed in after rotating their session', async () => {
      const agent = await registeredAgent();

      await agent
        .patch('/api/auth/password')
        .send({ currentPassword: VALID_USER.password, newPassword: NEW_PASSWORD });
      const me = await agent.get('/api/auth/me');

      // The session id is regenerated on a credential change, but the agent
      // follows the new cookie and must remain authenticated.
      expect(me.statusCode).toBe(200);
      expect(me.body.email).toBe(VALID_USER.email);
    });

    it('rejects a wrong current password with 403 and leaves the password alone', async () => {
      const agent = await registeredAgent();

      const res = await agent
        .patch('/api/auth/password')
        .send({ currentPassword: 'not-my-password', newPassword: NEW_PASSWORD });
      const stillWorks = await newAgent().post('/api/auth/login').send(VALID_USER);

      // 403 not 401: the session is valid, the re-authentication is what failed.
      expect(res.statusCode).toBe(403);
      expect(stillWorks.statusCode).toBe(200);
    });

    it.each([
      ['too short a new password', { newPassword: 'short' }],
      ['a new password identical to the current one', { newPassword: VALID_USER.password }],
      ['a missing current password', { currentPassword: undefined }],
    ])('rejects %s with 400', async (_label, overrides) => {
      const agent = await registeredAgent();

      const res = await agent.patch('/api/auth/password').send({
        currentPassword: VALID_USER.password,
        newPassword: NEW_PASSWORD,
        ...overrides,
      });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('POST /api/auth/logout', () => {
    it('ends the session so /me stops working afterwards', async () => {
      const agent = await registeredAgent();

      const logoutRes = await agent.post('/api/auth/logout');
      const meRes = await agent.get('/api/auth/me');

      expect(logoutRes.statusCode).toBe(200);
      expect(meRes.statusCode).toBe(401);
    });
  });
});
