import { asset } from '../engine/asset';
import { ingredients } from '../content/content';
import { ticker, stagger } from '../engine/timeline';
import { track, pinProgress, inView } from '../engine/scroll';
import { sceneFor, MODE, stage } from '../engine/stage';

/**
 * Sticky ingredient story. Scroll progress drives, in WebGL:
 *   – the macro powder colour (organic displacement wipe between ingredients)
 *   – the real InAura jar for that ingredient (two-texture displacement transition)
 * DOM text cross-fades; a progress bar advances.
 */
export function initIngredients(reduced: boolean) {
  const section = document.querySelector<HTMLElement>('.ingr');
  const list = document.querySelector<HTMLOListElement>('[data-ingr-list]');
  if (!section || !list) return;

  list.innerHTML = ingredients.map((g, i) => `
    <li class="ingr__item${i === 0 ? ' is-active' : ''}" aria-current="${i === 0 ? 'step' : 'false'}">
      <p class="ingr__part eyebrow"><span class="num">${String(i + 1).padStart(2, '0')}</span> ${g.part}</p>
      <h3 class="ingr__name serif">${g.name}</h3>
      <p class="ingr__latin serif"><em>${g.latin}</em></p>
      <p class="ingr__text">${g.text}</p>
      <p class="ingr__used eyebrow">In the catalogue · <span>${g.usedIn}</span></p>
    </li>`).join('');
  const items = [...list.querySelectorAll<HTMLElement>('.ingr__item')];

  // Static fallback (no WebGL): the real jar per ingredient, swapped with the active item.
  const fb = document.querySelector<HTMLElement>('[data-ingr-fallback]');
  if (fb) {
    fb.innerHTML = ingredients.map((g, i) =>
      `<img src="${asset(`/images/products/${g.jar}-720.webp`)}" alt="" width="540" height="1200" loading="lazy" class="${i === 0 ? 'is-active' : ''}" style="--c:rgb(${g.powder.map((v) => Math.round(v * 255)).join(',')})" />`).join('');
  }
  const fbImgs = fb ? [...fb.querySelectorAll<HTMLElement>('img')] : [];

  const count = section.querySelector<HTMLElement>('[data-ingr-count]')!;
  const bar = section.querySelector<HTMLElement>('[data-ingr-bar]')!;
  const t = track(section);
  const mobile = matchMedia('(max-width: 760px)').matches;
  const jarUrl = (i: number) => asset(`/images/products/${ingredients[i].jar}-720.webp`);

  const scene = sceneFor('ingredients', {
    modeA: MODE.powder, modeB: MODE.powder,
    baseA: ingredients[0].powder, baseB: ingredients[1].powder,
    light: [1, 0.9, 0.74], scrim: mobile ? 0 : 0.85, grain: 0.03, animate: !reduced,
    texA: jarUrl(0), texB: jarUrl(1), texMix: 0,
    jar: mobile ? [0.5, 0.43, 0.33] : [0.7, 0.16, 0.66],
  });

  // Warm the texture cache before the section arrives.
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && stage.renderer()) { ingredients.forEach((_, i) => stage.renderer()!.texture(jarUrl(i))); io.disconnect(); }
  }, { rootMargin: '150% 0px' });
  io.observe(section);

  let active = -1;
  let lastBar = -1;
  ticker.add(() => {
    if (!inView(t, 200)) return;
    const p = pinProgress(t);
    const st = stagger(p, ingredients.length, reduced ? 0.02 : 0.42);
    if (scene) {
      const s = scene.state;
      s.baseA = ingredients[st.from].powder;
      s.baseB = ingredients[st.to].powder;
      s.mix = st.mix;
      s.texA = jarUrl(st.from);
      s.texB = jarUrl(st.to);
      s.texMix = st.mix;
      s.drift = p * 0.8;
    }
    if (st.active !== active) {
      active = st.active;
      items.forEach((el, i) => {
        el.classList.toggle('is-active', i === active);
        el.classList.toggle('is-past', i < active);
        el.setAttribute('aria-current', i === active ? 'step' : 'false');
      });
      fbImgs.forEach((el, i) => el.classList.toggle('is-active', i === active));
      count.textContent = String(active + 1).padStart(2, '0');
    }
    const b = Math.round(p * 1000) / 1000;
    if (b !== lastBar) { bar.style.transform = `scaleX(${b})`; lastBar = b; }
  }, 0);
}
