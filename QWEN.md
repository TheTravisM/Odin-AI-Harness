# Odin AI: rules for the coding model

Front-end chat app (like a ChatGPT-style assistant) with Norse styling. Mock AI now, real API later.

## How to run a step
1. Read `AI_HANDOFF.md`, then `docs/steps/INDEX.md`. The next step is the first unchecked box.
2. Read that step file and only the docs it lists. Do not read other step files.
3. List the files you will create or change, then do the work.
4. Run `npm run check` (from step 02 on). Fix every failure.
5. Report what changed, how to check it, and up to 3 suggestions. Do not implement suggestions.
6. Wait for the user to say `confirmed`.
7. Then tick the box in INDEX.md, append one line to AI_HANDOFF.md, and commit.

## Rules
- Use an established library before writing custom code.
- TypeScript strict. No `any`. No `@ts-ignore`.
- CSS Modules plus tokens from `src/styles/tokens.css`. No Tailwind. No hard-coded colors in components.
- Before using a library API, check its `.d.ts` in `node_modules`. Never guess. `docs/REFERENCE.md` has working code.
- Do not upgrade or add packages unless the step says so; if one is needed, ask.
- One step only. Do not refactor unrelated code.
- Never put API keys in `src/` or in any `VITE_` variable.
- Never commit `.env` files.
- If the same error survives 3 attempts, stop and explain it.
- For any visual step, follow `docs/DESIGN.md` and compare with `docs/design/reference.png` if you can view images. Do not draw the logo yourself.
