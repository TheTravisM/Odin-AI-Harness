import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Copy } from 'lucide-react'
import { IconButton } from './IconButton'

describe('IconButton', () => {
  it('exposes the required label as its accessible name', () => {
    render(
      <IconButton label="Copy">
        <Copy aria-hidden="true" size={16} />
      </IconButton>,
    )
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
  })

  it('defaults to type button', () => {
    render(
      <IconButton label="Copy">
        <Copy aria-hidden="true" size={16} />
      </IconButton>,
    )
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
  })

  it('fires click', () => {
    let clicks = 0
    render(
      <IconButton label="Copy" onClick={() => { clicks += 1 }}>
        <Copy aria-hidden="true" size={16} />
      </IconButton>,
    )
    fireEvent.click(screen.getByRole('button'))
    expect(clicks).toBe(1)
  })

  it('activates with the keyboard', async () => {
    const user = userEvent.setup()
    let clicks = 0
    render(
      <IconButton label="Copy" onClick={() => { clicks += 1 }}>
        <Copy aria-hidden="true" size={16} />
      </IconButton>,
    )
    await user.tab()
    await user.keyboard('{Enter}')
    expect(clicks).toBe(1)
  })

  it('renders the bordered variant', () => {
    render(
      <IconButton variant="bordered" label="Collapse">
        <Copy aria-hidden="true" size={16} />
      </IconButton>,
    )
    expect(screen.getByRole('button', { name: 'Collapse' })).toBeInTheDocument()
  })

  it('ignores clicks when disabled', () => {
    let clicks = 0
    render(
      <IconButton label="Copy" disabled onClick={() => { clicks += 1 }}>
        <Copy aria-hidden="true" size={16} />
      </IconButton>,
    )
    fireEvent.click(screen.getByRole('button'))
    expect(clicks).toBe(0)
  })
})