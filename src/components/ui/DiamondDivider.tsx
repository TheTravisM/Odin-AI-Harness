import styles from './DiamondDivider.module.css'

// Hairline with a small diamond in the middle (DESIGN.md). Shared by the
// sidebar nav and the welcome empty state; decorative, so hidden from
// assistive tech.
export function DiamondDivider() {
  return (
    <div className={styles.divider} aria-hidden="true">
      <span className={styles.diamond} />
    </div>
  )
}