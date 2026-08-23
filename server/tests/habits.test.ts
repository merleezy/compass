import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import Habit from '../src/models/Habit.js';
import HabitLog from '../src/models/HabitLog.js';
import { authAgent, type AuthContext } from './helpers.js';

// These date helpers mirror the logic in habitController.js so our test
// setup data (e.g. lastLoggedDate: yesterday) is always in sync with what
// the controller computes at request time.
const getTodayString = (): string => new Date().toISOString().split('T')[0];
const subtractDays = (dateStr: string, days: number): string => {
  // Anchor to noon UTC to avoid edge cases where midnight rolls over during a test run
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().split('T')[0];
};

const today = getTodayString();
const yesterday = subtractDays(today, 1);

// A syntactically valid ObjectId that will never match a real document
const fakeId = '000000000000000000000000';

// A malformed id: not a valid ObjectId at all, so the middleware must
// reject it with 400 before Mongoose ever sees it
const invalidId = 'abc';

// Every habit route requires a session, so each test starts authenticated
let ctx: AuthContext;

beforeEach(async () => {
  ctx = await authAgent();
});

describe('Habits API', () => {
  // Sad path: without a session cookie, every route must reject up front
  it('should return 401 for an unauthenticated request', async () => {
    const res = await request(app).get('/api/habits');
    expect(res.statusCode).toBe(401);
  });

  // Happy path: creating a habit stamps the owner on the document
  describe('POST /api/habits', () => {
    it('should create a new habit owned by the signed-in user', async () => {
      const res = await ctx.agent.post('/api/habits').send({
        name: 'Drink water',
        description: 'Drink 8 glasses of water daily',
      });
      expect(res.statusCode).toBe(201);
      expect(res.body.name).toBe('Drink water');

      // Double check the habit was saved with its creator as owner
      const dbHabit = await Habit.findById(res.body._id);
      expect(dbHabit).not.toBeNull();
      expect(dbHabit!.name).toBe('Drink water');
      expect(dbHabit!.user.toString()).toBe(ctx.userId);
    });

    // Sad path: creating a habit with missing name
    it('should return 400 if name is missing', async () => {
      const res = await ctx.agent.post('/api/habits').send({ description: 'No name provided' });
      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error', 'Habit name is required');
    });
  });

  // Happy path: reading all active habits
  describe('GET /api/habits', () => {
    it('should return only active habits, filtering out inactive ones', async () => {
      await Habit.create([
        { user: ctx.userId, name: 'Meditate', description: '10 minutes' },
        { user: ctx.userId, name: 'Read', description: '20 pages', isActive: false },
      ]);

      const res = await ctx.agent.get('/api/habits');

      expect(res.statusCode).toBe(200);
      // Only the active habit should appear: the soft-deleted one must be filtered out
      expect(res.body.length).toBe(1);
      expect(res.body[0].name).toBe('Meditate');
    });

    // Isolation: another user's habits must never leak into this user's list
    it("should not include other users' habits", async () => {
      const other = await authAgent({ email: 'other@example.com' });
      await Habit.create([
        { user: ctx.userId, name: 'Mine' },
        { user: other.userId, name: 'Theirs' },
      ]);

      const res = await ctx.agent.get('/api/habits');

      const names = res.body.map((h: { name: string }) => h.name);
      expect(names).toEqual(['Mine']);
    });
  });

  // Happy path: reading today's habits
  describe('GET /api/habits/today', () => {
    it('should return habits with completedToday: true when a log exists for today', async () => {
      const habit = await Habit.create({ user: ctx.userId, name: 'Hydrate' });

      // Directly insert a HabitLog to simulate the habit being completed today
      await HabitLog.create({ habitId: habit._id, user: ctx.userId, date: today });

      const res = await ctx.agent.get('/api/habits/today');
      expect(res.statusCode).toBe(200);
      expect(res.body.length).toBe(1);
      expect(res.body[0].completedToday).toBe(true);
    });

    it('should return completedToday: false when no log exists for today', async () => {
      // A habit with no associated HabitLog for today
      await Habit.create({ user: ctx.userId, name: 'Journaling' });

      const res = await ctx.agent.get('/api/habits/today');
      expect(res.statusCode).toBe(200);
      expect(res.body[0].completedToday).toBe(false);
    });
  });

  describe('POST /api/habits/:id/log', () => {
    // Happy path: first-time log starts a streak
    it('should create a HabitLog and start a streak of 1 for a brand-new habit', async () => {
      const habit = await Habit.create({ user: ctx.userId, name: 'Floss' });

      const res = await ctx.agent.post(`/api/habits/${habit._id}/log`);
      expect(res.statusCode).toBe(201);
      // The response contains the HabitLog fields merged with the computed streak
      expect(res.body).toHaveProperty('date', today);
      expect(res.body).toHaveProperty('currentStreak', 1);

      // Verify the Habit document was also updated in the database
      const dbHabit = await Habit.findById(habit._id);
      expect(dbHabit!.currentStreak).toBe(1);
      expect(dbHabit!.lastLoggedDate).toBe(today);
    });

    // Happy path: consecutive day extends the streak
    it('should increment currentStreak to 2 if the habit was logged yesterday', async () => {
      // Seed the habit with an existing streak of 1 and lastLoggedDate of yesterday
      // to simulate a user who logged it the day before and is now logging again today.
      const habit = await Habit.create({
        user: ctx.userId,
        name: 'Stretch',
        currentStreak: 1,
        lastLoggedDate: yesterday,
      });

      const res = await ctx.agent.post(`/api/habits/${habit._id}/log`);
      expect(res.statusCode).toBe(201);
      expect(res.body.currentStreak).toBe(2);

      // Also verify the longestStreak ceiling was raised by the $max operator in the controller
      const dbHabit = await Habit.findById(habit._id);
      expect(dbHabit!.currentStreak).toBe(2);
      expect(dbHabit!.longestStreak).toBe(2);
    });

    // Isolation: users can only log their own habits
    it("should return 404 when logging another user's habit", async () => {
      const other = await authAgent({ email: 'other@example.com' });
      const foreignHabit = await Habit.create({ user: other.userId, name: 'Not mine' });

      const res = await ctx.agent.post(`/api/habits/${foreignHabit._id}/log`);
      expect(res.statusCode).toBe(404);

      // No log row may be created against someone else's habit
      const logs = await HabitLog.find({ habitId: foreignHabit._id });
      expect(logs).toHaveLength(0);
    });

    // Sad path: the compound unique index on HabitLog blocks double-completions
    it('should return 409 Conflict if the habit is already logged today', async () => {
      const habit = await Habit.create({ user: ctx.userId, name: 'No Double Logging' });

      // First log succeeds; we don't assert on this, just use it for setup
      await ctx.agent.post(`/api/habits/${habit._id}/log`);

      // Second log on the same day must be rejected by the database unique index
      const res = await ctx.agent.post(`/api/habits/${habit._id}/log`);
      expect(res.statusCode).toBe(409);
      expect(res.body).toHaveProperty('error', 'Habit already logged for today');
    });

    // Sad path: the habit existence check must happen BEFORE creating the log
    it('should return 404 and not create an orphaned HabitLog for a non-existent habit', async () => {
      const res = await ctx.agent.post(`/api/habits/${fakeId}/log`);
      expect(res.statusCode).toBe(404);
      expect(res.body).toHaveProperty('error', 'Habit not found');

      const orphanedLog = await HabitLog.findOne({ habitId: fakeId });
      expect(orphanedLog).toBeNull();
    });

    // Sad path: a malformed ObjectId must be a 400 (client error), not a 500
    it('should return 400 for a malformed habit id', async () => {
      const res = await ctx.agent.post(`/api/habits/${invalidId}/log`);
      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error', 'Invalid id format');
    });
  });

  describe('DELETE /api/habits/:id', () => {
    // Happy path: delete performs a soft delete, not a hard delete
    it('should set isActive to false and preserve all historical logs', async () => {
      const habit = await Habit.create({ user: ctx.userId, name: 'Old Habit' });
      // Create a log to verify history is preserved after the soft delete
      const log = await HabitLog.create({
        habitId: habit._id,
        user: ctx.userId,
        date: yesterday,
      });

      const res = await ctx.agent.delete(`/api/habits/${habit._id}`);
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('message', 'Habit deleted');

      // The Habit document must still exist in the DB: only the flag changes
      const dbHabit = await Habit.findById(habit._id);
      expect(dbHabit!.isActive).toBe(false);

      // The associated HabitLog must NOT have been deleted.
      // This ensures historical completion data is preserved for future analytics.
      const dbLog = await HabitLog.findById(log._id);
      expect(dbLog).not.toBeNull();
    });

    // Sad path: deleting a habit that does not exist
    it('should return 404 for a non-existent habit', async () => {
      const res = await ctx.agent.delete(`/api/habits/${fakeId}`);
      expect(res.statusCode).toBe(404);
      expect(res.body).toHaveProperty('error', 'Habit not found');
    });

    // Sad path: a malformed ObjectId must be a 400 (client error), not a 500
    it('should return 400 for a malformed habit id', async () => {
      const res = await ctx.agent.delete(`/api/habits/${invalidId}`);
      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error', 'Invalid id format');
    });
  });

  describe('DELETE /api/habits/:id/log', () => {
    // Happy path: unlogging removes today's log and rolls back the streak
    it("should remove today's HabitLog and decrement the streak to 0", async () => {
      // Seed the habit as if it was just logged today (currentStreak: 1)
      const habit = await Habit.create({
        user: ctx.userId,
        name: 'Yoga',
        currentStreak: 1,
        lastLoggedDate: today,
      });
      await HabitLog.create({ habitId: habit._id, user: ctx.userId, date: today });

      const res = await ctx.agent.delete(`/api/habits/${habit._id}/log`);
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('message', 'Log removed');
      expect(res.body.currentStreak).toBe(0);

      // Verify the HabitLog was physically removed from the database
      const dbLog = await HabitLog.findOne({ habitId: habit._id, date: today });
      expect(dbLog).toBeNull();
    });

    // Sad path: unlogging when nothing was logged today
    it('should return 200 gracefully if the habit was not logged today', async () => {
      const habit = await Habit.create({ user: ctx.userId, name: 'Unlogged Habit' });

      const res = await ctx.agent.delete(`/api/habits/${habit._id}/log`);
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('message', 'Log removed');
    });

    // Sad path: the habit itself does not exist
    it('should return 404 if the habit does not exist', async () => {
      const res = await ctx.agent.delete(`/api/habits/${fakeId}/log`);
      expect(res.statusCode).toBe(404);
      expect(res.body).toHaveProperty('error', 'Habit not found');
    });

    // Sad path: a malformed ObjectId must be a 400 (client error), not a 500
    it('should return 400 for a malformed habit id', async () => {
      const res = await ctx.agent.delete(`/api/habits/${invalidId}/log`);
      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error', 'Invalid id format');
    });
  });

  describe('PUT /api/habits/:id', () => {
    // Happy path: updating name and description
    it('should update and return the habit with the new name and description', async () => {
      const habit = await Habit.create({ user: ctx.userId, name: 'Old Name' });

      const res = await ctx.agent
        .put(`/api/habits/${habit._id}`)
        .send({ name: 'New Name', description: 'Updated description' });

      expect(res.statusCode).toBe(200);
      // The controller returns the updated document (returnDocument: 'after')
      expect(res.body.name).toBe('New Name');
      expect(res.body.description).toBe('Updated description');
    });

    // Isolation: edits must not reach another user's habit
    it("should not allow editing another user's habit", async () => {
      const other = await authAgent({ email: 'other@example.com' });
      const foreignHabit = await Habit.create({ user: other.userId, name: 'Theirs' });

      const res = await ctx.agent.put(`/api/habits/${foreignHabit._id}`).send({ name: 'Hijacked' });
      expect(res.statusCode).toBe(404);

      const dbHabit = await Habit.findById(foreignHabit._id);
      expect(dbHabit!.name).toBe('Theirs');
    });

    // Sad path: the habit does not exist
    it('should return 404 for a non-existent habit', async () => {
      const res = await ctx.agent.put(`/api/habits/${fakeId}`).send({ name: 'Anything' });

      expect(res.statusCode).toBe(404);
      expect(res.body).toHaveProperty('error', 'Habit not found');
    });

    // Sad path: a malformed ObjectId must be a 400 (client error), not a 500
    it('should return 400 for a malformed habit id', async () => {
      const res = await ctx.agent.put(`/api/habits/${invalidId}`).send({ name: 'Anything' });
      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error', 'Invalid id format');
    });

    // Sad path: name is required; the controller validates before touching the DB
    it('should return 400 if name is empty', async () => {
      const habit = await Habit.create({ user: ctx.userId, name: 'Valid Habit' });
      const res = await ctx.agent.put(`/api/habits/${habit._id}`).send({ name: '' });

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error', 'Habit name is required');
    });
  });
});
