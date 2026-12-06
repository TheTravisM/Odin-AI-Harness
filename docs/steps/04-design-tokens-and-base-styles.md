# Step 04: Design tokens and base styles

**Phase:** Foundation
**Read first:** `docs/DESIGN.md`

## Tasks
1. `src/styles/tokens.css`: color, spacing, radius, type, shadow, duration tokens using oklch and light-dark()
2. `src/styles/base.css`: cascade layers, small reset, fonts, focus-visible ring, reduced-motion rule
3. Temporary swatch view to inspect tokens

## Done when
- [ ] Swatches readable in both OS themes
- [ ] No hex colors outside tokens.css
- [ ] Tests added or updated for new logic
- [ ] `npm run check` passes
- [ ] VISUAL: user checks in the browser, light and dark

## Suggestion
Name tokens by purpose (--color-surface), not by hue.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 04: design tokens and base styles`.
