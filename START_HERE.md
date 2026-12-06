# Odin AI: how to run this plan

## One-time setup
1. Install Node 22.22 or newer, Git, Ollama, VS Code and the Qwen Code extension/CLI.
2. Create an empty GitHub repo named `odin-ai`, clone it, and copy everything in this folder into it.
3. Create the Ollama model with the context size you want, then point Qwen Code at it.
4. Confirm the real context size: run `ollama ps` while the model is loaded. It should show your context size and 100% GPU.

## Daily loop (one step per fresh session)
1. Start a new chat (`/clear`).
2. Paste: `Read QWEN.md and follow "How to run a step" for the next unchecked step.`
3. Review the result. For VISUAL steps, run `npm run dev` and look.
4. Reply `confirmed` and the model commits. Otherwise describe ONE problem at a time.

## Context size
Try 64k first. On a 24GB card, 128k may spill onto the CPU and become very slow. Steps are kept small so 64k should be enough; this has not been tested with your model.

## If a step goes badly
`git restore . && git clean -fd` (this deletes uncommitted work), start a fresh chat and retry. If it fails twice, ask the model to split the step into 05a, 05b.

## Design reference
- `docs/design/reference.png` is the target look. `docs/design/logo-reference.png` is the logo cropped from it. The brand name is **Odin**, set in Cinzel Variable (`--font-display`).
- Before step 09, turn the logo into `public/odin-mark.svg` (one color, `currentColor`) with any image-to-SVG tool, or ask me. Until then the app uses a plain placeholder.
- If your model cannot read images, it can still follow `docs/DESIGN.md`, which describes the reference in text and lists the colors.
