import { asset } from '../engine/asset';
import { processSteps } from '../content/content';
import { ticker, stagger } from '../engine/timeline';
import { track, pinProgress, inView } from '../engine/scroll';
import { sceneFor, MODE, palette, rgb, RGB } from '../engine/stage';

/**
 * "From concept to product": a pinned split layout. The visual side moves through the
 * materials of manufacturing — plaster & light, glass, powder, steel, finished goods —
 * while the text side advances step by step with a progress rail.
 */
const look: Record<string, { mode: number; base: RGB }> = {
  light: { mode: MODE.light, base: palette.parchment },
  glass: { mode: MODE.glass, base: rgb('#DCD3C2') },
  powder: { mode: MODE.powder, base: rgb('#C9B48F') },
  steel: { mode: MODE.steel, base: palette.steel },
  dispatch: { mode: MODE.light, base: palette.botanical },
};

export function initProcess(reduced: boolean) {
  const section = document.querySelector<HTMLElement>('.process');
  const list = document.querySelector<HTMLOListElement>('[data-process-list]');
  if (!section || !list) return;

  list.innerHTML = processSteps.map((s, i) => `
    <li class="pstep${i === 0 ? ' is-active' : ''}" aria-current="${i === 0 ? 'step' : 'false'}">
      <span class="pstep__n num">${String(i + 1).padStart(2, '0')}</span>
      <div><h3 class="pstep__t serif">${s.title}</h3><p class="pstep__d">${s.text}</p></div>
    </li>`).join('');
  const items = [...list.querySelectorAll<HTMLElement>('.pstep')];
  const bar = section.querySelector<HTMLElement>('[data-process-bar]')!;
  const num = section.querySelector<HTMLElement>('[data-process-num]')!;
  const mat = section.querySelector<HTMLElement>('[data-process-material]')!;
  const visual = section.querySelector<HTMLElement>('.process__visual')!;
  const t = track(section);

  const dispatchJar = asset('/images/products/giloy-720.webp');
  const scene = sceneFor('process', {
    modeA: look.light.mode, modeB: look.glass.mode, baseA: look.light.base, baseB: look.glass.base,
    light: [1, 0.9, 0.74], grain: 0.03, animate: !reduced, floor: 0.2, texA: dispatchJar, texB: dispatchJar,
  });

  let active = -1, lastBar = -1;
  mat.textContent = processSteps[0].material;
  ticker.add(() => {
    if (!inView(t, 200)) return;
    const p = pinProgress(t);
    const st = stagger(p, processSteps.length, reduced ? 0.02 : 0.45);
    const A = look[processSteps[st.from].mode], B = look[processSteps[st.to].mode];
    if (scene) {
      const s = scene.state;
      s.modeA = A.mode; s.modeB = B.mode; s.baseA = A.base; s.baseB = B.base; s.mix = st.mix;
      s.drift = p * 0.6;
      // Finished goods: the jar rises into the final scene.
      const k = st.to === processSteps.length - 1 ? st.mix : 0;
      s.jar = k > 0.02 ? [0.5, 0.2 - (1 - k) * 0.1, 0.56] : null;
      s.texMix = 0;
    }
    if (st.active !== active) {
      active = st.active;
      items.forEach((el, i) => {
        el.classList.toggle('is-active', i === active);
        el.classList.toggle('is-past', i < active);
        el.setAttribute('aria-current', i === active ? 'step' : 'false');
      });
      num.textContent = String(active + 1).padStart(2, '0');
      mat.textContent = processSteps[active].material;
      visual.dataset.tone = active === processSteps.length - 1 || processSteps[active].mode === 'steel' ? 'dark' : 'light';
    }
    const b = Math.round(p * 1000) / 1000;
    if (b !== lastBar) { bar.style.transform = `scaleY(${b})`; lastBar = b; }
  }, 0);
}
