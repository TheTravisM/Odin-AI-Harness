import styles from './Logo.module.css'

// The mark is a mask over currentColor (the SVG's own fill would be frozen at
// black inside an <img>), so it follows --color-accent in both schemes. The
// asset is committed at public/odin-mark.svg; the wordmark carries the name,
// so the mark is decorative.
export function Logo() {
  return <span className={styles.mark} aria-hidden="true" />
}