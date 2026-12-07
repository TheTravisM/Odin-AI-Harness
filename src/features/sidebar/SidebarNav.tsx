import { useState } from 'react'
import { History, Info, MessageCircle, Settings, Star } from 'lucide-react'
import { Tooltip } from '../../components/ui/Tooltip'
import { useStarredStore } from '../threads/starredStore'
import AboutDialog from './AboutDialog'
import { useSidebarStore } from './sidebarStore'
import SettingsDialog from './SettingsDialog'
import styles from './SidebarNav.module.css'

export type NavId = 'new-chat' | 'history' | 'saved' | 'settings' | 'about'

const ITEMS = [
  { id: 'new-chat', label: 'New Chat', Icon: MessageCircle },
  { id: 'history', label: 'History', Icon: History },
  { id: 'saved', label: 'Saved', Icon: Star },
  { id: 'settings', label: 'Settings', Icon: Settings },
  { id: 'about', label: 'About', Icon: Info },
] as const

interface SidebarNavProps {
  active: NavId
  onSelect: (id: NavId) => void
}

// Nav list from DESIGN.md: diamond dividers frame the list, the active item
// gets the mint pill. Settings and About open dialogs instead of changing
// the view, so they never reach onSelect.
export default function SidebarNav({ active, onSelect }: SidebarNavProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const collapsed = useSidebarStore((state) => state.collapsed)
  // Step 23: how many conversations carry a star. Deleting purges the star
  // (ThreadList), so the key count tracks the saved list. The badge is
  // decorative reinforcement of the list itself, so it stays out of the
  // accessible name — "Saved" keeps its stable contract.
  const savedCount = useStarredStore((state) => Object.keys(state.starred).length)

  const handleClick = (id: NavId) => {
    if (id === 'settings') {
      setSettingsOpen(true)
      return
    }
    if (id === 'about') {
      setAboutOpen(true)
      return
    }
    onSelect(id)
  }

  return (
    <div className={styles.navBlock}>
      <DiamondDivider />
      <nav aria-label="Primary">
        <ul className={styles.list}>
          {ITEMS.map(({ id, label, Icon }) => {
            const item = (
              <button
                type="button"
                className={active === id ? `${styles.item} ${styles.itemActive}` : styles.item}
                aria-current={active === id ? 'page' : undefined}
                onClick={() => handleClick(id)}
              >
                <Icon aria-hidden="true" size={18} strokeWidth={1.5} />
                <span className={styles.label}>{label}</span>
                {id === 'saved' && savedCount > 0 && (
                  <span className={styles.countBadge} aria-hidden="true">
                    {savedCount}
                  </span>
                )}
              </button>
            )
            // The collapsed rail hides the labels visually, so the tooltip is
            // the only visible name there; expanded, the label already shows.
            return (
              <li key={id}>
                {collapsed ? <Tooltip label={label}>{item}</Tooltip> : item}
              </li>
            )
          })}
        </ul>
      </nav>
      <DiamondDivider />
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <AboutDialog open={aboutOpen} onOpenChange={setAboutOpen} />
    </div>
  )
}

// Hairline with a small diamond in the middle (DESIGN.md); decorative, so
// hidden from assistive tech.
function DiamondDivider() {
  return (
    <div className={styles.divider} aria-hidden="true">
      <span className={styles.diamond} />
    </div>
  )
}