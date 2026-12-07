import {
  useEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type RefObject,
} from 'react'
import {
  AuiIf,
  AssistantRuntimeProvider,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useLocalRuntime,
} from '@assistant-ui/react'
import { MarkdownTextPrimitive } from '@assistant-ui/react-markdown'
import remarkGfm from 'remark-gfm'
import { ArrowDown, UserRound, Paperclip, Send, Square } from 'lucide-react'
import { Logo } from '../../components/brand/Logo'
import { attachmentAdapter, chatAdapter } from '../../services/chatAdapter'
import { CodeBlockHeader, CodeBlockHighlighter } from './CodeBlock'
import styles from './ChatPanel.module.css'

function AttachmentChip({ name }: { name: string }) {
  return <span className={styles.attachmentChip}>{name}</span>
}

// Markdown (step 17): assistant replies render as GitHub-flavored markdown.
// Raw HTML stays unparsed on purpose — react-markdown escapes it, which is
// what the step doc asks for. URLs go through react-markdown's default
// sanitizer, and links additionally open in a new tab with noopener.
function MarkdownLink({ children, ...rest }: ComponentPropsWithoutRef<'a'>) {
  return (
    <a {...rest} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}

// Wide tables scroll inside their own box instead of stretching the bubble.
function MarkdownTable({
  children,
  ...rest
}: ComponentPropsWithoutRef<'table'>) {
  return (
    <div className={styles.tableScroll}>
      <table {...rest}>{children}</table>
    </div>
  )
}

// Module-level identities keep the markdown renderer's memo comparisons happy.
// Code blocks (step 18): the header slot adds the language label and copy
// button; the highlighter slot lazy-loads react-shiki (own chunk).
const remarkPlugins = [remarkGfm]
const markdownComponents = {
  a: MarkdownLink,
  table: MarkdownTable,
  SyntaxHighlighter: CodeBlockHighlighter,
  CodeHeader: CodeBlockHeader,
}

function Markdown() {
  return (
    <MarkdownTextPrimitive
      className={styles.markdown}
      remarkPlugins={remarkPlugins}
      components={markdownComponents}
    />
  )
}

const assistantTextComponents = { Text: Markdown }

// Message bodies (step 15): user text stays plain — only assistant replies
// are markdown; attachments render as name chips so the paperclip's output
// stays visible.

function UserMessage() {
  return (
    <MessagePrimitive.Root className={`${styles.messageRow} ${styles.userRow}`}>
      <div className={`${styles.bubble} ${styles.userBubble}`}>
        <span className={styles.speakerLabel}>You</span>
        <MessagePrimitive.Attachments>
          {({ attachment }) => <AttachmentChip name={attachment.name} />}
        </MessagePrimitive.Attachments>
        <MessagePrimitive.Parts />
      </div>
      <span className={`${styles.avatar} ${styles.avatarUser}`}>
        <UserRound aria-hidden="true" size={18} />
      </span>
    </MessagePrimitive.Root>
  )
}

function AssistantMessage() {
  return (
    <MessagePrimitive.Root className={`${styles.messageRow} ${styles.assistantRow}`}>
      <span className={styles.avatar}>
        <Logo size="sm" />
      </span>
      <div className={`${styles.bubble} ${styles.assistantBubble}`}>
        <span className={styles.speakerLabel}>Odin</span>
        {/* Typing indicator: shown while the reply is running and has not
            produced its first text token yet. */}
        <AuiIf
          condition={(s) => {
            const message = s.message
            if (message.role !== 'assistant') return false
            if (message.status.type !== 'running') return false
            return !message.content.some(
              (part) => part.type === 'text' && part.text.trim() !== '',
            )
          }}
        >
          <output className={styles.typing} aria-label="Odin is typing">
            <span className={styles.typingDot} />
            <span className={styles.typingDot} />
            <span className={styles.typingDot} />
          </output>
        </AuiIf>
        <MessagePrimitive.Attachments>
          {({ attachment }) => <AttachmentChip name={attachment.name} />}
        </MessagePrimitive.Attachments>
        <MessagePrimitive.Parts components={assistantTextComponents} />
      </div>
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
          {/* Step 16: the wrapper is the positioning context. The button
              sits outside the scrolling viewport so it floats instead of
              scrolling away with the content. */}
          <div className={styles.threadArea}>
            <ThreadPrimitive.Viewport className={styles.viewport}>
              <AuiIf condition={(s) => s.thread.isEmpty}>
                <p className={styles.emptyHint}>Ask Odin something…</p>
              </AuiIf>
              {/* Children render-fn form (the components form is deprecated):
                  role picks the layout; content updates flow through the
                  primitives inside each message component. */}
              <ThreadPrimitive.Messages>
                {({ message }) =>
                  message.role === 'user' ? <UserMessage /> : <AssistantMessage />
                }
              </ThreadPrimitive.Messages>
            </ThreadPrimitive.Viewport>
            {/* ScrollToBottom stays mounted but disables itself (and the
                CSS fades it out) while the viewport is pinned to the
                bottom; it appears once the user scrolls up and jumps back
                down on click. Auto-scroll is the viewport default, and its
                follow controller drops following as soon as the user
                scrolls away — streaming never overrides an upward scroll. */}
            <ThreadPrimitive.ScrollToBottom
              className={styles.scrollToBottom}
              aria-label="Scroll to bottom"
              title="Scroll to bottom"
              behavior="smooth"
            >
              <ArrowDown aria-hidden="true" size={16} />
            </ThreadPrimitive.ScrollToBottom>
          </div>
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