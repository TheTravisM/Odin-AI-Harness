import { describe, expect, it } from 'vitest'
// The real index.html source, read through Vite's ?raw loader (the same
// pattern viewportMeta.test.ts uses). The panorama preload has no runtime
// footprint to observe in jsdom, and it is load-bearing: the background is
// the above-the-fold hero, so discovering it before the bundle parses keeps
// the first paint from flashing a bare surface.
import html from '../../index.html?raw'

const preload = html.match(/<link\s+rel="preload"[^>]*>/)?.[0] ?? ''

describe('panorama preload', () => {
  it('preloads the AVIF panorama with high priority', () => {
    expect(preload).toContain('as="image"')
    expect(preload).toContain('type="image/avif"')
    expect(preload).toContain('fetchpriority="high"')
    expect(preload).toContain('imagesrcset="/misty-mountain-panorama-640.avif 640w')
    expect(preload).toContain('/misty-mountain-panorama-1672.avif 1672w')
    expect(preload).toContain(
      'imagesizes="(max-width: 40rem) 100vw, calc(100vw - 17.5rem)"',
    )
  })

  it('appears before the favicon links so it is discovered first', () => {
    expect(html.indexOf('rel="preload"')).toBeLessThan(html.indexOf('rel="icon"'))
  })
})
