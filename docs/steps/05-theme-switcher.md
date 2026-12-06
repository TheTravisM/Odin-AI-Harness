# Step 05: Theme switcher

**Phase:** Foundation
**Read first:** `docs/DESIGN.md`

## Tasks
1. zustand persisted store: system, light, dark
2. Set `color-scheme` on the root element
3. Inline script in index.html to prevent a flash of the wrong theme
4. Top-right pill like the reference: current-theme icon (sun, moon or monitor) plus chevron, opening a radix DropdownMenu with System, Light, Dark
5. Accessible name on the pill; unit tests

## Done when
- [ ] Choice survives reload
- [ ] No flash
- [ ] Tests added or updated for new logic
- [ ] `npm run check` passes
- [ ] VISUAL: user checks in the browser, light and dark

## Suggestion
Wrap the swap in `document.startViewTransition` when available.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 05: theme switcher`.
