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