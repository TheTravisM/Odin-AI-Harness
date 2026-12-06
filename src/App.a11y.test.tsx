import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { axe } from 'vitest-axe'
import App from './App'

describe('App accessibility', () => {
  it('has no axe violations', async () => {
    // jsdom starts from an empty document, so mirror the page-level facts
    // that index.html provides in the real app.
    document.documentElement.lang = 'en'
    document.title = 'Odin AI'
    const meta = document.createElement('meta')
    meta.name = 'viewport'
    meta.content = 'width=device-width, initial-scale=1.0'
    document.head.append(meta)

    const { container } = render(<App />)
    const results = await axe(container)
    expect(results.violations).toEqual([])
  })
})