import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { THEME_STORAGE_KEY, applyTheme, nextTheme, useThemeStore } from './themeStore'

describe('theme store', () => {
  beforeEach(() => {
    localStorage.clear()
    useThemeStore.setState({ theme: 'system' })
  })

  it('defaults to the system theme', () => {
    expect(useThemeStore.getState().theme).toBe('system')
  })

  it('cycles system -> light -> dark -> system', () => {
    expect(nextTheme('system')).toBe('light')
    expect(nextTheme('light')).toBe('dark')
    expect(nextTheme('dark')).toBe('system')
  })

  it('updates the theme through setTheme and cycleTheme', () => {
    useThemeStore.getState().setTheme('dark')
    expect(useThemeStore.getState().theme).toBe('dark')
    useThemeStore.getState().cycleTheme()
    expect(useThemeStore.getState().theme).toBe('system')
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

  it('tags the view transition with the theme type when the API is available', () => {
    const startViewTransition = vi.fn<(options?: StartViewTransitionOptions) => ViewTransition>(
      (options) => {
        options?.update?.()
        return {} as ViewTransition
      },
    )
    Object.defineProperty(document, 'startViewTransition', {
      value: startViewTransition,
      configurable: true,
      writable: true,
    })
    try {
      applyTheme('dark')
      expect(startViewTransition).toHaveBeenCalledWith({
        update: expect.any(Function),
        types: ['theme'],
      })
      expect(document.documentElement.style.colorScheme).toBe('dark')
    } finally {
      Reflect.deleteProperty(document, 'startViewTransition')
    }
  })
})