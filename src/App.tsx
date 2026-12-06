import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { PanelLeft } from 'lucide-react'
import { MountainScenery, PineScenery } from './app/Scenery'
import { Logo } from './components/brand/Logo'
import { IconButton } from './components/ui/IconButton'
import SidebarDrawer from './features/sidebar/SidebarDrawer'
import SidebarNav, { type NavId } from './features/sidebar/SidebarNav'
import { useMotionTransition } from './components/ui/motion'
import { getSidebarCollapsedWidthPx, getSidebarWidthPx } from './features/sidebar/sidebarWidth'
import { useSidebarStore } from './features/sidebar/sidebarStore'
import ThemeToggle from './features/theme/ThemeToggle'
import { applyTheme, useThemeStore } from './features/theme/themeStore'
import styles from './App.module.css'

// Same boundary as the phone media query in App.module.css.
const MOBILE_QUERY = '(max-width: 40rem)'

function App() {
  const theme = useThemeStore((state) => state.theme)
  const collapsed = useSidebarStore((state) => state.collapsed)
  const toggleCollapsed = useSidebarStore((state) => state.toggleCollapsed)
  const [drawerOpen, setDrawerOpen] = useState(false)
  // Nav selection doubles as the main view: History/Saved swap the chat
  // column for placeholder panels until their real views land.
  const [activeNav, setActiveNav] = useState<NavId>('new-chat')
  const view = activeNav === 'history' || activeNav === 'saved' ? activeNav : 'chat'
  const sidebarTransition = useMotionTransition()
  // Widths come from rem tokens; re-read them on resize so zoom or a changed
  // root font-size keeps the animated collapse in sync.
  const [sidebarWidths, setSidebarWidths] = useState(() => ({
    expanded: getSidebarWidthPx(),
    collapsed: getSidebarCollapsedWidthPx(),
  }))

  useEffect(() => {
    const refreshWidths = () => {
      setSidebarWidths((prev) => {
        const next = {
          expanded: getSidebarWidthPx(),
          collapsed: getSidebarCollapsedWidthPx(),
        }
        return next.expanded === prev.expanded && next.collapsed === prev.collapsed
          ? prev
          : next
      })
    }
    window.addEventListener('resize', refreshWidths)
    return () => window.removeEventListener('resize', refreshWidths)
  }, [])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  // Ctrl/Cmd+B collapses or expands the desktop sidebar, or toggles the
  // mobile drawer (the viewport is checked at keypress time).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'b') {
        return
      }
      event.preventDefault()
      if (window.matchMedia(MOBILE_QUERY).matches) {
        setDrawerOpen((open) => !open)
      } else {
        toggleCollapsed()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleCollapsed])

  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href="#main-content">
        Skip to content
      </a>
      <div className={styles.card}>
        {/* Motion animates between the full width and the collapsed rail
            (DESIGN.md allows motion for layout); the overflow clips the
            column contents as the width shrinks. */}
        <motion.div
          className={styles.navColumn}
          data-collapsed={collapsed ? '' : undefined}
          initial={false}
          animate={{ width: collapsed ? sidebarWidths.collapsed : sidebarWidths.expanded }}
          transition={sidebarTransition}
          inert={collapsed}
        >
          {/* Faded pine forest at the column bottom (DESIGN.md); paints
              behind the status line without touching its contrast. */}
          <PineScenery />
          <header className={styles.header}>
            <Logo />
            <h1 className={styles.wordmark}>Odin</h1>
          </header>
          {/* Sidebar region: the drawer mirrors it on phones; the thread list
              lands in step 22. */}
          <aside id="sidebar" className={styles.sidebar} aria-label="Sidebar">
            <SidebarNav active={activeNav} onSelect={setActiveNav} />
          </aside>
          <div className={styles.status}>
            <span className={styles.statusDot} aria-hidden="true" />
            <span className={styles.statusText}>Mock mode</span>
          </div>
        </motion.div>
        <main id="main-content" className={styles.main}>
          {/* Misty mountains behind the whole main area (DESIGN.md). */}
          <MountainScenery />
          <div className={styles.mainTop}>
            <IconButton
              variant="bordered"
              className={styles.collapseToggle}
              label="Toggle sidebar"
              aria-controls="sidebar"
              aria-expanded={!collapsed}
              title="Toggle sidebar (Ctrl+B or Cmd+B)"
              onClick={toggleCollapsed}
            >
              <PanelLeft aria-hidden="true" size={18} />
            </IconButton>
            <SidebarDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
            <ThemeToggle />
          </div>
          <div className={styles.chatColumn}>
            {view === 'chat' ? (
              <>
                <div className={styles.thread} />
                {/* Composer zone reserved at the bottom; the composer lands in step 12. */}
                <div className={styles.composerZone} />
              </>
            ) : (
              <div className={styles.placeholder}>
                <h2 className={styles.placeholderTitle}>
                  {view === 'history' ? 'History' : 'Saved'}
                </h2>
                <p className={styles.placeholderText}>This panel is a placeholder for now.</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

export default App