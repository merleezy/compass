# Incident Logs & Lessons Learned

This document serves as our knowledge base, tracking issues we encountered during development, how we resolved them, and the underlying engineering lessons.

---

## Tooling & Configuration

### ESM Import Syntax inside CommonJS Projects

- **The Issue:** When setting up ESLint on our backend (which uses `"type": "commonjs"`), running ESLint crashed Node with `SyntaxError: Cannot use import statement outside a module` when reading `eslint.config.js`.
- **The Resolution:** Renamed the configuration file to `eslint.config.mjs`.
- **The Lesson:** The `.mjs` extension stands for **Modular JavaScript**. It tells the Node.js runtime: _"Force-parse this specific file as an ES Module (allowing `import`/`export`), regardless of what `"type"` is declared in the directory's `package.json`."_
- **Update (post-migration):** The server's `package.json` now declares `"type": "module"` (see [typescript-migration.md](./typescript-migration.md)), so every `.js` file is already parsed as ESM project-wide. The `.mjs` workaround is no longer load-bearing; `eslint.config.mjs` keeps the extension for historical clarity, not necessity.

### Unused Caught Error Variables

- **The Issue:** Running `eslint` flagged `catch (_)` inside our timezone format function as an unused variable.
- **The Resolution:** Changed `catch (_)` to a bare `catch` block (removing the unused `_` variable binding).
- **The Lesson:** JavaScript (since ES2019) supports **Optional Catch Binding**. If you are silently falling back to a default value and don't need to read the properties of the error object inside the catch block, omit the variable parentheses entirely to write cleaner code and prevent linter warnings.

### Restoring Package Upgrades with Git

- **The Issue:** Fear that running `npm audit fix` would break our builds (a common issue).
- **The Resolution:** Audited the issues, recognized that we were dealing with transitive dependencies, and reviewed the Git commands to restore changes if anything went wrong.
- **The Lesson:**
  1.  Always use Git as your safety net before running package upgrades. If things break, `git checkout package.json package-lock.json` followed by `npm install` instantly rolls your dependencies back.
  2.  Never run `npm audit fix --force`. It forces major version upgrades which introduce breaking API changes. A standard `npm audit fix` stays within safe semver-compatible minor/patch releases.

### Prettier Code Formatting in VS Code

- **The Issue:** Saved files were not formatting automatically in VS Code.
- **The Resolution:** Added a `.prettierrc` configuration and workspace-level settings inside `.vscode/settings.json` specifying formatting rules, format-on-save activation, and Prettier as the default formatter.

### Docker Database Persistent Volume Initialization Credentials

- **The Issue:** Changing database credentials (`MONGO_INITDB_ROOT_USERNAME` / `MONGO_INITDB_ROOT_PASSWORD`) in the root `.env` had no effect on the running container, causing Express to throw `Authentication failed` when trying to connect.
- **The Resolution:** Stopped the containers, deleted the local Docker volume using `docker volume rm compass-mongo-data`, and recreated it to trigger a fresh database initialization with the new credentials.
- **The Lesson:** Stateful Docker containers (like databases) only read initialization credentials on their very first run when their data directory is empty. Once a persistent volume is created, those credentials are baked in and the environment variables are ignored on subsequent restarts. To change credentials locally, the volume must be destroyed and recreated.

---

### Backend API Logic

### Express Route Order Matches Parameter IDs

- **The Issue:** Defining `GET /api/habits/:id` before `GET /api/habits/today` caused requests for the today endpoint to fail because Express evaluated the literal string "today" as the `:id` parameter.
- **The Resolution:** Moved `/today` routes _above_ parameterized `/:id` routes in the route file.
- **The Lesson:** Express route match order is sequential. Dynamic parameters (like `:id` or `:name`) will match everything, so they must be declared at the bottom of the routing stack.

### HTTP Method Mismatch (POST vs. PATCH)

- **The Issue:** Backend routes listened for `POST /api/tasks/:id/complete` but the frontend sent a `PATCH` request, returning a `404 Not Found` error.
- **The Resolution:** Changed the Express router endpoints to use `.patch` to align with REST semantics and client requests.

### Preventing Orphaned Documents by Validating Existence Before DB Creation

- **The Issue:** In the habit logging endpoint (`POST /api/habits/:id/log`), calling the endpoint with a non-existent habit ID returned a 404 error as expected, but it still created an orphaned log entry in the `HabitLog` collection because the database insertion occurred before validating if the parent habit existed.
- **The Resolution:** Relocated the `Habit.findById(id)` check to run *before* executing `HabitLog.create()`.
- **The Lesson:** Always perform validation checks (especially verifying parent document existence in one-to-many relationships) before committing any mutations to the database. If write operations occur before existence validations, failed requests will leave orphaned data that pollutes the database and degrades data integrity.

---

### Frontend React Logic

### Double Reading the Response Stream

- **The Issue:** Frontend API calls returned `TypeError: body stream already read` errors.
- **The Resolution:** Restructured functions to evaluate `if (!res.ok)` first, throw the error text inside that condition, and read `res.json()` only once on a successful request.
- **The Lesson:** A browser's `Response` body is a readable stream. It can only be consumed once. Calling `res.json()` twice (once for debugging or error catching, once for state setting) is forbidden by the browser Fetch engine.

### Non-Standard Checkbox Rendering

- **The Issue:** Native browser checkboxes (`<input type="checkbox">`) rendered white backgrounds in dark mode, bypassing CSS styling overrides.
- **The Resolution:** Created a custom div-based Checkbox component in React that handles its own states via custom Tailwind classes.

### Local API Requests Hitting Production URLs

- **The Issue:** Local changes on the backend were not appearing in the frontend.
- **The Resolution:** Vite read environmental variables from `.env` (pointing to production) instead of `.env.local` (which holds local overrides). Added `.env.local` to override local URLs to `http://localhost:5000/api`.

### Axios Swallows the Server's Error Message

- **The Issue:** Registering with an email that already existed showed the user "Request failed with status code 409" instead of the server's "Email already registered". The API was correct the whole time - `tests/auth.test.ts` already asserted the message.
- **The Resolution:** The auth forms were doing `err instanceof Error ? err.message : String(err)`. An `AxiosError` *is* an `Error`, so that branch always won, and `err.message` is axios's own generic transport string. Switched both forms to the existing `getApiError` helper in `client/src/api/client.ts`, which reads `err.response.data.error`.
- **The Lesson:** With axios, the error you catch describes the *transport*, not the response. The server's payload lives on `err.response.data` and has to be dug out deliberately.
  The dangerous part is that `.message` returns a plausible-looking string rather than throwing, so the bug reads as "the API doesn't send a message" instead of "the client never looked".
  Every catch that shows an API failure to a user should go through `getApiError`.

### `overflow-x-auto` Clips Dropdowns Vertically

- **The Issue:** The three-dot menu on the habits list was sliced in half by the edge of the card. The identical menu in the tasks list worked fine - the two components' markup was the same character for character.
- **The Resolution:** `HabitList` wraps its table in `<div className="overflow-x-auto">` for horizontal scrolling on narrow screens; `TaskList` has no such wrapper. Extracted the shared dropdown into `components/ui/ActionMenu.tsx`, which portals the menu to `<body>` and positions it `fixed` from the trigger's bounding rect.
- **The Lesson:** CSS will not let a box be `visible` on one axis and scrollable on the other. Set `overflow-x: auto` and the computed `overflow-y` is silently promoted from `visible` to `auto`, making the element a clipping container in *both* directions.
  The tell is a popover clipping at a container edge rather than the viewport edge.
  Removing the `overflow` is usually the wrong fix, since the next scroll container reintroduces it - portal the popover so it has no clipping ancestor at all.

### Tailwind v4 Removed the Default Button Pointer

- **The Issue:** The logout button didn't switch to a pointer cursor on hover. Investigating showed it was app-wide: only five elements in the codebase had ever behaved correctly, and each had a hand-written `cursor-pointer`.
- **The Resolution:** Added one `@layer base` rule in `index.css` restoring `cursor: pointer` for `button:not(:disabled)`, `[role='button']`, `label[for]`, and `summary`.
- **The Lesson:** Tailwind v4's preflight changed `button` from `cursor: pointer` to `cursor: default`, matching the raw user-agent default. It's an easy regression to miss on a v3→v4 upgrade because nothing breaks visually until you hover.
  When a fix is needed on essentially every instance of an element, it belongs in a base layer, not sprinkled across components.

### Refetching After a Mutation Causes a Spinner Flash

- **The Issue:** Creating a habit felt broken - the modal closed instantly, the list blanked to "Loading habits...", and the new row appeared a second later.
- **The Resolution:** Two separate causes. The forms had no `isSubmitting` state (and `TaskForm` never even awaited `onCreate`, so it closed before the request left the browser), and `handleCreate` called `fetchHabits()`, which flips `isLoading` back on and swaps the whole list for the page-level spinner. Forms now show a spinner and hold open until the write resolves; pages patch list state from the mutation's own response instead of refetching.
- **The Lesson:** A create/update endpoint already returns the affected document, so refetching the list spends a round trip re-learning what you were just told - and reuses the *initial-load* spinner for a background update, which reads to the user as the data disappearing.
  Distinguish "I have no data yet" from "I am updating data I already have"; only the first deserves a full-surface loading state.

### `npm ci` Fails in CI on a Lock File That Works Locally

- **The Issue:** The first CI run on the auth PR failed at `npm ci` with `Missing: @emnapi/core@1.11.3 from lock file`, even though the full server suite - 75 tests, typecheck, lint - had just passed locally against the same commit.
- **The Resolution:** Not a code problem and not, as first assumed, a Node major mismatch: pinning CI to Node 24 changed nothing. The real split was the npm *patch* version. Local development ran npm 11.6.2; the runner resolved to 11.17.0, which records the peer dependencies of optional platform packages (`@napi-rs/wasm-runtime`, pulled in by vitest's rolldown and Tailwind's oxide binding) that the older npm left out. Regenerating both lock files under 11.17.0 added the missing entries - additively, with no change to any real dependency version - and `.nvmrc` now pins the exact patch rather than a floating major.
- **The Lesson:** `npm test` never re-resolves the lock file - it runs against whatever is already in `node_modules` - so a lock that no longer matches `package.json` is invisible locally and only surfaces on a clean install. `npm ci` is the check, not `npm test`.
  A lock file is an artifact of the exact npm that wrote it, and the resolution rules for optional and peer dependencies shift at patch level, so "same Node major" is not a close enough match to trust.
  Reproduce a CI-only failure on CI's exact toolchain before theorising. Installing the runner's precise Node build reproduced this in one command, after a plausible-sounding wrong diagnosis had already cost a push and a full CI round trip.
  Pin the toolchain to an exact version in a file both CI and local tooling read; a floating major re-introduces the drift the pin was meant to prevent.
