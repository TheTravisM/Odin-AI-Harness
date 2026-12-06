import {
  CompositeAttachmentAdapter,
  SimpleImageAttachmentAdapter,
  SimpleTextAttachmentAdapter,
} from '@assistant-ui/react'
import { createMockAdapter } from './mockAdapter'

// The adapter the runtime uses (step 13 wires it into useLocalRuntime).
// Step 32 swaps this export for the real API-backed adapter behind
// /api/chat; nothing else in the app imports mockAdapter directly.
export const chatAdapter = createMockAdapter()

// Attachment support for the composer (step 14): images and text documents,
// which also filters the paperclip's file picker and enables drag-and-drop.
// The mock chat adapter ignores attachment content, so files never leave the
// page. Step 32 may swap these for real upload adapters.
export const attachmentAdapter = new CompositeAttachmentAdapter([
  new SimpleImageAttachmentAdapter(),
  new SimpleTextAttachmentAdapter(),
])