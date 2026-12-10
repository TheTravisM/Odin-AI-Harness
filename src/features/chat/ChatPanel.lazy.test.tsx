import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AssistantRuntimeProvider } from '@assistant-ui/react'
import { useOdinRuntime } from '../threads/useOdinRuntime'
import { ChatPanel } from './ChatPanel'
import styles from './ChatPanel.module.css'

// Step 31: the markdown renderer is a lazy chunk. Stretching its module
// load lets this test observe the suspended window — the bubble's chrome
// mounted while the chunk arrives — which is otherwise microseconds wide.
// The factory runs once per module registry, so the delay is paid on the
// first (and only) import in this file.
vi.mock('./Markdown', async () => {
  const actual =
    await vi.importActual<typeof import('./Markdown')>('./Markdown')
  await new Promise((resolve) => setTimeout(resolve, 400))
  return actual
})

describe('ChatPanel lazy markdown chunk', () => {
  it('keeps the bubble chrome mounted while the chunk loads, then renders the reply', async () => {
    function Harness() {
      const runtime = useOdinRuntime()
      return (
        <AssistantRuntimeProvider runtime={runtime}>
          <ChatPanel />
        </AssistantRuntimeProvider>
      )
    }
    const { container } = render(<Harness />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'hello' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))

    // The assistant row exists from the moment the run adds the message —
    // avatar, bubble, typing indicator — long before any text part.
    await waitFor(() => {
      expect(
        container.querySelector(`.${styles.assistantRow}`),
      ).not.toBeNull()
    })
    // The first token suspends the lazy renderer: no reply text yet, but
    // the row (and its chrome) stayed mounted — no crash, no blank page.
    const row = container.querySelector(`.${styles.assistantRow}`)
    if (!row) throw new Error('assistant row not rendered')
    expect(row).not.toHaveTextContent(/Hello!/)

    // Once the chunk resolves, the streamed text lands in the same row.
    await waitFor(
      () => {
        expect(
          container.querySelector(`.${styles.assistantRow}`),
        ).toHaveTextContent(/Hello!/)
      },
      { timeout: 5000 },
    )
  })
})