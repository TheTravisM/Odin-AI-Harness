import type { ChatModelAdapter, ChatModelRunOptions, ThreadMessage } from '@assistant-ui/react'
import { EventSourceParserStream } from 'eventsource-parser/stream'
import { z } from 'zod'

// Step 32: the real-API adapter. The browser posts the conversation to
// /api/chat — the Vercel function in api/chat.ts, which holds the LLM
// credentials — and parses the SSE stream with eventsource-parser. Every
// yield carries the FULL text so far, as the assistant-ui runtime expects
// (docs/REFERENCE.md).

// Only the piece of an SSE frame this adapter needs: the delta text of the
// first choice. Anything else in the frame is ignored on purpose.
const deltaSchema = z.object({
  choices: z
    .array(z.object({ delta: z.object({ content: z.string().optional() }) }))
    .optional(),
})

// ThreadMessage carries rich parts (tool calls, attachments); the wire
// format is plain text. Text parts are joined; other part types have no
// OpenAI-compat representation and are dropped — the real adapter is
// text-only.
function toWireMessages(messages: readonly ThreadMessage[]) {
  return messages.map((message) => ({
    role: message.role,
    content: message.content
      .filter((part) => part.type === 'text')
      .map((part) => part.text)
      .join(' '),
  }))
}

function parseDeltaFrame(data: string): string | undefined {
  let json: unknown
  try {
    json = JSON.parse(data)
  } catch {
    // Heartbeats and comment frames are not JSON; skip them.
    return undefined
  }
  const parsed = deltaSchema.safeParse(json)
  return parsed.success ? parsed.data.choices?.[0]?.delta?.content : undefined
}

// AbortError is a DOMException in browsers but extends Error in Node, so
// the name check must not rely on instanceof Error.
function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}

function isAbort(error: unknown, abortSignal: AbortSignal): boolean {
  return abortSignal.aborted && isAbortError(error)
}

export function createApiAdapter(): ChatModelAdapter {
  return {
    async *run({ messages, abortSignal }: ChatModelRunOptions) {
      let response: Response
      try {
        response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: toWireMessages(messages) }),
          signal: abortSignal,
        })
      } catch (error) {
        // A cancelled run ends quietly; anything else is a real failure.
        if (isAbort(error, abortSignal)) return
        throw error
      }

      if (!response.ok) {
        throw new Error(`Chat request failed with status ${response.status}.`)
      }
      if (!response.body) {
        throw new Error('Chat response had no body.')
      }

      let text = ''
      try {
        for await (const event of response.body
          .pipeThrough(new TextDecoderStream())
          .pipeThrough(new EventSourceParserStream())) {
          if (event.data === '[DONE]') return
          const delta = parseDeltaFrame(event.data)
          if (!delta) continue
          text += delta
          yield { content: [{ type: 'text', text }] }
        }
      } catch (error) {
        if (isAbort(error, abortSignal)) return
        throw error
      }
    },
  }
}