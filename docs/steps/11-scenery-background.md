# Step 11: Scenery background

**Phase:** Foundation
**Read first:** `docs/DESIGN.md`

## Tasks
1. Layered SVG or CSS scenery: misty mountains in the main area, pine forest at the bottom of the sidebar
2. Low opacity, soft edges (mask-image gradients), `pointer-events: none`, aria-hidden
3. Dimmer variant for the dark theme
4. Optional very slow drift, disabled for reduced motion

## Done when
- [ ] Text contrast is unchanged with scenery on
- [ ] Looks like the reference; if it takes more than two tries, simplify
- [ ] Tests added or updated for new logic
- [ ] `npm run check` passes
- [ ] VISUAL: user checks in the browser, light and dark

## Suggestion
Time-box this step. It is decoration.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 11: scenery background`.
