import styles from './TokensPreview.module.css'

const COLOR_TOKENS = [
  'page',
  'surface',
  'sidebar',
  'border',
  'divider',
  'accent',
  'accent-strong',
  'accent-fill',
  'accent-soft',
  'on-accent-soft',
  'text',
  'text-muted',
  'placeholder',
  'status-online',
  'ring',
] as const

const SPACING_TOKENS = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
const RADIUS_TOKENS = ['sm', 'md', 'lg', 'full'] as const
const SHADOW_TOKENS = ['sm', 'md', 'lg'] as const

// Temporary step-04 swatch view so tokens can be inspected against
// docs/design/reference.png. Removed when the real UI lands.
export default function TokensPreview() {
  return (
    <section className={styles.preview} aria-label="Design token preview">
      <h2>Colors</h2>
      <ul className={styles.swatchGrid}>
        {COLOR_TOKENS.map((name) => (
          <li key={name} className={styles.swatch}>
            <span className={styles.chip} style={{ background: `var(--color-${name})` }} />
            <code>{`--color-${name}`}</code>
          </li>
        ))}
      </ul>

      <h2>Type</h2>
      <p className={styles.displayWord}>Odin</p>
      <p>Body copy renders in var(--font-body); the word above in var(--font-display).</p>

      <h2>Spacing</h2>
      <ul className={styles.spaceList}>
        {SPACING_TOKENS.map((name) => (
          <li key={name}>
            <span className={styles.spaceBar} style={{ width: `var(--space-${name})` }} />
            <code>{`--space-${name}`}</code>
          </li>
        ))}
      </ul>

      <h2>Radius &amp; Shadow</h2>
      <ul className={styles.boxRow}>
        {RADIUS_TOKENS.map((name) => (
          <li key={name}>
            <span
              className={styles.box}
              style={{ borderRadius: `var(--radius-${name})` }}
            />
            <code>{`--radius-${name}`}</code>
          </li>
        ))}
        {SHADOW_TOKENS.map((name) => (
          <li key={name}>
            <span className={styles.box} style={{ boxShadow: `var(--shadow-${name})` }} />
            <code>{`--shadow-${name}`}</code>
          </li>
        ))}
      </ul>

      <h2>Motion</h2>
      <ul className={styles.boxRow}>
        <li>
          <span className={styles.motionChip}>hover me</span>
          <code>--duration-fast + --ease-out</code>
        </li>
      </ul>
    </section>
  )
}