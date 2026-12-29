import { useId } from 'react'
import styles from './Scenery.module.css'

// Decorative scenery layers (step 11, DESIGN.md). Pure decoration: no
// focus, no hit-testing, hidden from assistive tech. Fills use
// currentColor so a token drives both schemes.

// One pine: apex at (0,0), base at y=140, half-width 48. Seven tiers, each
// stepping out as it descends, so a <use> at any scale reads as a detailed
// tree rather than a zigzag. Pines are filled with a vertical gradient
// (see PineScenery) so the top dissolves into mist and
// overlapping trees do not stack into dark blobs.
const PINE_PATH =
  'M0 0L12 18H7L20 36H12L28 54H17L36 72H22L44 90H27L48 108H32L48 140H-48L-32 108H-48L-27 90H-44L-22 72H-36L-17 54H-28L-12 36H-20L-7 18H-12Z'

export function PineScenery() {
  const pineId = useId()
  const pineGradientId = `${pineId}-pine`

  return (
    <svg
      className={styles.pines}
      viewBox="0 0 280 200"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <path id={pineId} d={PINE_PATH} />
        {/* Same mist gradient as the main clusters: treetops dissolve,
            bases stay pale, and neighbours do not stack into dark blobs. */}
        <linearGradient id={pineGradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.02" />
          <stop offset="45%" stopColor="currentColor" stopOpacity="0.14" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.32" />
        </linearGradient>
      </defs>
      {/* Taller on the left, stepping down to the right, as in the
          reference. Bases sit on the viewBox floor (y = 200 - 140 * scale). */}
      <g fill={`url(#${pineGradientId})`}>
        <use href={`#${pineId}`} transform="translate(35 11) scale(1.35)" />
        <use href={`#${pineId}`} transform="translate(110 32) scale(1.2)" />
        <use href={`#${pineId}`} transform="translate(180 50) scale(1.07)" />
        <use href={`#${pineId}`} transform="translate(240 66) scale(0.96)" />
      </g>
    </svg>
  )
}
