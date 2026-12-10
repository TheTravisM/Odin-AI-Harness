import { defineConfig } from '@playwright/test'

// Step 30 e2e suite, extended in step 32 (suggestion pass) with a second
// server: the mock-adapter flows on the default port, and the real-API
// adapter path (VITE_USE_MOCK=false, /api/chat stubbed per test) on its
// own. webServer is a TOP-LEVEL array — Playwright silently ignores
// per-project webServer configs — so each server is listed here and the
// projects below only pick their specs and baseURL. reuseExistingServer
// keeps a manual `npm run dev` usable while iterating (CI always starts
// its own). --bypass-lock: Vite 8 refuses to start a second dev server for
// the same project (vite:command-lock), so both must bypass the check.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // The HTML report lands in playwright-report/ (gitignored) so a failed
  // run leaves a browsable trace viewer next to the retain-on-failure traces.
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      name: 'mock',
      command: 'npm run dev -- --bypass-lock',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      name: 'api-path',
      // --strictPort: a fallback port would silently break the baseURL.
      command: 'npm run dev -- --port 5174 --strictPort --bypass-lock',
      url: 'http://localhost:5174',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: { VITE_USE_MOCK: 'false' },
    },
  ],
  projects: [
    {
      name: 'mock',
      testIgnore: '**/api-path.spec.ts',
      use: { baseURL: 'http://localhost:5173' },
    },
    {
      name: 'api-path',
      testMatch: '**/api-path.spec.ts',
      use: { baseURL: 'http://localhost:5174' },
    },
  ],
})