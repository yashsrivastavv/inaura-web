import { ticker, ease, clamp } from '../engine/timeline';
import { scroll, track, passProgress } from '../engine/scroll';
import { sceneFor, MODE, palette } from '../engine/stage';

/**
 * Hero choreography:
 *  1. the forest wall warms up as window light and leaf shadows reveal (WebGL uReveal)
 *  2. jars rise into place, 3. headline lines unmask, 4. copy, nav and scroll cue settle.
 * Steps 2–4 are CSS, keyed off `html.is-ready`.
 */
export function initHero(reduced: boolean) {
  const section = document.querySelector<HTMLElement>('.hero');
  if (!section) return;
  const t = track(section);
  const isMobile = matchMedia('(max-width: 760px)').matches;

  const scene = sceneFor('hero', {
    modeA: MODE.light, modeB: MODE.light,
    baseA: palette.forest, baseB: palette.forest, light: [1.0, 0.86, 0.64],
    floor: isMobile ? 0.17 : 0.2, grain: 0.04, reveal: reduced ? 1 : 0, animate: !reduced, seed: 0.0,
  });

  const start = performance.now() / 1000 + 0.15;
  ticker.add((now) => {
    if (!scene) return;
    if (!reduced) scene.state.reveal = ease.outCubic(clamp((now - start) / 2.4));
    const p = passProgress(t);
    scene.state.drift = (p - 0.5) * 0.6;
  }, 0);

  // Begin the CSS choreography once fonts are ready (no flash of fallback type).
  const ready = () => document.documentElement.classList.add('is-ready');
  Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1200))]).then(() => requestAnimationFrame(ready));

  // As the hero scrolls away, the headline drifts up and fades — cheap, transform/opacity only.
  if (!reduced) {
    const inner = section.querySelector<HTMLElement>('.hero__inner')!;
    let last = -1;
    ticker.add(() => {
      const y = scroll.y;
      if (y > scroll.vh * 1.2) return;
      const k = Math.round(clamp(y / scroll.vh) * 1000) / 1000;
      if (k === last) return;
      last = k;
      inner.style.transform = `translate3d(0, ${k * -12}vh, 0)`;
      inner.style.opacity = String(1 - ease.inOutSine(clamp(k * 1.6)));
    }, 10);
  }
}
