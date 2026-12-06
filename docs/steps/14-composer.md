# Step 14: Composer

**Phase:** Chat core
**Read first:** `docs/DESIGN.md`, `docs/REFERENCE.md`

## Tasks
1. ComposerPrimitive: multiline, Enter sends, Shift+Enter newline
2. Pill style from the reference: teal border, round teal send button with paper-plane icon, placeholder `Type your message...`
3. Paperclip button on the left: use ComposerPrimitive.AddAttachment only if it works with the installed types and the mock adapter (check .d.ts); otherwise show it disabled with a tooltip
4. Send and Stop swap with AuiIf; empty input cannot send
5. Visible or sr-only label; tests

## Done when
- [ ] Stop halts the stream
- [ ] Tests added or updated for new logic
- [ ] `npm run check` passes
- [ ] VISUAL: user checks in the browser, light and dark

## Suggestion
Focus the input after sending.

## Finish
Report changes and how to check them, then wait for `confirmed`. After that: tick INDEX.md, add one line to AI_HANDOFF.md, commit `step 14: composer`.
