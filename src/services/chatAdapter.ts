import {
  CompositeAttachmentAdapter,
  SimpleImageAttachmentAdapter,
  SimpleTextAttachmentAdapter,
} from '@assistant-ui/react'
import { createApiAdapter } from './apiAdapter'
import { createMockAdapter } from './mockAdapter'

// The adapter the runtime uses (step 13 wires it into useLocalRuntime).
// Step 32: VITE_USE_MOCK picks between the two at load time. Unset (the
// default) keeps the mock, so the app runs with no environment variables
// at all; VITE_USE_MOCK=false switches to the real /api/chat adapter.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
export const isLiveApi = !USE_MOCK

export const chatAdapter = USE_MOCK ? createMockAdapter() : createApiAdapter()

// Attachment support for the composer (step 14): images and text documents,
// which also filters the paperclip's file picker and enables drag-and-drop.
// Attachments are mock-only: the real adapter is text-only (api/chat.ts
// accepts plain text messages), so in live mode the runtime registers no
// attachment adapter and ChatPanel hides the paperclip instead of letting
// files be attached and then silently dropped.
export const attachmentAdapter = new CompositeAttachmentAdapter([
  new SimpleImageAttachmentAdapter(),
  new SimpleTextAttachmentAdapter(),
])