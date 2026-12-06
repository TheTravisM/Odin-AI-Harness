import { useEffect, useRef, type RefObject } from 'react'
import {
  AuiIf,
  AssistantRuntimeProvider,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useLocalRuntime,
} from '@assistant-ui/react'
import { Paperclip, Send, Square } from 'lucide-react'
import { attachmentAdapter, chatAdapter } from '../../services/chatAdapter'
import styles from './ChatPanel.module.css'

function AttachmentChip({ name }: { name: string }) {
  return <span className={styles.attachmentChip}>{name}</span>
}

// Plain message (step 13): raw text until step 17 adds markdown; attachments
// render as name chips so the paperclip's output stays visible.
function PlainMessage() {
  return (
    <MessagePrimitive.Root className={styles.message}>
      <MessagePrimitive.Attachments>
        {({ attachment }) => <AttachmentChip name={attachment.name} />}
      </MessagePrimitive.Attachments>
      <MessagePrimitive.Parts />
    </MessagePrimitive.Root>
  )
}

// Renders null. AuiIf mounts it for the duration of a run; focusing on mount
// keeps the composer ready for mouse users who clicked Send.
function FocusComposerOnRun({ inputRef }: { inputRef: RefObject<HTMLTextAreaElement | null> }) {
  useEffect(() => {
    inputRef.current?.focus()
  }, [inputRef])
  return null
}

export function ChatPanel() {
  const runtime = useLocalRuntime(chatAdapter, {
    adapters: { attachments: attachmentAdapter },
  })
  const inputRef = useRef<HTMLTextAreaElement>(null)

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
          <AuiIf condition={(s) => s.thread.isRunning}>
            <FocusComposerOnRun inputRef={inputRef} />
          </AuiIf>
          <ComposerPrimitive.Root className={styles.composer}>
            <ComposerPrimitive.Attachments>
              {({ attachment }) => <AttachmentChip name={attachment.name} />}
            </ComposerPrimitive.Attachments>
            {/* DESIGN.md: fully rounded pill, 1.5px teal border, paperclip
                left, input middle, round teal send button right. Enter sends
                and Shift+Enter adds a newline (the library's default).
                AttachmentDropzone highlights the pill and accepts files
                dropped onto it while dragging. */}
            <ComposerPrimitive.AttachmentDropzone className={styles.composerRow}>
              <ComposerPrimitive.AddAttachment
                className={styles.attach}
                aria-label="Add attachment"
                title="Add attachment"
              >
                <Paperclip aria-hidden="true" size={18} />
              </ComposerPrimitive.AddAttachment>
              <ComposerPrimitive.Input
                ref={inputRef}
                className={styles.input}
                aria-label="Message"
                placeholder="Type your message..."
              />
              <AuiIf condition={(s) => !s.thread.isRunning}>
                <ComposerPrimitive.Send
                  className={styles.send}
                  aria-label="Send message"
                  title="Send message"
                >
                  <Send aria-hidden="true" size={16} />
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
            </ComposerPrimitive.AttachmentDropzone>
          </ComposerPrimitive.Root>
        </ThreadPrimitive.Root>
      </div>
    </AssistantRuntimeProvider>
  )
}