// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import handler from './chat.ts'

const MESSAGES = [{ role: 'user' as const, content: 'Hello' }]

function request(method: string, body?: string): Request {
  return new Request('https://example.com/api/chat', {
    method,
    ...(body === undefined ? {} : { body }),
  })
}

function configured(): void {
  vi.stubEnv('LLM_BASE_URL', 'https://llm.example.com/v1/')
  vi.stubEnv('LLM_API_KEY', 'test-key')
  vi.stubEnv('LLM_MODEL', 'test-model')
}

const FRAMES = 'data: {"choices":[{"delta":{"content":"Hi"}}]}\n\ndata: [DONE]\n\n'

function sseUpstream(): Response {
  const encoder = new TextEncoder()
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(FRAMES))
        controller.close()
      },
    }),
    { status: 200 },
  )
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('POST /api/chat (api/chat.ts)', () => {
  it('rejects non-POST methods with 405', async () => {
    const response = await handler(request('GET'))
    expect(response.status).toBe(405)
    expect(response.headers.get('Allow')).toBe('POST')
  })

  it('rejects a malformed JSON body with 400', async () => {
    const response = await handler(request('POST', 'not json'))
    expect(response.status).toBe(400)
  })

  it('rejects bodies that fail the schema with 400', async () => {
    const bodies = [
      JSON.stringify({}),
      JSON.stringify({ messages: [] }),
      JSON.stringify({
        messages: Array.from({ length: 101 }, () => ({ role: 'user', content: 'x' })),
      }),
      JSON.stringify({ messages: [{ role: 'user', content: 'x'.repeat(32_001) }] }),
      JSON.stringify({ messages: [{ role: 'root', content: 'x' }] }),
    ]
    for (const body of bodies) {
      const response = await handler(request('POST', body))
      expect(response.status).toBe(400)
    }
  })

  it('answers 503 when the LLM env vars are missing', async () => {
    vi.stubEnv('LLM_BASE_URL', '')
    vi.stubEnv('LLM_API_KEY', '')
    vi.stubEnv('LLM_MODEL', '')
    const response = await handler(request('POST', JSON.stringify({ messages: MESSAGES })))
    expect(response.status).toBe(503)
  })

  it('streams the upstream SSE response through and forwards the request', async () => {
    configured()
    let capturedUrl: string | URL | Request | undefined
    let capturedInit: RequestInit | undefined
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
        capturedUrl = input
        capturedInit = init
        return sseUpstream()
      }),
    )

    const response = await handler(request('POST', JSON.stringify({ messages: MESSAGES })))
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('text/event-stream')
    expect(await response.text()).toBe(FRAMES)

    // Trailing slash on LLM_BASE_URL must not double up.
    expect(capturedUrl).toBe('https://llm.example.com/v1/chat/completions')
    expect(capturedInit?.method).toBe('POST')
    expect(capturedInit?.headers).toMatchObject({ Authorization: 'Bearer test-key' })
    expect(JSON.parse(String(capturedInit?.body))).toEqual({
      model: 'test-model',
      stream: true,
      messages: MESSAGES,
    })
  })

  it('maps an upstream error status to 502', async () => {
    configured()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 500 })))
    const response = await handler(request('POST', JSON.stringify({ messages: MESSAGES })))
    expect(response.status).toBe(502)
  })

  it('maps an unreachable upstream to 502', async () => {
    configured()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('ECONNREFUSED')
      }),
    )
    const response = await handler(request('POST', JSON.stringify({ messages: MESSAGES })))
    expect(response.status).toBe(502)
  })
})