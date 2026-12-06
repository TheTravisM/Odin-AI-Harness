import { useId } from 'react'
import styles from './Scenery.module.css'

// Decorative scenery layers (step 11, DESIGN.md). Pure decoration: no
// focus, no hit-testing, hidden from assistive tech. Fills use
// currentColor so a token drives both schemes.

// One zigzag pine: apex at (0,0), base at y=104, half-width 40.
const PINE_PATH = 'M0 0L20 40H12L30 72H20L40 104H-40L-20 72H-30L-12 40H-20Z'

export function MountainScenery() {
  // Per-instance id: several scenery svgs mount at once (main + column +
  // drawer), and duplicate ids would make every href resolve to the first.
  const pineId = useId()

  return (
    <svg
      className={styles.mountains}
      viewBox="0 0 1440 320"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <path id={pineId} d={PINE_PATH} />
      </defs>
      {/* Back ridge: taller, paler peaks. */}
      <path
        fill="currentColor"
        fillOpacity="0.3"
        d="M0 200l120-70 110 60 130-100 120 80 120-110 130 100 130-90 120 100 130-70 130 90 100-50 100 60V320H0Z"
      />
      {/* Mid-ground tree line where the ridges meet the floor. */}
      <g fill="currentColor" fillOpacity="0.25">
        <use href={`#${pineId}`} transform="translate(40 293) scale(0.26)" />
        <use href={`#${pineId}`} transform="translate(150 299) scale(0.2)" />
        <use href={`#${pineId}`} transform="translate(260 289) scale(0.3)" />
        <use href={`#${pineId}`} transform="translate(390 297) scale(0.22)" />
        <use href={`#${pineId}`} transform="translate(520 291) scale(0.28)" />
        <use href={`#${pineId}`} transform="translate(640 299) scale(0.2)" />
        <use href={`#${pineId}`} transform="translate(770 293) scale(0.26)" />
        <use href={`#${pineId}`} transform="translate(900 289) scale(0.3)" />
        <use href={`#${pineId}`} transform="translate(1030 299) scale(0.2)" />
        <use href={`#${pineId}`} transform="translate(1150 291) scale(0.28)" />
        <use href={`#${pineId}`} transform="translate(1270 297) scale(0.22)" />
        <use href={`#${pineId}`} transform="translate(1390 293) scale(0.26)" />
      </g>
      {/* Front ridge: lower, slightly stronger. */}
      <path
        fill="currentColor"
        fillOpacity="0.45"
        d="M0 260l160-70 140 55 130-80 130 65 140-80 140 80 140-60 140 70 140-55 180 65V320H0Z"
      />
    </svg>
  )
}

export function PineScenery() {
  const pineId = useId()

  return (
    <svg
      className={styles.pines}
      viewBox="0 0 280 160"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <path id={pineId} d={PINE_PATH} />
      </defs>
      <use href={`#${pineId}`} transform="translate(10 102) scale(0.55)" fill="currentColor" fillOpacity="0.35" />
      <use href={`#${pineId}`} transform="translate(35 77) scale(0.8)" fill="currentColor" fillOpacity="0.5" />
      <use href={`#${pineId}`} transform="translate(95 35) scale(1.2)" fill="currentColor" fillOpacity="0.4" />
      <use href={`#${pineId}`} transform="translate(160 61) scale(0.95)" fill="currentColor" fillOpacity="0.55" />
      <use href={`#${pineId}`} transform="translate(215 45) scale(1.1)" fill="currentColor" fillOpacity="0.45" />
      <use href={`#${pineId}`} transform="translate(258 88) scale(0.7)" fill="currentColor" fillOpacity="0.3" />
    </svg>
  )
}