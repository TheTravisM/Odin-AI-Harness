// The assistant's markdown renderer, split into its own chunk (step 31):
// ChatPanel lazy-loads this module, so the react-markdown + remark-gfm
// stack stays out of the initial bundle until the first reply needs it.
// Raw HTML stays unparsed on purpose — react-markdown escapes it, which is
// what step 17's doc asks for.
import type { ComponentPropsWithoutRef } from 'react'
import { MarkdownTextPrimitive } from '@assistant-ui/react-markdown'
import remarkGfm from 'remark-gfm'
import { CodeBlockHeader, CodeBlockHighlighter } from './CodeBlock'
import styles from './ChatPanel.module.css'

function MarkdownLink({ children, ...rest }: ComponentPropsWithoutRef<'a'>) {
  return (
    <a {...rest} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}

// Wide tables scroll inside their own box instead of stretching the bubble.
function MarkdownTable({
  children,
  ...rest
}: ComponentPropsWithoutRef<'table'>) {
  return (
    <div className={styles.tableScroll}>
      <table {...rest}>{children}</table>
    </div>
  )
}

// Module-level identities keep the markdown renderer's memo comparisons happy.
// Code blocks (step 18): the header slot adds the language label and copy
// button; the highlighter slot lazy-loads react-shiki (own chunk).
const remarkPlugins = [remarkGfm]
const markdownComponents = {
  a: MarkdownLink,
  table: MarkdownTable,
  SyntaxHighlighter: CodeBlockHighlighter,
  CodeHeader: CodeBlockHeader,
}

export function Markdown() {
  return (
    <MarkdownTextPrimitive
      className={styles.markdown}
      remarkPlugins={remarkPlugins}
      components={markdownComponents}
    />
  )
}