---
inclusion: fileMatch
fileMatchPattern: ["src/components/**/*.tsx", "src/app/**/*.tsx", "src/app/globals.css"]
---

# Design system: cinematic gothic

A candlelit stone crypt with Linear-grade craft. Restraint makes it cinematic: dark stone, a few sources of light, slow fog, precise type. Every light source is data (see `product.md`).

## Palette

Theme tokens in `src/app/globals.css` are the single source of truth. Components use tokens, never raw hex.

| Token | Hex | Role |
| --- | --- | --- |
| void | `#0C0B0A` | Page background |
| stone | `#17150F` | Cards, chambers |
| raised | `#211E18` | Inspector, modals |
| bone | `#EDE6D6` | Primary text (13.4:1 on raised) |
| ash | `#A8A090` | Secondary text, metadata (6.4:1) |
| candle | `#F2B45C` | Primary actions, focus ring (9.1:1) |
| ember | `#F0643A` | Cursed Relic (5.2:1) |
| spectral | `#8FE3DA` | Ghost (11.2:1) |
| moss | `#9DAE7A` | Tombstone (6.9:1) |

Healthy files use stone and bone only. Every text color meets WCAG AA (4.5:1) on all three surfaces; `scripts/contrast.mjs` checks it.

## Type

| Use | Face | Settings |
| --- | --- | --- |
| Display (title, Haunting Grade, headings, modal titles; 24 px and up) | Cormorant Garamond 500/600 | letter-spacing -0.02em, line-height 1.05 |
| UI and body | Geist | tracking ~0, line-height 1.5 |
| Paths, metrics, chamber labels | JetBrains Mono | chamber labels in tracked uppercase |

Fonts load through `next/font` with the Latin subset.

## File nodes

- One shared card shape with one cue per type: Tombstone arched top; Ghost translucent soft edge; Cursed Relic ember crack; Healthy plain unlit stone.
- Size follows lines of code, clamped to 1×–1.6×. Glow strength follows the Haunting Score.
- Motion is reserved for the 5–10 highest-scoring Hauntings; every other node is still.
- Type stays identifiable in grayscale.
- Chambers are stone vaults labeled with their path.

## Motion

| Interaction | Duration | Easing |
| --- | --- | --- |
| Press feedback (`scale(0.97)` on `:active`) | 120–160 ms | `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` |
| Hover and color changes | 150 ms | `ease` |
| Inspector open | 240 ms | `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` |
| Inspector content swap | instant | none |
| Crypt reveal | about 1.2 s total, non-uniform stagger | `--ease-out` |
| Exorcise ritual | short minimum, idles while waiting | `--ease-out`, blur + scale settle together |
| Fog fade-in | 600 ms | `ease` |

- Entrances start from `scale(0.95)` plus `opacity: 0`.
- Popovers scale from their trigger; modals stay centered.
- Exits run faster than entrances.
- Keyboard-initiated actions apply instantly.
- Hover effects sit inside `@media (hover: hover) and (pointer: fine)`.
- `prefers-reduced-motion`: crossfades replace movement; fog becomes one still frame.

## Surfaces

- The Inspector is a floating, non-modal panel of solid raised stone with a fine top highlight. The map stays interactive beside it.
- Surfaces are solid. The fog behind them is animated, so `backdrop-filter` would repaint every frame.
- A scrim appears only for the Exorcise modal.

## Fog

Raw WebGL2, one fragment shader on a full-screen triangle, rendered at 0.5× (dropping to 0.35×, then 30 fps, when frames exceed 20 ms). It pauses when hidden, thins toward the center so file names stay clear, follows the Haunting Grade in density, and parts around fine pointers. Without WebGL2 it falls back to a static image.

## Copy

Plain, specific, dry. Real numbers over adjectives ("0 files import this, untouched for 14 months"). Themed words come from `GLOSSARY.md`.
