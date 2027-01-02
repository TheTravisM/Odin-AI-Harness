import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  waitForElementToBeRemoved,
  within,
} from '@testing-library/react'
import App from './App'
import styles from './App.module.css'
import { getSidebarWidthPx } from './features/sidebar/sidebarWidth'
import { SIDEBAR_STORAGE_KEY, useSidebarStore } from './features/sidebar/sidebarStore'
import { useStarredStore } from './features/threads/starredStore'
import { stubMatchMedia } from './test/matchMedia'

// Pin the token-driven widths so tests assert real pixel targets instead of
// the jsdom computed-style fallbacks.
vi.mock('./features/sidebar/sidebarWidth', () => ({
  getSidebarWidthPx: vi.fn<() => number>(() => 280),
  getSidebarCollapsedWidthPx: vi.fn<() => number>(() => 48),
}))

// Step 22: a seeded conversation in the thread-list storage shape, so the
// URL-restore and drawer tests have something to open.
function seedThreads(threads: Array<{ remoteId: string; title: string }>) {
  localStorage.setItem(
    'odin:threads',
    JSON.stringify(
      threads.map(({ remoteId, title }) => ({
        remoteId,
        status: 'regular',
        title,
      })),
    ),
  )
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
    // The active thread rides in the URL; start each test from a clean one.
    window.history.replaceState(null, '', '/')
    useSidebarStore.setState({ collapsed: false })
    useStarredStore.setState({ starred: {} })
  })

  it('renders the Odin heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Odin' })).toBeInTheDocument()
  })

  it('provides the shell landmarks', () => {
    render(<App />)
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('complementary')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
  })

  it('offers a skip link targeting the main region', () => {
    render(<App />)
    const skipLink = screen.getByRole('link', { name: 'Skip to content' })
    expect(skipLink).toHaveAttribute('href', '#main-content')
    expect(document.getElementById('main-content')).toBeInTheDocument()
    // Activating the link moves focus, not just the scroll position.
    fireEvent.click(skipLink)
    expect(document.getElementById('main-content')).toHaveFocus()
  })

  it('shows the mock-mode status line in the sidebar', () => {
    render(<App />)
    expect(screen.getByText('Mock mode')).toBeInTheDocument()
  })

  it('names the live API adapter in the status line when VITE_USE_MOCK=false', () => {
    vi.stubEnv('VITE_USE_MOCK', 'false')
    try {
      render(<App />)
      expect(screen.getByText('Live API')).toBeInTheDocument()
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('mounts the scenery layers behind the shell content', () => {
    const { container } = render(<App />)
    // Two decorative svg layers: mountains in main, pines in the nav column.
    const svgs = container.querySelectorAll('svg[aria-hidden="true"]')
    expect(svgs.length).toBeGreaterThanOrEqual(2)
    expect(document.getElementById('main-content')?.querySelector('svg')).not.toBeNull()
  })

  it('drifts CSS fog over the panorama behind the chat content', () => {
    const { container } = render(<App />)
    const fog = container.querySelector(`.${styles.mainFog}`)
    expect(fog).not.toBeNull()
    expect(fog).toHaveAttribute('aria-hidden', 'true')
    expect(fog?.querySelectorAll(`.${styles.fogLayer}`).length).toBe(2)
  })

  it('serves the panorama as AVIF, then WebP, then JPEG via <picture>', () => {
    const { container } = render(<App />)
    const picture = container.querySelector('picture')
    expect(picture).not.toBeNull()
    const sources = picture?.querySelectorAll('source') ?? []
    expect(sources.length).toBe(2)
    expect(sources[0]).toHaveAttribute('type', 'image/avif')
    expect(sources[0]?.getAttribute('srcset')).toContain(
      '/misty-mountain-panorama-1672.avif 1672w',
    )
    expect(sources[1]).toHaveAttribute('type', 'image/webp')
    expect(sources[1]?.getAttribute('srcset')).toContain(
      '/misty-mountain-panorama-1672.webp 1672w',
    )
    const img = picture?.querySelector('img')
    expect(img).toHaveAttribute('src', '/misty-mountain-panorama-1080.jpg')
    expect(img?.getAttribute('srcset')).toContain(
      '/misty-mountain-panorama-1672.jpg 1672w',
    )
    expect(img).toHaveAttribute('fetchpriority', 'high')
    expect(img).toHaveAttribute('aria-hidden', 'true')
  })

  it('reveals the thread list in the sidebar when History is selected', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'History' }))
    // Step 22: History keeps the chat mounted (switching threads keeps the
    // conversation in view) and puts the list in the sidebar instead of a
    // placeholder panel.
    expect(
      screen.getByRole('textbox', { name: 'Message' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: 'New thread' }),
    ).toBeInTheDocument()
    expect(screen.getByText('No conversations yet.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'History' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('lists only starred conversations in the sidebar under Saved', async () => {
    seedThreads([
      { remoteId: 't1', title: 'Trip plan' },
      { remoteId: 't2', title: 'Packing list' },
    ])
    useStarredStore.getState().toggleStarred('t1')
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Saved' }))
    // Step 23: the chat column stays mounted for Saved too, so opening a
    // starred conversation always lands in view.
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: 'Trip plan' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Packing list' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Saved' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('shows the saved empty hint when nothing is starred', async () => {
    seedThreads([{ remoteId: 't1', title: 'Trip plan' }])
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Saved' }))
    expect(
      await screen.findByText(
        'No saved conversations yet. Star a conversation in History to keep it here.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Trip plan' })).toBeNull()
  })

  it('restores the thread named in the URL on load', async () => {
    seedThreads([{ remoteId: 't1', title: 'Trip plan' }])
    window.history.replaceState(null, '', '/?thread=t1')
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'History' }))
    // The runtime opens the URL's thread, so its row reports as current.
    const item = await screen.findByRole('button', { name: 'Trip plan' })
    expect(item.closest('[data-active="true"]')).not.toBeNull()
  })

  it('drops the thread param when the URL names a thread storage does not know', async () => {
    seedThreads([{ remoteId: 't1', title: 'Trip plan' }])
    // A URL can outlive its thread: the id names a deleted conversation.
    window.history.replaceState(null, '', '/?thread=nope')
    render(<App />)
    // The stale id is not adopted; the param is dropped so the address bar
    // stops pointing at a thread that no longer exists.
    await waitFor(() => {
      expect(window.location.search).not.toContain('thread=')
    })
    fireEvent.click(screen.getByRole('button', { name: 'History' }))
    // The chat starts fresh and the real list still loads normally.
    expect(await screen.findByRole('button', { name: 'Trip plan' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeInTheDocument()
  })

  it('clears the thread param when the open conversation is deleted', async () => {
    seedThreads([{ remoteId: 't1', title: 'Trip plan' }])
    window.history.replaceState(null, '', '/?thread=t1')
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'History' }))
    const item = await screen.findByRole('button', { name: 'Trip plan' })
    expect(item.closest('[data-active="true"]')).not.toBeNull()
    fireEvent.click(
      screen.getByRole('button', { name: 'Delete conversation: Trip plan' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'Delete conversation?',
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
    // Deleting the open thread switches the runtime to a new draft, which
    // settles through the controlled loop and clears the URL with it.
    await waitFor(() => {
      expect(window.location.search).not.toContain('thread=')
    })
    expect(
      screen.queryByRole('button', { name: 'Trip plan' }),
    ).not.toBeInTheDocument()
  })

  it('exposes the sidebar toggle as a disclosure control', () => {
    render(<App />)
    const toggle = screen.getByRole('button', { name: 'Toggle sidebar' })
    expect(toggle).toHaveAttribute('aria-controls', 'sidebar')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })

  it('collapses the sidebar and persists the choice', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Toggle sidebar' }))
    expect(screen.getByRole('button', { name: 'Toggle sidebar' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    const stored: unknown = JSON.parse(localStorage.getItem(SIDEBAR_STORAGE_KEY) ?? 'null')
    expect(stored).toEqual({ state: { collapsed: true }, version: 0 })
  })

  it('toggles the desktop sidebar with Ctrl+B and Cmd+B', () => {
    render(<App />)
    const toggle = screen.getByRole('button', { name: 'Toggle sidebar' })
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.keyDown(window, { key: 'b', metaKey: true })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })

  it('stars the open conversation with Ctrl+D', () => {
    seedThreads([{ remoteId: 't1', title: 'Trip plan' }])
    window.history.replaceState(null, '', '/?thread=t1')
    render(<App />)
    fireEvent.keyDown(window, { key: 'd', ctrlKey: true })
    expect(useStarredStore.getState().starred).toEqual({ t1: true })
    // The Saved badge mirrors the star without opening the panel.
    expect(
      within(screen.getByRole('button', { name: 'Saved' })).getByText('1'),
    ).toBeInTheDocument()
    // Meta works the same, and a second press unstars.
    fireEvent.keyDown(window, { key: 'd', metaKey: true })
    expect(useStarredStore.getState().starred).toEqual({})
  })

  it('ignores Ctrl+D while no conversation is open', () => {
    render(<App />)
    fireEvent.keyDown(window, { key: 'd', ctrlKey: true })
    expect(useStarredStore.getState().starred).toEqual({})
  })

  it('ignores B without a modifier', () => {
    render(<App />)
    fireEvent.keyDown(window, { key: 'b' })
    expect(screen.getByRole('button', { name: 'Toggle sidebar' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  it('collapses to the narrow rail and expands back', async () => {
    render(<App />)
    const navColumn = screen.getByRole('complementary').parentElement as HTMLElement
    await waitFor(() => expect(navColumn.style.width).toBe('280px'))
    fireEvent.click(screen.getByRole('button', { name: 'Toggle sidebar' }))
    expect(navColumn).toHaveAttribute('data-collapsed')
    await waitFor(() => expect(navColumn.style.width).toBe('48px'))
    fireEvent.click(screen.getByRole('button', { name: 'Toggle sidebar' }))
    await waitFor(() => expect(navColumn.style.width).toBe('280px'))
  })

  it('re-reads the width tokens on resize', async () => {
    render(<App />)
    const navColumn = screen.getByRole('complementary').parentElement as HTMLElement
    await waitFor(() => expect(navColumn.style.width).toBe('280px'))
    vi.mocked(getSidebarWidthPx).mockReturnValueOnce(320)
    fireEvent.resize(window)
    await waitFor(() => expect(navColumn.style.width).toBe('320px'))
  })

  it('opens the drawer with Ctrl+B on the mobile viewport', () => {
    // The shared matchMedia stub reports matches=true for every query, which
    // the shortcut handler reads as the mobile viewport.
    stubMatchMedia(true)
    render(<App />)
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true })
    expect(screen.getByRole('dialog', { name: 'Sidebar' })).toBeInTheDocument()
    // The drawer opened instead of collapsing: the desktop sidebar is still
    // expanded. (The toggle itself is aria-hidden while the modal is open,
    // so assert on the store rather than the control.)
    expect(useSidebarStore.getState().collapsed).toBe(false)
  })

  it('closes the open mobile drawer with Ctrl+B', async () => {
    stubMatchMedia(true)
    render(<App />)
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true })
    expect(await screen.findByRole('dialog', { name: 'Sidebar' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true })
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'), { timeout: 2000 })
  })

  it('closes the mobile drawer when a conversation is opened', async () => {
    stubMatchMedia(true)
    seedThreads([{ remoteId: 't1', title: 'Trip plan' }])
    render(<App />)
    fireEvent.keyDown(window, { key: 'b', ctrlKey: true })
    const drawer = await screen.findByRole('dialog', { name: 'Sidebar' })
    // The drawer carries the same nav + thread list as the desktop column.
    fireEvent.click(within(drawer).getByRole('button', { name: 'History' }))
    const item = await within(drawer).findByRole('button', { name: 'Trip plan' })
    fireEvent.click(item)
    await waitForElementToBeRemoved(
      () => screen.queryByRole('dialog', { name: 'Sidebar' }),
      { timeout: 2000 },
    )
    // The opened thread is settled and mirrored to the URL.
    await waitFor(() => {
      expect(window.location.search).toContain('thread=t1')
    })
  })
})