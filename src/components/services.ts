import { asset } from '../engine/asset';
import { ticker } from '../engine/timeline';
import { track, passProgress, Tracked } from '../engine/scroll';
import { sceneFor, MODE, palette, rgb, Scene } from '../engine/stage';
import { products } from '../content/content';

/**
 * Ambient scenes for the intro shelf, the four capabilities, quality and the closing CTA.
 * Each scene's light drifts with the section's scroll progress for a subtle parallax of light.
 */
export function initServices(reduced: boolean) {
  const animate = !reduced;
  const mobile = matchMedia('(max-width: 760px)').matches;
  const pairs: { s: Scene; t: Tracked; k: number }[] = [];
  const add = (s: Scene | null, k = 0.5) => { if (s) pairs.push({ s, t: track(s.el), k }); };

  add(sceneFor('shelf', {
    modeA: MODE.light, modeB: MODE.light, baseA: palette.ivory, baseB: palette.ivory,
    light: [1, 0.93, 0.8], floor: mobile ? 0.26 : 0.22, grain: 0.03, animate, seed: 2.1,
  }), 0.6);

  add(sceneFor('cap-label', {
    modeA: MODE.light, modeB: MODE.light, baseA: rgb('#C9C8B4'), baseB: rgb('#C9C8B4'),
    light: [1, 0.92, 0.78], floor: 0.2, grain: 0.03, animate, seed: 4.2,
  }));

  add(sceneFor('cap-powder', {
    modeA: MODE.powder, modeB: MODE.powder, baseA: rgb('#C08F1E'), baseB: rgb('#B49A78'),
    mix: 0.45, light: [1, 0.9, 0.72], grain: 0.025, animate, seed: 1.3,
  }), 0.8);

  add(sceneFor('cap-steel', {
    modeA: MODE.steel, modeB: MODE.steel, baseA: palette.steel, baseB: palette.steel,
    light: [1, 0.95, 0.88], grain: 0.03, animate,
  }), 1.2);

  add(sceneFor('quality', {
    modeA: MODE.glass, modeB: MODE.glass, baseA: rgb('#2E4437'), baseB: rgb('#2E4437'),
    light: [1, 0.86, 0.62], grain: 0.035, animate,
  }), 0.8);

  add(sceneFor('cta', {
    modeA: MODE.light, modeB: MODE.light, baseA: palette.botanical, baseB: palette.botanical,
    light: [1, 0.85, 0.6], floor: mobile ? 0.12 : 0.16, grain: 0.04, animate, seed: 7.7,
  }), 0.7);

  ticker.add(() => {
    for (const { s, t, k } of pairs) s.state.drift = (passProgress(t) - 0.5) * k;
  }, 0);

  // Bulk wholesale: a dense wall of every photographed formula — volume and range at a glance.
  const bulk = document.querySelector<HTMLElement>('[data-bulk]');
  if (bulk) {
    const imgs = products.filter((p) => p.image);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 24; i++) {
      const p = imgs[i % imgs.length];
      const img = document.createElement('img');
      img.src = asset(`/images/products/${p.image}-360.webp`);
      img.alt = '';
      img.width = 360; img.height = 800;
      img.loading = 'lazy'; img.decoding = 'async';
      img.style.setProperty('--i', String(i));
      frag.appendChild(img);
    }
    bulk.appendChild(frag);
  }
}
