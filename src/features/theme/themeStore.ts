import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'system' | 'light' | 'dark'

// The inline anti-flash script in index.html reads this key and the
// { state: { theme }, version } shape that zustand persist writes.
export const THEME_STORAGE_KEY = 'odin-ai-theme'

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: THEME_STORAGE_KEY,
      version: 0,
      partialize: (state) => ({ theme: state.theme }),
    },
  ),
)

export function applyTheme(theme: Theme): void {
  // Apply synchronously, never inside a view transition: Chrome drops
  // `color-scheme` changes made in a startViewTransition update callback,
  // leaving the light-dark() tokens resolved against the OS preference
  // while the panorama (React state) follows the app theme. The swap is
  // instant instead of crossfaded, but the two mechanisms can no longer
  // disagree.
  if (theme === 'system') {
    // tokens.css sets `color-scheme: light dark` on :root, so with no
    // inline override the OS preference decides for the system theme.
    document.documentElement.style.removeProperty('color-scheme')
  } else {
    document.documentElement.style.colorScheme = theme
  }
}