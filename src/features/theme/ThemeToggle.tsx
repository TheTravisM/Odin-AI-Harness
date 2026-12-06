import { Moon, Sun } from 'lucide-react'
import { useEffect } from 'react'
import { nextTheme, useThemeStore, type Theme } from './themeStore'
import { usePrefersDark } from './usePrefersDark'
import styles from './ThemeToggle.module.css'

const LABELS: Record<Theme, string> = { system: 'system', light: 'light', dark: 'dark' }

export default function ThemeToggle() {
  const theme = useThemeStore((state) => state.theme)
  const cycleTheme = useThemeStore((state) => state.cycleTheme)
  const prefersDark = usePrefersDark()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'j') {
        event.preventDefault()
        cycleTheme()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [cycleTheme])

  // The icon mirrors the resolved scheme, so it follows the OS while
  // "system" is selected.
  const resolved: 'light' | 'dark' =
    theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme
  const Icon = resolved === 'light' ? Sun : Moon
  const description = theme === 'system' ? `system, currently ${resolved}` : LABELS[theme]

  return (
    <button
      type="button"
      className={styles.toggle}
      onClick={cycleTheme}
      aria-label={`Theme: ${description}. Switch to ${LABELS[nextTheme(theme)]}`}
      title="Cycle theme (Ctrl+J or Cmd+J)"
    >
      <Icon aria-hidden="true" size={20} />
    </button>
  )
}