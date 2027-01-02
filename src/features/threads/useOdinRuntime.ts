import { useMemo } from 'react'
import {
  useLocalRuntime,
  useRemoteThreadListRuntime,
} from '@assistant-ui/react'
import {
  createLocalStorageAdapter,
  createSimpleTitleAdapter,
} from '@assistant-ui/core/react'
import { USE_MOCK, attachmentAdapter, chatAdapter } from '../../services/chatAdapter'
import { createThreadStorage } from '../../services/threadStorage'

// Step 21: conversations persist to localStorage through the thread-list
// adapter. The `odin:` prefix keeps the keys out of anyone else's storage,
// and the adapter reference must stay stable across renders — a new object
// counts as a different store and cancels in-flight mutations — so it is
// built exactly once. Storage that refuses persistence degrades to an
// in-memory map for the session (see services/threadStorage).
// Exported so threadUrl.ts can validate ?thread= ids against the stored list.
export const THREAD_STORAGE_PREFIX = 'odin:'

// Step 22: the runtime lives at the app root so the sidebar thread list and
// the chat panel share one store. `threadId` in, `onThreadIdChange` out is
// the controlled pattern the library documents for URL-based routing: the
// runtime switches threads when the id changes and never echoes a change it
// did not initiate, so the owner only mirrors what it emits.
export function useOdinRuntime(
  threadId?: string,
  onThreadIdChange?: (threadId: string | undefined) => void,
) {
  const listAdapter = useMemo(
    () =>
      createLocalStorageAdapter({
        storage: createThreadStorage(),
        prefix: THREAD_STORAGE_PREFIX,
        titleGenerator: createSimpleTitleAdapter(),
      }),
    [],
  )
  // `threadId` picks the thread to display; `undefined` starts a new one.
  // Step 26: the erase_rune_stones tool is a human-in-the-loop tool — a run
  // that ends on its unsettled call pauses instead of continuing, until the
  // trace card settles it with addResult().
  return useRemoteThreadListRuntime({
    runtimeHook: () =>
      useLocalRuntime(chatAdapter, {
        // Attachments are mock-only (see services/chatAdapter): the live
        // adapter is text-only, so registering the adapter there would let
        // files be attached and then silently dropped on send.
        adapters: USE_MOCK ? { attachments: attachmentAdapter } : {},
        unstable_humanToolNames: ['erase_rune_stones'],
      }),
    adapter: listAdapter,
    threadId,
    onThreadIdChange,
  })
}