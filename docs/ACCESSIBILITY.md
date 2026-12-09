# Accessibility

Established by the step 29 accessibility pass (December 2026). This document
records how the app supports keyboard-only and screen-reader use, the measured
color-contrast results in both themes, and what is automatically enforced on
every `npm run check`.

## 1. Announcing replies — live regions, not token spam

Screen readers should hear when a reply **starts** and when it **finishes**,
never each streaming token. Three pieces cooperate:

| Event | Mechanism | What is announced |
| --- | --- | --- |
| Run starts | `TypingIndicator` (`<output aria-label="Odin is typing">`, implicit `role=status`) | "Odin is typing"; after 5 s a "Still working" label joins, after 15 s it escalates to "Still working — taking longer than usual" |
| Run finishes | `RunAnnouncer` — persistent visually-hidden `role="status" aria-live="polite"` region at the end of `ChatPanel` | "Odin finished replying" / "Odin stopped replying" (cancelled) / "Odin failed to reply" |
| Run fails | `AssistantErrorNotice` renders the error inside `role="alert"` | The error text, with a Retry button (interruption-level, so it is spoken immediately) |

`RunAnnouncer` details (step 29):

- It speaks only on the **falling edge of a run this component watched
  start**. Opening a saved thread with a finished reply stays silent — the
  load/thread-switch guard clears any stale text.
- Its two `useAuiState` selectors return **primitives** (`boolean` and a
  string or `null`), which the store compares with `Object.is`, so streaming
  tokens never re-render the region or queue duplicate announcements.
- The region is mounted for the whole session (not gated behind the running
  state) so every update is a live change an assistive technology can observe.

Tests: `ChatPanel.test.tsx` covers the silent-before-first-run case plus the
finished, stopped, and failed announcements.

## 2. Keyboard walkthrough — everything without a mouse

### Tab order

1. **Skip to content** — first in the DOM, jumps to `<main id="main-content">`.
2. **Sidebar** (`aria-label="Sidebar"`): nav buttons *New Chat / History /
   Saved / Settings / About* (active item carries `aria-current="page"`);
   when History or Saved is active, the thread list appears below the nav.
3. **Thread list** — `ThreadListPrimitive.Root` provides a keyboard focus
   group: <kbd>ArrowUp</kbd>/<kbd>ArrowDown</kbd> walk rows,
   <kbd>ArrowRight</kbd>/<kbd>ArrowLeft</kbd> reach the row's more/delete
   button, <kbd>Enter</kbd> opens a row. *New conversation* is a normal
   button at the top of the list.
4. **Toggle sidebar** — collapse/expand button in the main top bar
   (`aria-controls="sidebar"`, `aria-expanded`); on phones the same key opens
   the sidebar drawer instead.
5. **Main area**: theme menu button, *Scroll to bottom* (when the viewport is
   not pinned), then the composer: *Add attachment* → message textarea →
   *Send message* / *Stop generating* (they swap as a run starts).
6. **Message action bars** — *Copy message*, *Edit message* / *Retry*, and
   the branch picker (*Previous/Next reply* or *version*). The bar is
   transparent until hovered **or focused**, so tabbing to an action reveals
   it instead of focusing an invisible control.

### Shortcuts

| Keys | Action |
| --- | --- |
| <kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>B</kbd> | Collapse/expand the desktop sidebar, or toggle the mobile drawer |
| <kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>D</kbd> | Star the open conversation |
| <kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>J</kbd> | Open the theme menu (System / Light / Dark) |
| <kbd>Enter</kbd> / <kbd>Shift</kbd>+<kbd>Enter</kbd> | Send / newline in the composer (library default) |

### Dialogs and drawers

The sidebar drawer and the thread-delete confirmation are Radix dialogs:
focus is trapped inside, <kbd>Escape</kbd> closes, and focus returns to the
trigger. Deleting a thread redirects focus to the *New conversation* button
via `onCloseAutoFocus`, so the keyboard never lands on a removed row.

### Editing and runs

- *Edit message* replaces the bubble with an inline composer that focuses its
  textarea on mount; *Cancel edit* and *Save edit* are real buttons, and
  <kbd>Escape</kbd> also cancels the edit (the composer's default, covered
  by a test).
- When a run starts, `FocusComposerOnRun` refocuses the composer, so a
  keyboard user who just hit *Send* lands back in the input.

Every core task — start/stop a run, switch, star, or delete a thread, change
the theme, collapse the sidebar, copy/retry/edit a message — is reachable
with the keyboard alone.

## 3. Color contrast

Measured with `culori`'s `wcagContrast` against the `light-dark()` values in
`src/styles/tokens.css`, and **asserted in `src/styles/tokens.test.ts` on
every `npm run check`** — a token change that drops a pair below its bar
fails the build.

| Pair | Bar | Light | Dark |
| --- | --- | --- | --- |
| text / surface | 4.5:1 | 6.74 | 14.00 |
| text / sidebar | 4.5:1 | 6.60 | 14.54 |
| text / page | 4.5:1 | 6.35 | 14.78 |
| text-muted / surface | 4.5:1 | 5.10 | 7.98 |
| text-muted / sidebar | 4.5:1 | 4.99 | 8.29 |
| placeholder / surface | 4.5:1 | 4.72 | 5.69 |
| on-accent-soft / accent-soft | 4.5:1 | 6.91 | 9.71 |
| danger / surface | 4.5:1 | 7.58 | 6.45 |
| accent-strong / surface (large text) | 3:1 | 4.26 | 9.57 |
| ring / surface | 3:1 | 4.26 | 7.72 |
| ring / page | 3:1 | 4.01 | 8.15 |
| surface / accent-fill (send/stop glyph) | 3:1 | 3.48 | 7.21 |

**Step 29 fix:** the send/stop glyph (`--color-surface` on
`--color-accent-fill`) measured **2.83:1 in light mode** — below the 3:1
non-text bar (WCAG 1.4.11) — despite a CSS comment claiming both schemes
passed. The light fill was darkened from `oklch(65.2% …)` to `oklch(60% …)`
(3.48:1); DESIGN.md allows darkening sampled colors to meet contrast bars,
as it did for muted/placeholder. The pair is now asserted in
`tokens.test.ts`, and no glyph color reached 3:1 on the old fill, so the
fill itself had to change.

**Documented exemptions** (rationale in `tokens.css`):

- The status dot next to "Mock mode" is exempt under 1.4.11 as a graphic
  with a text alternative (the label carries the state).
- The mountain/pine scenery is decorative: low opacity,
  `pointer-events: none`, no text on it.

## 4. Focus visibility

`base.css` gives every `:focus-visible` element a `2px solid
var(--color-ring)` outline with `2px` offset. The ring meets 3:1 on both
surface and page in both schemes (asserted above), so focus is visible on
every background it can land on.

## 5. Reduced motion

`base.css` honors `prefers-reduced-motion: reduce`: animations and
transitions collapse to ~0, `animation-delay` is zeroed (staggered entrances
would otherwise hold their from-state through an invisible pause), smooth
scrolling becomes instant, and the View Transitions pseudo-elements
(`::view-transition-old/new`) used for theme swaps are covered too.

## 6. Automated baseline

- `App.a11y.test.tsx` — a full axe-core scan of the rendered app with zero
  tolerated violations (jsdom is seeded with the `lang`, title, and viewport
  facts `index.html` provides in the real app).
- `App.test.tsx` asserts the skip link; `ChatPanel.test.tsx` asserts the
  live-region behavior above.

## 7. Known limits and next steps

- axe and jsdom verify structure and computed styles, not real screen-reader
  behavior. **Suggested next check:** walk the app with NVDA on Windows —
  especially the run announcements (typing → finished/stopped/failed) and the
  thread-list focus group.
- The live regions are polite; if a future step adds time-critical
  announcements (e.g. an error that must interrupt), follow the
  `AssistantErrorNotice` pattern (`role="alert"`) rather than upgrading
  existing polite regions.