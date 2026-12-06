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
    <main>
      <div className={styles.topBar}>
        <h1 className={styles.wordmark}>Odin AI</h1>
        <ThemeToggle />
      </div>
      <TokensPreview />
    </main>
  )
}

export default App