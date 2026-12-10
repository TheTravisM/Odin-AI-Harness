// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatModelRunOptions, ChatModelRunResult, ThreadMessage } from '@assistant-ui/react'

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
  vi.resetModules()
})

describe('chatAdapter selection (VITE_USE_MOCK)', () => {
  it.each(['', 'true', 'anything-else'])(
    'uses the mock adapter when VITE_USE_MOCK=%s',
    async (value) => {
      vi.stubEnv('VITE_USE_MOCK', value)
      const fetchMock = vi.fn<() => Promise<Response>>(async () => {
        throw new Error('fetch must not be called while the mock adapter is active')
      })
      vi.stubGlobal('fetch', fetchMock)

      const { chatAdapter } = await import('./chatAdapter')
      const controller = new AbortController()
      const texts = await collectTexts(
        chatAdapter.run(runOptions(controller.signal, [userMessage('Hello')])) as AsyncGenerator<
          ChatModelRunResult,
          void
        >,
      )
      expect(texts.length).toBeGreaterThan(0)
      expect(fetchMock).not.toHaveBeenCalled()
    },
  )

  it('uses the API adapter when VITE_USE_MOCK=false', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'false')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => sseResponse([deltaFrame('Hi'), 'data: [DONE]\n\n'])),
    )

    const { chatAdapter } = await import('./chatAdapter')
    const controller = new AbortController()
    const texts = await collectTexts(
      chatAdapter.run(runOptions(controller.signal, [userMessage('Hello')])) as AsyncGenerator<
        ChatModelRunResult,
        void
      >,
    )
    expect(texts).toEqual(['Hi'])
  })
})