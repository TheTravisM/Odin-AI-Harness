import {
  useEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type RefObject,
} from 'react'
import {
  AuiIf,
  ActionBarPrimitive,
  AssistantRuntimeProvider,
  BranchPickerPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useAuiState,
  useLocalRuntime,
} from '@assistant-ui/react'
import { MarkdownTextPrimitive } from '@assistant-ui/react-markdown'
import remarkGfm from 'remark-gfm'
import {
  ArrowDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Paperclip,
  Pencil,
  RotateCw,
  Send,
  Square,
  UserRound,
  X,
} from 'lucide-react'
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

// Message actions (step 19). The action bar floats beside the message: it
// stays mounted but transparent until the row is hovered or one of its
// buttons receives keyboard focus, so tabbing to an action reveals the bar
// instead of focusing an invisible control. Touch devices get a persistent
// below-the-bubble lane instead (the hover: none block in the CSS).
// hideWhenRunning unmounts the bar while a reply streams — retry/edit only
// make sense once the message is final.
function CopyActionButton() {
  // s.message.isCopied is the same store flag the primitive reads to set
  // data-copied, so the accessible name flips to "Copied" and back in
  // lockstep with the glyph swap — screen-reader users get the feedback.
  const isCopied = useAuiState((s) => s.message.isCopied)
  const label = isCopied ? 'Copied' : 'Copy message'
  return (
    <ActionBarPrimitive.Copy
      className={styles.actionButton}
      aria-label={label}
      title={label}
      copiedDuration={2000}
    >
      <Copy aria-hidden="true" size={15} className={styles.copyIcon} />
      <Check aria-hidden="true" size={15} className={styles.copiedIcon} />
    </ActionBarPrimitive.Copy>
  )
}

// Retry (assistant) and edit (user) hang a new branch off the message the
// button sits on, and this picker walks between the versions. It hides
// itself while only one version exists; the noun keeps the accessible names
// accurate for whichever row hosts it.
function BranchPickerControls({ noun }: { noun: 'reply' | 'version' }) {
  return (
    <BranchPickerPrimitive.Root
      className={styles.branchPicker}
      hideWhenSingleBranch
    >
      <BranchPickerPrimitive.Previous
        className={styles.actionButton}
        aria-label={`Previous ${noun}`}
        title={`Previous ${noun}`}
      >
        <ChevronLeft aria-hidden="true" size={15} />
      </BranchPickerPrimitive.Previous>
      <span className={styles.branchCount} aria-hidden="true">
        <BranchPickerPrimitive.Number />
        <span className={styles.branchCountSep}>/</span>
        <BranchPickerPrimitive.Count />
      </span>
      <BranchPickerPrimitive.Next
        className={styles.actionButton}
        aria-label={`Next ${noun}`}
        title={`Next ${noun}`}
      >
        <ChevronRight aria-hidden="true" size={15} />
      </BranchPickerPrimitive.Next>
    </BranchPickerPrimitive.Root>
  )
}

// `variant` (not `role`) picks which actions the bar carries: user rows get
// edit, assistant rows get retry. The name avoids colliding with the ARIA
// `role` attribute the jsx-a11y linter validates.
function MessageActionBar({ variant }: { variant: 'user' | 'assistant' }) {
  return (
    <ActionBarPrimitive.Root
      className={styles.actionBar}
      hideWhenRunning
    >
      <CopyActionButton />
      {variant === 'user' && (
        <>
          <ActionBarPrimitive.Edit
            className={styles.actionButton}
            aria-label="Edit message"
            title="Edit message"
          >
            <Pencil aria-hidden="true" size={15} />
          </ActionBarPrimitive.Edit>
          {/* Editing a user message branches it, so the picker walks the
              edited versions just like the assistant row walks replies. */}
          <BranchPickerControls noun="version" />
        </>
      )}
      {variant === 'assistant' && (
        <>
          <ActionBarPrimitive.Reload
            className={styles.actionButton}
            aria-label="Retry"
            title="Retry"
          >
            <RotateCw aria-hidden="true" size={15} />
          </ActionBarPrimitive.Reload>
          <BranchPickerControls noun="reply" />
        </>
      )}
    </ActionBarPrimitive.Root>
  )
}

// Message bodies (step 15): user text stays plain — only assistant replies
// are markdown; attachments render as name chips so the paperclip's output
// stays visible. The bubble (or the edit form while editing) is wrapped in
// .bubbleWrap, which shrink-wraps it and gives the action bar a box to
// anchor beside.

// Editing (step 19): the inline form that replaces the user bubble while the
// message is being edited. beginEdit has already created a dedicated edit
// composer (isEditing=true, text pre-filled from the message), and every
// ComposerPrimitive here binds to it through the message scope — so the
// textarea renders the original text and typing updates it. Save appends the
// edited message as a sibling branch of the original and auto-runs a reply;
// Cancel drops the edit and restores the bubble.
function UserEditComposer() {
  // Focus the input on mount without the autoFocus attribute (jsx-a11y
  // no-autofocus): the same ref-and-effect pattern FocusComposerOnRun uses.
  const inputRef = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    inputRef.current?.focus()
  }, [])
  return (
    <ComposerPrimitive.Root className={styles.editComposer}>
      <ComposerPrimitive.Input
        ref={inputRef}
        className={styles.editInput}
        aria-label="Edit message"
      />
      <div className={styles.editActions}>
        <ComposerPrimitive.Cancel
          className={styles.editButton}
          aria-label="Cancel edit"
          title="Cancel edit"
        >
          <X aria-hidden="true" size={15} />
        </ComposerPrimitive.Cancel>
        <ComposerPrimitive.Send
          className={styles.editButton}
          aria-label="Save edit"
          title="Save edit"
        >
          <Send aria-hidden="true" size={15} />
        </ComposerPrimitive.Send>
      </div>
    </ComposerPrimitive.Root>
  )
}

function UserMessage() {
  const isEditing = useAuiState((s) => s.message.composer.isEditing)
  return (
    <MessagePrimitive.Root className={`${styles.messageRow} ${styles.userRow}`}>
      <div className={styles.bubbleWrap}>
        <MessageActionBar variant="user" />
        {isEditing ? (
          <UserEditComposer />
        ) : (
          <div className={`${styles.bubble} ${styles.userBubble}`}>
            <span className={styles.speakerLabel}>You</span>
            <MessagePrimitive.Attachments>
              {({ attachment }) => <AttachmentChip name={attachment.name} />}
            </MessagePrimitive.Attachments>
            <MessagePrimitive.Parts />
          </div>
        )}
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
      <div className={styles.bubbleWrap}>
        <MessageActionBar variant="assistant" />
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