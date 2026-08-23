# User Auth & Profiles - Implementation Plan

Working plan for the `feat/user-auth-profiles` branch.
Phases 1-4 are complete and committed; Phases 5-6 remain.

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
- Cookie posture: `SameSite=None; Secure` in production only; dev and test use `SameSite=Lax`, insecure. express-session refuses to emit a secure cookie over plain HTTP at all, so the old dev posture meant no session cookie was ever sent (the "logged in but everything 401s" bug).
- New files: `src/config.ts`, `src/types/express-session.d.ts`, `src/services/mailer.ts` (console-log seam), `src/middleware/requireAuth.ts`.
- Tests: `tests/auth.test.ts`, 11 tests using supertest agents.

### Phase 3 - Scope All Data to Users (commit f708ddd)

1. Added `user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }` to the Habit, Task, and HabitLog schemas, plus updated `types/models.ts`.
2. Applied `requireAuth` to the habits and tasks routers via `router.use(requireAuth)`.
3. Every controller query filters by an `ownerId(req)` helper built from `req.session.userId`; every create stamps the owner. Streak logic in habitController included.
   - Gotcha discovered here: `findByIdAndUpdate`/`findByIdAndDelete` treat their first argument as the `_id` value only, so extra filter conditions are silently dropped. Ownership checks use `findOneAndUpdate`/`findOneAndDelete`, whose first argument is a real conditions object.
4. Tests: `tests/helpers.ts` exports `authAgent()` which registers through the real API and returns `{ agent, userId }`. Habit/task tests rewritten to seed owned documents; each suite gained a 401 gate test and cross-user isolation tests.
5. Gate passed: full server test suite green (61 tests).

### Phase 4 - Client Auth Plumbing (complete)

1. Shared axios instance in `client/src/api/client.ts` (`withCredentials: true`, baseURL from `VITE_API_URL`) plus a `getApiError` helper; HabitsPage and TasksPage migrated off ad-hoc `fetch`.
2. `AuthContext` in `src/context/AuthContext.tsx` holds `{ user, loading, login, register, logout }`; restores the session on mount via `GET /api/auth/me`.
3. `ProtectedRoute` (src/components/routing) shows a loading spinner while restoring, then redirects signed-out visitors to `/login`. `/login` stays the signed-out destination now that the landing page is deferred (see below).
4. Login and Register pages under `src/pages/` with dumb form components under `components/features/auth/`, styled from `@theme` tokens.
5. TopBar now renders the user's real initial and a logout button; AppShell reads the context and passes both down. The hardcoded "I" avatar stub is retired.
   The avatar is a `<Link to="/settings">` - the entry point for account settings once Phase 5+ gives that page content. It is still a monogram, not an uploaded image.

#### Phase 4 follow-up fixes

Found while exercising the flows end to end. Details and the underlying lessons are in [lessons-learned.md](./lessons-learned.md).

1. Auth forms showed axios's "Request failed with status code 409" instead of the server's message. Both now use `getApiError`; the server side was already correct and covered by tests.
2. Create flows had no progress feedback and refetched the whole list afterwards, causing a spinner flash. Forms gained an `isSubmitting` state; pages patch list state from the mutation response. Create errors propagate to the form and render inline rather than closing the modal.
3. The habits three-dot menu was clipped by `HabitList`'s `overflow-x-auto` wrapper. Extracted `components/ui/ActionMenu.tsx`, portaled to `<body>`; both `HabitItem` and `TaskItem` now share it.
4. Replaced all five `alert()` calls with a toast system (`context/ToastContext.tsx` + `components/ui/Toast.tsx`).
5. Restored `cursor: pointer` on buttons app-wide via an `@layer base` rule - Tailwind v4's preflight had reset it.

## Deferred to V2

Both remaining phases were dropped after Phase 4 shipped. Decision made 2026-08-22: the branch delivers a working auth system without them, and neither is worth the build cost right now. They are recorded in [roadmap.md](./roadmap.md) under V2.

### Landing Page (was Phase 5)

A public marketing route at `/` with hero and CTAs. Deferred: the register page is a good enough front door for a personal project with no acquisition funnel, and signed-out visitors already land somewhere sensible. `/` redirects to `/dashboard`, which `ProtectedRoute` bounces to `/login` when there is no session.

Revisit if Compass is ever shown to people who aren't already users.

### Email Flows - Verification + Password Reset (was Phase 6)

Deferred: substantially more work than its value at this stage. It needs a real mail provider, token storage, expiry, and a second set of enumeration-safe endpoints - all to serve a handful of accounts whose owner can reset a password directly in Mongo.

The seam is already in place: `server/src/services/mailer.ts` is a console-log stub, so wiring a provider later doesn't require restructuring. When it is picked up, the locked-in pattern is:

- Hashed single-use tokens (store the hash, never the raw token).
- Mongo TTL index for expiry.
- Enumeration-safe responses - identical output whether or not the address exists.
- Kill all of the user's sessions on a successful password reset.

**Consequence while deferred:** a user who forgets their password has no self-service recovery. Acceptable at current scale; it becomes a blocker the moment Compass has users other than Isaac.

## Environment Notes

- All server commands must run inside WSL with nvm loaded (`source ~/.nvm/nvm.sh` first).
- Tests require the Mongo container (`docker compose up -d`) and `DB_TEST_URI` in `server/.env`.
- Before deploying: set `SESSION_SECRET` (production startup throws without it) and `CLIENT_ORIGIN` on the host.
- Vercel preview domains must be allowlisted in CORS or their logins will silently fail.
