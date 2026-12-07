import { useCallback, useRef, useState } from 'react'
import { ThreadListItemPrimitive, ThreadListPrimitive, useAuiState } from '@assistant-ui/react'
import { useThreadListItemDelete } from '@assistant-ui/core/react'
import { Plus, Trash2 } from 'lucide-react'
import { Dialog } from '../../components/ui/Dialog'
import { IconButton } from '../../components/ui/IconButton'
import styles from './ThreadList.module.css'

interface ThreadListProps {
  // Called after a thread is switched to or created, so the app can close
  // the mobile drawer (step 22: the list also lives in the drawer).
  onThreadSwitched?: () => void
}

// One conversation row. The library marks the open thread with
// data-active/aria-current on the row root, so the active state needs no
// wiring here. The delete button opens a confirm dialog instead of using
// ThreadListItemPrimitive.Delete, which deletes with no confirmation.
function ThreadListItemRow({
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
  const deleteLabel = title
    ? `Delete conversation: ${title}`
    : 'Delete conversation'

  return (
    <ThreadListItemPrimitive.Root className={styles.item}>
      <ThreadListItemPrimitive.Trigger
        className={styles.itemTrigger}
        onClick={onThreadSwitched}
      >
        <ThreadListItemPrimitive.Title fallback="New conversation" />
      </ThreadListItemPrimitive.Trigger>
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
export default function ThreadList({ onThreadSwitched }: ThreadListProps) {
  const threadCount = useAuiState((s) => s.threads.threadIds.length)
  const newButtonRef = useRef<HTMLButtonElement>(null)
  // Deleting a row unmounts it — including the open thread's own row — so
  // the focus target the dialog returned to may no longer exist. Redirect
  // to the "New thread" button, which always stays mounted.
  const handleThreadDeleted = useCallback(() => {
    newButtonRef.current?.focus()
  }, [])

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
      {threadCount === 0 ? (
        <p className={styles.emptyHint}>No conversations yet.</p>
      ) : (
        <ThreadListPrimitive.Items>
          {() => (
            <ThreadListItemRow
              onThreadSwitched={onThreadSwitched}
              onThreadDeleted={handleThreadDeleted}
            />
          )}
        </ThreadListPrimitive.Items>
      )}
    </ThreadListPrimitive.Root>
  )
}