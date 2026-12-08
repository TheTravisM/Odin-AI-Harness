import { describe, expect, it } from 'vitest'
// The real index.html source, read through Vite's ?raw loader (the same
// pattern tokens.test.ts uses for the stylesheet). The two attributes this
// step added have no runtime footprint to observe in jsdom, and both are
// load-bearing: viewport-fit=cover is what makes env(safe-area-inset-*)
// non-zero on notched phones (App.module.css and SidebarDrawer inset on
// it), and interactive-widget=resizes-content is what makes Android shrink
// the layout viewport when the soft keyboard opens so 100dvh keeps the
// composer visible.
import html from '../../index.html?raw'

const viewportContent =
  html.match(/<meta\s+name="viewport"\s+content="([^"]+)"/)?.[1] ?? ''

describe('viewport meta', () => {
  it('scales to the device width', () => {
    expect(viewportContent).toContain('width=device-width')
    expect(viewportContent).toContain('initial-scale=1')
  })

  it('opts into safe-area insets and keyboard-aware sizing', () => {
    expect(viewportContent).toContain('viewport-fit=cover')
    expect(viewportContent).toContain('interactive-widget=resizes-content')
  })
})