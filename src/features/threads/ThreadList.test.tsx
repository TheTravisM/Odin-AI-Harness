import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  waitForElementToBeRemoved,
  within,
} from '@testing-library/react'
import { AssistantRuntimeProvider } from '@assistant-ui/react'
import { ChatPanel } from '../chat/ChatPanel'
import ThreadList from './ThreadList'
import { useOdinRuntime } from './useOdinRuntime'

// The thread list resolves asynchronously from localStorage, so every test
// waits for the first item (or the empty hint) instead of assuming mount.
function seedThreads(threads: Array<{ remoteId: string; title: string }>) {
  localStorage.setItem(
    'odin:threads',
    JSON.stringify(
      threads.map(({ remoteId, title }) => ({
        remoteId,
        status: 'regular',
        title,
      })),
    ),
  )
}

function renderThreadList(props: { onThreadSwitched?: () => void } = {}) {
  function Harness() {
    const runtime = useOdinRuntime(undefined)
    return (
      <AssistantRuntimeProvider runtime={runtime}>
        <ThreadList onThreadSwitched={props.onThreadSwitched} />
      </AssistantRuntimeProvider>
    )
  }
  return render(<Harness />)
}

// The create flow needs a composer, so it mirrors the App composition:
// one runtime shared by the chat panel and the list.
function renderListWithChat() {
  function Harness() {
    const runtime = useOdinRuntime()
    return (
      <AssistantRuntimeProvider runtime={runtime}>
        <ChatPanel />
        <ThreadList />
      </AssistantRuntimeProvider>
    )
  }
  return render(<Harness />)
}

async function sendAndWaitForReply(text: string) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
    target: { value: text },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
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

describe('ThreadList', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('shows the new-thread action and an empty hint before any conversation', async () => {
    renderThreadList()
    expect(
      await screen.findByRole('button', { name: 'New thread' }),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByText('No conversations yet.')).toBeInTheDocument()
    })
  })

  it('lists conversations with their titles', async () => {
    seedThreads([
      { remoteId: 't1', title: 'First chat' },
      { remoteId: 't2', title: 'Second chat' },
    ])
    renderThreadList()
    expect(await screen.findByRole('button', { name: 'First chat' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Second chat' })).toBeInTheDocument()
  })

  it('marks the open conversation as current when switched to', async () => {
    seedThreads([
      { remoteId: 't1', title: 'First chat' },
      { remoteId: 't2', title: 'Second chat' },
    ])
    renderThreadList()
    const first = await screen.findByRole('button', { name: 'First chat' })
    fireEvent.click(first)
    // The library marks the active row with data-active/aria-current once
    // the runtime switches to it.
    const row = await waitFor(() => {
      const active = first.closest('[data-active="true"]')
      if (!active) throw new Error('row not active')
      return active
    })
    expect(row).toHaveAttribute('aria-current', 'true')
    const second = screen.getByRole('button', { name: 'Second chat' })
    expect(second.closest('[data-active="true"]')).toBeNull()
  })

  it('walks between conversations with the arrow keys', async () => {
    seedThreads([
      { remoteId: 't1', title: 'First chat' },
      { remoteId: 't2', title: 'Second chat' },
    ])
    renderThreadList()
    const first = await screen.findByRole('button', { name: 'First chat' })
    const second = screen.getByRole('button', { name: 'Second chat' })
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(second)
    fireEvent.keyDown(second, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(first)
  })

  it('keeps the conversation when the delete confirmation is cancelled', async () => {
    seedThreads([
      { remoteId: 't1', title: 'First chat' },
      { remoteId: 't2', title: 'Second chat' },
    ])
    renderThreadList()
    await screen.findByRole('button', { name: 'First chat' })
    fireEvent.click(
      screen.getByRole('button', { name: 'Delete conversation: First chat' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'Delete conversation?',
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitForElementToBeRemoved(
      () => screen.queryByRole('dialog', { name: 'Delete conversation?' }),
      { timeout: 2000 },
    )
    expect(screen.getByRole('button', { name: 'First chat' })).toBeInTheDocument()
  })

  it('deletes the conversation behind the confirmation', async () => {
    seedThreads([
      { remoteId: 't1', title: 'First chat' },
      { remoteId: 't2', title: 'Second chat' },
    ])
    renderThreadList()
    await screen.findByRole('button', { name: 'First chat' })
    fireEvent.click(
      screen.getByRole('button', { name: 'Delete conversation: First chat' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'Delete conversation?',
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: 'First chat' }),
      ).not.toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: 'Second chat' })).toBeInTheDocument()
  })

  it('moves focus to the new-thread button after deleting the open conversation', async () => {
    seedThreads([
      { remoteId: 't1', title: 'First chat' },
      { remoteId: 't2', title: 'Second chat' },
    ])
    renderThreadList()
    const first = await screen.findByRole('button', { name: 'First chat' })
    fireEvent.click(first)
    await waitFor(() => {
      expect(first.closest('[data-active="true"]')).not.toBeNull()
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Delete conversation: First chat' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'Delete conversation?',
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await waitForElementToBeRemoved(
      () => screen.queryByRole('dialog', { name: 'Delete conversation?' }),
      { timeout: 2000 },
    )
    expect(
      screen.queryByRole('button', { name: 'First chat' }),
    ).not.toBeInTheDocument()
    // The deleted row also owned the dialog's focus target, so without the
    // redirect focus would drop to <body>. The "New thread" button stays
    // mounted and receives it instead.
    await waitFor(() => {
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: 'New thread' }),
      )
    })
  })

  it('reports thread switches to the caller', async () => {
    seedThreads([{ remoteId: 't1', title: 'First chat' }])
    const onThreadSwitched = vi.fn<() => void>()
    renderThreadList({ onThreadSwitched })
    const first = await screen.findByRole('button', { name: 'First chat' })
    fireEvent.click(first)
    expect(onThreadSwitched).toHaveBeenCalledTimes(1)
  })

  it('lists conversations as they are created and starts a new one on demand', async () => {
    renderListWithChat()
    await sendAndWaitForReply('first chat')
    // The titled conversation lands in the list and stays current.
    const firstItem = await screen.findByRole('button', { name: 'first chat' })
    expect(firstItem.closest('[data-active="true"]')).not.toBeNull()
    // New thread: the composer resets for a fresh conversation…
    fireEvent.click(screen.getByRole('button', { name: 'New thread' }))
    await waitFor(() => {
      expect(screen.getByText('Ask Odin something…')).toBeInTheDocument()
    })
    await sendAndWaitForReply('second chat')
    // …and the second conversation joins the list beside the first.
    await screen.findByRole('button', { name: 'second chat' })
    expect(screen.getByRole('button', { name: 'first chat' })).toBeInTheDocument()
  })

  it('does not list a fresh draft until its first message lands', async () => {
    renderListWithChat()
    await sendAndWaitForReply('first chat')
    await screen.findByRole('button', { name: 'first chat' })
    // A new draft replaces the conversation in view, but drafts stay out of
    // the thread list until their first message: no phantom row appears
    // beside the titled conversation.
    fireEvent.click(screen.getByRole('button', { name: 'New thread' }))
    await waitFor(() => {
      expect(screen.getByText('Ask Odin something…')).toBeInTheDocument()
    })
    expect(screen.queryByRole('button', { name: 'New conversation' })).toBeNull()
    expect(screen.getByRole('button', { name: 'first chat' })).toBeInTheDocument()
  })
})