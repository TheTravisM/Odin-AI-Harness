# Verified reference code
This compiled and ran in a Vite react-ts project on 2026-12-03 (sending a message, streaming a reply, and saving the thread). Reopening the thread after reload restores it; a reload alone starts a new chat.
Versions: @assistant-ui/react 0.15.38, @assistant-ui/core 0.3.38, react 19.3, vite 8.4, typescript 7.0.

`createLocalStorageAdapter` and `createSimpleTitleAdapter` come from `@assistant-ui/core/react`, NOT `@assistant-ui/react`.
In `run`, every `yield` must contain the FULL text so far, not only the new piece.
This library changes often: keep the lockfile and do not upgrade mid-plan.

```tsx
import { useMemo } from 'react'
import {
  AssistantRuntimeProvider, useLocalRuntime, useRemoteThreadListRuntime,
  ThreadPrimitive, ComposerPrimitive, MessagePrimitive, ThreadListPrimitive, ThreadListItemPrimitive, AuiIf, type ChatModelAdapter,
} from '@assistant-ui/react'
import { createLocalStorageAdapter, createSimpleTitleAdapter } from '@assistant-ui/core/react'
import { MarkdownTextPrimitive } from '@assistant-ui/react-markdown'
import remarkGfm from 'remark-gfm'

const mock: ChatModelAdapter = {
  async *run({ abortSignal }) {
    let text = ''
    for (const w of 'Hello from **Odin**'.split(' ')) {
      if (abortSignal.aborted) return
      await new Promise((r) => setTimeout(r, 30))
      text += w + ' '
      yield { content: [{ type: 'text', text }] }
    }
  },
}
const storage = {
  getItem: async (k: string) => localStorage.getItem(k),
  setItem: async (k: string, v: string) => localStorage.setItem(k, v),
  removeItem: async (k: string) => localStorage.removeItem(k),
}
const Markdown = () => <MarkdownTextPrimitive remarkPlugins={[remarkGfm]} />
const Message = () => (
  <MessagePrimitive.Root><MessagePrimitive.Parts components={{ Text: Markdown }} /></MessagePrimitive.Root>
)
const Item = () => (
  <ThreadListItemPrimitive.Root><ThreadListItemPrimitive.Trigger><ThreadListItemPrimitive.Title fallback="New chat" /></ThreadListItemPrimitive.Trigger></ThreadListItemPrimitive.Root>
)
export default function App() {
  const adapter = useMemo(() => createLocalStorageAdapter({ storage, prefix: 'odin:', titleGenerator: createSimpleTitleAdapter() }), [])
  const runtime = useRemoteThreadListRuntime({ runtimeHook: () => useLocalRuntime(mock), adapter })
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ThreadListPrimitive.Root><ThreadListPrimitive.New>New</ThreadListPrimitive.New><ThreadListPrimitive.Items components={{ ThreadListItem: Item }} /></ThreadListPrimitive.Root>
      <ThreadPrimitive.Root>
        <ThreadPrimitive.Viewport>
          <AuiIf condition={(s) => s.thread.isEmpty}><p>Ask Odin</p></AuiIf>
          <ThreadPrimitive.Messages components={{ Message }} />
        </ThreadPrimitive.Viewport>
        <ComposerPrimitive.Root>
          <ComposerPrimitive.Input aria-label="Message" />
          <AuiIf condition={(s) => !s.thread.isRunning}><ComposerPrimitive.Send>Send</ComposerPrimitive.Send></AuiIf>
          <AuiIf condition={(s) => s.thread.isRunning}><ComposerPrimitive.Cancel>Stop</ComposerPrimitive.Cancel></AuiIf>
        </ComposerPrimitive.Root>
      </ThreadPrimitive.Root>
    </AssistantRuntimeProvider>
  )
}

```

Other exported primitives: `ActionBarPrimitive` (Copy, Reload, Edit), `BranchPickerPrimitive`, `ErrorPrimitive`, `SuggestionPrimitive`, `ThreadPrimitive.ScrollToBottom`, `ThreadListItemPrimitive` (Archive, Delete).
