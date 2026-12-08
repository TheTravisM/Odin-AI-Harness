import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  ChatModelRunOptions,
  ChatModelRunResult,
  ThreadMessage,
  ToolCallMessagePart,
} from '@assistant-ui/react'
import {
  APPROVAL_CALL,
  MOCK_TIMINGS,
  createMockAdapter,
  detectScenario,
  lastUserText,
} from './mockAdapter'

function runOptions(abortSignal: AbortSignal, messages: ThreadMessage[] = []): ChatModelRunOptions {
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

function assistantMessage(text: string): ThreadMessage {
  messageSeq += 1
  return {
    id: `assistant-${messageSeq}`,
    createdAt: new Date(),
    role: 'assistant',
    content: [{ type: 'text', text }],
    status: { type: 'running' },
    // The assistant branch requires the deprecated metadata fields; empty
    // values satisfy the contract without exercising them.
    metadata: {
      unstable_state: null,
      unstable_annotations: [],
      unstable_data: [],
      steps: [],
      custom: {},
    },
  }
}

function streamOf(abortSignal: AbortSignal, messages?: ThreadMessage[], wordDelayMs = 1) {
  return createMockAdapter({
    wordDelayMs,
    slowDelayMs: 500,
    waitDelayMs: 500,
    toolDelayMs: 100,
  }).run(runOptions(abortSignal, messages)) as AsyncGenerator<ChatModelRunResult, void>
}

// The text part of a yield — the tool scenario carries a tool-call part
// beside it, so the lookup cannot assume position zero.
function textOf(result: ChatModelRunResult): string {
  const part = result.content?.find((candidate) => candidate.type === 'text')
  expect(part?.type).toBe('text')
  return part?.type === 'text' ? part.text : ''
}

// Drains the generator one word delay per iteration, collecting the
// cumulative text of every yield. next() must be started before advancing
// the clock: an async generator body does not run until its first next().
async function collect(iterator: AsyncGenerator<ChatModelRunResult, void>): Promise<string[]> {
  const chunks: string[] = []
  for (;;) {
    const pending = iterator.next()
    // Attach a handler synchronously: if the generator throws while the
    // clock advances, node would otherwise report an unhandled rejection.
    void pending.catch(() => {})
    await vi.advanceTimersByTimeAsync(1)
    const { done, value } = await pending
    if (done) return chunks
    if (value) chunks.push(textOf(value))
  }
}

describe('mockAdapter', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('detectScenario', () => {
    it.each([
      ['slow down a bit', 'slow'],
      ['what is an ERROR here', 'error'],
      ['write me some code', 'code'],
      ['tell me a LONG story', 'long'],
      ['please wait a moment', 'wait'],
      ['show me the tool scenario', 'tool'],
      // The keyword is a substring of no other scenario, and no other
      // keyword is a substring of it, so detection order never shadows it.
      ['approve the risky action', 'approve'],
    ] as const)('maps %p to %s', (text, expected) => {
      expect(detectScenario(text)).toBe(expected)
    })

    it('falls back to the default reply without a keyword', () => {
      expect(detectScenario('hello there')).toBe('default')
      expect(detectScenario('')).toBe('default')
      // Near miss: "approval" does NOT contain the keyword "approve"
      // ("approv-a-l" vs "approv-e"), so approval prompts must phrase the
      // keyword explicitly — the welcome chip does ("Approve the risky
      // action.").
      expect(detectScenario('show me the approval scenario')).toBe('default')
    })
  })

  it('keeps the mock timings sane', () => {
    expect(MOCK_TIMINGS.wordDelayMs).toBeGreaterThan(0)
    expect(MOCK_TIMINGS.slowDelayMs).toBeGreaterThan(MOCK_TIMINGS.wordDelayMs)
    // The wait scenario must stall past ChatPanel's 15s escalation threshold
    // (and thus its 5s "Still working" threshold) so both slow-reply states
    // stay reachable by keyword in the real app.
    expect(MOCK_TIMINGS.waitDelayMs).toBeGreaterThan(15000)
    // The tool pause must be long enough to watch the trace card flip from
    // running to done in the real app.
    expect(MOCK_TIMINGS.toolDelayMs).toBeGreaterThanOrEqual(500)
  })

  describe('lastUserText', () => {
    it('returns an empty string when there are no messages', () => {
      expect(lastUserText([])).toBe('')
    })

    it('uses the text of the most recent user message', () => {
      const messages = [userMessage('first'), userMessage('second')]
      expect(lastUserText(messages)).toBe('second')
    })

    it('ignores assistant messages after the last user one', () => {
      expect(lastUserText([userMessage('keep me'), assistantMessage('hi')])).toBe('keep me')
    })
  })

  it('streams the default reply cumulatively, word by word', async () => {
    const chunks = await collect(streamOf(new AbortController().signal))
    expect(chunks.length).toBeGreaterThan(5)
    expect(chunks[0]).toBe('Hello! ')
    // Every yield carries the full text so far, never just the new word.
    expect(chunks[1]!.startsWith(chunks[0]!)).toBe(true)
    expect(chunks[1]!.length).toBeGreaterThan(chunks[0]!.length)
    expect(chunks.at(-1)).toContain('**Odin**')
    expect(chunks.at(-1)).toContain('mock mode')
  })

  it('stops the stream when the abort signal fires', async () => {
    const controller = new AbortController()
    const iterator = streamOf(controller.signal)
    const pending = iterator.next()
    await vi.advanceTimersByTimeAsync(1)
    const first = await pending
    expect(textOf(first.value!)).toBe('Hello! ')
    controller.abort()
    // The next iteration sees the aborted signal and ends without yielding.
    expect((await iterator.next()).done).toBe(true)
    // Aborting clears the pending sleep timer, so nothing keeps the run alive.
    expect(vi.getTimerCount()).toBe(0)
  })

  it('pauses before the first word in the slow scenario', async () => {
    const iterator = streamOf(new AbortController().signal, [userMessage('slow down')])
    const pending = iterator.next()
    let settled = false
    void pending.then(() => {
      settled = true
    })
    // The 500 ms slow delay fires at t=500, but the first word only yields
    // after its own word delay at t=501.
    await vi.advanceTimersByTimeAsync(500)
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    const first = await pending
    expect(textOf(first.value!)).toBe('This ')
  })

  it('stalls longer than the still-working threshold in the wait scenario', async () => {
    const iterator = streamOf(new AbortController().signal, [userMessage('please wait')])
    const pending = iterator.next()
    let settled = false
    void pending.then(() => {
      settled = true
    })
    // The wait delay (500 here) fires at t=500, but the first word only
    // yields after its own word delay at t=501 — mirroring the slow pause
    // with a delay the app keeps above the 5s "Still working" threshold.
    await vi.advanceTimersByTimeAsync(500)
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    const first = await pending
    expect(textOf(first.value!)).toBe('That ')
  })

  it('fails the run in the error scenario', async () => {
    const iterator = streamOf(new AbortController().signal, [userMessage('oops, error')])
    await expect(collect(iterator)).rejects.toThrow('Mock error')
  })

  it('issues the tool call running, then settled with a result', async () => {
    const iterator = streamOf(new AbortController().signal, [
      userMessage('show me the tool scenario'),
    ])

    const nextYield = async () => {
      const pending = iterator.next()
      // Attach a handler synchronously: if the generator throws while the
      // clock advances, node would otherwise report an unhandled rejection.
      void pending.catch(() => {})
      await vi.advanceTimersByTimeAsync(1)
      return (await pending).value
    }

    // The first yield carries the call WITHOUT a result — while the run
    // streams, that part inherits the message's running status.
    const opening = (await nextYield())?.content?.[0]
    expect(opening).toMatchObject({ type: 'tool-call', toolName: 'read_rune_stone' })
    if (opening?.type !== 'tool-call') throw new Error('expected a tool call')
    expect(opening.result).toBeUndefined()

    // The same call re-emitted with its result after the tool delay
    // (100 ms in the test timings) — the runtime merges by toolCallId, so
    // the trace card flips to done.
    const settledPending = iterator.next()
    void settledPending.catch(() => {})
    await vi.advanceTimersByTimeAsync(150)
    const settled = (await settledPending).value?.content?.[0]
    if (settled?.type !== 'tool-call') throw new Error('expected a tool call')
    expect(settled).toMatchObject({ type: 'tool-call', toolCallId: 'call_rune_stone_1' })
    expect(settled.result).toBeDefined()

    // The closing reply streams word by word, keeping the settled call in
    // front of the text.
    const withText = await nextYield()
    expect(withText?.content?.[0]).toMatchObject({ type: 'tool-call' })
    expect(textOf(withText!)).toBe('The ')

    const chunks = await collect(iterator)
    expect(chunks.at(-1)).toContain('northern roads')
  })

  // The resumed roundtrip receives the settled message through
  // unstable_getMessage() (the `messages` parameter excludes it), so the
  // fakes below mirror that contract: the decision lives on the call's
  // result, exactly as addResult() left it.
  function settledApprovalMessage(approved: boolean): ThreadMessage {
    messageSeq += 1
    const call: ToolCallMessagePart = {
      ...APPROVAL_CALL,
      result: { approved },
    }
    return {
      id: `assistant-${messageSeq}`,
      createdAt: new Date(),
      role: 'assistant',
      content: [call],
      status: { type: 'requires-action', reason: 'tool-calls' },
      metadata: {
        unstable_state: null,
        unstable_annotations: [],
        unstable_data: [],
        steps: [],
        custom: {},
      },
    }
  }

  function approvalResumeOptions(approved: boolean): ChatModelRunOptions {
    const settled = settledApprovalMessage(approved)
    return {
      messages: [userMessage('approve the risky action')],
      runConfig: {},
      abortSignal: new AbortController().signal,
      context: {},
      unstable_getMessage: () => settled,
    }
  }

  function approveStreamOf(options: ChatModelRunOptions) {
    return createMockAdapter({
      wordDelayMs: 1,
      slowDelayMs: 500,
      waitDelayMs: 500,
      toolDelayMs: 100,
    }).run(options) as AsyncGenerator<ChatModelRunResult, void>
  }

  it('pauses the approve scenario on an unsettled call with requires-action status', async () => {
    const iterator = streamOf(new AbortController().signal, [
      userMessage('approve the risky action'),
    ])
    const pending = iterator.next()
    void pending.catch(() => {})
    await vi.advanceTimersByTimeAsync(1)
    const { done, value } = await pending
    // The one and only yield: the risky call WITHOUT a result, paired with
    // the requires-action status shouldContinue checks to stop the run.
    expect(done).toBe(false)
    expect(value?.status).toMatchObject({
      type: 'requires-action',
      reason: 'tool-calls',
    })
    const part = value?.content?.[0]
    if (part?.type !== 'tool-call') throw new Error('expected a tool call')
    expect(part).toMatchObject({ toolName: 'erase_rune_stones' })
    expect(part.result).toBeUndefined()
    // Nothing follows — the generator ends and waits for the human choice.
    expect((await iterator.next()).done).toBe(true)
  })

  it.each([
    [true, 'archive has been erased'],
    [false, 'archive stands untouched'],
  ] as const)('streams the %s decision outcome on the resumed roundtrip', async (approved, expected) => {
    const chunks = await collect(approveStreamOf(approvalResumeOptions(approved)))
    expect(chunks.length).toBeGreaterThan(3)
    expect(chunks.at(-1)).toContain(expected)
  })

  it('streams a fenced code block in the code scenario', async () => {
    const chunks = await collect(streamOf(new AbortController().signal, [userMessage('show me code')]))
    expect(chunks.at(-1)).toContain('```ts')
    expect(chunks.at(-1)).toContain('function greet')
  })

  it('streams more words in the long scenario than the default', async () => {
    const longChunks = await collect(streamOf(new AbortController().signal, [userMessage('a long story')]))
    const defaultChunks = await collect(streamOf(new AbortController().signal))
    expect(longChunks.length).toBeGreaterThan(defaultChunks.length)
    expect(longChunks.at(-1)).toContain('fjord')
  })
})