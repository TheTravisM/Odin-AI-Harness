# Step 04: Design tokens and base styles

**Phase:** Foundation
**Read first:** `docs/DESIGN.md`

## Tasks
1. `src/styles/tokens.css`: every color in the DESIGN.md table plus spacing, radius, shadow and duration tokens, using oklch and light-dark()
2. Define `--font-display` (Cinzel Variable) and `--font-body` (Inter Variable); import the @fontsource-variable CSS in main.tsx
3. `src/styles/base.css`: cascade layers, small reset, fonts, focus-visible ring, reduced-motion rule
4. Design the dark theme values (not in the reference)
5. Temporary swatch view to inspect tokens

## Done when
- [ ] Swatches match the reference colors in light theme
- [ ] Dark theme text passes contrast
- [ ] The word Odin renders in Cinzel using var(--font-display)
- [ ] No hex colors outside tokens.css
- [ ] Tests added or updated for new logic
- [ ] `npm run check` passes
- [ ] VISUAL: user checks in the browser, light and dark

## Suggestion
Name tokens by purpose (--color-surface), not by hue.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 04: design tokens and base styles`.
