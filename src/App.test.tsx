import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from '@testing-library/react'
import App from './App'
import { getSidebarWidthPx } from './features/sidebar/sidebarWidth'
import { SIDEBAR_STORAGE_KEY, useSidebarStore } from './features/sidebar/sidebarStore'
import { stubMatchMedia } from './test/matchMedia'

// Pin the token-driven widths so tests assert real pixel targets instead of
// the jsdom computed-style fallbacks.
vi.mock('./features/sidebar/sidebarWidth', () => ({
  getSidebarWidthPx: vi.fn<() => number>(() => 280),
  getSidebarCollapsedWidthPx: vi.fn<() => number>(() => 48),
}))

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
    useSidebarStore.setState({ collapsed: false })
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
  })

  it('shows the mock-mode status line in the sidebar', () => {
    render(<App />)
    expect(screen.getByText('Mock mode')).toBeInTheDocument()
  })

  it('mounts the scenery layers behind the shell content', () => {
    const { container } = render(<App />)
    // Two decorative svg layers: mountains in main, pines in the nav column.
    const svgs = container.querySelectorAll('svg[aria-hidden="true"]')
    expect(svgs.length).toBeGreaterThanOrEqual(2)
    expect(document.getElementById('main-content')?.querySelector('svg')).not.toBeNull()
  })

  it('swaps the main view for a placeholder when History is selected', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'History' }))
    expect(screen.getByRole('heading', { name: 'History' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'History' })).toHaveAttribute(
      'aria-current',
      'page',
    )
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
})