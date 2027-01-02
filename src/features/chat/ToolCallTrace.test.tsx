import { fireEvent, render, screen } from '@testing-library/react'
import type { ToolCallMessagePartProps } from '@assistant-ui/react'
import { describe, expect, it, vi } from 'vitest'
import styles from './ChatPanel.module.css'
import { ToolCallTrace } from './ToolCallTrace'

// Direct-render tests for the card's badge state machine: the runtime
// delivers each status in turn and the card must narrate it honestly —
// including the states the mock scenarios never produce (requires-action
// arrives in step 26, incomplete/cancelled is reachable by stopping a run
// mid-call).
function partProps(
  status: ToolCallMessagePartProps['status'],
  result?: ToolCallMessagePartProps['result'],
): ToolCallMessagePartProps {
  return {
    type: 'tool-call',
    toolCallId: 'call_test',
    toolName: 'read_rune_stone',
    args: { question: 'What does the coming winter hold?' },
    argsText: '{"question":"What does the coming winter hold?"}',
    status,
    result,
    addResult: vi.fn<(result: unknown) => void>(),
    resume: vi.fn<(payload: unknown) => void>(),
    respondToApproval: vi.fn<() => Promise<void>>(),
  }
}

function renderTrace(status: ToolCallMessagePartProps['status'], result?: ToolCallMessagePartProps['result']) {
  return render(<ToolCallTrace {...partProps(status, result)} />)
}

describe('ToolCallTrace', () => {
  it('shows the call running with its input while no result has landed', () => {
    renderTrace({ type: 'running' })
    expect(screen.getByText('read_rune_stone')).toBeInTheDocument()
    expect(screen.getByText('Running')).toBeInTheDocument()
    expect(screen.getByText('Input')).toBeInTheDocument()
    expect(screen.getByText(/coming winter/)).toBeInTheDocument()
    expect(screen.queryByText('Result')).toBeNull()
    expect(document.querySelector(`.${styles.tracePulse}`)).not.toBeNull()
  })

  it('flips to Done and shows the result once it lands', () => {
    renderTrace(
      { type: 'complete' },
      {
        reading: 'The northern roads close early this year.',
        confidence: 'high',
      },
    )
    expect(screen.getByText('Done')).toBeInTheDocument()
    expect(screen.getByText('Result')).toBeInTheDocument()
    expect(
      screen.getByText(/northern roads close early this year/),
    ).toBeInTheDocument()
    // The pulse belongs to Running only — a settled call must not pulse.
    expect(document.querySelector(`.${styles.tracePulse}`)).toBeNull()
  })

  it('labels a paused call Awaiting approval instead of Stopped', () => {
    renderTrace({ type: 'requires-action', reason: 'tool-calls' })
    expect(screen.getByText('Awaiting approval')).toBeInTheDocument()
    expect(screen.queryByText('Stopped')).toBeNull()
    expect(screen.queryByText('Running')).toBeNull()
    expect(screen.queryByText('Done')).toBeNull()
  })

  it('marks an incomplete call Stopped without the pulse', () => {
    renderTrace({ type: 'incomplete', reason: 'cancelled' })
    expect(screen.getByText('Stopped')).toBeInTheDocument()
    expect(document.querySelector(`.${styles.tracePulse}`)).toBeNull()
  })

  // Step 26: the awaiting state is the only one that carries the choice —
  // the buttons settle the call through addResult(), and the runtime
  // resumes the paused run from that mutation.
  it('offers the Approve and Reject buttons while awaiting approval', () => {
    renderTrace({ type: 'requires-action', reason: 'tool-calls' })
    expect(
      screen.getByRole('button', { name: 'Approve' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Reject' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/pending your choice/i),
    ).toBeInTheDocument()
  })

  it('keeps the approval buttons out of every other state', () => {
    const running = renderTrace({ type: 'running' })
    expect(
      screen.queryByRole('button', { name: 'Approve' }),
    ).toBeNull()
    running.unmount()
    const done = renderTrace({ type: 'complete' }, { approved: true })
    expect(
      screen.queryByRole('button', { name: 'Reject' }),
    ).toBeNull()
    done.unmount()
    const stopped = renderTrace({ type: 'incomplete', reason: 'cancelled' })
    expect(
      screen.queryByRole('button', { name: 'Approve' }),
    ).toBeNull()
    stopped.unmount()
  })

  it('settles the call with the decision when Approve or Reject is clicked', () => {
    const approveProps = partProps({ type: 'requires-action', reason: 'tool-calls' })
    render(<ToolCallTrace {...approveProps} />)
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
    expect(approveProps.addResult).toHaveBeenCalledWith({ approved: true })
    expect(approveProps.addResult).toHaveBeenCalledTimes(1)
    // The pair locks after the first click: the runtime needs one render to
    // flip the status, so a second click must not settle the call twice.
    expect(screen.getByRole('button', { name: 'Reject' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }))
    expect(approveProps.addResult).toHaveBeenCalledTimes(1)
  })

  it('settles the call with the rejection when Reject is clicked', () => {
    const props = partProps({ type: 'requires-action', reason: 'tool-calls' })
    render(<ToolCallTrace {...props} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }))
    expect(props.addResult).toHaveBeenCalledWith({ approved: false })
  })

  // The Escape shortcut is the keyboard-only path to Reject — the buttons
  // stay reachable by Tab, but Escape settles the call without leaving
  // the keyboard.
  it('treats Escape as Reject while the call awaits approval', () => {
    const props = partProps({ type: 'requires-action', reason: 'tool-calls' })
    render(<ToolCallTrace {...props} />)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(props.addResult).toHaveBeenCalledWith({ approved: false })
  })

  it('ignores Escape pressed while typing in a field', () => {
    const props = partProps({ type: 'requires-action', reason: 'tool-calls' })
    render(
      <>
        <ToolCallTrace {...props} />
        <textarea aria-label="Composer" />
      </>,
    )
    fireEvent.keyDown(screen.getByLabelText('Composer'), { key: 'Escape' })
    expect(props.addResult).not.toHaveBeenCalled()
  })

  it('ignores Escape while a dialog is open', () => {
    const props = partProps({ type: 'requires-action', reason: 'tool-calls' })
    render(
      <>
        <ToolCallTrace {...props} />
        <dialog open>Settings</dialog>
      </>,
    )
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(props.addResult).not.toHaveBeenCalled()
  })

  it('ignores Escape in every state but awaiting approval', () => {
    const running = partProps({ type: 'running' })
    render(<ToolCallTrace {...running} />)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(running.addResult).not.toHaveBeenCalled()
  })

  it('collapses and expands from the summary row', () => {
    renderTrace({ type: 'complete' })
    const details = document.querySelector('details')
    expect(details?.open).toBe(true)
    fireEvent.click(screen.getByText('read_rune_stone'))
    expect(details?.open).toBe(false)
    fireEvent.click(screen.getByText('read_rune_stone'))
    expect(details?.open).toBe(true)
  })
})