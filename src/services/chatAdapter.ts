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
export const chatAdapter =
  import.meta.env.VITE_USE_MOCK === 'false'
    ? createApiAdapter()
    : createMockAdapter()

// Attachment support for the composer (step 14): images and text documents,
// which also filters the paperclip's file picker and enables drag-and-drop.
// The mock chat adapter ignores attachment content, so files never leave the
// page. Step 32 may swap these for real upload adapters.
export const attachmentAdapter = new CompositeAttachmentAdapter([
  new SimpleImageAttachmentAdapter(),
  new SimpleTextAttachmentAdapter(),
])