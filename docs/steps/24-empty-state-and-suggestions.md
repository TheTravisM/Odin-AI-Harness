# Step 24: Empty state and suggestions

**Phase:** Conversations
**Read first:** `docs/DESIGN.md`, `docs/REFERENCE.md`

## Tasks
1. Centered layout from the reference: large mint logo, `Welcome to Odin` (the word Odin in `var(--font-display)`), subtitle `Ask anything. Explore without limits.`, diamond divider
2. Four pill chips: Write Code, Explain Concepts, Summarize, Brainstorm, each with a lucide icon, each sending a prompt (Write Code triggers the mock `code` scenario)
3. Add small secondary chips or a hint for the mock scenarios (`slow`, `error`, `tool`) so the demo can show them

## Done when
- [ ] Matches the reference
- [ ] Chips disappear after the first message
- [ ] Tests added or updated for new logic
- [ ] `npm run check` passes
- [ ] VISUAL: user checks in the browser, light and dark

## Suggestion
These make the demo self-guiding.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 24: empty state and suggestions`.
