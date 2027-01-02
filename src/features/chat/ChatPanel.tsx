import {
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from 'react'
import {
  AuiIf,
  ActionBarPrimitive,
  BranchPickerPrimitive,
  ComposerPrimitive,
  ErrorPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useAui,
  useAuiEvent,
  useAuiState,
} from '@assistant-ui/react'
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
import { isLiveApi } from '../../services/chatAdapter'
import { ToolCallTrace } from './ToolCallTrace'
import { WelcomeState } from './WelcomeState'
import styles from './ChatPanel.module.css'

function AttachmentChip({ name }: { name: string }) {
  return <span className={styles.attachmentChip}>{name}</span>
}

// Step 31: the markdown stack (react-markdown + remark-gfm) is the heaviest
// piece a fresh thread never needs — no assistant text exists until the
// first reply — so it lives in Markdown.tsx and loads on demand. The first
// text token mounts it; the empty fallback keeps the bubble's chrome
// mounted while the chunk arrives (a fraction of a second locally, a
// moment on slow connections). Markdown.tsx carries the link/table
// overrides and the step-18 code-block slots alongside the renderer.
const loadMarkdownChunk = () =>
  import('./Markdown').then((m) => ({ default: m.Markdown }))

const MarkdownChunk = lazy(loadMarkdownChunk)

function AssistantText() {
  return (
    <Suspense fallback={null}>
      <MarkdownChunk />
    </Suspense>
  )
}

// Module-level identities keep the part renderer's memo comparisons happy.
// Text renders markdown; tool-call parts route to the step-25 trace card
// through the `tools.Override` slot — one card for every tool name.
const assistantPartComponents = {
  Text: AssistantText,
  tools: { Override: ToolCallTrace },
}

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

// Step 20: the typing indicator doubles as the slow-reply signal. The three
// pulsing dots appear immediately; if no text token lands within
// STILL_WORKING_AFTER_MS, a "Still working" label joins them so a long pause
// reads as progress rather than a hang, and LONG_WAIT_AFTER_MS escalates the
// label once the wait drags on so the reader knows the pause is acknowledged.
// AuiIf unmounts this as soon as the first token arrives (or the run is
// cancelled), which clears both timers via the effect cleanup — no stray
// label can outlive the run. Exported for the fake-timer unit test: the
// escalation thresholds are the behaviour under test, and a real-time run
// would need 15s of silence to reach them.
const STILL_WORKING_AFTER_MS = 5000
const LONG_WAIT_AFTER_MS = 15000

export function TypingIndicator() {
  const [stillWorking, setStillWorking] = useState(false)
  const [longWait, setLongWait] = useState(false)
  useEffect(() => {
    const still = setTimeout(() => setStillWorking(true), STILL_WORKING_AFTER_MS)
    const long = setTimeout(() => setLongWait(true), LONG_WAIT_AFTER_MS)
    return () => {
      clearTimeout(still)
      clearTimeout(long)
    }
  }, [])
  return (
    <output className={styles.typing} aria-label="Odin is typing">
      <span className={styles.typingDot} />
      <span className={styles.typingDot} />
      <span className={styles.typingDot} />
      {stillWorking && (
        <span className={styles.stillWorking}>
          {longWait
            ? 'Still working — taking longer than usual'
            : 'Still working'}
        </span>
      )}
    </output>
  )
}

// Step 29: the finish side of the run announcement. TypingIndicator (an
// implicit role=status) already speaks when a reply starts, and a failed
// reply also lands in the error notice's role=alert, so this persistent
// live region only speaks when a reply finishes or is stopped — once per
// run, never per token. The end text comes from a primitive selector, which
// useAuiState compares with Object.is, so streaming tokens do not re-render
// it. The runtime's runStart/runEnd events drive the flag — they are the
// only things that can arm an announcement, so opening a saved thread
// (which fires `initialize`, not `runStart`) stays silent, and the next
// run start clears old text so each finish is a fresh change to speak.
function RunAnnouncer() {
  const endText = useAuiState((s) => {
    const last = s.thread.messages.at(-1)
    if (!last || last.role !== 'assistant') return null
    switch (last.status.type) {
      case 'complete':
        return 'Odin finished replying'
      case 'incomplete':
        return last.status.reason === 'cancelled'
          ? 'Odin stopped replying'
          : 'Odin failed to reply'
      default:
        return null
    }
  })
  const [runEnded, setRunEnded] = useState(false)
  useAuiEvent('thread.runStart', () => setRunEnded(false))
  useAuiEvent('thread.runEnd', () => setRunEnded(true))

  return (
    <output className={styles.srOnly} aria-live="polite">
      {runEnded ? endText : null}
    </output>
  )
}

// Step 20: a failed reply (the `error` scenario) ends in an incomplete/error
// status. ErrorPrimitive.Root is gated behind AuiIf because it always renders
// a div — without the gate every assistant bubble would carry an empty alert.
// Inside the gate it renders role="alert" (the run has settled, so runState is
// not "in-progress"), Message fills in the thrown error's text itself, and the
// Retry button re-runs the turn.
function AssistantErrorNotice() {
  return (
    <AuiIf
      condition={(s) => {
        const message = s.message
        if (message.role !== 'assistant') return false
        return (
          message.status.type === 'incomplete' &&
          message.status.reason === 'error'
        )
      }}
    >
      <ErrorPrimitive.Root className={styles.errorNotice}>
        <ErrorPrimitive.Message className={styles.errorText} />
        <ActionBarPrimitive.Reload
          className={styles.errorRetry}
          aria-label="Retry"
          title="Retry"
        >
          <RotateCw aria-hidden="true" size={15} />
        </ActionBarPrimitive.Reload>
      </ErrorPrimitive.Root>
    </AuiIf>
  )
}

// Step 20: clicking Stop ends the run with an incomplete/cancelled status.
// The streamed text stays, so this note marks the reply as partial — the
// reader knows it was cut short rather than finished. Continue pre-fills the
// composer with a resume prompt so the reply can be picked up in one click.
// Note: inside MessagePrimitive.Root the `composer` scope is shadowed by the
// message's own composer (edit/no-op runtime), so the thread composer must
// be reached through the `thread` scope instead.
const CONTINUE_PROMPT = 'Please continue where you left off.'

function PartialReplyNote() {
  const aui = useAui()
  return (
    <AuiIf
      condition={(s) => {
        const message = s.message
        if (message.role !== 'assistant') return false
        return (
          message.status.type === 'incomplete' &&
          message.status.reason === 'cancelled'
        )
      }}
    >
      <p className={styles.partialNote}>
        <Square aria-hidden="true" size={12} />
        <span>Stopped — this reply is partial</span>
        <button
          type="button"
          className={styles.partialContinue}
          onClick={() => aui.thread.composer().setText(CONTINUE_PROMPT)}
        >
          Continue
        </button>
      </p>
    </AuiIf>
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
            <TypingIndicator />
          </AuiIf>
          <MessagePrimitive.Attachments>
            {({ attachment }) => <AttachmentChip name={attachment.name} />}
          </MessagePrimitive.Attachments>
          <MessagePrimitive.Parts components={assistantPartComponents} />
          {/* Step 20: a failed reply shows the error + retry; a stopped reply
              shows the partial marker. Both are mutually exclusive states. */}
          <AssistantErrorNotice />
          <PartialReplyNote />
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

// Step 22: the runtime (and its AssistantRuntimeProvider) lives in App so
// the sidebar thread list shares the same store; ChatPanel only renders the
// conversation UI against the runtime context.
export function ChatPanel() {
  const inputRef = useRef<HTMLTextAreaElement>(null)
  // Step 31 follow-up: focusing the composer is a strong signal that a
  // reply is coming, so start the markdown chunk download there — by the
  // first token the chunk is (usually) already cached and never suspends.
  const markdownWarmed = useRef(false)
  const warmMarkdownChunk = () => {
    if (markdownWarmed.current) return
    markdownWarmed.current = true
    // If the warm-up request fails, lazy() surfaces the same failure when
    // the first reply mounts; nothing extra to report here.
    loadMarkdownChunk().catch(() => undefined)
  }

  // The input and send/stop controls are shared; only the attachment
  // affordance differs. Attachments are mock-only (the live adapter is
  // text-only), so live mode renders a plain row instead of the dropzone
  // and paperclip — files must not be attachable and then dropped.
  const composerControls = (
    <>
      <ComposerPrimitive.Input
        ref={inputRef}
        className={styles.input}
        aria-label="Message"
        placeholder="Type your message..."
        onFocus={warmMarkdownChunk}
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
    </>
  )

  return (
    <div className={styles.panel}>
      <ThreadPrimitive.Root className={styles.thread}>
        {/* Step 16: the wrapper is the positioning context. The button
            sits outside the scrolling viewport so it floats instead of
            scrolling away with the content. */}
        <div className={styles.threadArea}>
          <ThreadPrimitive.Viewport className={styles.viewport}>
            {/* Step 24: the reference's welcome empty state — the chips send
                their prompts through the composer and the whole block
                disappears once the first message lands. */}
            <AuiIf condition={(s) => s.thread.isEmpty}>
              <WelcomeState />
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
              dropped onto it while dragging (mock mode only). */}
          {isLiveApi ? (
            <div className={styles.composerRow}>{composerControls}</div>
          ) : (
            <ComposerPrimitive.AttachmentDropzone className={styles.composerRow}>
              <ComposerPrimitive.AddAttachment
                className={styles.attach}
                aria-label="Add attachment"
                title="Add attachment"
              >
                <Paperclip aria-hidden="true" size={18} />
              </ComposerPrimitive.AddAttachment>
              {composerControls}
            </ComposerPrimitive.AttachmentDropzone>
          )}
        </ComposerPrimitive.Root>
      </ThreadPrimitive.Root>
      {/* Step 29: the run live region — off-screen, but mounted for the
          whole session so its updates are always announced. */}
      <RunAnnouncer />
    </div>
  )
}