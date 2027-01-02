import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { THEME_STORAGE_KEY, applyTheme, useThemeStore } from './themeStore'

describe('theme store', () => {
  beforeEach(() => {
    localStorage.clear()
    useThemeStore.setState({ theme: 'system' })
  })

  it('defaults to the system theme', () => {
    expect(useThemeStore.getState().theme).toBe('system')
  })

  it('updates the theme through setTheme', () => {
    useThemeStore.getState().setTheme('dark')
    expect(useThemeStore.getState().theme).toBe('dark')
  })

  it('persists the theme in the shape the anti-flash script reads', () => {
    useThemeStore.getState().setTheme('dark')
    const stored: unknown = JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) ?? 'null')
    expect(stored).toEqual({ state: { theme: 'dark' }, version: 0 })
  })

  it('rehydrates a saved choice, so it survives reload', async () => {
    useThemeStore.setState({ theme: 'system' })
    localStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ state: { theme: 'light' }, version: 0 }),
    )
    await useThemeStore.persist.rehydrate()
    expect(useThemeStore.getState().theme).toBe('light')
  })

  it('falls back to system when the persisted theme is not a known value', async () => {
    useThemeStore.setState({ theme: 'system' })
    localStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ state: { theme: 'neon' }, version: 0 }),
    )
    await useThemeStore.persist.rehydrate()
    expect(useThemeStore.getState().theme).toBe('system')
  })

  it('ignores a persisted entry with no theme at all', async () => {
    useThemeStore.setState({ theme: 'system' })
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify({ state: {}, version: 0 }))
    await useThemeStore.persist.rehydrate()
    expect(useThemeStore.getState().theme).toBe('system')
  })
})

describe('applyTheme', () => {
  afterEach(() => {
    document.documentElement.style.removeProperty('color-scheme')
  })

  it('sets color-scheme on the root element', () => {
    applyTheme('dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')
    applyTheme('light')
    expect(document.documentElement.style.colorScheme).toBe('light')
  })

  it('removes the inline override for the system theme', () => {
    applyTheme('dark')
    applyTheme('system')
    expect(document.documentElement.style.getPropertyValue('color-scheme')).toBe('')
  })

  it('applies synchronously even when the View Transitions API exists', () => {
    // Chrome drops color-scheme changes made inside a startViewTransition
    // update callback, so applyTheme must not route through it.
    const startViewTransition = vi.fn<() => void>()
    Object.defineProperty(document, 'startViewTransition', {
      value: startViewTransition,
      configurable: true,
      writable: true,
    })
    try {
      applyTheme('dark')
      expect(startViewTransition).not.toHaveBeenCalled()
      expect(document.documentElement.style.colorScheme).toBe('dark')
    } finally {
      Reflect.deleteProperty(document, 'startViewTransition')
    }
  })
})