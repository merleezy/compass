# Compass — Project Context

## Project Summary

Compass is a personal life dashboard for tracking habits, goals, tasks, and reflections. It is being built by Isaac, a recent CS graduate, for both personal use and as a portfolio project while learning full-stack development.

---

## Technical Stack Overview

| Layer    | Technology                 |
| -------- | -------------------------- |
| Language | TypeScript (server + client, native ESM) |
| Frontend | React + Vite               |
| Backend  | Node.js + Express          |
| Database | MongoDB 8.2.3 (via Docker) |
| Styling  | Tailwind CSS v4            |
| Charts   | Recharts                   |
| Routing  | React Router DOM           |
| Icons    | Lucide React               |
| Testing  | Vitest + Supertest         |
| CI       | GitHub Actions             |

---

## Documentation Map

To make the codebase maintainable and production-ready, our detailed project specifications are split into the following sub-documents:

- **[Local Development Setup Guide](file:///home/isaac/Code/compass/docs/running-locally.md)**
  - Prerequisites, environment variables setup, project tree structure, and instructions to run.
- **[Architecture & API Reference](file:///home/isaac/Code/compass/docs/architecture.md)**
  - Database models rationale, the Habits vs. Tasks vs. Goals measurement axis, and active Express API endpoints.
- **[Design System & UI Components](file:///home/isaac/Code/compass/docs/design-system.md)**
  - Active typography, Tailwind v4 theme color tokens, custom component patterns, and visual animations.
- **[Product Roadmap & Status](file:///home/isaac/Code/compass/docs/roadmap.md)**
  - Status checklist of built features, planned MVP pages, and designs for V2 and V3.
- **[Lessons Learned & Incidents Logs](file:///home/isaac/Code/compass/docs/lessons-learned.md)**
  - Development bugs squashed, ESM configurations, optional catch bindings, and browser engine gotchas.
- **[Production Readiness Guide](file:///home/isaac/Code/compass/docs/production-readiness.md)**
  - Standards and checklists for backend reliability, security hardening, database indexing, testing suites, and devops processes.
- **[User Auth Implementation Plan](docs/user-auth-plan.md)**
  - Active work plan for the `feat/user-auth-profiles` branch: completed phases, remaining phases, and locked-in decisions.
- **[TypeScript Migration — Complete](file:///home/isaac/Code/compass/docs/typescript-migration.md)**
  - The JS→TS migration finished 2026-07-10 (full codebase on TS + ESM). Documents the final toolchain, what changed, and the TS concepts introduced.

---

## Assistant Behavior

All agent behavior — mentoring style, working modes, code standards, and efficiency rules — is defined in **`AGENTS.md`** (the single source of truth; don't duplicate it here). This file is for project *state* only.

Environment specifics worth knowing: Isaac develops in WSL (Ubuntu) using VS Code (with the MongoDB extension), running frontend, backend, and Docker in separate terminals.

---

## Known Stubs & Deferred UI

These elements exist in the UI but have no functionality yet - do not treat them as bugs:

- **Reflections and Goals pages** render intentional `Planned for V2` placeholder cards with navigation back to Dashboard.
- **Dashboard (`HomePage`)** displays a live overview of today's habits, priority tasks, summary metrics, and a local-only inline daily intention.
Server-side persistence for daily intentions is deferred to a later update.
- **Settings page** is built and intentionally focused: display name, read-only email, password change, and sign out.
Per-user timezone and uploaded avatars are V2 (see `docs/roadmap.md`), not missing features.
- The sidebar account block shows the signed-in user's monogram, display name, and email, and opens a popover for Account settings, Keyboard shortcuts, and Sign out.
