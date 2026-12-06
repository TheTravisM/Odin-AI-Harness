import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('renders the Odin AI heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Odin AI' })).toBeInTheDocument()
  })
})