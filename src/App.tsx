import { useEffect } from 'react'
import TokensPreview from './app/TokensPreview'
import ThemeToggle from './features/theme/ThemeToggle'
import { applyTheme, useThemeStore } from './features/theme/themeStore'
import styles from './App.module.css'

function App() {
  const theme = useThemeStore((state) => state.theme)

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#main-content">
        Skip to content
      </a>
      <header className={styles.header}>
        <h1 className={styles.wordmark}>Odin</h1>
        <ThemeToggle />
      </header>
      {/* Sidebar region: collapse control arrives in step 07, thread list in step 20. */}
      <aside className={styles.sidebar} aria-label="Sidebar" />
      <main id="main-content" className={styles.main}>
        <div className={styles.tokensSlot}>
          <TokensPreview />
        </div>
        <div className={styles.chatColumn}>
          <div className={styles.thread} />
          {/* Composer zone reserved at the bottom; the composer lands in step 12. */}
          <div className={styles.composerZone} />
        </div>
      </main>
    </div>
  )
}

export default App