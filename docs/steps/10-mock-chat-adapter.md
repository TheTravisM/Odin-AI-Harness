# Step 10: Mock chat adapter

**Phase:** Chat core
**Read first:** `docs/REFERENCE.md`, `docs/ARCHITECTURE.md`

## Tasks
1. `src/services/mockAdapter.ts` implementing ChatModelAdapter
2. Streams canned markdown word by word; yields cumulative text; honors abortSignal
3. Keywords trigger scenarios: `slow`, `error`, `code`, `long`
4. `chatAdapter.ts` exports the adapter in use
5. Tests with fake timers, including abort

## Done when
- [ ] Tests cover each scenario
- [ ] Tests added or updated for new logic
- [ ] `npm run check` passes

## Suggestion
Keep delay configurable so tests are fast.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 10: mock chat adapter`.
