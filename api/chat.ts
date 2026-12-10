import { z } from 'zod'

// Step 32: the Vercel function that holds the LLM credentials. The browser
// never sees them — it only calls /api/chat (docs/ARCHITECTURE.md). The
// upstream must be OpenAI-compatible: LLM_BASE_URL points at it and the
// request/response shapes stay standard.

// Guardrails for a public endpoint: a bounded conversation, bounded messages,
// so one caller cannot drive unbounded upstream spend.
const MAX_MESSAGES = 100
const MAX_MESSAGE_CHARS = 32_000

const messageSchema = z.object({
  role: z.enum(['system', 'user', 'assistant']),
  content: z.string().max(MAX_MESSAGE_CHARS),
})

const bodySchema = z.object({
  messages: z.array(messageSchema).min(1).max(MAX_MESSAGES),
})

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response('Method not allowed.', {
      status: 405,
      headers: { Allow: 'POST' },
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
    return errorResponse(400, 'Invalid chat request.', parsed.error.issues)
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

  let upstream: Response
  try {
    upstream = await fetch(`${baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      // stream: true so the SSE frames reach the browser as they generate.
      body: JSON.stringify({ model, stream: true, messages: parsed.data.messages }),
      // Abort the upstream call when the client disconnects.
      signal: req.signal,
    })
  } catch {
    return errorResponse(502, 'The LLM upstream could not be reached.')
  }

  if (!upstream.ok || !upstream.body) {
    return errorResponse(
      502,
      `The LLM upstream replied with status ${upstream.status}.`,
    )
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

function errorResponse(status: number, message: string, issues?: unknown): Response {
  return new Response(JSON.stringify({ error: message, issues }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}