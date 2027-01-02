import { DropdownMenu } from 'radix-ui'
import { Check, ChevronDown, Moon, Monitor, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useThemeStore, type Theme } from './themeStore'
import styles from './ThemeToggle.module.css'

const ICONS: Record<Theme, typeof Sun> = { system: Monitor, light: Sun, dark: Moon }

const OPTIONS: Array<{ value: Theme; label: string }> = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

export default function ThemeToggle() {
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)
  const [open, setOpen] = useState(false)

  // Ctrl/Cmd+J opens the theme menu (replaces the old cycle shortcut).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'j') return
      // Ctrl+J is a text-editing key inside the composer; never hijack it
      // while the user is typing.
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
      event.preventDefault()
      setOpen((value) => !value)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const Icon = ICONS[theme]

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger
        type="button"
        className={styles.toggle}
        aria-label={`Theme: ${theme}`}
        aria-keyshortcuts="Control+j"
        title="Change theme (Ctrl+J or Cmd+J)"
      >
        <Icon aria-hidden="true" size={18} />
        <ChevronDown aria-hidden="true" size={14} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className={styles.menu} align="end" sideOffset={8}>
          <DropdownMenu.RadioGroup
            value={theme}
            onValueChange={(value) => {
              const option = OPTIONS.find((entry) => entry.value === value)
              if (option) setTheme(option.value)
            }}
          >
            {OPTIONS.map(({ value, label }) => (
              <DropdownMenu.RadioItem key={value} value={value} className={styles.item}>
                <DropdownMenu.ItemIndicator className={styles.indicator}>
                  <Check aria-hidden="true" size={14} />
                </DropdownMenu.ItemIndicator>
                {label}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}