# User Auth & Profiles - Implementation Plan

Working plan for the `feat/user-auth-profiles` branch.
Phases 1-3 are complete and committed; Phases 4-6 remain.

## Decisions Locked In

- Sessions, not JWT: `express-session` + `connect-mongo`, stored in the existing MongoDB.
- Frontend (Vercel) and API are on different domains, so cookies need `SameSite=None; Secure` and credentialed CORS pinned to an explicit origin.
- Profile MVP scope: display name + email only. Timezone and avatar are deferred to V2.
- Existing local dev data was wiped (approved); no data migration needed.
- Email flows (verification, password reset) are deferred to V2, but a mailer seam exists so they can be added without refactoring.

## Already Complete

### Phase 1 - User Model (commit 76d528c)

- `server/src/models/User.ts`: email (unique index, lowercased, trimmed, regex-validated), displayName (max 50), passwordHash with `select: false`.
- Hashing is done explicitly in the auth controller with bcryptjs cost 10, not in a Mongoose pre-save hook.
- `IUser` interface added to `server/src/types/models.ts`.
- Dependencies: express-session, connect-mongo, bcryptjs, helmet, express-rate-limit.

### Phase 2 - Auth API (commit bc8bfd2)

- Endpoints: `POST /api/auth/register`, `/login`, `/logout`; `GET /api/auth/me`.
- `req.session.regenerate()` runs before setting `userId` on register and login (session fixation defense).
- Login failures return an identical generic message for wrong password and unknown email (enumeration safety).
- `server/src/app.ts`: helmet, trust proxy 1, CORS with `credentials: true` pinned to `CLIENT_ORIGIN`, Mongo session store via connect-mongo.
- Rate limiter scoped to `/api/auth` only: 20 requests per 15 minutes.
- Cookie posture: `SameSite=None; Secure` in dev/prod, relaxed under `NODE_ENV=test` because express-session withholds secure cookies from plain HTTP (supertest).
- New files: `src/config.ts`, `src/types/express-session.d.ts`, `src/services/mailer.ts` (console-log seam), `src/middleware/requireAuth.ts`.
- Tests: `tests/auth.test.ts`, 11 tests using supertest agents.

## Remaining Work

### Phase 3 - Scope All Data to Users (complete, uncommitted at time of writing)

1. Added `user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }` to the Habit, Task, and HabitLog schemas, plus updated `types/models.ts`.
2. Applied `requireAuth` to the habits and tasks routers via `router.use(requireAuth)`.
3. Every controller query filters by an `ownerId(req)` helper built from `req.session.userId`; every create stamps the owner. Streak logic in habitController included.
   - Gotcha discovered here: `findByIdAndUpdate`/`findByIdAndDelete` treat their first argument as the `_id` value only, so extra filter conditions are silently dropped. Ownership checks use `findOneAndUpdate`/`findOneAndDelete`, whose first argument is a real conditions object.
4. Tests: `tests/helpers.ts` exports `authAgent()` which registers through the real API and returns `{ agent, userId }`. Habit/task tests rewritten to seed owned documents; each suite gained a 401 gate test and cross-user isolation tests.
5. Gate passed: full server test suite green (61 tests).

### Phase 4 - Client Auth Plumbing

1. Shared axios instance with `withCredentials: true`; replace ad-hoc fetch URLs in pages.
2. `AuthContext` holding `{ user, loading }`; restore session on mount via `GET /api/auth/me`.
3. `ProtectedRoute` wrapper; unauthenticated users redirect to the landing page.
4. Login and Register pages under `src/pages/`, following Smart Parent / Dumb Child.
5. Logout button in TopBar; retires the hardcoded "I" avatar stub listed in CONTEXT.md.

### Phase 5 - Landing Page

1. Public route at `/` rendered only when signed out: hero, Get started / Sign in CTAs, built with `@theme` tokens from `client/src/index.css`.
2. Signed-in visitors hitting `/` redirect to `/dashboard`.

### Phase 6 - Roadmap Entry (documentation only)

Add "Email flows: verification + password reset" to `docs/roadmap.md` under V2.
Record the pattern: hashed single-use tokens, Mongo TTL index for expiry, enumeration-safe responses, sessions killed on password reset.

## Environment Notes

- All server commands must run inside WSL with nvm loaded (`source ~/.nvm/nvm.sh` first).
- Tests require the Mongo container (`docker compose up -d`) and `DB_TEST_URI` in `server/.env`.
- Before deploying: set `SESSION_SECRET` (production startup throws without it) and `CLIENT_ORIGIN` on the host.
- Vercel preview domains must be allowlisted in CORS or their logins will silently fail.
