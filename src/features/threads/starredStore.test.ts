import { beforeEach, describe, expect, it } from 'vitest'
import { STARRED_STORAGE_KEY, useStarredStore } from './starredStore'

describe('starred store', () => {
  beforeEach(() => {
    localStorage.clear()
    useStarredStore.setState({ starred: {} })
  })

  it('starts with no stars', () => {
    expect(useStarredStore.getState().starred).toEqual({})
  })

  it('toggles stars on and off', () => {
    useStarredStore.getState().toggleStarred('t1')
    expect(useStarredStore.getState().starred).toEqual({ t1: true })
    useStarredStore.getState().toggleStarred('t1')
    expect(useStarredStore.getState().starred).toEqual({})
  })

  it('keeps stars independent per thread', () => {
    useStarredStore.getState().toggleStarred('t1')
    useStarredStore.getState().toggleStarred('t2')
    useStarredStore.getState().toggleStarred('t1')
    expect(useStarredStore.getState().starred).toEqual({ t2: true })
  })

  it('persists the star set', () => {
    useStarredStore.getState().toggleStarred('t1')
    const stored: unknown = JSON.parse(
      localStorage.getItem(STARRED_STORAGE_KEY) ?? 'null',
    )
    expect(stored).toEqual({ state: { starred: { t1: true } }, version: 0 })
  })

  it('rehydrates saved stars, so they survive reload', async () => {
    useStarredStore.setState({ starred: {} })
    localStorage.setItem(
      STARRED_STORAGE_KEY,
      JSON.stringify({ state: { starred: { t1: true } }, version: 0 }),
    )
    await useStarredStore.persist.rehydrate()
    expect(useStarredStore.getState().starred).toEqual({ t1: true })
  })

  it('removeStarred drops the id and ignores unknown ones', () => {
    useStarredStore.getState().toggleStarred('t1')
    useStarredStore.getState().removeStarred('nope')
    expect(useStarredStore.getState().starred).toEqual({ t1: true })
    useStarredStore.getState().removeStarred('t1')
    expect(useStarredStore.getState().starred).toEqual({})
  })
})