![Odin AI design reference](assets/Nordic%20AI%20Chat%20Interface.png)

# Odin AI

A ChatGPT-style AI chat front-end with Norse styling. Built with Vite, React, and TypeScript as a static SPA — mock AI for now, real API later.

## Requirements

- Node.js >= 22.22 (see `.nvmrc`; run `nvm use` if you use nvm)

## Getting started

```sh
npm install
npm run dev
```

## Quality gate

```sh
npm run check
```

Runs typecheck (`tsc -b`), lint (`oxlint --deny-warnings`), tests (Vitest + Testing Library), and a production build. Every change must pass this before it is committed.

## Real API (optional)

The app ships with a deterministic mock adapter. To point it at an
OpenAI-compatible provider instead:

1. Copy `.env.example` to `.env.local` and fill in `LLM_BASE_URL`,
   `LLM_API_KEY`, and `LLM_MODEL`. These are read server-side by
   `api/chat.ts` only — never give them a `VITE_` prefix, or Vite would
   bake them into the public bundle.
2. Set `VITE_USE_MOCK=false` in the deploy environment (the app defaults
   to the mock adapter when the flag is unset or anything but `false`).
3. Locally, run `vercel dev` (serves `api/` on port 3000) beside
   `npm run dev`; Vite proxies `/api` to it, and `API_PROXY_TARGET`
   overrides that target. A plain `vite build` has no backend — the real
   path needs Vercel (or any host that runs `api/chat.ts`).

## Scripts

| Command         | Purpose                                  |
| --------------- | ---------------------------------------- |
| `npm run dev`   | Start the Vite dev server                |
| `npm run build` | Typecheck and build for production       |
| `npm run preview` | Serve the production build locally     |
| `npm run typecheck` | TypeScript project references check |
| `npm run lint`  | oxlint with `--deny-warnings`            |
| `npm run test`  | Vitest run                               |
| `npm run check` | All of the above, in order               |

## Conventions

- Design tokens live in `src/styles/tokens.css` (purpose-named CSS variables, `oklch()` + `light-dark()`); components use CSS Modules and never hard-code colors.
- Tests are colocated with their components (`Name.test.tsx`); `src/test/setup.ts` runs cleanup and loads jest-dom matchers.
- Accessibility is verified with axe (`vitest-axe`) and token contrast is checked against WCAG in `src/styles/tokens.test.ts`.

## Documentation

- `AI_HANDOFF.md` — one-line log of every finished step
- `docs/steps/INDEX.md` — step checklist (the project advances one step at a time)
- `docs/ARCHITECTURE.md` — tech stack and folder structure
- `docs/DESIGN.md` — design language and token rationale
- `docs/REFERENCE.md` — verified library reference code

## Design reference

The image above (`assets/Nordic AI Chat Interface.png`) is the visual target for the UI.