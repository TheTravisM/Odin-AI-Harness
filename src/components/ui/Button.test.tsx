import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button } from './Button'

describe('Button', () => {
  it('renders with its accessible name', () => {
    render(<Button>New chat</Button>)
    expect(screen.getByRole('button', { name: 'New chat' })).toBeInTheDocument()
  })

  it('defaults to type button', () => {
    render(<Button>Go</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
  })

  it('fires click', () => {
    let clicks = 0
    render(<Button onClick={() => { clicks += 1 }}>Go</Button>)
    fireEvent.click(screen.getByRole('button'))
    expect(clicks).toBe(1)
  })

  it('activates with the keyboard', async () => {
    const user = userEvent.setup()
    let clicks = 0
    render(<Button onClick={() => { clicks += 1 }}>Go</Button>)
    await user.tab()
    await user.keyboard('{Enter}')
    expect(clicks).toBe(1)
  })

  it('ignores clicks when disabled', () => {
    let clicks = 0
    render(
      <Button disabled onClick={() => { clicks += 1 }}>
        Go
      </Button>,
    )
    fireEvent.click(screen.getByRole('button'))
    expect(clicks).toBe(0)
  })
})