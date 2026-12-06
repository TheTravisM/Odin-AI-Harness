import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ChatPanel } from './ChatPanel'

describe('ChatPanel', () => {
  it('shows the empty hint and composer before the first message', () => {
    render(<ChatPanel />)
    expect(screen.getByText('Ask Odin something…')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
  })

  it('streams a reply when a message is sent', async () => {
    render(<ChatPanel />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'hello' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    // The empty hint gives way to the first streamed words…
    await waitFor(() => {
      expect(screen.getByText(/Hello!/)).toBeInTheDocument()
    })
    // …and the running state swaps Send for Stop.
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Stop generating' })).toBeInTheDocument()
    })
  })

  it('halts the stream when Stop is clicked mid-run', async () => {
    render(<ChatPanel />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), {
      target: { value: 'hello' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    await waitFor(() => {
      expect(screen.getByText(/Hello!/)).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Stop generating' }))
    // The run ends: Stop disappears and Send returns…
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
    })
    // …while the partial reply stays on screen.
    expect(screen.getByText(/Hello!/)).toBeInTheDocument()
  })
})