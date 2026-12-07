import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { attachmentAdapter } from '../../services/chatAdapter'
import { ChatPanel } from './ChatPanel'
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

describe('ChatPanel', () => {
  it('shows the empty hint and composer before the first message', () => {
    render(<ChatPanel />)
    expect(screen.getByText('Ask Odin something…')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveAttribute(
      'placeholder',
      'Type your message...',
    )
    expect(screen.getByRole('button', { name: 'Add attachment' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
  })

  it('streams a reply when a message is sent', async () => {
    render(<ChatPanel />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'hello' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    // The empty hint gives way to the first streamed words…
    await waitFor(() => {
      expect(screen.getByText(/Hello!/)).toBeInTheDocument()
    })
    // …and the running state swaps Send for Stop.
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Stop generating' })).toBeInTheDocument()
    })
  })

  it('gives user and assistant messages distinct layouts', async () => {
    const { container } = render(<ChatPanel />)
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
    const { container } = render(<ChatPanel />)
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
    const { container } = render(<ChatPanel />)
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
      const { container } = render(<ChatPanel />)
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
    render(<ChatPanel />)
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

  it('focuses the composer when a run starts', async () => {
    render(<ChatPanel />)
    const input = screen.getByRole('textbox', { name: 'Message' })
    fireEvent.change(input, { target: { value: 'hello' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    // The library never refocuses the textarea after send, so the app does.
    await waitFor(() => {
      expect(input).toHaveFocus()
    })
  })

  it('adds an attachment picked with the paperclip', async () => {
    render(<ChatPanel />)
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
    const { container } = render(<ChatPanel />)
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
    const { container } = render(<ChatPanel />)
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
    const { container } = render(<ChatPanel />)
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
    render(<ChatPanel />)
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
    // …while the partial reply stays on screen.
    expect(screen.getByText(/Hello!/)).toBeInTheDocument()
  })
})