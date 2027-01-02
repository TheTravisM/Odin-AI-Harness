import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Same persist shape as the sidebar/theme stores ({ state: {...}, version }).
export const STARRED_STORAGE_KEY = 'odin-ai-starred'

// Starred conversations (step 23), keyed by the thread's remote id — the id
// the localStorage adapter persists threads under, so the star survives a
// reload. Only key presence matters; the value is a placeholder. Stars are
// UI preference state, not conversation data, so they live here rather than
// in the thread metadata the library also exposes.
interface StarredState {
  starred: Record<string, true>
  toggleStarred: (remoteId: string) => void
  removeStarred: (remoteId: string) => void
}

export const useStarredStore = create<StarredState>()(
  persist(
    (set) => ({
      starred: {},
      toggleStarred: (remoteId) =>
        set((state) => {
          const starred = { ...state.starred }
          if (remoteId in starred) {
            delete starred[remoteId]
          } else {
            starred[remoteId] = true
          }
          return { starred }
        }),
      // Deleting a conversation drops its star, so the store cannot fill
      // with ids no thread will ever carry again.
      removeStarred: (remoteId) =>
        set((state) => {
          if (!(remoteId in state.starred)) return state
          const starred = { ...state.starred }
          delete starred[remoteId]
          return { starred }
        }),
    }),
    {
      name: STARRED_STORAGE_KEY,
      version: 0,
      partialize: (state) => ({ starred: state.starred }),
      // Persisted state is untrusted: keep only string keys whose value is
      // exactly `true`, so a malformed entry cannot poison the saved list.
      merge: (persistedState, currentState) => {
        const raw = (persistedState as Partial<StarredState> | undefined)?.starred
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return currentState
        const starred: Record<string, true> = {}
        for (const [key, value] of Object.entries(raw)) {
          if (value === true) starred[key] = true
        }
        return { ...currentState, starred }
      },
    },
  ),
)