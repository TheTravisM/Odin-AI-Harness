import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ThemeToggle from './ThemeToggle'
import { useThemeStore } from './themeStore'

describe('ThemeToggle', () => {
  beforeEach(() => {
    useThemeStore.setState({ theme: 'system' })
  })

  it('names the current theme for assistive tech', () => {
    render(<ThemeToggle />)
    expect(screen.getByRole('button', { name: 'Theme: system' })).toBeInTheDocument()
  })

  it('opens a menu offering System, Light, and Dark', async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)
    await user.click(screen.getByRole('button'))
    const menu = screen.getByRole('menu')
    for (const label of ['System', 'Light', 'Dark']) {
      expect(within(menu).getByRole('menuitemradio', { name: label })).toBeInTheDocument()
    }
  })

  it('marks the selected option as checked', async () => {
    const user = userEvent.setup()
    useThemeStore.setState({ theme: 'dark' })
    render(<ThemeToggle />)
    await user.click(screen.getByRole('button'))
    expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    expect(screen.getByRole('menuitemradio', { name: 'System' })).toHaveAttribute(
      'aria-checked',
      'false',
    )
  })

  it('selects a theme from the menu and updates the store', async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)
    await user.click(screen.getByRole('button'))
    await user.click(screen.getByRole('menuitemradio', { name: 'Dark' }))
    expect(useThemeStore.getState().theme).toBe('dark')
  })

  it('renders an icon inside the trigger', () => {
    const { container } = render(<ThemeToggle />)
    expect(container.querySelector('button svg')).toBeInTheDocument()
  })

  it('opens the menu with Ctrl+J', () => {
    render(<ThemeToggle />)
    fireEvent.keyDown(window, { key: 'j', ctrlKey: true })
    expect(screen.getByRole('menu')).toBeInTheDocument()
  })

  it('opens the menu with Cmd+J', () => {
    render(<ThemeToggle />)
    fireEvent.keyDown(window, { key: 'j', metaKey: true })
    expect(screen.getByRole('menu')).toBeInTheDocument()
  })

  it('ignores J without Ctrl or Cmd', () => {
    render(<ThemeToggle />)
    fireEvent.keyDown(window, { key: 'j', shiftKey: true })
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})