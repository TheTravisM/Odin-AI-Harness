import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type {
  CodeHeaderProps,
  SyntaxHighlighterProps,
} from '@assistant-ui/react-markdown'
import { Check, Copy } from 'lucide-react'
import styles from './ChatPanel.module.css'

// navigator.clipboard requires a secure context; the execCommand path keeps
// the button working on plain-http LAN dev.
async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fall through to the legacy path below.
    }
  }
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.append(textarea)
  textarea.select()
  const ok = document.execCommand('copy')
  textarea.remove()
  return ok
}

// CodeHeader slot: the language label and copy button fused onto the top of
// every fenced block (assistant-ui renders it right before the
// SyntaxHighlighter slot).
export function CodeBlockHeader({ language, code }: CodeHeaderProps) {
  const [copied, setCopied] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Clear the "Copied" timer on unmount so a block removed mid-feedback
  // never schedules a state update on an unmounted tree.
  useEffect(
    () => () => {
      if (timeoutRef.current != null) clearTimeout(timeoutRef.current)
    },
    [],
  )

  const handleCopy = () => {
    void copyToClipboard(code).then((ok) => {
      if (!ok) return
      setCopied(true)
      if (timeoutRef.current != null) clearTimeout(timeoutRef.current)
      timeoutRef.current = setTimeout(() => setCopied(false), 2000)
    })
  }

  const label = copied ? 'Copied' : 'Copy code'
  return (
    <div className={styles.codeHeader}>
      <span className={styles.codeLang}>{language || 'text'}</span>
      <button
        type="button"
        className={styles.copyButton}
        aria-label={label}
        title={label}
        onClick={handleCopy}
      >
        {copied ? (
          <Check aria-hidden="true" size={14} />
        ) : (
          <Copy aria-hidden="true" size={14} />
        )}
      </button>
    </div>
  )
}

// SyntaxHighlighter slot: react-shiki is pulled in with a dynamic import so
// the highlighter lands in its own bundle chunk instead of the main one.
// Until the chunk and the async highlighter are ready, render the plain
// fallback through the assistant-ui slots so the card chrome and CSS stay
// identical while highlighting catches up.
const ShikiCode = lazy(() => import('./ShikiCode'))

export function CodeBlockHighlighter({
  components: { Pre, Code },
  language,
  code,
}: SyntaxHighlighterProps) {
  return (
    <Suspense
      fallback={
        <Pre>
          <Code>{code}</Code>
        </Pre>
      }
    >
      <ShikiCode language={language} code={code} components={{ Pre, Code }} />
    </Suspense>
  )
}