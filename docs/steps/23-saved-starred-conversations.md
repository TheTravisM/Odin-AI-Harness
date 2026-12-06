# Step 23: Saved (starred) conversations

**Phase:** Conversations
**Read first:** `docs/DESIGN.md`, `docs/REFERENCE.md`

## Tasks
1. Star button on each conversation; starred ids kept in a zustand persisted store
2. `Saved` nav item shows only starred conversations; `History` shows all
3. Empty-state text for each panel

## Done when
- [ ] Star survives reload
- [ ] Keyboard operable
- [ ] Tests added or updated for new logic
- [ ] `npm run check` passes
- [ ] VISUAL: user checks in the browser, light and dark

## Suggestion
Check whether thread items expose a metadata field before choosing where to store stars.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 23: saved (starred) conversations`.
