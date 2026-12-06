# Handoff log
One line per finished step: `NN title: what exists now; anything the next step must know`

01 Scaffold the app: Vite react-ts (ESLint) scaffold at repo root, package `odin-ai-harness`, `.nvmrc` 22 + `engines.node >=22.22`, scripts dev/build/lint/preview/typecheck, lockfile committed; App.tsx is a plain `Odin AI` h1, index.css minimal with `color-scheme: light dark`; step 02 can extend scripts and tooling as-is.
02 Quality tooling: ESLint swapped for oxlint (`.oxlintrc.json`: plugins typescript/unicorn/oxc/react/jsx-a11y/vitest, correctness=error, dist ignored, lint script uses --deny-warnings); vitest 5 + jsdom + testing-library configured in vite.config.ts with `src/test/setup.ts`; scripts test + check (typecheck→lint→test→build); `src/App.test.tsx` smoke test; future steps add `Name.test.tsx` beside components and rely on `npm run check`.
