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

  it('renders one swatch per color pair', () => {
    render(<TokensPreview />)
    expect(screen.getByText('--color-accent + --color-on-accent')).toBeInTheDocument()
    expect(screen.getByText('--color-gold + --color-surface (decorative only)')).toBeInTheDocument()
  })
})