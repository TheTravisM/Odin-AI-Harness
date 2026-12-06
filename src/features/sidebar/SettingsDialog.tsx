import { Dialog } from '../../components/ui/Dialog'
import { useThemeStore, type Theme } from '../theme/themeStore'
import { usePrefersDark } from '../theme/usePrefersDark'
import styles from './SidebarDialogs.module.css'

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const THEME_LABELS: Record<Theme, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
}

// Settings dialog (step 10): the theme choice plus the current mode, reading
// and writing the same store the theme pill uses.
export default function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)
  const prefersDark = usePrefersDark()

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Settings"
      description="Pick how the interface chooses its colors."
    >
      <fieldset className={styles.themeGroup}>
        <legend className={styles.legend}>Theme</legend>
        {(Object.keys(THEME_LABELS) as Theme[]).map((value) => (
          <label key={value} className={styles.themeOption}>
            <input
              type="radio"
              name="odin-theme"
              checked={theme === value}
              onChange={() => setTheme(value)}
            />
            {THEME_LABELS[value]}
          </label>
        ))}
      </fieldset>
      <p className={styles.currentMode}>
        Current mode: {THEME_LABELS[theme]}
        {theme === 'system'
          ? ` (resolves to ${THEME_LABELS[prefersDark ? 'dark' : 'light']})`
          : ''}
      </p>
    </Dialog>
  )
}