# Step 09: Brand and icons

**Phase:** Foundation
**Read first:** `docs/DESIGN.md`

## Tasks
1. Logo component: renders `public/odin-mark.svg` if present, otherwise a plain placeholder shape. The user vectorizes `docs/design/logo-reference.png` into that SVG (`currentColor`). Do not draw the mark yourself.
2. Wordmark: the text `Odin` in `var(--font-display)`, accent-strong color, centered under the mark in the sidebar
3. Favicon from the mark (placeholder until the SVG exists)

## Done when
- [ ] Wordmark uses Cinzel
- [ ] Decorative images are aria-hidden or have empty alt
- [ ] Tests added or updated for new logic
- [ ] `npm run check` passes
- [ ] VISUAL: user checks in the browser, light and dark

## Suggestion
Ask the user for the SVG at the start of this step.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 09: brand and icons`.
