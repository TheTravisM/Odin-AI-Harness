import SidebarNav, { type NavId } from './SidebarNav'
import ThreadList from '../threads/ThreadList'

interface SidebarContentProps {
  active: NavId
  onSelect: (id: NavId) => void
  // Forwarded to the thread list so the app can close the mobile drawer
  // when a conversation is opened (step 22).
  onThreadSwitched?: () => void
}

// The sidebar column's content (step 22): the nav list plus the thread list
// while History or Saved is selected — History lists every conversation,
// Saved only the starred ones (step 23). The desktop column and the phone
// drawer render this so they cannot drift apart.
export default function SidebarContent({
  active,
  onSelect,
  onThreadSwitched,
}: SidebarContentProps) {
  const showThreadList = active === 'history' || active === 'saved'
  return (
    <>
      <SidebarNav active={active} onSelect={onSelect} />
      {showThreadList && (
        <ThreadList
          mode={active === 'saved' ? 'saved' : 'all'}
          onThreadSwitched={onThreadSwitched}
        />
      )}
    </>
  )
}