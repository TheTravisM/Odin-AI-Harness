import type { ReactElement } from 'react'

// react-shiki keys cache entries by language, theme and code, so identical
// snippets highlight once and remounts paint straight from the cache. The
// cache is shared for the whole session, so it must be bounded: a long
// session of distinct code blocks would otherwise grow it without limit.
// Eviction is oldest-first (Map preserves insertion order); a cache miss
// just re-highlights, which is cheap compared to unbounded memory.
export const MAX_HIGHLIGHT_CACHE_ENTRIES = 100

export class BoundedHighlightCache extends Map<string, ReactElement> {
  override set(key: string, value: ReactElement): this {
    if (!this.has(key) && this.size >= MAX_HIGHLIGHT_CACHE_ENTRIES) {
      const oldest = this.keys().next().value
      if (oldest !== undefined) this.delete(oldest)
    }
    return super.set(key, value)
  }
}
