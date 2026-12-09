import { useCallback, useMemo, useRef, useState } from 'react'
import { ThreadListItemPrimitive, ThreadListPrimitive, useAuiState } from '@assistant-ui/react'
import { useThreadListItemDelete } from '@assistant-ui/core/react'
import { Plus, Star, Trash2 } from 'lucide-react'
import { Dialog } from '../../components/ui/Dialog'
import { IconButton } from '../../components/ui/IconButton'
import { useStarredStore } from './starredStore'
import styles from './ThreadList.module.css'

interface ThreadListProps {
  // 'all' (History) lists every conversation; 'saved' (Saved) lists only
  // the starred ones (step 23).
  mode: 'all' | 'saved'
  // Called after a thread is switched to or created, so the app can close
  // the mobile drawer (step 22: the list also lives in the drawer).
  onThreadSwitched?: () => void
}

// One conversation row. The library marks the open thread with
// data-active/aria-current on the row root, so the active state needs no
// wiring here. The delete button opens a confirm dialog instead of using
// ThreadListItemPrimitive.Delete, which deletes with no confirmation.
function ThreadListItemRow({
  mode,
  onThreadSwitched,
  onThreadDeleted,
}: ThreadListProps & { onThreadDeleted: () => void }) {
  const [confirming, setConfirming] = useState(false)
  // Set when the confirm-delete button runs. Deleting the row removes the
  // dialog's trigger from the DOM, so Radix's focus return would land on a
  // detached node and drop focus to <body>; onCloseAutoFocus then redirects
  // it. Cancel and Escape leave the flag false, keeping Radix's default
  // focus return to this row's delete button.
  const deletingRef = useRef(false)
  const { delete: deleteThread } = useThreadListItemDelete()
  const title = useAuiState((s) => s.threadListItem.title)
  // Stars are keyed by the thread's remote id — the id the storage adapter
  // persists threads under — not the slot id the list rows carry. A fresh
  // draft has no remote id yet (it leaves the list only once its first
  // message lands), so its star control stays disabled until then.
  const remoteId = useAuiState((s) => s.threadListItem.remoteId)
  // The same check ThreadListItemPrimitive.Root makes to mark the open row
  // (data-active): the open conversation's star carries the Ctrl/Cmd+D hint.
  const isMain = useAuiState((s) => s.threads.mainThreadId === s.threadListItem.id)
  const starred = useStarredStore((s) =>
    remoteId !== undefined ? s.starred[remoteId] === true : false,
  )
  const toggleStarred = useStarredStore((s) => s.toggleStarred)
  const removeStarred = useStarredStore((s) => s.removeStarred)

  // The Saved panel lists only starred conversations; unstarred rows drop
  // out of it. The parent gates its empty hint on the same data, so the
  // two can never disagree.
  if (mode === 'saved' && !starred) return null

  const titleSuffix = title ? `: ${title}` : ''
  const deleteLabel = `Delete conversation${titleSuffix}`
  const starLabel = `${starred ? 'Unstar' : 'Star'} conversation${titleSuffix}`

  return (
    <ThreadListItemPrimitive.Root className={styles.item}>
      <ThreadListItemPrimitive.Trigger
        className={styles.itemTrigger}
        onClick={onThreadSwitched}
      >
        <ThreadListItemPrimitive.Title fallback="New conversation" />
      </ThreadListItemPrimitive.Trigger>
      <IconButton
        className={styles.itemStar}
        label={starLabel}
        title={isMain ? `${starLabel} (Ctrl+D or Cmd+D)` : starLabel}
        aria-keyshortcuts={isMain ? 'Control+d' : undefined}
        aria-pressed={starred}
        disabled={remoteId === undefined}
        onClick={() => {
          if (remoteId !== undefined) toggleStarred(remoteId)
        }}
      >
        <Star aria-hidden="true" size={15} fill={starred ? 'currentColor' : 'none'} />
      </IconButton>
      <IconButton
        className={styles.itemDelete}
        label={deleteLabel}
        title={deleteLabel}
        onClick={() => setConfirming(true)}
      >
        <Trash2 aria-hidden="true" size={15} />
      </IconButton>
      <Dialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete conversation?"
        description="This removes the conversation from this device. This cannot be undone."
        onCloseAutoFocus={(event) => {
          if (!deletingRef.current) return
          deletingRef.current = false
          event.preventDefault()
          onThreadDeleted()
        }}
      >
        <div className={styles.dialogActions}>
          <button
            type="button"
            className={styles.dialogCancel}
            onClick={() => setConfirming(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className={styles.dialogDelete}
            onClick={() => {
              deletingRef.current = true
              // A deleted conversation must not keep its star alive.
              if (remoteId !== undefined) removeStarred(remoteId)
              deleteThread()
              setConfirming(false)
            }}
          >
            Delete
          </button>
        </div>
      </Dialog>
    </ThreadListItemPrimitive.Root>
  )
}

// Step 22: the conversation list. Root provides the keyboard focus group
// (ArrowUp/ArrowDown walk the item triggers, ArrowRight reaches the more
// button), each row reports the active thread itself, and Title falls back
// for threads whose first message has not landed yet. The "New thread"
// button is deliberately named differently from the nav's "New Chat" item.
// Step 23: mode picks the panel — History shows every conversation, Saved
// only the starred ones — and each row carries its star toggle.
export default function ThreadList({ mode, onThreadSwitched }: ThreadListProps) {
  const threadCount = useAuiState((s) => s.threads.threadIds.length)
  const threadItems = useAuiState((s) => s.threads.threadItems)
  const starred = useStarredStore((s) => s.starred)
  // How many listed conversations carry a star. Drafts have no remote id
  // and can never be starred, so this counts exactly the rows the Saved
  // mode renders.
  const savedCount = useMemo(
    () =>
      threadItems.filter(
        (item) => item.remoteId !== undefined && starred[item.remoteId] === true,
      ).length,
    [threadItems, starred],
  )
  const newButtonRef = useRef<HTMLButtonElement>(null)
  // Deleting a row unmounts it — including the open thread's own row — so
  // the focus target the dialog returned to may no longer exist. Redirect
  // to the "New thread" button, which stays mounted in both panels.
  const handleThreadDeleted = useCallback(() => {
    newButtonRef.current?.focus()
  }, [])

  const showEmptyHint = mode === 'saved' ? savedCount === 0 : threadCount === 0

  return (
    <ThreadListPrimitive.Root className={styles.list}>
      <ThreadListPrimitive.New
        ref={newButtonRef}
        className={styles.newButton}
        onClick={onThreadSwitched}
      >
        <Plus aria-hidden="true" size={16} />
        <span>New thread</span>
      </ThreadListPrimitive.New>
      {showEmptyHint ? (
        <p className={styles.emptyHint}>
          {mode === 'saved'
            ? 'No saved conversations yet. Star a conversation in History to keep it here.'
            : 'No conversations yet.'}
        </p>
      ) : (
        <ThreadListPrimitive.Items>
          {() => (
            <ThreadListItemRow
              mode={mode}
              onThreadSwitched={onThreadSwitched}
              onThreadDeleted={handleThreadDeleted}
            />
          )}
        </ThreadListPrimitive.Items>
      )}
    </ThreadListPrimitive.Root>
  )
}