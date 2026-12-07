import { describe, expect, it } from 'vitest'
import { useState } from 'react'
import { render, screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SidebarDrawer from './SidebarDrawer'

function DrawerHarness() {
  const [open, setOpen] = useState(false)
  // Step 22: the drawer renders the shared SidebarContent; new-chat keeps
  // the thread list (which needs the runtime) out of these shell tests.
  return (
    <SidebarDrawer
      open={open}
      onOpenChange={setOpen}
      activeNav="new-chat"
      onNavSelect={() => {}}
      onThreadSwitched={() => {}}
    />
  )
}

describe('SidebarDrawer', () => {
  it('opens the drawer from the trigger', async () => {
    const user = userEvent.setup()
    render(<DrawerHarness />)
    await user.click(screen.getByRole('button', { name: 'Open sidebar' }))
    expect(await screen.findByRole('dialog', { name: 'Sidebar' })).toBeInTheDocument()
  })

  it('shows the pine scenery at the drawer bottom', async () => {
    const user = userEvent.setup()
    render(<DrawerHarness />)
    await user.click(screen.getByRole('button', { name: 'Open sidebar' }))
    const dialog = await screen.findByRole('dialog', { name: 'Sidebar' })
    const scenery = dialog.querySelector('svg[aria-hidden="true"]')
    expect(scenery).not.toBeNull()
  })

  it('moves focus into the drawer when it opens', async () => {
    const user = userEvent.setup()
    render(<DrawerHarness />)
    await user.click(screen.getByRole('button', { name: 'Open sidebar' }))
    const close = await screen.findByRole('button', { name: 'Close sidebar' })
    await waitFor(() => expect(close).toHaveFocus())
  })

  it('closes on Escape and returns focus to the trigger', async () => {
    const user = userEvent.setup()
    render(<DrawerHarness />)
    const trigger = screen.getByRole('button', { name: 'Open sidebar' })
    await user.click(trigger)
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'), { timeout: 2000 })
    expect(trigger).toHaveFocus()
  })

  it('closes from the close button', async () => {
    const user = userEvent.setup()
    render(<DrawerHarness />)
    await user.click(screen.getByRole('button', { name: 'Open sidebar' }))
    await user.click(await screen.findByRole('button', { name: 'Close sidebar' }))
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'), { timeout: 2000 })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})