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