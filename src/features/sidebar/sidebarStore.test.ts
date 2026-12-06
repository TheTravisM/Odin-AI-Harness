import { beforeEach, describe, expect, it } from 'vitest'
import { SIDEBAR_STORAGE_KEY, useSidebarStore } from './sidebarStore'

describe('sidebar store', () => {
  beforeEach(() => {
    localStorage.clear()
    useSidebarStore.setState({ collapsed: false })
  })

  it('defaults to expanded', () => {
    expect(useSidebarStore.getState().collapsed).toBe(false)
  })

  it('toggles through toggleCollapsed', () => {
    useSidebarStore.getState().toggleCollapsed()
    expect(useSidebarStore.getState().collapsed).toBe(true)
    useSidebarStore.getState().toggleCollapsed()
    expect(useSidebarStore.getState().collapsed).toBe(false)
  })

  it('persists the collapsed flag', () => {
    useSidebarStore.getState().toggleCollapsed()
    const stored: unknown = JSON.parse(localStorage.getItem(SIDEBAR_STORAGE_KEY) ?? 'null')
    expect(stored).toEqual({ state: { collapsed: true }, version: 0 })
  })

  it('rehydrates a saved choice, so it survives reload', async () => {
    useSidebarStore.setState({ collapsed: false })
    localStorage.setItem(
      SIDEBAR_STORAGE_KEY,
      JSON.stringify({ state: { collapsed: true }, version: 0 }),
    )
    await useSidebarStore.persist.rehydrate()
    expect(useSidebarStore.getState().collapsed).toBe(true)
  })
})