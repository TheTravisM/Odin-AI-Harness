import { defineConfig } from '@playwright/test'

// Step 30 e2e suite. The dev server serves the mock-adapter app on Vite's
// default port; reuseExistingServer keeps a manual `npm run dev` usable
// while iterating (CI always starts its own).
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // The HTML report lands in playwright-report/ (gitignored) so a failed
  // run leaves a browsable trace viewer next to the retain-on-failure traces.
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})