# Step 29: API route and adapter

**Phase:** Real API
**Read first:** `docs/ARCHITECTURE.md`, `docs/REFERENCE.md`

## Tasks
1. `api/chat.ts` Vercel function: validate body with zod, limit message count and size, call an OpenAI-compatible `/chat/completions` with stream true
2. Env vars (no VITE_ prefix): LLM_BASE_URL, LLM_API_KEY, LLM_MODEL; add .env.example with blank values
3. `apiAdapter.ts`: POST /api/chat, parse with eventsource-parser, yield cumulative text, pass abortSignal
4. `VITE_USE_MOCK` chooses adapter; default mock
5. Tests with mocked fetch

## Done when
- [ ] Mock still works with no env vars
- [ ] No key appears in `dist/`
- [ ] Tests added or updated for new logic
- [ ] `npm run check` passes

## Suggestion
If the provider is not OpenAI-compatible, ask for its docs first.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 29: api route and adapter`.
