import react from '@vitejs/plugin-react'
// The import also loads vitest's `declare module "vite"` augmentation, so
// the `test` key below stays typed without a triple-slash reference.
import { configDefaults } from 'vitest/config'
import { defineConfig } from 'vite'

// Step 32 (suggestion pass): forward /api to a locally running `vercel dev`
// (default port 3000) so VITE_USE_MOCK=false can be exercised in dev and
// preview. Only the real adapter calls /api, so the mock path is unaffected
// when no Vercel server is listening. API_PROXY_TARGET overrides the target.
const apiProxy = {
  '/api': {
    target: process.env.API_PROXY_TARGET ?? 'http://localhost:3000',
    changeOrigin: true,
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    sourcemap: true,
    // Empty cssTarget: Vite's default targets make LightningCSS rewrite
    // light-dark() into a @media (prefers-color-scheme) polyfill, so the
    // tokens follow the OS instead of the app theme's color-scheme. The app
    // already requires modern browsers (container queries, dvh, oklch), so
    // leave every feature native. (css.lightningcss.targets is overridden
    // by this in build, so it cannot be used for this.)
    cssTarget: '',
  },
  // Step 31 follow-up: emit source maps for the production build so stack
  // traces from the deployed bundle can be triaged. Browsers only fetch
  // them with devtools open, so users never pay for the bytes.
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    // Vitest stubs CSS imports to empty strings by default; let `?raw` CSS
    // imports through so tests can read real stylesheet source.
    css: {
      include: [/[?&]raw(?:&|$)/],
    },
    // Playwright owns e2e/ (step 30); vitest's default include would
    // otherwise collect its *.spec.ts files and fail to run them.
    exclude: [...configDefaults.exclude, '**/e2e/**'],
  },
})
