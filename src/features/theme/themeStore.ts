import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'system' | 'light' | 'dark'

// The inline anti-flash script in index.html reads this key and the
// { state: { theme }, version } shape that zustand persist writes.
export const THEME_STORAGE_KEY = 'odin-ai-theme'

const NEXT_THEME: Record<Theme, Theme> = {
  system: 'light',
  light: 'dark',
  dark: 'system',
}

export function nextTheme(theme: Theme): Theme {
  return NEXT_THEME[theme]
}

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
  cycleTheme: () => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
      cycleTheme: () => set({ theme: nextTheme(get().theme) }),
    }),
    {
      name: THEME_STORAGE_KEY,
      version: 0,
      partialize: (state) => ({ theme: state.theme }),
    },
  ),
)

export function applyTheme(theme: Theme): void {
  const update = () => {
    if (theme === 'system') {
      // tokens.css sets `color-scheme: light dark` on :root, so with no
      // inline override the OS preference decides for the system theme.
      document.documentElement.style.removeProperty('color-scheme')
    } else {
      document.documentElement.style.colorScheme = theme
    }
  }
  if (typeof document.startViewTransition === 'function') {
    // The "theme" type lets future CSS target scheme swaps distinctly
    // from navigation transitions.
    document.startViewTransition({ update, types: ['theme'] })
  } else {
    update()
  }
}