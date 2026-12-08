import { useState } from 'react'
import { useAui } from '@assistant-ui/react'
import {
  BookOpen,
  Bug,
  ChevronDown,
  CodeXml,
  FileText,
  Hourglass,
  Lightbulb,
  ShieldAlert,
  Snail,
  Sparkles,
  Stone,
  type LucideIcon,
} from 'lucide-react'
import { Logo } from '../../components/brand/Logo'
import { DiamondDivider } from '../../components/ui/DiamondDivider'
import styles from './ChatPanel.module.css'

interface Suggestion {
  label: string
  prompt: string
  Icon: LucideIcon
}

// The four suggestion chips from the reference (DESIGN.md). The Write Code
// prompt carries the mock adapter's `code` keyword, so the chip demos the
// syntax-highlighted reply; the others stream the default reply.
const PRIMARY_SUGGESTIONS: readonly Suggestion[] = [
  {
    label: 'Write Code',
    prompt: 'Write a code example: a TypeScript function that greets by name.',
    Icon: CodeXml,
  },
  {
    label: 'Explain Concepts',
    prompt: 'Explain a concept in plain language.',
    Icon: Lightbulb,
  },
  {
    label: 'Summarize',
    prompt: 'Summarize the key points of a topic.',
    Icon: FileText,
  },
  {
    label: 'Brainstorm',
    prompt: 'Brainstorm ideas for a weekend project.',
    Icon: Sparkles,
  },
]

// Smaller secondary chips for every mock adapter demo scenario, so the demo
// can show each one without typing keywords. They hide behind the
// "Demo scenarios" disclosure so the primary row matches the reference
// exactly. Each prompt carries exactly one scenario keyword (and none of the
// earlier keywords detectScenario checks first).
const SCENARIO_SUGGESTIONS: readonly Suggestion[] = [
  { label: 'Slow reply', prompt: 'Show me the slow scenario.', Icon: Snail },
  { label: 'Error demo', prompt: 'Show me the error scenario.', Icon: Bug },
  { label: 'Long reply', prompt: 'Show me the long scenario.', Icon: BookOpen },
  { label: 'Wait demo', prompt: 'Show me the wait scenario.', Icon: Hourglass },
  { label: 'Tool trace', prompt: 'Show me the tool scenario.', Icon: Stone },
  // Step 26: the approval chip's prompt carries the `approve` keyword —
  // note "approval" does NOT contain it as a substring — so the run pauses
  // on the risky call until Approve or Reject is clicked.
  { label: 'Approval flow', prompt: 'Approve the risky action.', Icon: ShieldAlert },
]

// Welcome empty state (step 24): the reference's centered column — the mark,
// "Welcome to Odin" with the brand name in the display face, the subtitle,
// the diamond divider, and the suggestion chips. ChatPanel gates this on
// thread.isEmpty, so it disappears once the first message lands.
export function WelcomeState() {
  const aui = useAui()
  // The demo chips stay collapsed by default: the welcome column matches
  // the reference's primary row, and the demo scenarios sit one click away.
  const [showScenarios, setShowScenarios] = useState(false)
  // One-click send through the composer itself: setText fills the draft and
  // send dispatches it — the same store path the Send button uses, so the
  // message lands in the thread and the persisted list like any typed one.
  const sendSuggestion = (prompt: string) => {
    aui.thread.composer().setText(prompt)
    aui.thread.composer().send()
  }
  return (
    <div className={styles.welcome}>
      {/* Step 27: the ambient Norse touch — a slow aurora glow drifting
          behind the column. aria-hidden decoration; CSS owns the look. */}
      <span aria-hidden="true" className={styles.aurora} />
      <Logo size="lg" />
      <h2 className={styles.welcomeHeading}>
        Welcome to <span className={styles.welcomeBrand}>Odin</span>
      </h2>
      <p className={styles.welcomeSubtitle}>Ask anything. Explore without limits.</p>
      <div className={styles.welcomeDivider}>
        <DiamondDivider />
      </div>
      <div className={styles.welcomeChips}>
        {PRIMARY_SUGGESTIONS.map(({ label, prompt, Icon }) => (
          <button
            key={label}
            type="button"
            className={styles.suggestionChip}
            onClick={() => sendSuggestion(prompt)}
          >
            <Icon aria-hidden="true" size={16} />
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={styles.scenariosToggle}
        aria-expanded={showScenarios}
        onClick={() => setShowScenarios((open) => !open)}
      >
        Demo scenarios
        <ChevronDown aria-hidden="true" size={14} className={styles.scenariosChevron} />
      </button>
      {showScenarios && (
        <div className={styles.welcomeScenarios}>
          {SCENARIO_SUGGESTIONS.map(({ label, prompt, Icon }) => (
            <button
              key={label}
              type="button"
              className={styles.scenarioChip}
              onClick={() => sendSuggestion(prompt)}
            >
              <Icon aria-hidden="true" size={13} />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}