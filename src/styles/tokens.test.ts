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

// --color-gold is decorative/large-text only, so it is excluded on purpose.
const textPairs: Array<[fg: string, bg: string]> = [
  ['text', 'surface'],
  ['text', 'surface-raised'],
  ['text', 'surface-sunken'],
  ['text-muted', 'surface'],
  ['on-accent', 'accent'],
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

  it.each(['light', 'dark'] as const)('focus ring meets 3:1 on surface in %s mode', (scheme) => {
    const ratio = wcagContrast(color('ring', scheme), color('surface', scheme))
    expect(ratio).toBeGreaterThanOrEqual(3)
  })
})