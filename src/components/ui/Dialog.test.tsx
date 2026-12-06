import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen, waitForElementToBeRemoved } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Dialog } from './Dialog'

function renderDialog() {
  function Harness() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open dialog
        </button>
        <Dialog
          open={open}
          onOpenChange={setOpen}
          title="Delete chat?"
          description="This cannot be undone."
        >
          <button type="button">Keep</button>
        </Dialog>
      </>
    )
  }
  return render(<Harness />)
}

describe('Dialog', () => {
  it('opens with its title and description', async () => {
    const user = userEvent.setup()
    renderDialog()
    await user.click(screen.getByRole('button', { name: 'Open dialog' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete chat?' })
    expect(dialog).toHaveTextContent('This cannot be undone.')
  })

  it('moves focus into the dialog', async () => {
    const user = userEvent.setup()
    renderDialog()
    await user.click(screen.getByRole('button', { name: 'Open dialog' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog.contains(document.activeElement)).toBe(true)
  })

  it('closes on Escape and unmounts', async () => {
    const user = userEvent.setup()
    renderDialog()
    await user.click(screen.getByRole('button', { name: 'Open dialog' }))
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'), { timeout: 2000 })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('closes from the close button', async () => {
    const user = userEvent.setup()
    renderDialog()
    await user.click(screen.getByRole('button', { name: 'Open dialog' }))
    await user.click(await screen.findByRole('button', { name: 'Close' }))
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'), { timeout: 2000 })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})