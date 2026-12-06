# Design
**The look is defined by `docs/design/reference.png`.** Match it closely. The brand is **Odin** (the image says "Nordic AI"; ignore that name). Wherever the brand name appears, use "Odin".

## Layout (from the reference)
- Page background: pale mist. On it, one large rounded card (radius ~24px, 1px border, soft shadow) containing the app. On phones the card fills the screen.
- **Sidebar (~280px)**: logo mark on top, wordmark "Odin" under it, a hairline divider with a small diamond in the middle, then nav items, another diamond divider, faded pine-forest scenery at the bottom, and a status line at the very bottom (green dot + text).
- Nav items (outline icons from lucide-react): **New Chat** (active: mint pill, deep teal text), **History**, **Saved**, **Settings**, **About**.
- **Main area**: faded misty mountains and pines behind everything (low opacity, never reduces text contrast). Top-right: theme pill (sun icon + chevron) that opens a menu: System, Light, Dark.
- **Empty state (centered)**: large mint logo, heading "Welcome to Odin", subtitle "Ask anything. Explore without limits.", diamond divider, then four pill chips with outline icons: **Write Code**, **Explain Concepts**, **Summarize**, **Brainstorm**.
- **Composer (bottom)**: fully rounded pill with a 1.5px teal border, paperclip on the left, placeholder "Type your message...", round teal send button with a paper-plane icon on the right.
- Status line (sidebar bottom): shows `Mock mode` or `Gemini connected`, never "Local AI".

## Color (sampled from the reference; light theme)
| Token | Value |
|---|---|
| --color-page | #edf1f2 |
| --color-surface (main) | #f6f7f9 |
| --color-sidebar | #f2f5f5 |
| --color-border | #d3dbdd |
| --color-divider | #ccd9d9 |
| --color-accent (logo, borders) | #379d87 |
| --color-accent-strong (headings, wordmark) | #248470 |
| --color-accent-fill (send button) | #35a682 |
| --color-accent-soft (active pill) | #c8e8e2 |
| --color-on-accent-soft | #0a5343 |
| --color-text | #3c5c64 |
| --color-text-muted (subtitle) | #487074 |
| --color-placeholder | #94a8a8 |
| --color-status-online | #41c692 |

Define these once with `light-dark()` and `oklch()`. **Dark theme is not in the reference**: design it as deep spruce (very dark blue-green surfaces), the same mint accent made lighter, mist and scenery dimmed. Check every text pair for 4.5:1 contrast and controls and focus rings for 3:1. Muted text and placeholder colors above may fail contrast: darken them until they pass.

## Type
- `--font-display`: **Cinzel Variable**, used for the "Odin" wordmark and the "Odin" in the welcome heading.
- `--font-body`: Inter Variable for everything else ("Welcome to" and all UI text).
- Heading about 3rem semibold; subtitle 1.25rem regular; nav 1rem.

## Icons and logo
- All UI icons: `lucide-react` outline icons, 1.5px stroke, matching the reference.
- The logo is a mark of interlocking triangles. `docs/design/logo-reference.png` is cropped from the reference. The user will vectorize it to `public/odin-mark.svg` using `currentColor`. Until that file exists, use a plain placeholder shape. Do not draw the mark yourself.
- Do not use game-icon sets. Do not copy a trademarked symbol.

## Motion
- 120-250ms, ease-out, transform and opacity only
- CSS first (`@starting-style`, transitions, View Transitions); `motion` for enter/exit and layout
- Subtle ideas: scenery drifts slowly, chips lift on hover, logo fades in, send button presses
- Everything respects `prefers-reduced-motion`

## Modern CSS to use
`@layer`, nesting, `light-dark()`, `oklch()`, `color-mix()`, container queries, `:has()`, `text-wrap: balance`, `field-sizing: content` (progressive enhancement).
