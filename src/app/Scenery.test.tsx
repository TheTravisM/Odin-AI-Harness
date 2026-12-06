import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { MountainScenery, PineScenery } from './Scenery'

describe('Scenery', () => {
  it('renders purely decorative svg layers hidden from assistive tech', () => {
    const { container } = render(
      <>
        <MountainScenery />
        <PineScenery />
      </>,
    )
    const svgs = container.querySelectorAll('svg')
    expect(svgs).toHaveLength(2)
    for (const svg of svgs) {
      expect(svg).toHaveAttribute('aria-hidden', 'true')
      expect(svg).toHaveAttribute('focusable', 'false')
    }
  })
})