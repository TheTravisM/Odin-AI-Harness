import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Copy } from 'lucide-react'
import { Tooltip } from './Tooltip'
import { IconButton } from './IconButton'

function renderTooltip() {
  return render(
    <Tooltip label="Copy message">
      <IconButton label="Copy message">
        <Copy aria-hidden="true" size={16} />
      </IconButton>
    </Tooltip>,
  )
}

describe('Tooltip', () => {
  it('keeps the trigger accessible name', () => {
    renderTooltip()
    expect(screen.getByRole('button', { name: 'Copy message' })).toBeInTheDocument()
  })

  it('shows the bubble on hover', async () => {
    const user = userEvent.setup()
    renderTooltip()
    await user.hover(screen.getByRole('button', { name: 'Copy message' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Copy message')
  })

  it('shows the bubble on keyboard focus', async () => {
    const user = userEvent.setup()
    renderTooltip()
    await user.tab()
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Copy message')
  })

  it('hides on Escape', async () => {
    const user = userEvent.setup()
    renderTooltip()
    await user.tab()
    await screen.findByRole('tooltip')
    // No exit animation on the bubble, so Escape unmounts it synchronously.
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('tooltip')).toBeNull()
  })
})