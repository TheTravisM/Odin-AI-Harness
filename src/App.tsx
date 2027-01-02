import { useCallback, useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { AssistantRuntimeProvider } from '@assistant-ui/react'
import { PanelLeft } from 'lucide-react'
import { PineScenery } from './app/Scenery'
import { ChatPanel } from './features/chat/ChatPanel'
import { Logo } from './components/brand/Logo'
import { IconButton } from './components/ui/IconButton'
import SidebarContent from './features/sidebar/SidebarContent'
import SidebarDrawer from './features/sidebar/SidebarDrawer'
import { type NavId } from './features/sidebar/SidebarNav'
import { useMotionTransition } from './components/ui/motion'
import { getSidebarCollapsedWidthPx, getSidebarWidthPx } from './features/sidebar/sidebarWidth'
import { useSidebarStore } from './features/sidebar/sidebarStore'
import ThemeToggle from './features/theme/ThemeToggle'
import { applyTheme, useThemeStore } from './features/theme/themeStore'
import { usePrefersDark } from './features/theme/usePrefersDark'
import { useStarredStore } from './features/threads/starredStore'
import { useOdinRuntime } from './features/threads/useOdinRuntime'
import {
  readThreadIdFromUrl,
  threadIdExists,
  writeThreadIdToUrl,
} from './features/threads/threadUrl'
import styles from './App.module.css'

// Same boundary as the phone media query in App.module.css, landscape
// phones included (step 28 suggestion): matchMedia accepts comma-separated
// query lists, so this mirrors the combined @media condition exactly.
const MOBILE_QUERY =
  '(max-width: 40rem), (pointer: coarse) and (max-height: 30rem)'

function App() {
  const theme = useThemeStore((state) => state.theme)
  // Resolved scheme for the panorama's dark filter: an explicit theme wins,
  // and only `system` follows the OS. (A prefers-color-scheme media query
  // alone would darken the image even when the app theme is Light.)
  const prefersDark = usePrefersDark()
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark)
  const collapsed = useSidebarStore((state) => state.collapsed)
  const toggleCollapsed = useSidebarStore((state) => state.toggleCollapsed)
  const toggleStarred = useStarredStore((state) => state.toggleStarred)
  const [drawerOpen, setDrawerOpen] = useState(false)
  // Step 22: the active thread rides in the URL so a reload restores the
  // conversation; the runtime treats threadId as controlled state and emits
  // changes through onThreadIdChange (never for changes it did not make).
  // A URL can outlive its thread, so the id is only adopted when the stored
  // list still knows it — a stale id drops the param and starts a new chat.
  // Read-only validation here: state initializers must not write to the
  // URL. The stale-param cleanup runs in an effect below, after mount.
  const [threadId, setThreadId] = useState<string | undefined>(() => {
    const fromUrl = readThreadIdFromUrl()
    return fromUrl !== undefined && threadIdExists(fromUrl) ? fromUrl : undefined
  })

  // A URL can outlive its thread (deleted, storage cleared): drop the
  // stale ?thread= param once, after mount, so the runtime starts fresh.
  useEffect(() => {
    const fromUrl = readThreadIdFromUrl()
    if (fromUrl !== undefined && !threadIdExists(fromUrl)) {
      writeThreadIdToUrl(undefined)
    }
  }, [])
  const handleThreadIdChange = useCallback((id: string | undefined) => {
    setThreadId(id)
    writeThreadIdToUrl(id)
  }, [])
  const runtime = useOdinRuntime(threadId, handleThreadIdChange)
  // Nav selection reveals the sidebar thread list: History lists every
  // conversation, Saved only the starred ones (step 23). The chat column
  // stays mounted for both, so opening a conversation always lands in view.
  const [activeNav, setActiveNav] = useState<NavId>('new-chat')
  const handleNavSelect = useCallback((id: NavId) => {
    setActiveNav(id)
    if (id === 'new-chat') {
      // Start a fresh conversation: drop the controlled id so the runtime
      // switches to a new thread (and clear the URL with it).
      setThreadId(undefined)
      writeThreadIdToUrl(undefined)
    }
  }, [])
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
  // mobile drawer (the viewport is checked at keypress time). Ctrl/Cmd+D
  // stars the open conversation, mirroring the browser's bookmark shortcut;
  // a fresh draft has no id yet and is skipped.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return
      // Never hijack shortcuts while the user is typing (Ctrl+B/D are
      // ordinary text-editing keys inside the composer), and ignore held
      // keys so a repeat does not toggle the sidebar back and forth.
      if (event.repeat) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          target instanceof HTMLSelectElement ||
          target.isContentEditable)
      ) {
        return
      }
      const key = event.key.toLowerCase()
      if (key === 'b') {
        event.preventDefault()
        if (window.matchMedia(MOBILE_QUERY).matches) {
          setDrawerOpen((open) => !open)
        } else {
          toggleCollapsed()
        }
      } else if (key === 'd') {
        event.preventDefault()
        if (threadId !== undefined) toggleStarred(threadId)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleCollapsed, threadId, toggleStarred])

  // The panorama's `sizes` must match the sidebar width the browser is
  // actually laying out against: the collapsed rail is 3rem, not the
  // expanded 17.5rem, so a collapsed sidebar would otherwise fetch a
  // larger image than the main area needs.
  const panoramaSizes = collapsed
    ? '(max-width: 40rem) 100vw, calc(100vw - 3rem)'
    : '(max-width: 40rem) 100vw, calc(100vw - 17.5rem)'

  return (
    <div className={styles.page}>
      <a
        className={styles.skipLink}
        href="#main-content"
        onClick={() => document.getElementById('main-content')?.focus()}
      >
        Skip to content
      </a>
      {/* Step 22: the runtime provider renders no DOM (context only), so
          wrapping the card leaves the CSS layout untouched while both the
          sidebar thread list and the chat panel share the runtime. */}
      <AssistantRuntimeProvider runtime={runtime}>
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
            {/* Sidebar region: the drawer mirrors it on phones; the thread
                list shows under the nav while History or Saved is selected
                (Saved filters to starred conversations, step 23). */}
            <aside id="sidebar" className={styles.sidebar} aria-label="Sidebar">
              <SidebarContent
                active={activeNav}
                onSelect={handleNavSelect}
                onThreadSwitched={() => setDrawerOpen(false)}
              />
            </aside>
            <div className={styles.status}>
              <span className={styles.statusDot} aria-hidden="true" />
              <span className={styles.statusText}>
                {import.meta.env.VITE_USE_MOCK === 'false' ? 'Live API' : 'Mock mode'}
              </span>
            </div>
          </motion.div>
          <main id="main-content" tabIndex={-1} className={styles.main}>
            {/* Misty mountain panorama behind the chat column, anchored to
                the bottom of main at its natural 16:9 ratio (App.module.css).
                AVIF first, WebP second, JPEG as the universal fallback; the
                browser picks the best format and the smallest width that
                covers the main area (full viewport on phones, viewport
                minus the 17.5rem sidebar on desktop). */}
            <picture className={styles.mainBackground}>
              <source
                type="image/avif"
                srcSet="/misty-mountain-panorama-640.avif 640w, /misty-mountain-panorama-1080.avif 1080w, /misty-mountain-panorama-1672.avif 1672w"
                sizes={panoramaSizes}
              />
              <source
                type="image/webp"
                srcSet="/misty-mountain-panorama-640.webp 640w, /misty-mountain-panorama-1080.webp 1080w, /misty-mountain-panorama-1672.webp 1672w"
                sizes={panoramaSizes}
              />
              <img
                className={`${styles.mainBackgroundImg}${isDark ? ` ${styles.mainBackgroundDark}` : ''}`}
                src="/misty-mountain-panorama-1080.jpg"
                srcSet="/misty-mountain-panorama-640.jpg 640w, /misty-mountain-panorama-1080.jpg 1080w, /misty-mountain-panorama-1672.jpg 1672w"
                sizes={panoramaSizes}
                width={1672}
                height={942}
                alt=""
                aria-hidden="true"
                draggable={false}
                fetchPriority="high"
                decoding="async"
              />
            </picture>
            {/* Slow drifting fog over the panorama (decorative, CSS-only). */}
            <div className={styles.mainFog} aria-hidden="true">
              <div className={`${styles.fogLayer} ${styles.fogLayerFar}`} />
              <div className={`${styles.fogLayer} ${styles.fogLayerNear}`} />
            </div>
            <div className={styles.mainTop}>
              <IconButton
                variant="bordered"
                className={styles.collapseToggle}
                label="Toggle sidebar"
                aria-controls="sidebar"
                aria-expanded={!collapsed}
                aria-keyshortcuts="Control+b"
                title="Toggle sidebar (Ctrl+B or Cmd+B)"
                onClick={toggleCollapsed}
              >
                <PanelLeft aria-hidden="true" size={18} />
              </IconButton>
              <SidebarDrawer
                open={drawerOpen}
                onOpenChange={setDrawerOpen}
                activeNav={activeNav}
                onNavSelect={handleNavSelect}
                onThreadSwitched={() => setDrawerOpen(false)}
              />
              <ThemeToggle />
            </div>
            <div className={styles.chatColumn}>
              <ChatPanel />
            </div>
          </main>
        </div>
      </AssistantRuntimeProvider>
    </div>
  )
}

export default App