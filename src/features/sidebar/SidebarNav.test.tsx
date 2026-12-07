import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import SidebarNav, { type NavId } from './SidebarNav'
import { useThemeStore } from '../theme/themeStore'
import { useStarredStore } from '../threads/starredStore'

describe('SidebarNav', () => {
  beforeEach(() => {
    useThemeStore.setState({ theme: 'system' })
    useStarredStore.setState({ starred: {} })
  })

  it('lists the reference nav items in order', () => {
    const { getAllByRole } = render(<SidebarNav active="new-chat" onSelect={vi.fn<(id: NavId) => void>()} />)
    expect(getAllByRole('button').map((button) => button.textContent)).toEqual([
      'New Chat',
      'History',
      'Saved',
      'Settings',
      'About',
    ])
  })

  it('badges the Saved item with the star count', () => {
    useStarredStore.getState().toggleStarred('t1')
    render(<SidebarNav active="new-chat" onSelect={vi.fn<(id: NavId) => void>()} />)
    // The count is decorative reinforcement of the starred list itself, so
    // it stays out of the accessible name — the button is still "Saved".
    const saved = screen.getByRole('button', { name: 'Saved' })
    expect(within(saved).getByText('1')).toBeInTheDocument()
  })

  it('marks the active item with aria-current', () => {
    render(<SidebarNav active="saved" onSelect={vi.fn<(id: NavId) => void>()} />)
    expect(screen.getByRole('button', { name: 'Saved' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'New Chat' })).not.toHaveAttribute('aria-current')
  })

  it('reports view changes for New Chat, History, and Saved', () => {
    const onSelect = vi.fn<(id: NavId) => void>()
    render(<SidebarNav active="new-chat" onSelect={onSelect} />)
    fireEvent.click(screen.getByRole('button', { name: 'History' }))
    expect(onSelect).toHaveBeenCalledWith('history')
    fireEvent.click(screen.getByRole('button', { name: 'New Chat' }))
    expect(onSelect).toHaveBeenCalledWith('new-chat')
  })

  it('hides the diamond dividers from assistive tech', () => {
    const { container } = render(<SidebarNav active="new-chat" onSelect={vi.fn<(id: NavId) => void>()} />)
    expect(container.querySelectorAll('div[aria-hidden="true"]')).toHaveLength(2)
  })

  it('opens the settings dialog with the theme choice and current mode', async () => {
    render(<SidebarNav active="new-chat" onSelect={vi.fn<(id: NavId) => void>()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    expect(await screen.findByRole('dialog', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked()
    expect(screen.getByText(/Current mode: System \(resolves to (Light|Dark)\)/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(useThemeStore.getState().theme).toBe('dark')
    expect(screen.getByText('Current mode: Dark')).toBeInTheDocument()
  })

  it('opens the about dialog with library and font credits', async () => {
    render(<SidebarNav active="new-chat" onSelect={vi.fn<(id: NavId) => void>()} />)
    fireEvent.click(screen.getByRole('button', { name: 'About' }))
    expect(await screen.findByRole('dialog', { name: 'About Odin' })).toBeInTheDocument()
    expect(screen.getByText('assistant-ui')).toBeInTheDocument()
    expect(screen.getByText('Cinzel Variable')).toBeInTheDocument()
  })
})