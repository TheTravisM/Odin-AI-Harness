/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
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
  },
})
