import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { BoundedHighlightCache, MAX_HIGHLIGHT_CACHE_ENTRIES } from './highlightCache'

function element(): ReactElement {
  return { type: 'span', key: null, props: {}, _owner: null } as unknown as ReactElement
}

describe('BoundedHighlightCache', () => {
  it('keeps at most MAX_HIGHLIGHT_CACHE_ENTRIES entries, evicting the oldest', () => {
    const cache = new BoundedHighlightCache()
    for (let i = 0; i < MAX_HIGHLIGHT_CACHE_ENTRIES + 5; i += 1) {
      cache.set(`key-${i}`, element())
    }
    expect(cache.size).toBe(MAX_HIGHLIGHT_CACHE_ENTRIES)
    expect(cache.has('key-0')).toBe(false)
    expect(cache.has('key-4')).toBe(false)
    expect(cache.has('key-5')).toBe(true)
    expect(cache.has(`key-${MAX_HIGHLIGHT_CACHE_ENTRIES + 4}`)).toBe(true)
  })

  it('does not evict when overwriting an existing key', () => {
    const cache = new BoundedHighlightCache()
    for (let i = 0; i < MAX_HIGHLIGHT_CACHE_ENTRIES; i += 1) {
      cache.set(`key-${i}`, element())
    }
    cache.set('key-0', element())
    expect(cache.size).toBe(MAX_HIGHLIGHT_CACHE_ENTRIES)
    expect(cache.has('key-0')).toBe(true)
  })
})
