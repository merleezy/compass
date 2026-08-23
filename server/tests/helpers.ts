import request from 'supertest';
import app from '../src/app.js';

export type Agent = ReturnType<typeof request.agent>;

export interface AuthContext {
  // Supertest agent with its own cookie jar, already holding a session
  agent: Agent;
  // The registered user's id, for seeding owned documents directly via models
  userId: string;
}

const VALID_USER = {
  email: 'user@example.com',
  password: 'password123',
  displayName: 'Test User',
};

// Registers a fresh user through the real API and returns their authenticated
// session. Registration auto-logs-in, so the returned agent is ready to hit
// protected routes immediately.
export const authAgent = async (
  overrides: Record<string, unknown> = {},
): Promise<AuthContext> => {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ ...VALID_USER, ...overrides });
  if (res.statusCode !== 201) {
    throw new Error(`Test setup failed: registration returned ${res.statusCode}`);
  }
  return { agent, userId: res.body.id };
};
