import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Same persist shape as the theme store ({ state: {...}, version }).
export const SIDEBAR_STORAGE_KEY = 'odin-ai-sidebar'

interface SidebarState {
  collapsed: boolean
  toggleCollapsed: () => void
}

export const useSidebarStore = create<SidebarState>()(
  persist(
    (set) => ({
      collapsed: false,
      toggleCollapsed: () => set((state) => ({ collapsed: !state.collapsed })),
    }),
    {
      name: SIDEBAR_STORAGE_KEY,
      version: 0,
      partialize: (state) => ({ collapsed: state.collapsed }),
      // Persisted state is untrusted: only a real boolean is accepted.
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<SidebarState> | undefined
        return {
          ...currentState,
          collapsed:
            typeof persisted?.collapsed === 'boolean'
              ? persisted.collapsed
              : currentState.collapsed,
        }
      },
    },
  ),
)