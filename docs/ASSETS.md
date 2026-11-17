# Asset inventory

## Client assets in use (from inaura.co.in)

| Asset | Source | Output |
|---|---|---|
| Logo (gold on white, 1600×379 raster) | `assets-src/brand/inaura-logo-original.jpg` | `public/images/brand/logo-full.png`, `logo-wordmark.png` (alpha masks, recoloured in CSS) |
| Favicon | `assets-src/brand/favicon-192.png` | `public/favicon-32.png`, `apple-touch-icon.png` |
| 24 product photographs (1122×1402) | `assets-src/products-original/` | Untouched originals, kept as the source of truth |
| 24 jar cut-outs | `assets-src/products-cutout/` | rembg `isnet-general-use`. Only the backdrop is removed; labels are unaltered. |
| 6 label macro crops | from originals | `public/images/details/*.webp` |

Rebuild everything with `npm run images` (requires ImageMagick 7 and `cwebp`).

## Not available, and how each gap is handled

| Need | Status | Current treatment |
|---|---|---|
| Facility / production / lab photography | **None exists on the live site** | Procedural WebGL materials: steel, glass, powder, light. No stock factory photos, which would misrepresent the facility. |
| Photos for 6 formulas | Missing or wrong on the live site (see `VERIFY.md`) | Typographic placeholder: "Photography in preparation" |
| Ingredient photography | None | WebGL macro powder in each ingredient's colour, plus the real jar |
| Vector logo | Raster only | Alpha mask; replace with SVG when supplied |

## Replacing a WebGL scene with client photography

Every scene is an element with `data-scene="…"` (hero, shelf, cap-label, cap-powder, cap-steel, ingredients, process, quality, cta). To use a photograph instead:

1. Add the `<img>` (with `alt`, `width`, `height` and `loading="lazy"`) as the first child of the scene's container.
2. Delete that scene's `sceneFor('…')` call in `src/components/*.ts`.

Keep new photography consistent with the existing look: warm directional light from the upper left, forest/ivory palette, no blue clinical light, and gentle grain.

## Photography brief for the client's shoot

> High-end editorial botanical wellness photography, premium nutraceutical brand art direction, natural directional sunlight from upper-left, rich organic textures, warm ivory and deep forest-green palette, realistic materials, cinematic soft shadows, understated luxury, subtle film grain.

Priority shots:

1. Stainless-steel production line, detail and wide
2. QC lab glassware with a technician's gloved hands
3. Raw botanicals and powders: ashwagandha root, turmeric, cinnamon bark, giloy stem
4. Capsules and tablets in macro
5. Packed cartons ready for dispatch
