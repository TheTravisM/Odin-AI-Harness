import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { PineScenery } from './Scenery'

describe('Scenery', () => {
  it('renders a purely decorative svg layer hidden from assistive tech', () => {
    const { container } = render(<PineScenery />)
    const svgs = container.querySelectorAll('svg')
    expect(svgs).toHaveLength(1)
    expect(svgs[0]).toHaveAttribute('aria-hidden', 'true')
    expect(svgs[0]).toHaveAttribute('focusable', 'false')
  })

  it('layers one stepping row of pines, taller on the left', () => {
    const { container } = render(<PineScenery />)
    expect(container.querySelectorAll('use')).toHaveLength(4)
  })
})