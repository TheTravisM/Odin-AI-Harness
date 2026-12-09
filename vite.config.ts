import react from '@vitejs/plugin-react'
// The import also loads vitest's `declare module "vite"` augmentation, so
// the `test` key below stays typed without a triple-slash reference.
import { configDefaults } from 'vitest/config'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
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
