import styles from './Logo.module.css'

// The mark is a mask over currentColor (the SVG's own fill would be frozen at
// black inside an <img>), so it follows --color-accent in both schemes. The
// asset is committed at public/odin-mark.svg; the wordmark carries the name,
// so the mark is decorative.
export function Logo({ size = 'md' }: { size?: 'md' | 'sm' }) {
  return (
    <span
      className={size === 'sm' ? `${styles.mark} ${styles.markSm}` : styles.mark}
      aria-hidden="true"
    />
  )
}