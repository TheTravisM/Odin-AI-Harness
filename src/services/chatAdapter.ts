import { createMockAdapter } from './mockAdapter'

// The adapter the runtime uses (step 13 wires it into useLocalRuntime).
// Step 32 swaps this export for the real API-backed adapter behind
// /api/chat; nothing else in the app imports mockAdapter directly.
export const chatAdapter = createMockAdapter()