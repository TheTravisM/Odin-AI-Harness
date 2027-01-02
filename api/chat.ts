import { z } from 'zod'

// Step 32: the Vercel function that holds the LLM credentials. The browser
// never sees them — it only calls /api/chat (docs/ARCHITECTURE.md). The
// upstream must be OpenAI-compatible: LLM_BASE_URL points at it and the
// request/response shapes stay standard.

// Portfolio-demo guardrails: this endpoint is public and pays for its own
// tokens, so every bound is deliberately tight. A conversation is capped in
// messages, per-message length, and total length, and the upstream call is
// capped in output tokens — one caller cannot drive unbounded spend. The
// per-IP rate limit below is a second, demo-grade layer (in-memory, so it
// resets per serverless instance); the real cost ceiling is the provider
// budget alert, not this code.
const MAX_MESSAGES = 20
const MAX_MESSAGE_CHARS = 4_000
const MAX_TOTAL_CHARS = 16_000
const MAX_TOKENS = 512
const TEMPERATURE = 0.7
const UPSTREAM_TIMEOUT_MS = 30_000
const RATE_LIMIT_MAX = 20
const RATE_LIMIT_WINDOW_MS = 60_000

// The server owns the persona: client-supplied system messages are stripped
// and this prompt is injected instead, so the client cannot re-task the
// assistant or talk its way around the demo's limits.
export const ODIN_SYSTEM_PROMPT =
  'You are Odin, a Norse-styled AI chat assistant in a portfolio demo. ' +
  'Answer concisely and helpfully. Keep replies short — this demo is ' +
  'token-limited, so prefer a few sentences over long essays unless the ' +
  'user explicitly asks for detail.'

const messageSchema = z.object({
  role: z.enum(['system', 'user', 'assistant']),
  content: z.string().max(MAX_MESSAGE_CHARS),
})

const bodySchema = z
  .object({
    messages: z.array(messageSchema).min(1).max(MAX_MESSAGES),
  })
  .refine(
    (body) =>
      body.messages.reduce((total, message) => total + message.content.length, 0) <=
      MAX_TOTAL_CHARS,
    { message: `Total message content must not exceed ${MAX_TOTAL_CHARS} characters.` },
  )
  .refine((body) => body.messages.at(-1)?.role === 'user', {
    message: 'The last message must be from the user.',
  })

// Fixed-window per-IP rate limit. In-memory only: on Vercel each instance
// keeps its own buckets, so this throttles a single hot instance rather
// than the whole deployment — enough to blunt a scripted loop from one
// visitor, not a substitute for a provider budget cap.
interface RateBucket {
  count: number
  resetAt: number
}
const rateBuckets = new Map<string, RateBucket>()

export function resetRateLimitForTests(): void {
  rateBuckets.clear()
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  const first = forwarded?.split(',')[0]?.trim()
  return first || req.headers.get('x-real-ip')?.trim() || 'unknown'
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now()
  const bucket = rateBuckets.get(ip)
  if (!bucket || now >= bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return { allowed: true, retryAfterSeconds: 0 }
  }
  if (bucket.count >= RATE_LIMIT_MAX) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    }
  }
  bucket.count += 1
  return { allowed: true, retryAfterSeconds: 0 }
}

// Only https upstreams are trusted in production; plain http is allowed
// solely for a local dev server (vercel dev / localhost provider).
function isAllowedBaseUrl(baseUrl: string): boolean {
  try {
    const url = new URL(baseUrl)
    if (url.protocol === 'https:') return true
    return (
      url.protocol === 'http:' &&
      (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]')
    )
  } catch {
    return false
  }
}

export const maxDuration = 30

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response('Method not allowed.', {
      status: 405,
      headers: { Allow: 'POST' },
    })
  }

  const rateLimit = checkRateLimit(clientIp(req))
  if (!rateLimit.allowed) {
    return errorResponse(429, 'Too many requests. Please wait a moment and try again.', {
      'Retry-After': String(rateLimit.retryAfterSeconds),
    })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return errorResponse(400, 'Request body must be valid JSON.')
  }

  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse(400, 'Invalid chat request.')
  }

  const baseUrl = process.env.LLM_BASE_URL?.trim()
  const apiKey = process.env.LLM_API_KEY?.trim()
  const model = process.env.LLM_MODEL?.trim()
  if (!baseUrl || !apiKey || !model) {
    return errorResponse(
      503,
      'The LLM is not configured. Set LLM_BASE_URL, LLM_API_KEY and LLM_MODEL.',
    )
  }
  if (!isAllowedBaseUrl(baseUrl)) {
    return errorResponse(503, 'LLM_BASE_URL is not a valid https URL.')
  }

  // Strip any client-supplied system messages and inject the server's own.
  const messages = [
    { role: 'system' as const, content: ODIN_SYSTEM_PROMPT },
    ...parsed.data.messages.filter((message) => message.role !== 'system'),
  ]

  let upstream: Response
  try {
    upstream = await fetch(`${baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      // stream: true so the SSE frames reach the browser as they generate.
      // max_tokens / temperature are server-owned so the client cannot ask
      // for an unbounded reply.
      body: JSON.stringify({
        model,
        stream: true,
        max_tokens: MAX_TOKENS,
        temperature: TEMPERATURE,
        messages,
      }),
      // Abort the upstream call when the client disconnects, and cap the
      // wait so a hung provider cannot hold the function open.
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)]),
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return errorResponse(504, 'The LLM upstream timed out.')
    }
    if (error instanceof Error && error.name === 'AbortError') {
      return new Response('Client disconnected.', { status: 499 })
    }
    return errorResponse(502, 'The LLM upstream could not be reached.')
  }

  if (!upstream.ok || !upstream.body) {
    return errorResponse(502, `The LLM upstream replied with status ${upstream.status}.`)
  }

  // Pass the SSE stream through untouched — the browser-side apiAdapter
  // (eventsource-parser) is the only thing that understands the frames.
  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}

function errorResponse(
  status: number,
  message: string,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

