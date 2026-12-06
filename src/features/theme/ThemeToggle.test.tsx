import { beforeEach, describe, expect, it } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ThemeToggle from './ThemeToggle'
import { useThemeStore } from './themeStore'
import { stubMatchMedia } from '../../test/matchMedia'

describe('ThemeToggle', () => {
  beforeEach(() => {
    useThemeStore.setState({ theme: 'system' })
    stubMatchMedia()
  })

  it('names the current theme and the next one for assistive tech', () => {
    render(<ThemeToggle />)
    expect(
      screen.getByRole('button', { name: 'Theme: system, currently light. Switch to light' }),
    ).toBeInTheDocument()
  })

  it('cycles the theme on click and updates the label', async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)
    await user.click(screen.getByRole('button'))
    expect(useThemeStore.getState().theme).toBe('light')
    expect(
      screen.getByRole('button', { name: 'Theme: light. Switch to dark' }),
    ).toBeInTheDocument()
  })

  it('follows the OS scheme while the system theme is selected', () => {
    const { setPrefersDark } = stubMatchMedia()
    render(<ThemeToggle />)
    expect(
      screen.getByRole('button', { name: 'Theme: system, currently light. Switch to light' }),
    ).toBeInTheDocument()

    act(() => setPrefersDark(true))

    expect(
      screen.getByRole('button', { name: 'Theme: system, currently dark. Switch to light' }),
    ).toBeInTheDocument()
  })

  it('cycles the theme with Ctrl+J', () => {
    render(<ThemeToggle />)
    fireEvent.keyDown(window, { key: 'j', ctrlKey: true })
    expect(useThemeStore.getState().theme).toBe('light')
  })

  it('cycles the theme with Cmd+J', () => {
    render(<ThemeToggle />)
    fireEvent.keyDown(window, { key: 'j', metaKey: true })
    expect(useThemeStore.getState().theme).toBe('light')
  })

  it('ignores J without Ctrl or Cmd', () => {
    render(<ThemeToggle />)
    fireEvent.keyDown(window, { key: 'j', shiftKey: true })
    expect(useThemeStore.getState().theme).toBe('system')
  })

  it('renders an icon inside the button', () => {
    const { container } = render(<ThemeToggle />)
    expect(container.querySelector('svg')).toBeInTheDocument()
  })
})