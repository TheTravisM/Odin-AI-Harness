// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import type {
  ChatModelRunOptions,
  ChatModelRunResult,
  ThreadMessage,
} from '@assistant-ui/react'
import { createApiAdapter } from './apiAdapter'

let messageSeq = 0

function userMessage(text: string): ThreadMessage {
  messageSeq += 1
  return {
    id: `user-${messageSeq}`,
    createdAt: new Date(),
    role: 'user',
    content: [{ type: 'text', text }],
    attachments: [],
    metadata: { custom: {} },
  }
}

function runOptions(abortSignal: AbortSignal, messages: ThreadMessage[]): ChatModelRunOptions {
  // run() only reads messages and abortSignal; the other fields satisfy the
  // runtime contract without being exercised.
  return {
    messages,
    runConfig: {},
    abortSignal,
    context: {},
    unstable_getMessage: () => messages[0] ?? userMessage(''),
  }
}

function deltaFrame(text: string): string {
  return `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`
}

function sseResponse(frames: string[]): Response {
  const encoder = new TextEncoder()
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const frame of frames) controller.enqueue(encoder.encode(frame))
        controller.close()
      },
    }),
    { status: 200 },
  )
}

async function collectTexts(run: AsyncGenerator<ChatModelRunResult, void>): Promise<string[]> {
  const texts: string[] = []
  for await (const result of run) {
    const part = result.content?.find((candidate) => candidate.type === 'text')
    expect(part?.type).toBe('text')
    if (part?.type === 'text') texts.push(part.text)
  }
  return texts
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('createApiAdapter', () => {
  it('POSTs the conversation and yields the full cumulative text per delta', async () => {
    let capturedUrl: string | URL | Request | undefined
    let capturedInit: RequestInit | undefined
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
        capturedUrl = input
        capturedInit = init
        return sseResponse([deltaFrame('Hello'), deltaFrame(' world'), 'data: [DONE]\n\n'])
      }),
    )

    const controller = new AbortController()
    const texts = await collectTexts(
      createApiAdapter().run(runOptions(controller.signal, [userMessage('Hi')])) as AsyncGenerator<
        ChatModelRunResult,
        void
      >,
    )
    expect(texts).toEqual(['Hello', 'Hello world'])

    expect(capturedUrl).toBe('/api/chat')
    expect(capturedInit?.method).toBe('POST')
    expect(capturedInit?.headers).toMatchObject({ 'Content-Type': 'application/json' })
    expect(JSON.parse(String(capturedInit?.body))).toEqual({
      messages: [{ role: 'user', content: 'Hi' }],
    })
  })

  it('skips frames without a delta (heartbeats, empty choices)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        sseResponse([
          ': heartbeat\n\n',
          'data: {"choices":[]}\n\n',
          deltaFrame('ok'),
        ]),
      ),
    )

    const controller = new AbortController()
    const texts = await collectTexts(
      createApiAdapter().run(runOptions(controller.signal, [userMessage('Hi')])) as AsyncGenerator<
        ChatModelRunResult,
        void
      >,
    )
    expect(texts).toEqual(['ok'])
  })

  it('throws when the endpoint answers with an error status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('boom', { status: 500 })))

    const controller = new AbortController()
    const run = createApiAdapter().run(runOptions(controller.signal, [userMessage('Hi')])) as AsyncGenerator<
      ChatModelRunResult,
      void
    >
    await expect(collectTexts(run)).rejects.toThrow(/status 500/)
  })

  it('throws the upstream message when a stream carries an error frame', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        sseResponse([
          deltaFrame('partial'),
          `data: ${JSON.stringify({ error: { message: 'Upstream exploded.' } })}\n\n`,
          'data: [DONE]\n\n',
        ]),
      ),
    )

    const controller = new AbortController()
    const run = createApiAdapter().run(runOptions(controller.signal, [userMessage('Hi')])) as AsyncGenerator<
      ChatModelRunResult,
      void
    >
    await expect(collectTexts(run)).rejects.toThrow('Upstream exploded.')
  })

  it('surfaces the JSON error message from a non-ok response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: 'The LLM is not configured.' }), { status: 503 }),
      ),
    )

    const controller = new AbortController()
    const run = createApiAdapter().run(runOptions(controller.signal, [userMessage('Hi')])) as AsyncGenerator<
      ChatModelRunResult,
      void
    >
    await expect(collectTexts(run)).rejects.toThrow('The LLM is not configured.')
  })

  it('throws when the stream ends without any text', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => sseResponse([': heartbeat\n\n', 'data: [DONE]\n\n'])),
    )

    const controller = new AbortController()
    const run = createApiAdapter().run(runOptions(controller.signal, [userMessage('Hi')])) as AsyncGenerator<
      ChatModelRunResult,
      void
    >
    await expect(collectTexts(run)).rejects.toThrow('empty reply')
  })

  it('ends quietly when the run is aborted mid-flight', async () => {
    const controller = new AbortController()
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
        // fetch rejects when the signal aborts, as the real one does.
        init?.signal?.throwIfAborted()
        return sseResponse([deltaFrame('never')])
      }),
    )
    controller.abort()

    const run = createApiAdapter().run(runOptions(controller.signal, [userMessage('Hi')])) as AsyncGenerator<
      ChatModelRunResult,
      void
    >
    await expect(collectTexts(run)).resolves.toEqual([])
  })
})