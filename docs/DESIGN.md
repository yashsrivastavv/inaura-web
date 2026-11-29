# InAura: design specification

**Positioning.** *The trusted manufacturing partner behind the next generation of wellness brands.* The site addresses brand owners, distributors and retailers, not consumers. There is no cart. Every action leads to an inquiry.

## Identity

| Token | Value | Use |
|---|---|---|
| Ivory | `#F4F0E7` | Primary light ground |
| Parchment | `#E9E1D3` | Secondary ground (capabilities, contact) |
| Forest | `#172C24` | Primary dark (hero, formulas, quality, footer) |
| Botanical | `#30473A` | Secondary dark (CTA, italic accents on light) |
| Sage | `#A8AD96` | Muted tone |
| Bronze | `#AA8D62` / `#C9AE84` | Numerals, accents, italic emphasis on dark |
| Ink | `#24251F` | Body text |

**Type.** *Instrument Serif* (display, italic for emphasis) with *Manrope* (variable, information). Both are self-hosted, latin subset, about 68 KB total.

- Display headlines run 0.9 line-height at −0.028em, with deliberate line breaks. Each line sits in its own mask so it can rise into place.
- Italic serif marks the emotional half of each headline: *wellness*, *manufacturing.*, *traceable.*
- 11 px uppercase eyebrows with 0.2em tracking. Serif lining/tabular numerals.

**Rhythm of grounds:** dark hero → ivory intro → parchment capabilities → forest collection → ingredient powders (full-bleed colour) → ivory/material split process → forest quality → ivory "why" → botanical CTA → parchment contact → forest footer.

## Art direction: a materials story

No unrelated stock imagery is used. The visual world is built from two things that are true:

1. **The client's real product photography.** The jars are cut out of their original backgrounds with rembg; the labels are untouched. They are restaged on the palette as hero trios, shelves, the bulk wall, and macro label details.
2. **The materials of manufacturing, rendered live in WebGL:** sunlit plaster with window and leaf shadows (brief), glass caustics (quote), macro ingredient powder (sample/formulation), brushed stainless steel (manufacture), and the finished jar on a ledge (dispatch).

Every scene sits in a named slot (`data-scene`). When the client supplies real facility photography, a slot can show it instead (see `ASSETS.md`).

## Section compositions

Each section has its own composition, so no two read alike:

| Section | Composition |
|---|---|
| Hero | Asymmetric 12-column grid; three real jars on a sunlit ledge; staged entrance |
| Intro | Oversized headline with a right-hung italic sub-line; full-width shelf scene; an overlapping label macro; numerals row |
| Capabilities | Four alternating editorial rows, each with its own media identity: trio on plinth, powder macro, a wall of all 24 jars, steel with an overhanging label detail |
| Formulas | Tonal tiles tinted by each label's own colour; text filters with counts; card-wide enquiry targets |
| Ingredients | Pinned, six-step story; the WebGL powder colour and the real jar both transition per step |
| Process | Pinned split screen; materials change while a rail and steps advance |
| Dosage forms | Clinical-white card grid on a descending stagger; tablet/capsule/"to confirm" counts computed from the catalogue; hex + molecule lattice; cards tilt on hover |
| Pathway | Sticky title with a scroll-drawn DNA helix beside a five-node timeline whose rail fills as you read |
| Quality | Large statement, caustic-lit media, four roman-numeral points, a standards row, dashed placeholder credential cards |
| Why | Six big serif statements that come into full ink as they cross the reading line |
| CTA | Full-viewport closing scene with a single jar on the ledge |
| Contact | Underline-style fields and segmented inquiry types |

## Motion language

- **One easing family:** `cubic-bezier(.16, 1, .3, 1)` (expo-out). Nothing bounces. Only the scroll cue loops.
- **Text** rises out of line masks, staggered 90–120 ms per line.
- **Media** wipes up through `clip-path`, and the canvas mirrors the wipe with a scissor rect.
- **Scroll** drives light drift, pinned stage progress, and the "why" ink level.
- **Transitions** between WebGL materials and jar textures use an fbm-shaped diagonal mask with displacement, never a flat crossfade.
- **Reduced motion** gives a static page: reveals are instant, shader time is frozen, and pinned sections still step.
- **Phones** use a lower internal resolution, 4 fbm octaves instead of 5, and dedicated compositions.

## Clinical layer

A pharmaceutical register added on top of the brand, not instead of it: `--teal #0B6B73` (informational accent, 5.5:1 on ivory), `--teal-light #5FD0D4` (on forest/navy), `--navy #0B2236`, `--trust #2E7D5B` (muted green for trust marks) and `--clinical #F7FAFA`. Motifs are inline SVG: hexagon bullets and lattice, molecule, capsule/tablet, helix. The nav gains a reading-progress rule and active-section underline, and an Enquire pill appears after the hero and hides once the contact form is near. With reduced motion, counters show final values, the helix is fully drawn and the timeline is lit.
