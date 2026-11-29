# CLAUDE.md: InAura website

## Hard constraints (from the brief)

- Vite + vanilla TypeScript + CSS + hand-written WebGL 1 + native scrolling.
- **Never add** React, Vue, Svelte, Next, GSAP, ScrollTrigger, Three.js, Lenis, Framer Motion, Anime.js, or any animation library.
- JS budget: under 350 KB minified (currently about 44 KB).
- **Never invent business facts**: certifications, capacity, MOQs, timelines, clients, testimonials or health claims. Unconfirmed items live in `docs/VERIFY.md`.
- Never fabricate or alter product packaging. Products without real photography use the "Photography in preparation" placeholder.

## Architecture

```
index.html                 all semantic content (SEO, works without JS)
src/main.ts                boot order: scroll → stage → components → reveals
src/content/content.ts     catalogue, ingredients, process: single source of truth
src/engine/
  timeline.ts              the ONE rAF loop (ticker, priority-ordered), easing, stagger()
  scroll.ts                native scroll model; geometry cached on resize, never read per frame
  renderer.ts              WebGL1: one context/program/triangle, texture cache, context-loss restore
  stage.ts                 maps [data-scene] DOM rects → viewport/scissor draws on the fixed canvas
  transitions.ts           reveal-on-enter (IO + offset-driven for clip-path masks), parallax
src/shaders/scene.frag     uber shader: LIGHT / GLASS / POWDER / STEEL materials + jar compositing
src/components/*.ts        one controller per section; they only mutate scene.state and classes
  pharma.ts                counters, pointer tilt, concept-to-COA helix + timeline (all with static end states)
src/styles/*.css           tokens, type, layout, components, sections, pharma (clinical teal/navy layer), animations, responsive
```

### Frame order (ticker priorities)

- `-100` scroll read
- `-50` stage measures scene rects
- `0` section controllers write state
- `10–20` DOM writes (parallax, nav)
- `100` WebGL draw

### Layering rules (important)

- `#gl` is `position: fixed; z-index: 1`. Section backgrounds paint beneath it; content that overlaps a scene must be `z-index: 2`.
- Anything that creates a stacking context (sticky, clip-path, `[data-reveal="mask"]`) is lifted to `z-index: 2` as a whole, so containers holding a scene must drop their background under `html.has-gl` (see `layout.css`).
- DOM clip-path wipes don't affect the canvas; `stage.ts` mirrors them with a scissor `clip`.

### Fallbacks

- `html.no-gl`: CSS gradients plus DOM jar images (`responsive.css` top).
- `prefers-reduced-motion`: CSS transitions off, shader time frozen, reveals immediate.
- `no-js`: all content visible; reveals are gated behind `html.js`.

## Visual QA

Always inspect rendered output, not just compile results. Screenshot at 1920×1080, 1440×900, 1024×768, 390×844 and 375×812, including pinned sections at several progress points, `--reduced`, and with WebGL disabled.
