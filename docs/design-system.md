# Compass Design System & UI Specs

This document defines the visual guidelines, layout metrics, custom Tailwind v4 color tokens, and interaction patterns used in the Compass interface.

---

## Typography

- **Headlines:** **Manrope** (SemiBold/Bold/ExtraBold) - used for page titles, card headers, wordmark, and primary button labels.
- **Body:** **Inter** (Regular/Medium/SemiBold) - used for lists, descriptions, inputs, and standard UI copy.
- Both fonts are loaded via Google Fonts in `client/src/index.css`.
- Minimum UI font size is `12px` (`text-xs`) to keep micro-labels crisp and legible.

---

## Design Tokens

### Active Dark Theme

These semantic tokens live in the `@theme` block of `client/src/index.css` and map automatically to Tailwind utilities (for example, `--color-primary` becomes `bg-primary` / `text-primary`).

| CSS Variable | Tailwind Utility | Color Value | Used For |
| :--- | :--- | :--- | :--- |
| `--color-sidebar` | `bg-sidebar` | `#0b0d10` | Fixed left navigation sidebar |
| `--color-bg` | `bg-bg` | `#0f1216` | Main application canvas |
| `--color-surface` | `bg-surface` | `#151921` | Primary cards, lists, modals, drawers |
| `--color-surface-subtle` | `bg-surface-subtle` | `#1b202a` | Inputs, hover rows, subtle pills |
| `--color-surface-raised` | `bg-surface-raised` | `#222834` | Hover surfaces and secondary badges |
| `--color-text` | `text-text` | `#eef2f6` | Primary headings and body text |
| `--color-text-secondary` | `text-text-secondary` | `#9aa5b4` | Secondary labels and inactive nav items |
| `--color-text-muted` | `text-text-muted` | `#788496` | Helper text, dates, metadata |
| `--color-primary` | `bg-primary` | `#00a394` | Primary CTAs, checkmarks, progress fill |
| `--color-primary-hover` | `bg-primary-hover` | `#00b8a7` | Hover state for primary actions |
| `--color-primary-dark` | `bg-primary-dark` | `#00877a` | Pressed or deep teal accent |
| `--color-primary-soft` | `bg-primary-soft` | `rgba(0, 163, 148, 0.14)` | Active nav tint, subtle brand emblem, intention gradient |
| `--color-primary-light` | `text-primary-light` | `#5eead4` | Active icons, completion state, mint progress glow |
| `--color-border` | `border-border` | `rgba(255, 255, 255, 0.08)` | Hairline borders separating obsidian layers |
| `--color-border-strong` | `border-border-strong` | `rgba(255, 255, 255, 0.15)` | Hover borders and unchecked controls |
| `--color-progress-track` | `bg-progress-track` | `#0b0d10` | Progress bar track background |
| `--color-amber` | `text-amber` | `#fbbf24` | At-risk streaks and upcoming dates |
| `--color-amber-soft` | `bg-amber-soft` | `rgba(245, 158, 11, 0.14)` | At-risk streak and upcoming date pill background |
| `--color-error` | `text-error` | `#f87171` | Overdue tasks, destructive actions, errors |
| `--color-error-light` | `bg-error-light` | `rgba(248, 113, 113, 0.14)` | Error banners and overdue pill backgrounds |

### Archived Light Theme

A matching light token set is preserved as a comment block in `client/src/index.css` so a future theme switcher can swap variables cleanly without rewriting component classes.

---

## Layout Structure

- **Sidebar-first shell:** On desktop (`lg+`), there is no empty 64px top bar; pages start directly with their semantic `<h1>` heading and primary actions.
- **Full-hide focus toggle:** The desktop sidebar (`w-60`) hides completely to `0px` via the panel toggle button or `[`.
When hidden, a quiet reopen button appears at `top-4 left-4` and `<main>` adds `lg:pl-16` so content never collides with it.
- **Account footer:** User monogram, name, and email live at the bottom of the sidebar and open an upward popover with Account settings, Keyboard shortcuts, and Sign out.
- **Mobile header (`< lg`):** A compact `h-14` sticky header renders the hamburger trigger, active page title, and quick `+` button.
- **Readable content width:** Pages constrain width cleanly (`max-w-5xl` on Dashboard, `max-w-4xl` on Habits, Tasks, and Settings, `max-w-3xl` on V2 placeholders).

---

## Interactive Patterns & Accessibility

### Keyboard Shortcuts & Command Palette

- Global shortcuts are handled in `AppShell.tsx` and pause automatically while focus is inside an input, textarea, select, or `contentEditable` element (`utils/keyboard.ts`).
- `Cmd/Ctrl + K`: open or close the Command Palette (`components/ui/CommandPalette.tsx`).
- `?`: open the Keyboard Shortcuts cheat-sheet modal (`components/ui/ShortcutsModal.tsx`).
- `[`: show or hide the desktop sidebar.
- `T` / `H`: open the New Task or New Habit modal from any page.
- `Q`: focus inline quick-add on Habits or Tasks (navigates to Tasks if pressed elsewhere).
- `/`: focus task search on Tasks, or open the Command Palette elsewhere.
- `G` then `D` / `H` / `T` / `S`: navigate to Dashboard, Habits, Tasks, or Settings.
- `Cmd/Ctrl + Enter`: save changes inside an open Detail Drawer.
- `Esc`: dismiss the topmost overlay (DatePicker popover first, then modals, drawers, or popovers).

### Accessible Checkboxes & Focus Rings

- Habit and task checkboxes are semantic `<button type="button" role="checkbox" aria-checked={...}>` elements rather than clickable `<div>` tags.
- Shared `.focus-ring` and `.input-ring` utilities in `client/src/index.css` provide crisp keyboard focus indicators across dark surfaces.
- The `@layer base` cursor rule restores `cursor: pointer` on enabled buttons, `[role='button']`, `[role='checkbox']`, `label[for]`, and `summary`.

### Portaled Modal, Drawer, and DatePicker

- **`Modal.tsx`** portals to `document.body`, exposes `role="dialog"` and `aria-modal="true"`, renders a visible close button, closes on `Escape`, and restores focus to the trigger element on unmount.
- **`Drawer.tsx`** provides a unified right-hand slide-over detail panel used by `HabitDrawer` and `TaskDrawer` so editing never causes vertical row jumps or duplicates form layouts.
- **`DatePicker.tsx`** replaces native `<input type="date">` controls with a zero-dependency calendar popover portaled to `document.body` and positioned via `useLayoutEffect`.
Portaling avoids CSS `transform` containing-block bugs inside animated modals and drawers.
Its `Escape` listener runs in the capture phase so dismissing the calendar leaves the parent modal or drawer open.

### Inline Daily Intention

- The Dashboard (`HomePage.tsx`) features a `.intention-card` combining a subtle left teal gradient and `2px` accent bar with a seamless always-editable borderless input.
- Pressing `Enter` or blurring commits the text with a quiet `"Saved"` indicator; pressing `Escape` reverts to the last saved value.
- Intention text is stored locally per user and date under `compass:intention:<userId>:<YYYY-MM-DD>`.

### Flattened Lists & Single-Line Badges

- Habits use clean hairline rows instead of an HTML `<table>`, with `whitespace-nowrap shrink-0` streak pills inside a `w-24` column so `"No streak"` stays on one line.
- Tasks use flattened urgency sections (`Overdue`, `Due Today`, `Upcoming`, `No Due Date`, and collapsible `Completed`) with an 8px colored status dot and tabular count pill.
- Checking a task keeps it visible with strikethrough styling and an inline `Undo` button for 2.5 seconds before moving it to `Completed`.

### Toast Notifications

- Transient mutation outcomes surface as bottom-right toasts via `useToast()` (`ToastContext.tsx`) with `aria-live="polite"`.
- Form validation and API errors inside create modals or settings forms stay inline next to the fields using `role="alert"` banners.
