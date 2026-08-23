# Compass Design System & UI Specs

This document defines visual guidelines, layout metrics, custom Tailwind v4 color tokens, and unique interaction patterns used in the Compass interface.

---

## Typography

- **Headlines:** **Manrope** (Bold/Extra Bold) — Used for page titles, card headers, and main nav labels to give a clean, premium editorial feel.
- **Body:** **Inter** (Regular/Medium) — Used for all descriptions, lists, inputs, and standard text to guarantee readability.
- Both fonts are loaded via Google Fonts imported directly in `index.css`.

---

## Design Tokens

### Active Dark Theme

These custom tokens live in the `@theme` block of `client/src/index.css` and map automatically to Tailwind classes (e.g. `--color-primary` becomes `bg-primary` / `text-primary`).

| CSS Variable             | Tailwind Utility    | Color Hex | Used For                                 |
| :----------------------- | :------------------ | :-------- | :--------------------------------------- |
| `--color-bg`             | `bg-bg`             | `#1a1c1e` | Main page backgrounds                    |
| `--color-surface`        | `bg-surface`        | `#33363d` | List containers, cards, dialogs          |
| `--color-surface-subtle` | `bg-surface-subtle` | `#3d4045` | Input fields, header sections            |
| `--color-surface-raised` | `bg-surface-raised` | `#45494f` | Tooltips, hover cards                    |
| `--color-sidebar`        | `bg-sidebar`        | `#0f1113` | Fixed left navigation pane               |
| `--color-text`           | `text-text`         | `#f1f5f9` | Primary headings and text                |
| `--color-text-muted`     | `text-text-muted`   | `#a9b4b9` | Helper labels, dates, subtitle text      |
| `--color-primary`        | `bg-primary`        | `#00a394` | Action buttons, active links, checkmarks |
| `--color-primary-dark`   | `bg-primary-dark`   | `#00877a` | Button hover states                      |
| `--color-primary-light`  | `bg-primary-light`  | `#89f5e7` | Completion badges, full-progress glow    |
| `--color-border`         | `border-border`     | `#4d5157` | Outlines, borders, unchecked elements    |
| `--color-error`          | `text-error`        | `#f87171` | Deletion flags, broken streaks, errors   |
| `--color-error-light`    | `bg-error-light`    | `#521b18` | Failure pill backgrounds                 |

### Archived Light Theme

Preserved for future light/dark mode triggers:

- `--color-bg`: `#f7f9fb`
- `--color-surface`: `#ffffff`
- `--color-surface-subtle`: `#e8eff3`
- `--color-primary`: `#006a61`
- `--color-border`: `#a9b4b9`

---

## Layout Structure

- **Left Sidebar:** Fixed width `w-64` (256px) on desktop. Toggles to a collapsible icon-only rail `w-16` (64px) on toggle click. Moves to a hidden drawer on viewport sizes below `1024px` (touch-to-slide overlay).
- **Main Container:** Margin offset matching the sidebar width (`ml-64` or `ml-16`). Scrolls independently using `overflow-y-auto` to prevent page-wide scrollbar clutter.
- **Header Bar:** Fixed height `h-16` (64px) aligned flush to the desktop sidebar.

---

## Unique UI Patterns

### Custom Checkbox Component

Standard browser checkboxes look inconsistent and render white backgrounds in dark mode. We use a div-based custom checkbox styled with Tailwind. When unchecked, it shows a subtle border; when checked, it transitions to `bg-primary` and scales in a Lucide SVG checkmark.

### Progress Card Celebration

When progress hits 100% on the `ProgressCard`:

1.  The progress bar background switches to the bright teal `--color-primary-light`.
2.  A CSS `@keyframes` shimmer animation plays across the bar once.
3.  The label swaps to "Complete!" in teal text.

### Task Urgency Colored Borders

Tasks are displayed in grid cards with a thick left-accent border (`border-l-4`) indicating urgency:

- `border-l-red-500` ── **Overdue**
- `border-l-teal-500` ── **Due Today**
- `border-l-amber-500` ── **Upcoming**
- `border-l-slate-500` ── **Completed**

### Tag Pills

Task tags render as borderless pills next to the due-date badge — only due-date badges carry an outline. Each pill uses a dim background (`bg-{color}-400/15`) with bright text (`text-{color}-300`) and a small leading dot that inherits the text color via `bg-current`. Colors come from a fixed 8-color palette in `client/src/components/features/tasks/tagColors.js`, assigned by a deterministic case-insensitive hash of the tag name so a given tag is always the same color, with nothing stored. Tailwind v4 note: the palette entries are complete literal class strings — never interpolate them.

### Interactive Cursor Base Rule

Tailwind v4's preflight resets `button` to `cursor: default` - a deliberate break from v3, which used `cursor: pointer`.
Rather than repeat `cursor-pointer` on every button, `index.css` restores the affordance once in an `@layer base` rule covering `button:not(:disabled)`, `[role='button']`, `label[for]`, and `summary`.
Disabled controls keep the default arrow, which is the correct signal.
Don't add `cursor-pointer` to new buttons; the base rule already handles them.

### Portaled Action Menu

`components/ui/ActionMenu.tsx` renders the three-dot Edit/Delete dropdown shared by `HabitItem` and `TaskItem`.
It takes an `items` array (`label`, `icon`, `onClick`, optional `variant: 'danger'`) and an accessible `label` for the trigger.

The menu is portaled to `<body>` and positioned `fixed`, measured from the trigger's bounding rect.
That indirection is load-bearing: the habits table lives inside an `overflow-x-auto` scroller, and CSS cannot make a box visible on one axis while scrollable on the other - setting `overflow-x` silently promotes `overflow-y` to `auto` too, so a normally-positioned dropdown gets clipped at the container edge.
A portaled menu has no clipping ancestor to be sliced by.

Positioning is committed in `useLayoutEffect` (before paint, so it never flashes at `0,0`), flips above the trigger when the measured menu height won't fit below, and clamps horizontally to the viewport.
Because a fixed menu doesn't travel with its row, it dismisses on scroll - registered in the capture phase, since the app scrolls inside `<main>` and scroll events don't bubble to `window`.

Reach for this component for any new row-level overflow menu rather than hand-rolling an absolutely positioned dropdown.

### Toast Notifications

Transient failures surface as toasts, never `alert()`.
`context/ToastContext.tsx` owns the queue and auto-dismiss timers and exposes `useToast()` → `showToast(message, variant?)`, defaulting to `'error'`.
`components/ui/Toast.tsx` is the dumb viewport that renders whatever it is handed.

Toasts stack bottom-right, portaled at `z-[60]` so they clear the `z-50` modal, auto-dismiss after 5s, are manually dismissible, and carry the same `border-l-4` accent as task cards (`border-error` / `border-primary`).
The region is `aria-live="polite"` so a screen reader finishes its current sentence rather than being interrupted.

**When not to use one.** Errors from a form the user is still looking at belong inline, next to the fields being corrected - a toast fires in the opposite corner of the screen from the input that needs fixing.
Toasts are for failures with no form to return to: toggling, deleting, inline edits.

### Async Form Submission

Create forms (`HabitForm`, `TaskForm`, `LoginForm`, `RegisterForm`) all follow one shape:

1. An `isSubmitting` flag disables the inputs and the submit button, and guards against double-submit at the top of the handler.
2. The button swaps its label ("Create Habit" → "Creating...") and shows an inline spinner.
3. The modal stays open until the write actually resolves; on failure it stays open with the typed values intact and renders the server's message in an `bg-error-light` banner above the fields.

The page-level handler for a create deliberately does *not* catch - the rejection propagates to the form so the form can own the error.
Pages catch only where there is no form to return to.

### Mutating Lists Without a Refetch Flash

Pages own list state and patch it from the mutation's own response instead of re-running the fetch.
`POST`/`PUT`/`PATCH` all return the affected document, so a refetch spends a round trip re-learning something already known - and worse, flipping `isLoading` back on replaces the whole list with the page spinner, which reads as the row vanishing and reappearing a second later.

Append on create, patch the single row on edit, filter on delete.
Merge selectively when the endpoint's shape is narrower than the list's: `PUT /habits/:id` returns the raw document with no `completedToday`, so the edit handler copies only `name` and `description` rather than spreading the whole response over a row that has per-day fields.

### Settings Page Layout

`SettingsPage` is a smart parent: it reads `useAuth()` and `useToast()`, and renders dumb `ProfileForm` / `PasswordForm` children from `components/features/settings/`.
Each section is a `FormCard` with a Lucide icon, so the page reuses the same card language as the create modals.

Layout is a `grid gap-6 lg:grid-cols-2 items-start` filling the same content width as the habits and tasks pages.
Profile and Password sit side by side once there is room and Session spans beneath them with `lg:col-span-2`.
The first attempt capped the column at `max-w-2xl`, which left most of the shell empty on the right; one column stretched across the full width instead puts labels miles from their inputs, so two columns is the compromise.
`items-start` keeps the shorter card from stretching to match its neighbour.

`FormCard` accepts an optional `className`, but only for a caller's own layout concerns (grid placement, margins) - never for restyling the card surface itself.

Feedback splits the two ways established elsewhere: validation and server errors render inline inside the form that owns them, and only *success* raises a toast, because the page barely changes visually on save.
`ProfileForm` is keyed on `user.displayName` so a rename remounts it and its local draft can't go stale against context.

### Task Completion 2.5s Delay

When a task is checked, it does not instantly disappear from its list. It stays checked and strikethrough in its current section for 2.5 seconds. This provides a clean "undo window" for misclicks before it is moved to the "Completed" group.
