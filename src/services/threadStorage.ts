import type { AsyncStorageLike } from '@assistant-ui/core/react'

// localStorage access throws when the browser refuses persistence (private
// mode, disabled storage, sandboxed iframe). The wrapper treats the first
// refusal as permanent and serves the rest of the session from an in-memory
// map instead, so the thread list keeps working — threads just won't survive
// a reload in that case. A factory keeps each instance's state independent
// (tests and future multi-store setups get a clean slate per call).
export function createThreadStorage(): AsyncStorageLike {
  let persistent = true
  const memory = new Map<string, string>()

  return {
    async getItem(key) {
      if (persistent) {
        try {
          return localStorage.getItem(key)
        } catch {
          persistent = false
        }
      }
      return memory.get(key) ?? null
    },

    async setItem(key, value) {
      if (persistent) {
        try {
          localStorage.setItem(key, value)
          return
        } catch {
          persistent = false
        }
      }
      memory.set(key, value)
    },

    async removeItem(key) {
      if (persistent) {
        try {
          localStorage.removeItem(key)
          return
        } catch {
          persistent = false
        }
      }
      memory.delete(key)
    },
  }
}