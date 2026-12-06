# Step 10: Sidebar navigation and status

**Phase:** Foundation
**Read first:** `docs/DESIGN.md`

## Tasks
1. Nav list from the reference: New Chat (active pill), History, Saved, Settings, About, with lucide outline icons
2. Diamond dividers above and below the list
3. New Chat starts a new conversation (wired in the Saved conversations step; for now a no-op button); History and Saved show placeholder panels
4. Settings opens a Dialog (theme choice, current mode); About opens a Dialog with credits for the libraries and fonts
5. Status line at the bottom: green dot plus `Mock mode` (later `Gemini connected`)
6. `aria-current` on the active item; tests

## Done when
- [ ] Sidebar closely matches the reference in light theme
- [ ] All items reachable by keyboard
- [ ] Tests added or updated for new logic
- [ ] `npm run check` passes
- [ ] VISUAL: user checks in the browser, light and dark

## Suggestion
Keep the nav as a real `<nav>` with a list.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 10: sidebar navigation and status`.
