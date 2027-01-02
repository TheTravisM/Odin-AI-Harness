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

type ParsedFrame =
  | { kind: 'delta'; text: string }
  | { kind: 'error'; message: string }
  | undefined

// An upstream error frame (OpenAI-compatible providers send
// {"error": {"message": ...}} mid-stream) must surface as a run error —
// ignoring it would render a truncated or empty reply as if it finished.
const errorSchema = z.object({
  error: z.object({ message: z.string() }),
})

function parseFrame(data: string): ParsedFrame {
  let json: unknown
  try {
    json = JSON.parse(data)
  } catch {
    // Heartbeats and comment frames are not JSON; skip them.
    return undefined
  }
  const error = errorSchema.safeParse(json)
  if (error.success) return { kind: 'error', message: error.data.error.message }
  const parsed = deltaSchema.safeParse(json)
  const text = parsed.success ? parsed.data.choices?.[0]?.delta?.content : undefined
  return text === undefined ? undefined : { kind: 'delta', text }
}

// /api/chat answers errors as JSON { error }; prefer that message over the
// bare status so the error notice reads like a sentence, not a code.
async function readErrorMessage(response: Response): Promise<string> {
  try {
    const parsed: unknown = JSON.parse(await response.text())
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as { error?: unknown }).error === 'string'
    ) {
      return (parsed as { error: string }).error
    }
  } catch {
    // Non-JSON error body: fall through to the status message.
  }
  return `Chat request failed with status ${response.status}.`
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
        throw new Error(await readErrorMessage(response))
      }
      if (!response.body) {
        throw new Error('Chat response had no body.')
      }

      let text = ''
      try {
        for await (const event of response.body
          .pipeThrough(new TextDecoderStream())
          .pipeThrough(new EventSourceParserStream())) {
          if (event.data === '[DONE]') break
          const frame = parseFrame(event.data)
          if (!frame) continue
          if (frame.kind === 'error') throw new Error(frame.message)
          text += frame.text
          yield { content: [{ type: 'text', text }] }
        }
        // A stream that ends without a single token is a failure, not an
        // empty answer — surface it so the error notice shows instead of a
        // blank bubble.
        if (text.trim() === '') {
          throw new Error('The LLM returned an empty reply.')
        }
      } catch (error) {
        if (isAbort(error, abortSignal)) return
        throw error
      }
    },
  }
}