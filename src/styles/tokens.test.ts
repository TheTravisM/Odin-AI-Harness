import { describe, expect, it } from 'vitest'
import { parse, wcagContrast } from 'culori'
import css from './tokens.css?raw'

type Scheme = 'light' | 'dark'

const tokenRe = /--color-([a-z-]+): light-dark\((oklch\([^)]*\)), (oklch\([^)]*\))\)/g
const tokens = new Map<string, Record<Scheme, string>>()
for (const match of css.matchAll(tokenRe)) {
  tokens.set(match[1]!, { light: match[2]!, dark: match[3]! })
}

function color(name: string, scheme: Scheme): string {
  const value = tokens.get(name)?.[scheme]
  if (!value) throw new Error(`tokens.css is missing --color-${name} for the ${scheme} scheme`)
  return value
}

const textPairs: Array<[fg: string, bg: string]> = [
  ['text', 'surface'],
  ['text', 'sidebar'],
  ['text', 'page'],
  ['text-muted', 'surface'],
  ['text-muted', 'sidebar'],
  ['placeholder', 'surface'],
  ['on-accent-soft', 'accent-soft'],
  // Error messages render as danger-colored body text on the assistant bubble.
  ['danger', 'surface'],
]

// Headings and the wordmark use accent-strong; at heading sizes that is
// large text, so WCAG's 3:1 floor applies instead of 4.5:1.
const largeTextPairs: Array<[fg: string, bg: string]> = [
  ['accent-strong', 'surface'],
]

// The send/stop glyph is a graphic on the accent fill, so WCAG 1.4.11's 3:1
// non-text floor applies rather than the 4.5:1 text bar (step 29).
const graphicPairs: Array<[fg: string, bg: string]> = [
  ['surface', 'accent-fill'],
]

describe('design tokens', () => {
  it('declares every color token with parseable oklch values for both schemes', () => {
    expect(tokens.size).toBeGreaterThanOrEqual(11)
    for (const [name, value] of tokens) {
      for (const scheme of ['light', 'dark'] as const) {
        expect(parse(value[scheme]), `--color-${name} (${scheme})`).toBeDefined()
      }
    }
  })

  it.each(['light', 'dark'] as const)('text pairs meet 4.5:1 in %s mode', (scheme) => {
    for (const [fg, bg] of textPairs) {
      const ratio = wcagContrast(color(fg, scheme), color(bg, scheme))
      expect(ratio, `--color-${fg} on --color-${bg} (${scheme})`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each(['light', 'dark'] as const)('large text pairs meet 3:1 in %s mode', (scheme) => {
    for (const [fg, bg] of largeTextPairs) {
      const ratio = wcagContrast(color(fg, scheme), color(bg, scheme))
      expect(ratio, `--color-${fg} on --color-${bg} (${scheme})`).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(['light', 'dark'] as const)('graphics meet 3:1 in %s mode', (scheme) => {
    for (const [fg, bg] of graphicPairs) {
      const ratio = wcagContrast(color(fg, scheme), color(bg, scheme))
      expect(ratio, `--color-${fg} on --color-${bg} (${scheme})`).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(['light', 'dark'] as const)('focus ring meets 3:1 on surface and page in %s mode', (scheme) => {
    // The ring appears over surfaces and over the page backdrop (e.g. cards
    // lifted off the page), so both backgrounds are asserted.
    for (const bg of ['surface', 'page'] as const) {
      const ratio = wcagContrast(color('ring', scheme), color(bg, scheme))
      expect(ratio, `--color-ring on --color-${bg} (${scheme})`).toBeGreaterThanOrEqual(3)
    }
  })
})