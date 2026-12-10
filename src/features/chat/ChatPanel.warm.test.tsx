import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AssistantRuntimeProvider } from '@assistant-ui/react'
import { useOdinRuntime } from '../threads/useOdinRuntime'
import { ChatPanel } from './ChatPanel'

// Step 31 follow-up: focusing the composer must start the markdown chunk
// download before the first message is sent. The counting factory runs once
// per module registry, and this file never sends — so the only import it
// can observe is the warm-up's. (Separate file because ChatPanel.lazy.test
// .tsx sends first, and a cached module never re-runs the factory.)
const markdownImports = vi.hoisted(() => ({ count: 0 }))

vi.mock('./Markdown', async () => {
  const actual =
    await vi.importActual<typeof import('./Markdown')>('./Markdown')
  markdownImports.count += 1
  return actual
})

describe('ChatPanel markdown warm-up', () => {
  it('starts the chunk download on the first composer focus, before any message is sent', async () => {
    function Harness() {
      const runtime = useOdinRuntime()
      return (
        <AssistantRuntimeProvider runtime={runtime}>
          <ChatPanel />
        </AssistantRuntimeProvider>
      )
    }
    render(<Harness />)
    expect(markdownImports.count).toBe(0)

    fireEvent.focus(screen.getByRole('textbox', { name: 'Message' }))
    await waitFor(() => {
      expect(markdownImports.count).toBe(1)
    })
  })
})