import { useState } from 'react'
import type { ToolCallMessagePartProps } from '@assistant-ui/react'
import { Check, ChevronDown, Hourglass, Square, Stone } from 'lucide-react'
import styles from './ChatPanel.module.css'

// Tool-call trace card (step 25). MessagePrimitive.Parts routes every
// tool-call part here through the `tools.Override` slot. The status is the
// runtime-derived truth: while the call has no result the part inherits the
// message's running status, and once the result lands the part flips to
// complete — so the same card narrates the call from start to finish.
// Native details/summary keeps the collapse accessible without extra state
// plumbing (the step doc suggests exactly this); `open` is mirrored into
// state so the card starts open and the toggle stays controlled.
//
// The badge narrates all four runtime-derived statuses: complete → Done,
// running → Running (pulsing), requires-action → Awaiting approval (step
// 26 wires the approve/reject controls to this state), and any incomplete
// status — cancelled, errored — → Stopped. Only Running pulses.
export function ToolCallTrace({
  toolName,
  argsText,
  result,
  status,
}: ToolCallMessagePartProps) {
  const [open, setOpen] = useState(true)
  const state = traceState(status)
  return (
    <details
      className={styles.trace}
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className={styles.traceSummary}>
        <Stone aria-hidden="true" size={15} className={styles.traceIcon} />
        <span className={styles.traceName}>{toolName}</span>
        <span className={`${styles.traceState} ${STATE_CLASS[state]}`}>
          {state === 'done' && <Check aria-hidden="true" size={12} />}
          {state === 'running' && (
            <span aria-hidden="true" className={styles.tracePulse} />
          )}
          {state === 'awaiting' && <Hourglass aria-hidden="true" size={12} />}
          {state === 'stopped' && <Square aria-hidden="true" size={11} />}
          {STATE_LABEL[state]}
        </span>
        <ChevronDown aria-hidden="true" size={14} className={styles.traceChevron} />
      </summary>
      <div className={styles.traceBody}>
        <p className={styles.traceField}>Input</p>
        <pre className={styles.tracePayload}>{prettyJson(argsText)}</pre>
        {result !== undefined && (
          <>
            <p className={styles.traceField}>Result</p>
            <pre className={styles.tracePayload}>{formatResult(result)}</pre>
          </>
        )}
      </div>
    </details>
  )
}

type TraceState = 'done' | 'running' | 'awaiting' | 'stopped'

// Maps the runtime-derived status onto the card's visual states. Anything
// incomplete that is not requires-action (cancelled, length, error, ...)
// reads as Stopped — the call never delivered a result.
function traceState(status: ToolCallMessagePartProps['status']): TraceState {
  if (status.type === 'complete') return 'done'
  if (status.type === 'running') return 'running'
  if (status.type === 'requires-action') return 'awaiting'
  return 'stopped'
}

const STATE_LABEL: Record<TraceState, string> = {
  done: 'Done',
  running: 'Running',
  awaiting: 'Awaiting approval',
  stopped: 'Stopped',
}

const STATE_CLASS: Record<TraceState, string> = {
  done: styles.traceStateDone,
  running: styles.traceStateRunning,
  awaiting: styles.traceStateAwaiting,
  stopped: styles.traceStateStopped,
}

// argsText is the raw JSON the model streamed; pretty-print it when it
// parses and fall back to the raw text while it is still streaming or
// malformed.
function prettyJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

function formatResult(result: unknown): string {
  if (typeof result === 'string') return result
  return JSON.stringify(result, null, 2)
}