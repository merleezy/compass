# Compass Feature Plan & Roadmap

This document tracks the current state of Compass features and outlines our plans for V1 (MVP), V2, and V3.

---

## Current Build Status

- [x] Full-stack scaffold configured (React + Vite + Express + MongoDB)
- [x] Database authentication & volumes operational in Docker
- [x] Frontend-to-Backend Vite proxy setup (no CORS bugs in dev)
- [x] Habits model, controller, and route persistence complete
- [x] Habit UI cards (lists, create modal, streak badges, timezone resets)
- [x] Task model, controller, and routes persistent in database
- [x] Task UI cards (urgency grouping, 2.5s completion delays, tag + due-status filtering)
- [x] ESLint configured for both frontend and backend (Prettier via editor format-on-save)
- [x] Backend integration test suite (Vitest + Supertest, happy + sad paths)
- [x] Sub-dependency security audit checked (0 vulnerabilities)
- [x] TypeScript migration complete (server + client, native ESM) — see [typescript-migration.md](./typescript-migration.md)
- [x] GitHub Actions CI (typecheck, lint, test, build on every PR)
- [x] Session-based user auth (register/login/logout, all data scoped per user) — see [user-auth-plan.md](./user-auth-plan.md)

---

## The Roadmap

### Phase 1: MVP (In Progress)

#### Habits (Complete)

- Create, Read, Update, Delete (CRUD) persistence.
- Daily resets adjusted to local timezone.
- Hybrid streak tracking (3-state streak badge: active, safe, broken).
- Progress card shimmer animations.

#### Tasks (Complete)

- CRUD database persistence.
- Client-side urgency grouping (Overdue, Today, Upcoming, Completed).
- 2.5-second undo delay window.
- Urgency-colored left borders on cards.

#### Reflections (Next Up)

- Daily journal/reflection pages tracked by calendar date.
- Day rating slider (scale 1–10).
- Historical charts displaying rating scores over time.
- Weekly stats scorecard summarizing tasks completed, average scores, and habit check-ins.

---

### Phase 2: Goal Tracking & Planning (V2)

#### Goals Page

- **Milestone Goals:** Sub-task checklists where progress bar is derived from completed percentages.
- **Metric Goals:** Set target values (e.g. "Lose 20 lbs"), log updates, and graph the trend line over time.

#### Task Tagging & Metadata

- [x] Add custom tags (e.g., "Work", "Personal") to tasks.
- [x] Filter lists by active tags.
- [ ] Add task time estimates.

#### Auth Follow-ons (deferred from the auth branch)

Both were planned phases on `feat/user-auth-profiles` and dropped 2026-08-22 as more work than they were worth at current scale. Rationale in [user-auth-plan.md](./user-auth-plan.md).

- [ ] **Email flows: verification + password reset.** Hashed single-use tokens, Mongo TTL index for expiry, enumeration-safe responses, all sessions killed on reset. `server/src/services/mailer.ts` is already a console-log seam for this. Until it lands there is no self-service password recovery.
- [ ] **Public landing page at `/`.** Hero and Get started / Sign in CTAs for signed-out visitors; today `/` just redirects to the dashboard and on to `/login`. Only worth it once Compass is shown to people who aren't already users.

#### Account Settings

- [ ] Per-user timezone (habits currently resolve it from the browser on every request).
- [ ] Uploaded avatar images (the top bar shows a display-name monogram).

#### Weekly Calendar Planner

- Visual weekly calendar grid.
- Drag-and-drop tasks from an unscheduled sidebar onto calendar slots.

---

### Phase 3: Advanced Types & Finance (V3)

#### Progressive & Limit Habits

- **Progressive:** Increment numerical metrics towards a goal (e.g., drink 8 cups of water).
- **Limit:** Stay under a maximum threshold (e.g., limit caffeine intake).

#### Financial Planner

- **Net Worth Tracker:** Log asset and liability balances.
- **Cash Flow Forecaster:** Input recurring revenues and expenses to chart projected balances over 5–20 years using return rate sliders.

---

### Phase 4: Desktop App & Live Sync

#### Desktop Shell (Progressive Path)

- **Step 1 - Installable PWA:** Add a Web App Manifest and icons so Compass can install as a standalone desktop window with minimal effort.
- **Step 2 - Native Desktop Wrapper:** Package the existing React + Vite client with **Tauri** (preferred for small bundle size, low memory use, system tray access, native notifications, and a global quick-capture shortcut).
**Electron** remains the all-TypeScript fallback if native Node integration is ever needed.
- **Auth Considerations:** Custom desktop protocols such as `tauri://` do not behave identically to same-site browser cookies.
Plan to support OS Keychain-backed token auth alongside (or instead of) cross-origin session cookies when packaging the desktop app.

#### Live Sync Between Web & Desktop

- **Online Real-Time Sync (Server-Sent Events):** Add an authenticated `GET /api/events` SSE endpoint scoped to the signed-in `userId`.
Whenever a habit, task, or daily intention changes, the server emits a lightweight update event so every open browser tab and desktop window updates immediately without polling.
- **Offline-First Sync (Deferred):** Keep online real-time sync separate from full offline editing.
True offline-first support requires local storage queues, retry logic, and conflict resolution (or CRDTs), which is significantly more complex and should wait until the core desktop app and SSE sync are proven useful.
