import { afterEach, describe, expect, it, vi } from 'vitest'
import { createThreadStorage } from './threadStorage'

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('createThreadStorage', () => {
  it('reads and writes through localStorage while it works', async () => {
    const storage = createThreadStorage()
    await storage.setItem('odin:threads', '[]')
    expect(localStorage.getItem('odin:threads')).toBe('[]')
    expect(await storage.getItem('odin:threads')).toBe('[]')
    await storage.removeItem('odin:threads')
    expect(localStorage.getItem('odin:threads')).toBeNull()
    expect(await storage.getItem('odin:threads')).toBeNull()
  })

  it('falls back to memory when localStorage access throws', async () => {
    // jsdom always provides localStorage, so simulate an environment where
    // merely touching the global fails (no storage at all).
    vi.stubGlobal('localStorage', undefined)
    const storage = createThreadStorage()
    await storage.setItem('odin:a', '1')
    await storage.setItem('odin:b', '2')
    expect(await storage.getItem('odin:a')).toBe('1')
    expect(await storage.getItem('odin:b')).toBe('2')
    await storage.removeItem('odin:a')
    expect(await storage.getItem('odin:a')).toBeNull()
    expect(await storage.getItem('odin:b')).toBe('2')
  })

  it('stays in memory once a write fails, even if reads would succeed', async () => {
    // A quota-exceeded write is the realistic failure: reads keep working,
    // but the wrapper must not keep trusting a store that rejects writes.
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: () => {
        throw new DOMException('quota exceeded', 'QuotaExceededError')
      },
      removeItem: (key: string) => {
        store.delete(key)
      },
    })
    const storage = createThreadStorage()
    await storage.setItem('odin:a', '1')
    // The failed write landed in memory, not the broken store…
    expect(store.has('odin:a')).toBe(false)
    // …and later reads come from memory, never the (working) store.
    store.set('odin:a', 'stale')
    expect(await storage.getItem('odin:a')).toBe('1')
  })

  it('gives each instance an independent memory fallback', async () => {
    vi.stubGlobal('localStorage', undefined)
    const first = createThreadStorage()
    const second = createThreadStorage()
    await first.setItem('odin:a', '1')
    expect(await second.getItem('odin:a')).toBeNull()
  })
})