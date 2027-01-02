import { useShikiHighlighter } from 'react-shiki/web'
import type { SyntaxHighlighterProps } from '@assistant-ui/react-markdown'
import { useThemeStore } from '../theme/themeStore'
import { usePrefersDark } from '../theme/usePrefersDark'
import { BoundedHighlightCache } from './highlightCache'

// Shared by every code block in the thread: react-shiki keys cache entries
// by language, theme and code, so identical snippets highlight once and
// remounts (e.g. returning from the History/Saved placeholder views) paint
// straight from the cache instead of re-running the async highlighter.
// Bounded so a long session of distinct snippets cannot grow it forever.
const highlightCache = new BoundedHighlightCache()

// Resolved app scheme: the explicit choice wins; "system" follows the OS.
function useResolvedDark(): boolean {
  const theme = useThemeStore((s) => s.theme)
  const prefersDark = usePrefersDark()
  return theme === 'dark' || (theme === 'system' && prefersDark)
}

// This module is the only place that imports react-shiki, and CodeBlock.tsx
// pulls it in with a dynamic import — the highlighter lands in its own
// chunk instead of the main bundle.
export default function ShikiCode({
  components: { Pre, Code },
  language,
  code,
}: SyntaxHighlighterProps) {
  const dark = useResolvedDark()
  // The hook highlights asynchronously: it returns null until the lazily
  // created shiki instance is ready, then re-renders with the result.
  // Unknown languages fall back to plaintext inside react-shiki rather
  // than throwing.
  const highlighted = useShikiHighlighter(
    code,
    language || 'plaintext',
    dark ? 'github-dark' : 'github-light',
    {
      // Pure-JS regex engine: no WASM fetch, so tests and offline use
      // behave identically to the browser.
      engine: 'javascript',
      // Throttle re-highlights while the fence streams in token by token;
      // the first highlight still runs immediately, only rapid follow-ups
      // are coalesced into this window.
      delay: 200,
      cache: highlightCache,
    },
  )
  // Until the highlighter is ready, show the plain fallback through the
  // assistant-ui slots so layout and CSS match the highlighted output.
  if (highlighted == null) {
    return (
      <Pre>
        <Code>{code}</Code>
      </Pre>
    )
  }
  return highlighted
}