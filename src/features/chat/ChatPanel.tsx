import {
  AuiIf,
  AssistantRuntimeProvider,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useLocalRuntime,
} from '@assistant-ui/react'
import { SendHorizontal, Square } from 'lucide-react'
import { chatAdapter } from '../../services/chatAdapter'
import styles from './ChatPanel.module.css'

// Plain thread (step 13): messages render as raw text until step 17 adds
// markdown, and the composer gets its real design in step 14.
function PlainMessage() {
  return (
    <MessagePrimitive.Root className={styles.message}>
      <MessagePrimitive.Parts />
    </MessagePrimitive.Root>
  )
}

export function ChatPanel() {
  const runtime = useLocalRuntime(chatAdapter)

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <div className={styles.panel}>
        <ThreadPrimitive.Root className={styles.thread}>
          <ThreadPrimitive.Viewport className={styles.viewport}>
            <AuiIf condition={(s) => s.thread.isEmpty}>
              <p className={styles.emptyHint}>Ask Odin something…</p>
            </AuiIf>
            <ThreadPrimitive.Messages components={{ Message: PlainMessage }} />
          </ThreadPrimitive.Viewport>
          <ComposerPrimitive.Root className={styles.composer}>
            <ComposerPrimitive.Input
              className={styles.input}
              aria-label="Message"
              placeholder="Send a message…"
            />
            <AuiIf condition={(s) => !s.thread.isRunning}>
              <ComposerPrimitive.Send
                className={styles.send}
                aria-label="Send message"
                title="Send message"
              >
                <SendHorizontal aria-hidden="true" size={16} />
              </ComposerPrimitive.Send>
            </AuiIf>
            <AuiIf condition={(s) => s.thread.isRunning}>
              <ComposerPrimitive.Cancel
                className={styles.stop}
                aria-label="Stop generating"
                title="Stop generating"
              >
                <Square aria-hidden="true" size={14} />
              </ComposerPrimitive.Cancel>
            </AuiIf>
          </ComposerPrimitive.Root>
        </ThreadPrimitive.Root>
      </div>
    </AssistantRuntimeProvider>
  )
}