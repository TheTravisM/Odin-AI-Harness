import styles from './TokensPreview.module.css'

const colorPairs = [
  { bg: 'var(--color-surface)', fg: 'var(--color-text)', label: '--color-surface + --color-text' },
  { bg: 'var(--color-surface-raised)', fg: 'var(--color-text)', label: '--color-surface-raised + --color-text' },
  { bg: 'var(--color-surface-sunken)', fg: 'var(--color-text)', label: '--color-surface-sunken + --color-text' },
  { bg: 'var(--color-text)', fg: 'var(--color-surface)', label: '--color-text + --color-surface' },
  { bg: 'var(--color-text-muted)', fg: 'var(--color-surface)', label: '--color-text-muted + --color-surface' },
  { bg: 'var(--color-accent)', fg: 'var(--color-on-accent)', label: '--color-accent + --color-on-accent' },
  { bg: 'var(--color-gold)', fg: 'var(--color-surface)', label: '--color-gold + --color-surface (decorative only)' },
] as const

const outlineTokens = ['--color-border', '--color-ring'] as const

const typeSamples = [
  { token: '--text-xs', value: '0.75rem' },
  { token: '--text-sm', value: '0.875rem' },
  { token: '--text-lg', value: '1.25rem' },
  { token: '--text-xl', value: '1.5rem' },
] as const

const spacings = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
const radii = ['sm', 'md', 'lg', 'full'] as const
const shadows = ['sm', 'md', 'lg'] as const

export default function TokensPreview() {
  return (
    <div className={styles.page}>
      <section>
        <h2 className={styles.sectionTitle}>Colors</h2>
        <div className={styles.swatchGrid}>
          {colorPairs.map((pair) => (
            <div
              key={pair.label}
              className={styles.swatch}
              style={{ background: pair.bg, color: pair.fg }}
            >
              {pair.label}
            </div>
          ))}
        </div>
        <div className={styles.swatchGrid}>
          {outlineTokens.map((token) => (
            <div key={token} className={styles.outline} style={{ borderColor: `var(${token})` }}>
              {token}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className={styles.sectionTitle}>Type</h2>
        <p>UI text uses Inter Variable via --font-ui. The quick brown fox jumps over the lazy dog.</p>
        <p className={styles.display}>Display: Cinzel Variable — Odin AI (--font-display)</p>
        <p className={styles.mono}>Monospace: const token = '--color-accent'; (--font-mono)</p>
        {typeSamples.map((sample) => (
          <p key={sample.token} style={{ fontSize: `var(${sample.token})` }}>
            {sample.token} {sample.value}
          </p>
        ))}
      </section>

      <section>
        <h2 className={styles.sectionTitle}>Spacing</h2>
        {spacings.map((name) => (
          <div key={name} className={styles.spacingRow}>
            <span className={styles.spacingLabel}>--space-{name}</span>
            <span className={styles.spacingBar} style={{ width: `var(--space-${name})` }} />
          </div>
        ))}
      </section>

      <section>
        <h2 className={styles.sectionTitle}>Radius &amp; Shadow</h2>
        <div className={styles.row}>
          {radii.map((name) => (
            <div
              key={name}
              className={styles.radiusBox}
              style={{ borderRadius: `var(--radius-${name})` }}
            />
          ))}
        </div>
        <div className={styles.row}>
          {shadows.map((name) => (
            <div
              key={name}
              className={styles.shadowBox}
              style={{ boxShadow: `var(--shadow-${name})` }}
            />
          ))}
        </div>
      </section>

      <section>
        <h2 className={styles.sectionTitle}>Motion</h2>
        <div className={styles.motionBox} />
        <p>
          Hover the box: transform only, --duration-normal (180ms) with --ease-out.
          Fast 120ms / normal 180ms / slow 250ms. Everything respects prefers-reduced-motion.
        </p>
      </section>
    </div>
  )
}