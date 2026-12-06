import type {
  ChatModelAdapter,
  ChatModelRunOptions,
  ThreadMessage,
} from '@assistant-ui/react'

// Mock chat adapter (step 12): streams canned markdown word by word so the
// chat core can be built before the real API exists (step 32 swaps it out).

export type ScenarioId = 'default' | 'slow' | 'error' | 'code' | 'long'

/** Delays in milliseconds; tests pass small values so they run fast. */
export interface MockTimings {
  wordDelayMs: number
  /** Pause before the first word of the `slow` scenario. */
  slowDelayMs: number
}

export const MOCK_TIMINGS: MockTimings = { wordDelayMs: 30, slowDelayMs: 1200 }

const SCENARIOS: readonly ScenarioId[] = ['slow', 'error', 'code', 'long']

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

// The error scenario throws instead of streaming, so it needs no reply.
const REPLIES: Record<Exclude<ScenarioId, 'error'>, string> = {
  default:
    "Hello! I'm **Odin**, running in mock mode.\n\n" +
    'I stream this reply word by word. Send `slow`, `error`, `code`, or `long` ' +
    'to see the other scenarios.\n\n' +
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
  const { wordDelayMs, slowDelayMs } = { ...MOCK_TIMINGS, ...timings }

  return {
    async *run({ messages, abortSignal }: ChatModelRunOptions) {
      const scenario = detectScenario(lastUserText(messages))

      if (scenario === 'slow') {
        await sleep(slowDelayMs, abortSignal)
      }
      if (abortSignal.aborted) return

      if (scenario === 'error') {
        await sleep(wordDelayMs, abortSignal)
        throw new Error('Mock error: the error scenario always fails.')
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