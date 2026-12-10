/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Feature flag choosing the chat adapter at load time (step 32): 'false'
  // selects the real /api/chat adapter; anything else (including unset)
  // keeps the mock. Never a secret — credentials live in api/chat.ts.
  readonly VITE_USE_MOCK?: string
}