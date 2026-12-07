import { THREAD_STORAGE_PREFIX } from './useOdinRuntime'

// Step 22: the active thread rides in the URL (?thread=<id>) so a reload
// restores the conversation the thread-list runtime would otherwise reset.
// history.replaceState keeps the session history clean — opening threads
// should not stack back-button entries.
export function readThreadIdFromUrl(): string | undefined {
  return new URLSearchParams(window.location.search).get('thread') ?? undefined
}

export function writeThreadIdToUrl(threadId: string | undefined): void {
  const url = new URL(window.location.href)
  if (threadId) {
    url.searchParams.set('thread', threadId)
  } else {
    url.searchParams.delete('thread')
  }
  window.history.replaceState(window.history.state, '', url)
}

// A URL can outlive the thread it names: the conversation may have been
// deleted (here or in another tab) or the storage cleared. Handing a stale
// id to the runtime would make it switch to a thread the list never loads,
// so the id is validated against the stored thread metadata first; anything
// unrecognized falls back to a new chat. Storage that refuses access simply
// knows no threads, which validates the same way.
export function threadIdExists(threadId: string): boolean {
  let raw: string | null
  try {
    raw = localStorage.getItem(`${THREAD_STORAGE_PREFIX}threads`)
  } catch {
    return false
  }
  if (raw === null) return false
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return false
    return parsed.some(
      (entry): boolean =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as { remoteId?: unknown }).remoteId === threadId,
    )
  } catch {
    return false
  }
}