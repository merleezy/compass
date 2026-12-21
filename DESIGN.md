# Compass — Design

## Product

**Compass** is “A personal life dashboard for tracking habits, tasks, goals, and reflections.” The interface identifies itself as **Personal Dashboard**.

The README leads with habit tracking, and the implemented Habits page is the product’s clearest, most complete experience. Design Compass around the daily habit loop: see progress, review today’s habits, and mark them complete. Tasks are another implemented workflow. Goals and Reflections are navigable stubs, not finished product surfaces; do not present them as implemented experiences.

## Design direction

Use the existing dark theme and teal accents. The interface should feel focused and practical: the primary action is completing a habit, while streaks and daily progress provide context. Let the content’s native structure—a daily progress measure followed by a list of recurring habits—determine the page hierarchy.

The README’s product description belongs to the product overview. For the Habits page, use the copy already in the implementation:

- Page title: **Habits**
- Subtitle: **Small actions, compounding results.**
- Progress title: **Daily Habits Progress**
- List title: **Today's Focus**
- Primary action: **+ New Habit**

Do not replace existing product labels with new marketing copy.

## Habits page: primary experience

The Habits page is the reference surface for Compass’s visual hierarchy.

1. **Page heading.** Show “Habits” prominently, with its existing subtitle directly beneath.
2. **Daily progress.** Place the **Daily Habits Progress** card before the habit list. Show the completed and total counts, progress percentage, and remaining count. At 100%, use the existing **Complete!** state and shimmer treatment.
3. **Today’s habits.** Show the **Today's Focus** list as the main working area. Rows contain a completion control, habit name, optional description, streak badge, and row actions.
4. **Create a habit.** Keep **+ New Habit** in the list-card actions. Open the existing modal form rather than presenting the form as a separate permanent column.

The README describes habits as daily, recurring activities. The data model and API support per-day completion logs, a current streak, a longest streak, and local-timezone-aware daily resets. Keep completion status and streak context attached to the habit row; do not turn the page into a calendar or timeline that the current product does not provide.

### Habit row states

- **Not completed today:** unchecked control and normal text treatment.
- **Completed today:** teal checked control, subdued and struck-through habit text.
- **No streak:** **No streak** badge.
- **Streak completed today:** teal badge with a flame icon and day count.
- **Streak not completed today:** amber badge with a flame icon and day count.
- **Editing:** inline row fields with **Save** and **Cancel** actions.
- **Empty list:** do not invent sample habits or statistics. Preserve the actual list structure and provide an empty state only where the implementation supplies one.

The completion control is currently a custom-styled `div`. Any design or implementation refinement should preserve its visible checked and unchecked states while ensuring it is operable and announced as a control to assistive technology.

## Other implemented surface: Tasks

Tasks are one-time items, optionally with a due date. Keep this distinct from the daily recurring habit model.

The implemented Tasks page uses these actual labels and groupings:

- Page title: **Tasks**
- Subtitle: **Organize your day, master your time.**
- List title: **Your Tasks**
- Action: **+ New Task**
- Sections: **Overdue**, **Due Today**, **Upcoming**, **No Due Date**, and **Completed**
- Filter values: **overdue**, **today**, **upcoming**, and **none**

Use urgency accents consistently: overdue is red, due today is teal, upcoming is amber, and completed is slate. Task data includes a title, description, optional due date, completion state, and tags. Do not add task categories or date values that are not present in the user’s data.

## Navigation and shell

Use the existing application shell:

- **Sidebar:** 256px expanded and 64px collapsed on desktop. Below the 1024px breakpoint, use the existing slide-in drawer.
- **Top bar:** 64px high, aligned to the sidebar on desktop.
- **Main area:** independently scrollable, with responsive horizontal padding and a maximum width of `max-w-screen-2xl`.
- **Navigation labels:** **Dashboard**, **Habits**, **Tasks**, **Reflections**, **Goals**, and **Settings**.
- **Account controls:** the signed-in user’s display-name initial links to Settings; **Log out** is a separate action.

The Dashboard currently renders **Compass** and “Your personal dashboard is coming soon...” only. Reflections and Goals are empty stubs. Keep those states honest: do not design or populate dashboard widgets, reflection history, goal milestones, or a calendar planner as if they already exist.

## Visual system

Inherit the active theme and typography from `client/src/index.css`. The values below are existing tokens, not proposed replacements.

### Color tokens

| Token | Value | Existing use |
| --- | --- | --- |
| `bg` | `#1a1c1e` | Main background |
| `sidebar` | `#0f1113` | Sidebar |
| `surface` | `#33363d` | Cards, lists, and dialogs |
| `surface-subtle` | `#3d4045` | Inputs and subtle sections |
| `surface-raised` | `#45494f` | Raised surfaces and tooltips |
| `text` | `#f1f5f9` | Primary text |
| `text-muted` | `#a9b4b9` | Supporting text |
| `primary` | `#00a394` | Active navigation, buttons, and completion |
| `primary-dark` | `#00877a` | Primary hover |
| `primary-light` | `#89f5e7` | Completed progress state |
| `border` | `#4d5157` | Borders and unchecked controls |
| `progress-track` | `#1a1c1e` | Progress-bar track |
| `error` | `#f87171` | Error and destructive states |
| `error-light` | `#521b18` | Error backgrounds |

Task urgency also uses the existing red, teal, amber, and slate utility colors described above. Tag colors come from the existing fixed palette and deterministic tag-name assignment; keep that behavior rather than inventing a new palette.

### Typography

- **Manrope:** headlines, card headings, and navigation labels. The app uses weights 600, 700, and 800.
- **Inter:** body text, descriptions, labels, inputs, and supporting text. The app uses weights 400, 500, and 600.
- Keep the existing page-heading scale: `text-3xl` rising to `md:text-4xl` on the Habits and Tasks pages.
- Small uppercase labels use tracking and stronger weight, as in the progress title and table headers.

### Shape and spacing

Follow existing component patterns rather than introducing a separate token system:

- Cards and dialogs use rounded corners, commonly `rounded-xl`.
- Inputs and buttons commonly use `rounded-lg`.
- The Habits page separates its heading from the content with `mb-10`; its progress and list areas use `space-y-6`, expanding to `lg:space-y-8`.
- Habit rows use generous vertical padding and subtle dividers.
- The main content uses `px-6`, `md:px-10`, and `lg:px-14`.
- Use the current dark surfaces and fine borders to distinguish regions; avoid adding decorative panels that compete with daily progress or the habit list.

## Interaction and feedback

Preserve the behaviors already established in the client:

- Completing a habit updates the row optimistically; if the request fails, restore its previous state.
- Habit streak badges update from the mutation response.
- Creating a habit keeps the modal open while the request is pending. On failure, show the server message within the form and retain the entered values.
- Habit and task edits and deletes update the affected list item without replacing the whole list with a loading state.
- Task completion remains visible in its current section for the existing 2.5-second undo window before moving to Completed.
- Row-level Edit/Delete menus use the shared portaled action menu so they are not clipped by scrolling containers.
- Transient failures without a form to correct use the existing bottom-right toast. Form errors stay beside the form fields.
- Disabled controls remain visibly disabled. Maintain clear hover and focus-visible states.

## Responsive behavior and accessibility

- At narrow widths, keep the habit list usable without squeezing or removing essential content. The existing table scrolls horizontally; streak badges move into the habit-name cell on small screens.
- The desktop sidebar becomes a drawer on smaller screens, with a backdrop and close behavior.
- Preserve accessible labels on icon-only controls and the existing text labels for navigation and actions.
- Do not rely on color alone to explain habit completion, streak risk, or task urgency. Keep the checkmark, day count, or textual section label alongside the color.
- Maintain visible keyboard focus and ensure custom controls can be reached and operated by keyboard.

## Source-of-truth notes

The repository contains a Habits screenshot, but its content does not fully match the current implementation and navigation. Treat current client code, the README, and the documented design tokens as authoritative for this design. Do not copy screenshot-only labels or layouts when they conflict with the implemented product.