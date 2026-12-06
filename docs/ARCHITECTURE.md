# Architecture
- Vite + React + TypeScript, static single-page app. (Chosen over Next.js: no server rendering needed.)
- Chat engine: `@assistant-ui/react` unstyled primitives and runtime. Do not hand-build message state, streaming, auto-scroll, copy, retry or thread lists.
- Storage: `createLocalStorageAdapter` from `@assistant-ui/core/react`.
- Markdown: `@assistant-ui/react-markdown` + `remark-gfm`; code: `react-shiki`.
- Dialogs, dropdown menus, tooltips: `radix-ui`. Icons: `lucide-react`. Toasts: `radix-ui` Toast.
- UI settings (theme, sidebar): `zustand` with `persist`. Validation: `zod`.
- Real API: Vercel function in `api/chat.ts` holds the key; the browser only calls `/api/chat`.

## Folders
```
api/                 server function (API route step)
src/app/             shell, providers
src/features/chat/   thread, composer, messages
src/features/threads/
src/features/theme/
src/components/ui/   shared wrappers
src/services/        mockAdapter.ts, apiAdapter.ts, chatAdapter.ts (picks one)
src/styles/          tokens.css, base.css
e2e/                 Playwright
```
Each component: `Name.tsx`, `Name.module.css`, `Name.test.tsx`.
