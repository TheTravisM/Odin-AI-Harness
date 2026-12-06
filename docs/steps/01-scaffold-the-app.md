# Step 01: Scaffold the app

**Phase:** Setup
**Read first:** `docs/ARCHITECTURE.md`

## Tasks
1. The folder already has docs, so scaffold into a temp folder: `npm create vite@latest tmp-app -- --template react-ts`, then move its files to the repo root without overwriting existing files
2. `npm install`; add `.nvmrc` containing 22; set `engines.node` to >=22.22
3. Replace the template UI with an `Odin AI` heading; delete unused template assets
4. Add `.env*` and `!.env.example` to .gitignore

## Done when
- [ ] `npm run build` passes
- [ ] Page shows Odin AI
- [ ] VISUAL: user checks in the browser, light and dark

## Suggestion
Commit the lockfile.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 01: scaffold the app`.
