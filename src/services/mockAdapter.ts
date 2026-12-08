import type {
  ChatModelAdapter,
  ChatModelRunOptions,
  ThreadMessage,
  ToolCallMessagePart,
} from '@assistant-ui/react'

// Mock chat adapter (step 12): streams canned markdown word by word so the
// chat core can be built before the real API exists (step 32 swaps it out).

export type ScenarioId =
  | 'default'
  | 'slow'
  | 'error'
  | 'code'
  | 'long'
  | 'wait'
  | 'tool'
  | 'approve'

/** Delays in milliseconds; tests pass small values so they run fast. */
export interface MockTimings {
  wordDelayMs: number
  /** Pause before the first word of the `slow` scenario. */
  slowDelayMs: number
  /**
   * Stall before the first word of the `wait` scenario. Kept above ChatPanel's
   * 15s escalation threshold (and thus its 5s "Still working" threshold) so
   * both slow-reply states are reachable by keyword (the real-adapter tests
   * cannot shrink this value).
   */
  waitDelayMs: number
  /**
   * Pause between issuing the `tool` call and its result, long enough to
   * watch the trace card flip from running to done.
   */
  toolDelayMs: number
}

export const MOCK_TIMINGS: MockTimings = {
  wordDelayMs: 30,
  slowDelayMs: 1200,
  waitDelayMs: 20000,
  toolDelayMs: 1000,
}

// 'approve' must stay last and collision-checked: no other keyword is a
// substring of it, and it contains none of the others, so detection order
// never shadows a scenario.
const SCENARIOS: readonly ScenarioId[] = ['slow', 'error', 'code', 'long', 'wait', 'tool', 'approve']

// A keyword anywhere in the last user message (case-insensitive) selects the
// scenario; anything else gets the default reply.
export function detectScenario(text: string): ScenarioId {
  const lower = text.toLowerCase()
  for (const scenario of SCENARIOS) {
    if (lower.includes(scenario)) return scenario
  }
  return 'default'
}

export function lastUserText(messages: readonly ThreadMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i]
    if (message.role !== 'user') continue
    return message.content
      .filter((part) => part.type === 'text')
      .map((part) => part.text)
      .join(' ')
  }
  return ''
}

// The error scenario throws instead of streaming, the tool and approve
// scenarios stream their own parts, so none of them needs a reply entry
// here.
const REPLIES: Record<Exclude<ScenarioId, 'error' | 'tool' | 'approve'>, string> = {
  default:
    "Hello! I'm **Odin**, running in mock mode.\n\n" +
    'I stream this reply word by word. Send `slow`, `error`, `code`, `long`, ' +
    '`wait`, `tool`, or `approve` to see the other scenarios.\n\n' +
    // The markdown demo gives step 17's table, list and link styles
    // something real to render in the default thread.
    'Markdown works too — a [link](https://example.com), a short list,\n\n' +
    '- **bold**, *italic*, and `inline code`\n' +
    '- a second item\n\n' +
    '| Feature | Status |\n' +
    '| --- | --- |\n' +
    '| Streaming | working |\n' +
    '| Markdown | working |',
  slow:
    'This reply paused before its first word on purpose — the `slow` scenario ' +
    'exists so the running state and cancel button can be exercised.',
  code:
    'Here is a tiny TypeScript example:\n\n' +
    '```ts\n' +
    'function greet(name: string): string {\n' +
    '  return `Hello, ${name}!`\n' +
    '}\n' +
    '```\n\n' +
    'Ask for another snippet whenever you like.',
  long:
    'The long scenario exists to give the thread something real to scroll. ' +
    'Imagine a fjord at dawn: the water is still, the cliffs hold the night, ' +
    'and the first light arrives one ridge at a time. ' +
    'A long reply also exercises layout: paragraphs should stack, spacing ' +
    'should stay even, and the viewport should follow the stream without ' +
    'jumping. ' +
    'Streaming many words in a row is the harshest test a mock can offer, ' +
    'because every yield re-renders the thread and every re-render risks a ' +
    'scroll hiccup. ' +
    'If this paragraph arrives smoothly, the scrolling machinery in later ' +
    'steps has a fair chance. ' +
    'That is all — a deliberately wordy answer from a deliberately simple ' +
    'adapter.',
  wait:
    'That pause was deliberate. The `wait` scenario stalls long enough to ' +
    'show what a slow reply looks like, so you can watch it unfold and ' +
    'press Stop if you want to cancel. How are you doing?',
}

// Tool scenario (step 25): the mock tool is a rune stone that answers the
// user's question. The call is issued first WITHOUT a result — while the
// run streams, that part inherits the message's running status, so the
// trace card shows "Running" — then re-emitted with the same toolCallId
// once the pause is over; the runtime merges by toolCallId and the part
// flips to complete. The result must always be filled before the generator
// ends, or the message would pause as "requires action".
const TOOL_CALL: ToolCallMessagePart = {
  type: 'tool-call',
  toolCallId: 'call_rune_stone_1',
  toolName: 'read_rune_stone',
  args: { question: 'What does the coming winter hold?' },
  argsText: '{"question":"What does the coming winter hold?"}',
}

const TOOL_RESULT: ToolCallMessagePart['result'] = {
  reading: 'The northern roads close early this year. Trust the eldest rune when doubt arrives.',
  confidence: 'high',
}

const TOOL_REPLY =
  'The stone has been read. Its answer: **winter closes the northern roads early** — ' +
  'stock up before the first frost, and the pass will serve you well.'

// Approval scenario (step 26): the mock adapter plays a human-in-the-loop
// tool. It yields a risky call WITHOUT a result together with an explicit
// requires-action status; because the tool name is listed in the runtime's
// unstable_humanToolNames, shouldContinue stops the run instead of
// re-invoking the adapter — nothing proceeds until the UI settles the call
// with addResult(). The resumed roundtrip then reads the decision back off
// the settled message (the `messages` parameter excludes it) and streams
// the outcome the choice earned. Exported so tests can build the settled
// message the runtime hands back through unstable_getMessage().
export const APPROVAL_CALL: ToolCallMessagePart = {
  type: 'tool-call',
  toolCallId: 'call_approve_1',
  toolName: 'erase_rune_stones',
  args: { scope: 'the entire rune stone archive' },
  argsText: '{"scope":"the entire rune stone archive"}',
}

const APPROVE_REPLY =
  'Approved. The rune stone archive has been erased — every reading and every ' +
  'ward is gone. The vault stands empty, and the winter takes what it wants now.'

const REJECT_REPLY =
  'Rejected. The archive stands untouched — nothing was erased, and the wards ' +
  'still hold against the frost.'

// On the resumed roundtrip the decision arrives as the result addResult()
// set on the live settled message; undefined means this is still the first
// pass and the run must pause.
function settledApprovalResult(
  message: ThreadMessage | undefined,
): { approved: boolean } | undefined {
  if (!message) return undefined
  for (const part of message.content) {
    if (part.type !== 'tool-call') continue
    if (part.toolCallId !== APPROVAL_CALL.toolCallId) continue
    if (part.result === undefined) continue
    const { approved } = part.result as { approved?: unknown }
    return { approved: approved === true }
  }
  return undefined
}

// Resolves after `ms` or immediately when the signal aborts, so a cancelled
// run never waits out its remaining sleeps.
function sleep(ms: number, abortSignal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (abortSignal.aborted) {
      resolve()
      return
    }
    const onAbort = () => {
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      abortSignal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    abortSignal.addEventListener('abort', onAbort, { once: true })
  })
}

export function createMockAdapter(timings: Partial<MockTimings> = {}): ChatModelAdapter {
  const { wordDelayMs, slowDelayMs, waitDelayMs, toolDelayMs } = {
    ...MOCK_TIMINGS,
    ...timings,
  }

  return {
    async *run({ messages, abortSignal, unstable_getMessage }: ChatModelRunOptions) {
      const scenario = detectScenario(lastUserText(messages))

      if (scenario === 'slow') {
        await sleep(slowDelayMs, abortSignal)
      }
      if (scenario === 'wait') {
        await sleep(waitDelayMs, abortSignal)
      }
      if (abortSignal.aborted) return

      if (scenario === 'error') {
        await sleep(wordDelayMs, abortSignal)
        throw new Error('Mock error: the error scenario always fails.')
      }

      if (scenario === 'tool') {
        // Issue the call without a result first: while the run streams, the
        // part inherits the message's running status (docs/steps/25 — the
        // done-when's "running" half).
        yield { content: [TOOL_CALL] }
        await sleep(toolDelayMs, abortSignal)
        if (abortSignal.aborted) return
        // Re-emit the same call with its result: the runtime merges by
        // toolCallId, so the trace card flips to done.
        const settledCall: ToolCallMessagePart = { ...TOOL_CALL, result: TOOL_RESULT }
        yield { content: [settledCall] }
        // The closing reply streams word by word, keeping the settled call
        // in front of the text so the trace stays on the message.
        let text = ''
        for (const chunk of TOOL_REPLY.split(' ')) {
          if (abortSignal.aborted) return
          await sleep(wordDelayMs, abortSignal)
          if (abortSignal.aborted) return
          text += `${chunk} `
          yield { content: [settledCall, { type: 'text', text }] }
        }
        return
      }

      if (scenario === 'approve') {
        const decision = settledApprovalResult(unstable_getMessage())
        if (decision) {
          // Resumed roundtrip: the human chose. Stream the outcome they
          // earned — text-only yields keep the settled call in place (the
          // runtime merges by position, and re-emitting the bare call would
          // be filtered anyway).
          const reply = decision.approved ? APPROVE_REPLY : REJECT_REPLY
          let text = ''
          for (const chunk of reply.split(' ')) {
            if (abortSignal.aborted) return
            await sleep(wordDelayMs, abortSignal)
            if (abortSignal.aborted) return
            text += `${chunk} `
            yield { content: [{ type: 'text', text }] }
          }
          return
        }
        // First pass: pause on the unsettled call. The requires-action
        // status is what shouldContinue checks against the human tool
        // names to stop the run — without it the runtime would treat the
        // missing result as a plain unfinished stream.
        yield {
          content: [APPROVAL_CALL],
          status: { type: 'requires-action', reason: 'tool-calls' },
        }
        return
      }

      // Cumulative text: every yield carries the FULL text so far, as the
      // assistant-ui runtime expects (docs/REFERENCE.md).
      let text = ''
      for (const chunk of REPLIES[scenario].split(' ')) {
        if (abortSignal.aborted) return
        await sleep(wordDelayMs, abortSignal)
        if (abortSignal.aborted) return
        text += `${chunk} `
        yield { content: [{ type: 'text', text }] }
      }
    },
  }
}