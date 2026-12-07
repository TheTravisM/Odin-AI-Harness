import styles from './Logo.module.css'

// The mark is a mask over currentColor (the SVG's own fill would be frozen at
// black inside an <img>), so it follows --color-accent in both schemes. The
// asset is committed at public/odin-mark.svg; the wordmark carries the name,
// so the mark is decorative.
const SIZE_CLASS: Record<'md' | 'sm' | 'lg', string> = {
  md: '',
  sm: styles.markSm,
  lg: styles.markLg,
}

export function Logo({ size = 'md' }: { size?: 'md' | 'sm' | 'lg' }) {
  const sizeClass = SIZE_CLASS[size]
  return (
    <span
      className={sizeClass ? `${styles.mark} ${sizeClass}` : styles.mark}
      aria-hidden="true"
    />
  )
}