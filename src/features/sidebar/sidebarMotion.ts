import { useReducedMotion } from 'motion/react'

export interface SidebarTransition {
  duration: number
  ease: [number, number, number, number]
}

// DESIGN.md: 120-250ms, ease-out. The curve mirrors --ease-out in tokens.css;
// motion cannot read CSS variables, so the values are repeated here.
const EASE_OUT: [number, number, number, number] = [0.215, 0.61, 0.355, 1]

// useReducedMotion() resolves to null until the preference is known; null
// animates, matching the CSS fallback in base.css.
export function useSidebarTransition(): SidebarTransition {
  const reduceMotion = useReducedMotion()
  return reduceMotion ? { duration: 0, ease: EASE_OUT } : { duration: 0.22, ease: EASE_OUT }
}