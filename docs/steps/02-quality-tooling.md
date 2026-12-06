# Step 02: Quality tooling

**Phase:** Setup
**Read first:** `docs/ARCHITECTURE.md`

## Tasks
1. Dev deps: vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom
2. Configure Vitest with jsdom and a setup file
3. Keep the template's oxlint; enable its `jsx-a11y` and `react` plugins
4. Scripts: `typecheck` (tsc -b), `lint`, `test` (vitest run), `check` (typecheck, lint, test, build)
5. One smoke test for App

## Done when
- [ ] `npm run check` passes

## Suggestion
Add GitHub Actions in the CI step, not now.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 02: quality tooling`.
