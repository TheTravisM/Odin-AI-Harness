import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import TokensPreview from './TokensPreview'

describe('TokensPreview', () => {
  it('renders every token group', () => {
    render(<TokensPreview />)
    for (const title of ['Colors', 'Type', 'Spacing', 'Radius & Shadow', 'Motion']) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument()
    }
  })

  it('shows the word Odin in the display face', () => {
    render(<TokensPreview />)
    expect(screen.getByText('Odin')).toBeInTheDocument()
  })

  it('lists every color token', () => {
    render(<TokensPreview />)
    expect(screen.getByText('--color-accent-soft')).toBeInTheDocument()
    expect(screen.getByText('--color-placeholder')).toBeInTheDocument()
  })
})