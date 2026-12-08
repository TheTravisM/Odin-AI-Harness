// Scratch verification for step 26: what the local runtime does on a
// human-in-the-loop pause and resume. Run: node .qwen\tmp\verify-hitl.mjs
import {
  MessageRepository,
  shouldContinue,
  toMessagePartStatus,
} from '@assistant-ui/core/internal'

const repo = new MessageRepository()
const msg = (id, role, content, status) => ({
  id,
  role,
  content,
  status,
  createdAt: new Date(),
  metadata: {},
})

repo.addOrUpdateMessage(null, msg('root', 'user', [], { type: 'complete' }))
repo.addOrUpdateMessage('root', msg('user1', 'user', [], { type: 'complete' }))

const pausedCall = { type: 'tool-call', toolCallId: 'c1', toolName: 'risky', args: {} }
const pausedAsst = msg(
  'asst1',
  'assistant',
  [pausedCall],
  { type: 'requires-action', reason: 'tool-calls' },
)
repo.addOrUpdateMessage('user1', pausedAsst)

console.log('getMessages(user1) ids:', repo.getMessages('user1').map((m) => m.id))
console.log('getMessages(asst1) ids:', repo.getMessages('asst1').map((m) => m.id))
console.log('head id:', repo.head?.current?.id)

// shouldContinue: the pause predicate the run loop consults.
console.log('shouldContinue(paused human tool):', shouldContinue(pausedAsst, ['risky']))
const settledAsst = msg(
  'asst1',
  'assistant',
  [{ ...pausedCall, result: { approved: true } }],
  { type: 'requires-action', reason: 'tool-calls' },
)
console.log('shouldContinue(settled human tool):', shouldContinue(settledAsst, ['risky']))
console.log('shouldContinue(settled, NOT human tool):', shouldContinue(settledAsst, []))

// Part status derivation: what the trace card sees.
console.log(
  'part status (no result, requires-action message):',
  JSON.stringify(toMessagePartStatus(pausedAsst, 0, pausedAsst.content[0])),
)
console.log(
  'part status (settled, requires-action message):',
  JSON.stringify(toMessagePartStatus(settledAsst, 0, settledAsst.content[0])),
)