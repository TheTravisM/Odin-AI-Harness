import { useEffect } from 'react'
import ThemeToggle from './features/theme/ThemeToggle'
import { applyTheme, useThemeStore } from './features/theme/themeStore'
import styles from './App.module.css'

function App() {
  const theme = useThemeStore((state) => state.theme)

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href="#main-content">
        Skip to content
      </a>
      <div className={styles.card}>
        <header className={styles.header}>
          <h1 className={styles.wordmark}>Odin</h1>
        </header>
        {/* Sidebar region: collapse control arrives in step 07, thread list in step 20. */}
        <aside className={styles.sidebar} aria-label="Sidebar" />
        <main id="main-content" className={styles.main}>
          <div className={styles.mainTop}>
            <ThemeToggle />
          </div>
          <div className={styles.chatColumn}>
            <div className={styles.thread} />
            {/* Composer zone reserved at the bottom; the composer lands in step 12. */}
            <div className={styles.composerZone} />
          </div>
        </main>
      </div>
    </div>
  )
}

export default App