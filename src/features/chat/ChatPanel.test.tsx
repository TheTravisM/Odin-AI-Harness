import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { AssistantRuntimeProvider } from '@assistant-ui/react'
import { attachmentAdapter } from '../../services/chatAdapter'
import { useOdinRuntime } from '../threads/useOdinRuntime'
import { ChatPanel, TypingIndicator } from './ChatPanel'
import styles from './ChatPanel.module.css'

// jsdom has no layout engine: scrollHeight/clientHeight are always 0, so the
// auto-scroll controller treats the viewport as pinned to the bottom no
// matter what. Stubbing the metrics (plus scrollTo) makes the follow logic
// testable; the stub clamps scrollTo to the fake scroll range and records
// every call.
function stubViewportMetrics(
  viewport: HTMLElement,
  initial: { scrollHeight: number; clientHeight: number; scrollTop: number },
) {
  const metrics = { ...initial }
  const scrollCalls: Array<number | ScrollToOptions> = []
  Object.defineProperty(viewport, 'scrollHeight', {
    configurable: true,
    get: () => metrics.scrollHeight,
  })
  Object.defineProperty(viewport, 'clientHeight', {
    configurable: true,
    get: () => metrics.clientHeight,
  })
  Object.defineProperty(viewport, 'scrollTop', {
    configurable: true,
    get: () => metrics.scrollTop,
    set: (value: number) => {
      metrics.scrollTop = value
    },
  })
  viewport.scrollTo = function (options?: number | ScrollToOptions) {
    scrollCalls.push(options ?? 0)
    const top = typeof options === 'number' ? options : (options?.top ?? 0)
    metrics.scrollTop = Math.min(
      Math.max(top, 0),
      metrics.scrollHeight - metrics.clientHeight,
    )
  }
  return { metrics, scrollCalls }
}

// Step 19 message actions all hang off a settled run, and the action bar
// unmounts while one is in flight (hideWhenRunning), so the tests share a
// two-step settle: Stop proves a run started, its return proves it ended.
// Querying for the button's presence (not visibility) also sidesteps the
// opacity-based hover reveal, which jsdom never computes.
async function awaitRunToSettle() {
  await waitFor(
    () => {
      expect(
        screen.getByRole('button', { name: 'Stop generating' }),
      ).toBeInTheDocument()
    },
    { timeout: 3000 },
  )
  await waitFor(
    () => {
      expect(
        screen.getByRole('button', { name: 'Send message' }),
      ).toBeInTheDocument()
    },
    { timeout: 8000 },
  )
}

async function sendAndWaitForReply(text: string) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
    target: { value: text },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
  await awaitRunToSettle()
}

// Step 22 moved the runtime (and its provider) up to App so the sidebar
// thread list shares one store; the tests mirror that composition with a
// small harness instead of relying on ChatPanel to build its own runtime.
function renderChatPanel(props: { threadId?: string } = {}) {
  function Harness() {
    const runtime = useOdinRuntime(props.threadId)
    return (
      <AssistantRuntimeProvider runtime={runtime}>
        <ChatPanel />
      </AssistantRuntimeProvider>
    )
  }
  return render(<Harness />)
}

describe('ChatPanel', () => {
  it('shows the welcome empty state and composer before the first message', async () => {
    const { container } = renderChatPanel()
    // Step 21: the thread list resolves asynchronously, so the empty state
    // appears a tick after mount instead of in the very first paint.
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Welcome to Odin' }),
      ).toBeInTheDocument()
    })
    // Step 24: the welcome block carries the subtitle and the suggestion
    // chips on top of the composer.
    expect(
      screen.getByText('Ask anything. Explore without limits.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Write Code' }),
    ).toBeInTheDocument()
    // The demo chips stay collapsed by default: only the quiet disclosure
    // shows, so the primary chip row matches the reference exactly.
    const toggle = screen.getByRole('button', { name: 'Demo scenarios' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.queryByRole('button', { name: 'Slow reply' }),
    ).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveAttribute(
      'placeholder',
      'Type your message...',
    )
    expect(screen.getByRole('button', { name: 'Add attachment' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
    // Step 27: the ambient aurora renders as hidden decoration behind the
    // column — present, but invisible to the accessibility tree.
    const aurora = container.querySelector(`.${styles.aurora}`)
    expect(aurora).not.toBeNull()
    expect(aurora).toHaveAttribute('aria-hidden', 'true')
  })

  it('sends the Write Code chip through the code scenario', async () => {
    const { container } = renderChatPanel()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Write Code' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Write Code' }))
    // The chip's prompt lands as the user's message…
    await waitFor(() => {
      expect(screen.getByText(/Write a code example/)).toBeInTheDocument()
    })
    // …and its "code" keyword routes the reply through the syntax-highlighted
    // scenario, like the typed-keyword test does.
    await waitFor(
      () => {
        expect(container.querySelector('pre code')?.textContent).toContain('greet')
      },
      { timeout: 5000 },
    )
  })

  it('sends the slow-reply scenario chip', async () => {
    renderChatPanel()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Write Code' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Demo scenarios' }))
    fireEvent.click(screen.getByRole('button', { name: 'Slow reply' }))
    await waitFor(() => {
      expect(screen.getByText(/Show me the slow scenario/)).toBeInTheDocument()
    })
    // The slow scenario pauses before its first word, then streams the
    // canned pause explanation.
    await awaitRunToSettle()
    expect(
      screen.getByText(/paused before its first word/),
    ).toBeInTheDocument()
  })

  it('sends the error-demo scenario chip', async () => {
    renderChatPanel()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Write Code' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Demo scenarios' }))
    fireEvent.click(screen.getByRole('button', { name: 'Error demo' }))
    await waitFor(() => {
      expect(screen.getByText(/Show me the error scenario/)).toBeInTheDocument()
    })
    // The error scenario fails the run, which surfaces the error notice.
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('reveals all demo scenario chips through the disclosure', async () => {
    renderChatPanel()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Write Code' })).toBeInTheDocument()
    })
    const toggle = screen.getByRole('button', { name: 'Demo scenarios' })
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    for (const label of [
      'Slow reply',
      'Error demo',
      'Long reply',
      'Wait demo',
      'Tool trace',
      'Approval flow',
    ]) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
    }
    // Closing hides them again.
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.queryByRole('button', { name: 'Long reply' }),
    ).toBeNull()
  })

  it('sends the long-reply scenario chip', async () => {
    renderChatPanel()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Write Code' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Demo scenarios' }))
    fireEvent.click(screen.getByRole('button', { name: 'Long reply' }))
    // The prompt lands as the user's message and starts the long stream…
    await waitFor(() => {
      expect(screen.getByText(/Show me the long scenario/)).toBeInTheDocument()
    })
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Stop generating' }),
      ).toBeInTheDocument()
    })
    // …so cancel it: the chip only needs to prove its prompt routes.
    fireEvent.click(screen.getByRole('button', { name: 'Stop generating' }))
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Send message' }),
      ).toBeInTheDocument()
    })
  })

  it('sends the wait-demo scenario chip', async () => {
    renderChatPanel()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Write Code' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Demo scenarios' }))
    fireEvent.click(screen.getByRole('button', { name: 'Wait demo' }))
    // The prompt lands and the run starts. The 20s stall is the demo's
    // whole point, so cancel as soon as the typing indicator proves it.
    await waitFor(() => {
      expect(screen.getByText(/Show me the wait scenario/)).toBeInTheDocument()
    })
    expect(
      await screen.findByRole('status', { name: 'Odin is typing' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Stop generating' }))
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Send message' }),
      ).toBeInTheDocument()
    })
  })

  it('traces the tool call from running to done', async () => {
    const { container } = renderChatPanel()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Write Code' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Demo scenarios' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tool trace' }))
    await waitFor(() => {
      expect(screen.getByText(/Show me the tool scenario/)).toBeInTheDocument()
    })
    // The trace card mounts with the first yield — the call without a
    // result — and its badge reads Running while the pause is in flight.
    const trace = await waitFor<HTMLElement>(() => {
      const element = container.querySelector<HTMLElement>(`.${styles.trace}`)
      expect(element).not.toBeNull()
      return element!
    })
    await waitFor(() => {
      expect(within(trace).getByText('read_rune_stone')).toBeInTheDocument()
      expect(within(trace).getByText('Running')).toBeInTheDocument()
      expect(within(trace).getByText(/coming winter/)).toBeInTheDocument()
    })
    // Once the result lands the same card flips to Done and shows the
    // reading beside the streamed closing reply.
    await awaitRunToSettle()
    await waitFor(() => {
      expect(within(trace).getByText('Done')).toBeInTheDocument()
      expect(
        within(trace).getByText(/northern roads close early/),
      ).toBeInTheDocument()
    })
  })

  it('marks the trace card Stopped when the run is cancelled mid-call', async () => {
    const { container } = renderChatPanel()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Write Code' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Demo scenarios' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tool trace' }))
    await waitFor(() => {
      expect(screen.getByText(/Show me the tool scenario/)).toBeInTheDocument()
    })
    // Wait for the card to mount in its Running state, then cancel during
    // the tool pause — the run never delivers the result.
    const trace = await waitFor<HTMLElement>(() => {
      const element = container.querySelector<HTMLElement>(`.${styles.trace}`)
      expect(element).not.toBeNull()
      return element!
    })
    await waitFor(() => {
      expect(within(trace).getByText('Running')).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Stop generating' }))
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Send message' }),
      ).toBeInTheDocument()
    })
    // The cancelled call settles as incomplete, so the card reads Stopped
    // and never shows a Result section.
    await waitFor(() => {
      expect(within(trace).getByText('Stopped')).toBeInTheDocument()
      expect(within(trace).queryByText('Result')).toBeNull()
    })
  })

  // Step 26 helpers: the approval scenario pauses on the risky call, so
  // every test starts by driving the Disclosure → chip → awaiting trace.
  async function startApprovalRun(container: HTMLElement) {
    fireEvent.click(screen.getByRole('button', { name: 'Demo scenarios' }))
    fireEvent.click(screen.getByRole('button', { name: 'Approval flow' }))
    const trace = await waitFor<HTMLElement>(() => {
      const element = container.querySelector<HTMLElement>(`.${styles.trace}`)
      expect(element).not.toBeNull()
      return element!
    })
    await waitFor(() => {
      expect(
        within(trace).getByText('Awaiting approval'),
      ).toBeInTheDocument()
    })
    return trace
  }

  it('holds the approve scenario until a choice is made, then proceeds on Approve', async () => {
    const { container } = renderChatPanel()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Write Code' })).toBeInTheDocument()
    })
    const trace = await startApprovalRun(container)
    // Nothing proceeds until the choice: the run is paused (Send is back,
    // Stop is gone) and neither outcome has streamed.
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Send message' }),
      ).toBeInTheDocument()
    })
    expect(
      screen.queryByRole('button', { name: 'Stop generating' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/archive has been erased/)).not.toBeInTheDocument()
    expect(
      screen.queryByText(/archive stands untouched/),
    ).not.toBeInTheDocument()
    // Approving settles the call and resumes the run with the outcome.
    fireEvent.click(within(trace).getByRole('button', { name: 'Approve' }))
    await awaitRunToSettle()
    await waitFor(() => {
      expect(within(trace).getByText('Done')).toBeInTheDocument()
      expect(screen.getByText(/archive has been erased/)).toBeInTheDocument()
    })
    // The buttons are gone once the call is settled.
    expect(
      within(trace).queryByRole('button', { name: 'Approve' }),
    ).not.toBeInTheDocument()
  })

  it('cancels the risky action when the choice is Reject', async () => {
    const { container } = renderChatPanel()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Write Code' })).toBeInTheDocument()
    })
    const trace = await startApprovalRun(container)
    fireEvent.click(within(trace).getByRole('button', { name: 'Reject' }))
    await awaitRunToSettle()
    await waitFor(() => {
      expect(within(trace).getByText('Done')).toBeInTheDocument()
      expect(screen.getByText(/archive stands untouched/)).toBeInTheDocument()
    })
    expect(screen.queryByText(/archive has been erased/)).not.toBeInTheDocument()
  })

  it('replaces the welcome state once the first message lands', async () => {
    renderChatPanel()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Write Code' })).toBeInTheDocument()
    })
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'hello' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: 'Welcome to Odin' }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Write Code' }),
      ).not.toBeInTheDocument()
    })
  })

  it('streams a reply when a message is sent', async () => {
    renderChatPanel()
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'hello' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    // The welcome state gives way to the first streamed words…
    await waitFor(() => {
      expect(screen.getByText(/Hello!/)).toBeInTheDocument()
    })
    // …and the running state swaps Send for Stop.
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Stop generating' })).toBeInTheDocument()
    })
  })

  it('gives user and assistant messages distinct layouts', async () => {
    const { container } = renderChatPanel()
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'hello' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await waitFor(() => {
      expect(screen.getByText(/Hello!/)).toBeInTheDocument()
    })
    // Vitest stubs CSS modules with a hash proxy, so querying by the class
    // names finds the rendered rows.
    expect(container.querySelectorAll(`.${styles.messageRow}`)).toHaveLength(2)
    const userRow = container.querySelector(`.${styles.userRow}`)
    const assistantRow = container.querySelector(`.${styles.assistantRow}`)
    if (!userRow || !assistantRow) throw new Error('message rows not rendered')
    // The user's own words stay on the right-hand row with the user avatar…
    expect(userRow).toHaveTextContent('hello')
    expect(userRow).not.toHaveTextContent(/Hello!/)
    expect(userRow.querySelector(`.${styles.avatarUser}`)).not.toBeNull()
    // …while the streamed reply lands on the assistant row under the mark.
    expect(assistantRow).toHaveTextContent(/Hello!/)
    expect(assistantRow.querySelector(`.${styles.avatar}`)).not.toBeNull()
  })

  it('renders assistant markdown with safe links and a scrollable table', async () => {
    const { container } = renderChatPanel()
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'hello' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    // The default reply demos markdown: bold, a link, a list and a table.
    const link = await screen.findByRole(
      'link',
      { name: 'link' },
      { timeout: 5000 },
    )
    // Links open in a new tab without leaking referrer or window handle.
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    const assistantRow = container.querySelector(`.${styles.assistantRow}`)
    if (!assistantRow) throw new Error('assistant row not rendered')
    expect(assistantRow.querySelector('strong')?.textContent).toBe('Odin')
    // The stream is still mid-flight while these assertions run, so wait
    // for each piece to arrive rather than trusting one early milestone.
    await waitFor(
      () => {
        expect(assistantRow.querySelectorAll('li')).toHaveLength(2)
      },
      { timeout: 5000 },
    )
    // Wide tables live inside a wrapper that can scroll horizontally.
    const tableWrap = await waitFor(
      () => {
        const wrap = container.querySelector(`.${styles.tableScroll}`)
        if (!wrap) throw new Error('table wrapper not rendered yet')
        return wrap
      },
      { timeout: 5000 },
    )
    expect(tableWrap.querySelector('table')).not.toBeNull()
    expect(tableWrap.querySelectorAll('th')).toHaveLength(2)
  })

  it('renders fenced code blocks from the code scenario as pre > code', async () => {
    const { container } = renderChatPanel()
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'code' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    // The fence opens before its body streams in, so wait for the final
    // text inside pre > code rather than the element alone.
    await waitFor(
      () => {
        expect(container.querySelector('pre code')?.textContent).toContain(
          'greet',
        )
      },
      { timeout: 5000 },
    )
    // Step 18: the header carries the language label and the copy button.
    const header = await waitFor<HTMLElement>(() => {
      const el = container.querySelector<HTMLElement>(`.${styles.codeHeader}`)
      if (!el) throw new Error('code header not rendered yet')
      return el
    })
    expect(header.querySelector(`.${styles.codeLang}`)?.textContent).toBe('ts')
    expect(
      within(header).getByRole('button', { name: 'Copy code' }),
    ).toBeInTheDocument()
    // Step 18: the lazily loaded react-shiki highlighter replaces the plain
    // fallback once its async highlighter is ready — tokenized spans are the
    // proof that highlighting actually ran (the plain fallback has none).
    await waitFor(
      () => {
        expect(container.querySelector('pre code span')).not.toBeNull()
      },
      { timeout: 5000 },
    )
  })

  it('copies the fenced code with the copy button', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {})
    // jsdom has no async clipboard; the stub also exercises the primary
    // (non-fallback) path in CodeBlock.tsx.
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    try {
      const { container } = renderChatPanel()
      fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
        target: { value: 'code' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
      // Wait for the code to arrive before clicking so the copied snapshot
      // is deterministic.
      await waitFor(
        () => {
          expect(container.querySelector('pre code')?.textContent).toContain(
            'greet',
          )
        },
        { timeout: 5000 },
      )
      const copyButton = screen.getByRole('button', { name: 'Copy code' })
      fireEvent.click(copyButton)
      await waitFor(() => {
        expect(writeText).toHaveBeenCalledTimes(1)
      })
      expect(writeText.mock.calls[0]?.[0]).toContain('greet')
      // Transient feedback: the button's accessible name flips to "Copied"
      // while the timer holds it there.
      expect(
        await screen.findByRole('button', { name: 'Copied' }),
      ).toBeInTheDocument()
    } finally {
      Reflect.deleteProperty(navigator, 'clipboard')
    }
  })

  it('shows the typing indicator until the first token arrives', async () => {
    renderChatPanel()
    // The `slow` scenario pauses 1200ms before its first word, which gives
    // the indicator a wide, deterministic window.
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'slow' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    const typing = await screen.findByRole('status', { name: 'Odin is typing' })
    expect(typing).toBeInTheDocument()
    expect(screen.queryByText(/paused/)).not.toBeInTheDocument()
    await waitFor(
      () => {
        expect(screen.getByText(/paused before its first word/)).toBeInTheDocument()
      },
      { timeout: 3000 },
    )
    expect(
      screen.queryByRole('status', { name: 'Odin is typing' }),
    ).not.toBeInTheDocument()
  })

  // Step 29: the run live region speaks once per run — when a reply
  // finishes, stops, or fails — and stays silent otherwise. The typing
  // indicator (also a status role) covers the start, so these tests query
  // the region's text instead of its role while a run is in flight.
  it('keeps the run live region silent before any run', async () => {
    renderChatPanel()
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Welcome to Odin' }),
      ).toBeInTheDocument()
    })
    // With no run in flight the only status role in the tree is the live
    // region itself — an <output>, which carries the role implicitly:
    // mounted, polite, and saying nothing.
    const region = screen.getByRole('status')
    expect(region).toHaveAttribute('aria-live', 'polite')
    expect(region).toBeEmptyDOMElement()
  })

  it('announces a finished reply through the live region', async () => {
    renderChatPanel()
    await sendAndWaitForReply('hello')
    expect(
      await screen.findByText('Odin finished replying'),
    ).toBeInTheDocument()
  })

  it('announces a stopped reply through the live region', async () => {
    renderChatPanel()
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'wait' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await screen.findByRole('status', { name: 'Odin is typing' })
    fireEvent.click(screen.getByRole('button', { name: 'Stop generating' }))
    expect(
      await screen.findByText('Odin stopped replying'),
    ).toBeInTheDocument()
  })

  it('announces a failed reply through the live region', async () => {
    renderChatPanel()
    await sendAndWaitForReply('error')
    expect(
      await screen.findByText('Odin failed to reply'),
    ).toBeInTheDocument()
  })

  it('clears the announcement when a new run starts and speaks the next finish', async () => {
    renderChatPanel()
    await sendAndWaitForReply('hello')
    // findByText matches the live region itself — the <output> whose only
    // content is the announcement text.
    const announcer = await screen.findByText('Odin finished replying')
    // A second run re-arms the announcement: `wait` streams slowly enough
    // to observe the in-flight state. runStart must have emptied the
    // region, so this finish is a fresh live change to speak.
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'wait' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await screen.findByRole('status', { name: 'Odin is typing' })
    expect(announcer).toBeEmptyDOMElement()
    fireEvent.click(screen.getByRole('button', { name: 'Stop generating' }))
    expect(
      await screen.findByText('Odin stopped replying'),
    ).toBeInTheDocument()
    expect(announcer).toHaveTextContent('Odin stopped replying')
  })

  it('focuses the composer when a run starts', async () => {
    renderChatPanel()
    const input = screen.getByRole('textbox', { name: 'Message' })
    fireEvent.change(input, { target: { value: 'hello' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    // The library never refocuses the textarea after send, so the app does.
    await waitFor(() => {
      expect(input).toHaveFocus()
    })
  })

  it('adds an attachment picked with the paperclip', async () => {
    renderChatPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Add attachment' }))
    // The library appends a hidden file input to <body>; take the newest one.
    const inputs = document.querySelectorAll('input[type="file"]')
    const input = inputs[inputs.length - 1]
    expect(input).not.toBeNull()
    // The picker is filtered by the attachment adapter's accept string.
    expect(input).toHaveAttribute('accept', attachmentAdapter.accept)
    Object.defineProperty(input, 'files', {
      value: [new File(['hello'], 'note.txt', { type: 'text/plain' })],
    })
    fireEvent.change(input)
    await waitFor(() => {
      expect(screen.getByText('note.txt')).toBeInTheDocument()
    })
  })

  it('accepts a file dragged onto the composer', async () => {
    const { container } = renderChatPanel()
    // Vitest stubs CSS modules with a hash proxy, so the rendered class is
    // styles.composerRow; querying by it finds the AttachmentDropzone div.
    const dropzone = container.querySelector<HTMLElement>(`.${styles.composerRow}`)
    if (!dropzone) throw new Error('AttachmentDropzone not rendered')
    const dataTransfer = { types: ['Files'], files: [] as File[] }
    fireEvent.dragEnter(dropzone, { dataTransfer })
    expect(dropzone).toHaveAttribute('data-dragging')
    dataTransfer.files = [new File(['hello'], 'note.txt', { type: 'text/plain' })]
    fireEvent.drop(dropzone, { dataTransfer })
    await waitFor(() => {
      expect(screen.getByText('note.txt')).toBeInTheDocument()
    })
    fireEvent.dragLeave(dropzone)
    expect(dropzone).not.toHaveAttribute('data-dragging')
  })

  it('reveals a scroll-to-bottom button when the user scrolls up', async () => {
    const { container } = renderChatPanel()
    const viewport = container.querySelector<HTMLElement>(`.${styles.viewport}`)
    if (!viewport) throw new Error('viewport not rendered')
    const { metrics } = stubViewportMetrics(viewport, {
      scrollHeight: 2400,
      clientHeight: 400,
      scrollTop: 2000,
    })
    // Pinned to the bottom: the primitive disables itself (the CSS fades
    // the button out, so it never floats over the newest message).
    const button = screen.getByRole('button', { name: 'Scroll to bottom' })
    fireEvent.scroll(viewport)
    expect(button).toBeDisabled()
    // Scrolled up: it becomes clickable.
    metrics.scrollTop = 800
    fireEvent.scroll(viewport)
    await waitFor(() => {
      expect(button).toBeEnabled()
    })
    // Clicking jumps back to the bottom, where it disables itself again.
    fireEvent.click(button)
    await waitFor(() => {
      expect(button).toBeDisabled()
    })
    expect(metrics.scrollTop).toBe(2000)
  })

  it('does not fight the user scroll during a stream', async () => {
    const { container } = renderChatPanel()
    const viewport = container.querySelector<HTMLElement>(`.${styles.viewport}`)
    if (!viewport) throw new Error('viewport not rendered')
    // The `long` scenario streams ~120 words — long enough to keep tokens
    // arriving while the user is scrolled away.
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'long' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await waitFor(() => {
      expect(screen.getByText(/Imagine a fjord/)).toBeInTheDocument()
    })
    // Stub a 2400px-tall thread pinned to its bottom edge…
    const { metrics, scrollCalls } = stubViewportMetrics(viewport, {
      scrollHeight: 2400,
      clientHeight: 400,
      scrollTop: 2000,
    })
    fireEvent.scroll(viewport)
    // …then have the user scroll up while content grows around them. The
    // controller must drop follow mode instead of yanking back to the
    // bottom.
    metrics.scrollTop = 800
    metrics.scrollHeight = 3000
    fireEvent.scroll(viewport)
    const callsAfterScrollUp = scrollCalls.length
    // Let the remaining tokens stream in…
    await waitFor(() => {
      expect(screen.getByText(/ridge at a time/)).toBeInTheDocument()
    })
    // …and confirm the viewport stayed put: no scroll was issued and the
    // position was never overridden.
    expect(scrollCalls.length).toBe(callsAfterScrollUp)
    expect(metrics.scrollTop).toBe(800)
  })

  it('halts the stream when Stop is clicked mid-run', async () => {
    renderChatPanel()
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'hello' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await waitFor(() => {
      expect(screen.getByText(/Hello!/)).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Stop generating' }))
    // The run ends: Stop disappears and Send returns…
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
    })
    // …while the partial reply stays on screen…
    expect(screen.getByText(/Hello!/)).toBeInTheDocument()
    // …and is marked as partial (step 20), since the run was cancelled.
    expect(
      screen.getByText(/this reply is partial/),
    ).toBeInTheDocument()
    // Continue pre-fills the composer with a resume prompt so the partial
    // reply can be picked up in one click. Clicking it also proves the
    // thread composer scope resolves from inside a message: the note calls
    // aui.composer.setText() from the message-scoped aui client.
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue(
      'Please continue where you left off.',
    )
  })

  it('surfaces an error with retry for the error scenario', async () => {
    renderChatPanel()
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'error' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    // The thrown mock error settles the run as an error: ErrorPrimitive.Root
    // renders role="alert" carrying the message's error text…
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(
      /Mock error: the error scenario always fails\./,
    )
    // …and a retry button to re-run the turn.
    expect(
      within(alert).getByRole('button', { name: 'Retry' }),
    ).toBeEnabled()
  })

  it('re-runs the failed turn when the error notice is retried', async () => {
    const { container } = renderChatPanel()
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'error' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    const staleAlert = await screen.findByRole('alert')
    expect(staleAlert).toHaveTextContent(
      /Mock error: the error scenario always fails\./,
    )
    // Retry re-runs the turn as a sibling branch, so the failed attempt's
    // alert unmounts while the retry is in flight…
    fireEvent.click(within(staleAlert).getByRole('button', { name: 'Retry' }))
    await waitFor(() => {
      expect(staleAlert.isConnected).toBe(false)
    })
    // …and since the mock always fails, a fresh alert settles on the retry.
    const retriedAlert = await screen.findByRole('alert')
    expect(retriedAlert).not.toBe(staleAlert)
    expect(retriedAlert).toHaveTextContent(
      /Mock error: the error scenario always fails\./,
    )
    // Both attempts stay walkable: the picker reads 2/2 on the assistant row.
    const row = container.querySelector<HTMLElement>(`.${styles.assistantRow}`)
    if (!row) throw new Error('assistant row not rendered after retry')
    expect(
      row.querySelector(`.${styles.branchCount}`),
    ).toHaveTextContent('2/2')
  })

  it('shows a Still working notice after 5s without output', async () => {
    renderChatPanel()
    // The `wait` scenario stalls 6s before its first word — past the 5s
    // "Still working" threshold — so the notice is reachable by keyword.
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'please wait' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    // The typing indicator appears right away…
    expect(
      await screen.findByRole('status', { name: 'Odin is typing' }),
    ).toBeInTheDocument()
    // …and grows a "Still working" label once 5s pass with no text.
    await waitFor(
      () => {
        expect(screen.getByText('Still working')).toBeInTheDocument()
      },
      { timeout: 7000 },
    )
    // Stop is offered alongside it; clicking it cancels the slow run so the
    // stream does not outlive the test.
    const stop = screen.getByRole('button', { name: 'Stop generating' })
    expect(stop).toBeInTheDocument()
    fireEvent.click(stop)
    // Real-time test: the 5s threshold plus settle time needs a generous
    // ceiling above Vitest's 5s default.
  }, 15000)

  it('copies a finished reply with the message copy button', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {})
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    try {
      const { container } = renderChatPanel()
      await sendAndWaitForReply('hello')
      const assistantRow = container.querySelector<HTMLElement>(
        `.${styles.assistantRow}`,
      )
      if (!assistantRow) throw new Error('assistant row not rendered')
      const copyButton = within(assistantRow).getByRole('button', {
        name: 'Copy message',
      })
      fireEvent.click(copyButton)
      // The clipboard write fires on the press itself…
      await waitFor(() => {
        expect(writeText).toHaveBeenCalledTimes(1)
      })
      expect(writeText.mock.calls[0]?.[0]).toContain('Hello')
      // …while the data-copied feedback (which swaps the glyph for a check)
      // lands a microtask later and holds for copiedDuration.
      await waitFor(() => {
        expect(copyButton).toHaveAttribute('data-copied', 'true')
      })
      // The accessible name flips in lockstep — same store flag — and
      // reverts when copiedDuration expires.
      await waitFor(() => {
        expect(copyButton).toHaveAttribute('aria-label', 'Copied')
      })
      await waitFor(
        () => {
          expect(copyButton).toHaveAttribute('aria-label', 'Copy message')
        },
        { timeout: 4000 },
      )
    } finally {
      Reflect.deleteProperty(navigator, 'clipboard')
    }
  })

  it('edits a user message into a switchable version', async () => {
    const { container } = renderChatPanel()
    await sendAndWaitForReply('hello')
    const userRow = container.querySelector<HTMLElement>(`.${styles.userRow}`)
    if (!userRow) throw new Error('user row not rendered')
    fireEvent.click(
      within(userRow).getByRole('button', { name: 'Edit message' }),
    )
    // The inline form replaces the bubble, pre-filled with the original text.
    const editInput = await screen.findByRole('textbox', {
      name: 'Edit message',
    })
    await waitFor(() => {
      expect(editInput).toHaveValue('hello')
    })
    fireEvent.change(editInput, { target: { value: 'hello edited' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save edit' }))
    // Saving appends the edit as a sibling branch and auto-runs a reply.
    await awaitRunToSettle()
    // The edited version is now the active branch: the picker reads 2/2 and
    // only "previous" is available from the newest branch.
    const editedRow = container.querySelector<HTMLElement>(`.${styles.userRow}`)
    if (!editedRow) throw new Error('user row not rendered after edit')
    expect(editedRow.querySelector(`.${styles.userBubble}`)).toHaveTextContent(
      'hello edited',
    )
    expect(editedRow.querySelector(`.${styles.branchCount}`)).toHaveTextContent(
      '2/2',
    )
    expect(
      within(editedRow).getByRole('button', { name: 'Previous version' }),
    ).toBeEnabled()
    expect(
      within(editedRow).getByRole('button', { name: 'Next version' }),
    ).toBeDisabled()
    // Stepping back returns to the original message. The switch remounts the
    // row (messages are keyed by id), so every poll re-queries the DOM.
    fireEvent.click(
      within(editedRow).getByRole('button', { name: 'Previous version' }),
    )
    await waitFor(() => {
      const row = container.querySelector<HTMLElement>(`.${styles.userRow}`)
      if (!row) throw new Error('user row not rendered after switch')
      expect(row.querySelector(`.${styles.branchCount}`)).toHaveTextContent(
        '1/2',
      )
      expect(row.querySelector(`.${styles.userBubble}`)).not.toHaveTextContent(
        'edited',
      )
      expect(
        within(row).getByRole('button', { name: 'Previous version' }),
      ).toBeDisabled()
      expect(
        within(row).getByRole('button', { name: 'Next version' }),
      ).toBeEnabled()
    })
  }, 15000)

  it('retries an assistant reply into a switchable version', async () => {
    const { container } = renderChatPanel()
    await sendAndWaitForReply('hello')
    const assistantRow = container.querySelector<HTMLElement>(
      `.${styles.assistantRow}`,
    )
    if (!assistantRow) throw new Error('assistant row not rendered')
    fireEvent.click(within(assistantRow).getByRole('button', { name: 'Retry' }))
    // The retry re-runs the turn as a sibling branch; wait for it to settle.
    await awaitRunToSettle()
    // The retried reply is the active branch: the picker reads 2/2 and only
    // "previous" is available from the newest branch.
    const retriedRow = container.querySelector<HTMLElement>(
      `.${styles.assistantRow}`,
    )
    if (!retriedRow) throw new Error('assistant row not rendered after retry')
    expect(retriedRow.querySelector(`.${styles.branchCount}`)).toHaveTextContent(
      '2/2',
    )
    expect(
      within(retriedRow).getByRole('button', { name: 'Previous reply' }),
    ).toBeEnabled()
    expect(
      within(retriedRow).getByRole('button', { name: 'Next reply' }),
    ).toBeDisabled()
    // Stepping back shows the original reply…
    fireEvent.click(
      within(retriedRow).getByRole('button', { name: 'Previous reply' }),
    )
    await waitFor(() => {
      const row = container.querySelector<HTMLElement>(
        `.${styles.assistantRow}`,
      )
      if (!row) throw new Error('assistant row not rendered after switch')
      expect(row.querySelector(`.${styles.branchCount}`)).toHaveTextContent(
        '1/2',
      )
      expect(
        within(row).getByRole('button', { name: 'Previous reply' }),
      ).toBeDisabled()
      expect(
        within(row).getByRole('button', { name: 'Next reply' }),
      ).toBeEnabled()
    })
    // …and stepping forward returns to the retry.
    const originalRow = container.querySelector<HTMLElement>(
      `.${styles.assistantRow}`,
    )
    if (!originalRow) throw new Error('assistant row not rendered after switch')
    fireEvent.click(
      within(originalRow).getByRole('button', { name: 'Next reply' }),
    )
    await waitFor(() => {
      const row = container.querySelector<HTMLElement>(
        `.${styles.assistantRow}`,
      )
      if (!row) throw new Error('assistant row not rendered after forward switch')
      expect(row.querySelector(`.${styles.branchCount}`)).toHaveTextContent(
        '2/2',
      )
    })
  }, 15000)

  it('cancels an edit without creating a version', async () => {
    const { container } = renderChatPanel()
    await sendAndWaitForReply('hello')
    const userRow = container.querySelector<HTMLElement>(`.${styles.userRow}`)
    if (!userRow) throw new Error('user row not rendered')
    fireEvent.click(
      within(userRow).getByRole('button', { name: 'Edit message' }),
    )
    const editInput = await screen.findByRole('textbox', {
      name: 'Edit message',
    })
    fireEvent.change(editInput, { target: { value: 'something else' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel edit' }))
    // The form closes and the original bubble returns; no branch was created.
    await waitFor(() => {
      expect(
        screen.queryByRole('textbox', { name: 'Edit message' }),
      ).not.toBeInTheDocument()
    })
    const restoredRow = container.querySelector<HTMLElement>(
      `.${styles.userRow}`,
    )
    if (!restoredRow) throw new Error('user row not rendered after cancel')
    expect(restoredRow.querySelector(`.${styles.userBubble}`)).toHaveTextContent(
      'hello',
    )
    expect(restoredRow.querySelector(`.${styles.branchCount}`)).toBeNull()
  }, 10000)

  it('cancels an edit with the Escape key', async () => {
    const { container } = renderChatPanel()
    await sendAndWaitForReply('hello')
    const userRow = container.querySelector<HTMLElement>(`.${styles.userRow}`)
    if (!userRow) throw new Error('user row not rendered')
    fireEvent.click(
      within(userRow).getByRole('button', { name: 'Edit message' }),
    )
    const editInput = await screen.findByRole('textbox', {
      name: 'Edit message',
    })
    fireEvent.change(editInput, { target: { value: 'something else' } })
    // No app wiring needed: ComposerInput cancels on Escape by default and
    // the edit composer's canCancel is always true, so the library's
    // document-level Escape listener ends the edit from the textarea.
    fireEvent.keyDown(editInput, { key: 'Escape' })
    await waitFor(() => {
      expect(
        screen.queryByRole('textbox', { name: 'Edit message' }),
      ).not.toBeInTheDocument()
    })
    const restoredRow = container.querySelector<HTMLElement>(
      `.${styles.userRow}`,
    )
    if (!restoredRow) throw new Error('user row not rendered after Escape')
    expect(restoredRow.querySelector(`.${styles.userBubble}`)).toHaveTextContent(
      'hello',
    )
    expect(restoredRow.querySelector(`.${styles.branchCount}`)).toBeNull()
  }, 10000)

  it('hides the message actions while a reply is running', async () => {
    const { container } = renderChatPanel()
    // The `slow` scenario pauses 1200ms, a wide window to observe the
    // hidden-while-running state.
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'slow' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    // The run is live (Stop is up), so both action bars are unmounted.
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Stop generating' }),
      ).toBeInTheDocument()
    })
    expect(container.querySelectorAll(`.${styles.actionBar}`)).toHaveLength(0)
    // Once the stream settles the bars mount again — one per message.
    await waitFor(
      () => {
        expect(
          container.querySelectorAll(`.${styles.actionBar}`),
        ).toHaveLength(2)
      },
      { timeout: 8000 },
    )
  }, 10000)
})

describe('TypingIndicator', () => {
  // Fake timers make the 5s/15s thresholds instant; the real-time
  // integration test above covers the indicator mounting inside a live
  // thread, this one covers the escalation itself.
  it('escalates the still-working notice after 15s of silence', () => {
    vi.useFakeTimers()
    try {
      render(<TypingIndicator />)
      expect(screen.queryByText('Still working')).not.toBeInTheDocument()
      act(() => {
        vi.advanceTimersByTime(5000)
      })
      expect(screen.getByText('Still working')).toBeInTheDocument()
      act(() => {
        vi.advanceTimersByTime(10000)
      })
      expect(
        screen.getByText('Still working — taking longer than usual'),
      ).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })
})

// Step 21: conversations persist to localStorage under the `odin:` prefix.
// The persisted thread list is a plain JSON array of
// `{ remoteId, status, title? }` entries, and each thread's messages live
// under `odin:messages:<remoteId>`.
describe('thread persistence', () => {
  type StoredThread = { remoteId: string; status: string; title?: string }

  beforeEach(() => {
    // Earlier tests in this file now persist too; start each one clean.
    localStorage.clear()
  })

  // Adapter writes go through a mutation queue, so they land asynchronously
  // after the run settles — poll until the entry shows up.
  async function waitForStoredThread(): Promise<StoredThread> {
    let threads: StoredThread[] = []
    await waitFor(() => {
      threads = JSON.parse(
        localStorage.getItem('odin:threads') ?? '[]',
      ) as StoredThread[]
      expect(threads).toHaveLength(1)
      expect(threads[0].title).toBe('hello')
    })
    return threads[0]
  }

  it('saves threads and messages under the odin: prefix', async () => {
    const { unmount } = renderChatPanel()
    await sendAndWaitForReply('hello')
    unmount()
    const thread = await waitForStoredThread()
    // The title comes from createSimpleTitleAdapter (first user message).
    expect(thread.title).toBe('hello')
    // The message repository for the thread was written too.
    await waitFor(() => {
      expect(
        localStorage.getItem(`odin:messages:${thread.remoteId}`),
      ).not.toBeNull()
    })
  })

  it('restores a saved thread when reopened by id after a reload', async () => {
    const { unmount } = renderChatPanel()
    await sendAndWaitForReply('hello')
    unmount()
    const thread = await waitForStoredThread()
    // Simulate a page reload: the runtime is brand new, storage survives.
    // Passing the saved id makes the runtime reopen that thread instead of
    // starting a new one (App mirrors this id to the URL in step 22).
    const reopened = renderChatPanel({ threadId: thread.remoteId })
    await waitFor(
      () => {
        const userRow = reopened.container.querySelector<HTMLElement>(
          `.${styles.userRow}`,
        )
        if (!userRow) throw new Error('user row not rendered')
        expect(userRow).toHaveTextContent('hello')
        const assistantRow = reopened.container.querySelector<HTMLElement>(
          `.${styles.assistantRow}`,
        )
        if (!assistantRow) throw new Error('assistant row not rendered')
        expect(assistantRow).toHaveTextContent(/Hello!/)
      },
      { timeout: 8000 },
    )
    // Restored history replaced the welcome empty state.
    expect(
      screen.queryByRole('heading', { name: 'Welcome to Odin' }),
    ).not.toBeInTheDocument()
  })
})