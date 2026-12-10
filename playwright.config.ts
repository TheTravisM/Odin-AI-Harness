import { defineConfig } from '@playwright/test'

// Step 30 e2e suite, extended in step 32 (suggestion pass) with a second
// project: the mock-adapter flows on the default port, and the real-API
// adapter path (VITE_USE_MOCK=false, /api/chat stubbed per test) on its own
// server. reuseExistingServer keeps a manual `npm run dev` usable while
// iterating (CI always starts its own).
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // The HTML report lands in playwright-report/ (gitignored) so a failed
  // run leaves a browsable trace viewer next to the retain-on-failure traces.
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'mock',
      testIgnore: '**/api-path.spec.ts',
      use: { baseURL: 'http://localhost:5173' },
      webServer: {
        command: 'npm run dev',
        url: 'http://localhost:5173',
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
    },
    {
      name: 'api-path',
      testMatch: '**/api-path.spec.ts',
      use: { baseURL: 'http://localhost:5174' },
      webServer: {
        // --strictPort: a fallback port would silently break the baseURL.
        command: 'npm run dev -- --port 5174 --strictPort',
        url: 'http://localhost:5174',
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        env: { VITE_USE_MOCK: 'false' },
      },
    },
  ],
})