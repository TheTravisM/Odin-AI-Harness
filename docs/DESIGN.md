# Design
Clean and minimal. Norse influence comes from icons, small rune details and color, not heavy textures.

## Color (oklch, defined once with light-dark())
- Neutrals: cool slate ("fjord")
- Accent: ice blue. Secondary: muted gold, used sparingly
- Check every text pair for 4.5:1 contrast, 3:1 for focus rings and controls

## Type
- UI: Inter Variable. Wordmark and empty-state heading only: Cinzel Variable.

## Icons
- Controls: `lucide-react` (clarity first)
- Personality: `react-icons/gi` such as GiRaven (assistant), GiRuneStone (tools), GiVikingShield (approval), GiDrakkar (empty state), GiThorHammer (run), GiWolfHead (user)
- Game Icons are CC BY 3.0: credit them in the README and an About dialog.

## Motion
- 120-250ms, ease-out, transform and opacity only
- CSS first (`@starting-style`, transitions, View Transitions); `motion` for enter/exit and layout
- Everything respects `prefers-reduced-motion`

## Layout
Collapsible sidebar, centered column about 48rem, composer at bottom, `100dvh`, works from 320px.

## Modern CSS to use
`@layer`, nesting, `light-dark()`, `oklch()`, `color-mix()`, container queries, `:has()`, `text-wrap: balance`, `field-sizing: content` (progressive enhancement).
