import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { Logo } from './Logo'

describe('Logo', () => {
  it('is decorative: hidden from assistive tech', () => {
    const { container } = render(<Logo />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })

  it('renders no image element to announce or alt-text', () => {
    const { container } = render(<Logo />)
    expect(container.querySelector('img')).toBeNull()
  })
})