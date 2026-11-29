import { products } from '../content/content';
import { ticker, clamp, ease } from '../engine/timeline';
import { scroll, track, inView } from '../engine/scroll';

/**
 * Clinical-layer behaviours: animated counters, pointer tilt on cards, and the
 * "concept to COA" pathway (helix drawing + timeline progress).
 * Every one has a finished static state: with reduced motion or without JS the final
 * numbers, drawn helix and lit timeline are what the visitor sees.
 */
export function initPharma(reduced: boolean) {
  syncFormCounts();
  if (!reduced) initCounters();
  initPathway(reduced);
  if (!reduced) initTilt();
}

/** Dosage-form counts come from the catalogue, so they cannot drift from it. */
function syncFormCounts() {
  const n = {
    tablets: products.filter((p) => p.format?.includes('tablet')).length,
    capsules: products.filter((p) => p.format?.includes('capsule')).length,
    pending: products.filter((p) => !p.format).length,
  };
  document.querySelectorAll<HTMLElement>('[data-forms-count]').forEach((el) => {
    const v = n[el.dataset.formsCount as keyof typeof n] ?? 0;
    el.dataset.count = String(v);
    el.textContent = String(v).padStart(Number(el.dataset.pad || 0), '0');
  });
}

function initCounters() {
  const els = [...document.querySelectorAll<HTMLElement>('[data-count]')];
  if (!els.length || !('IntersectionObserver' in window)) return;
  const run = (el: HTMLElement) => {
    const to = Number(el.dataset.count), pad = Number(el.dataset.pad || 0);
    const dur = 1.6;
    let t0 = -1;
    const off = ticker.add((t) => {
      if (t0 < 0) t0 = t;
      const k = clamp((t - t0) / dur);
      el.textContent = String(Math.round(to * ease.outExpo(k))).padStart(pad, '0');
      if (k >= 1) off();
    }, 12);
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { run(e.target as HTMLElement); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -10% 0px' });
  // Only elements still below the fold start from zero; anything already visible is left alone.
  // Assistive tech gets the final value, not the intermediate digits.
  els.forEach((el) => {
    const final = el.textContent || '';
    const sr = document.createElement('span');
    sr.className = 'sr-only'; sr.textContent = final;
    el.setAttribute('aria-hidden', 'true');
    el.after(sr);
    if (el.getBoundingClientRect().top > innerHeight) el.textContent = String(0).padStart(Number(el.dataset.pad || 0), '0');
    io.observe(el);
  });
}

/** Subtle 3D tilt that follows the pointer; fine pointers only. */
function initTilt() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const max = 5; // degrees
  let rect: DOMRect | null = null;
  let target: HTMLElement | null = null;

  const set = (el: HTMLElement, x: number, y: number) => {
    el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`);
  };
  const reset = (el: HTMLElement) => {
    el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
    // Product cards sit next to GL scenes: once they settle flat, drop the transform entirely.
    if (el.parentElement?.matches('.card')) {
      window.setTimeout(() => {
        if (el.style.getPropertyValue('--rx') === '0deg' && el.style.getPropertyValue('--ry') === '0deg') el.classList.remove('is-tilting');
      }, 320);
    }
  };

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const host = (e.target as HTMLElement).closest<HTMLElement>('[data-tilt], .card');
    if (host !== target) {
      if (target) reset(target.matches('.card') ? target.querySelector<HTMLElement>('article')! : target);
      target = host; rect = null;
    }
    if (!host) return;
    const el = host.matches('.card') ? host.querySelector<HTMLElement>('article')! : host;
    rect ??= el.getBoundingClientRect();
    el.classList.add('is-tilting');
    set(el, ((e.clientX - rect.left) / rect.width - 0.5) * 2, ((e.clientY - rect.top) / rect.height - 0.5) * 2);
  }, { passive: true });
  // geometry moves while scrolling or while a reveal transition runs; re-read on the next pointer event
  window.addEventListener('scroll', () => { rect = null; }, { passive: true });
  document.addEventListener('transitionend', (e) => {
    if ((e.target as HTMLElement).classList?.contains('is-tilting')) return;
    rect = null;
  }, true);
  const clear = () => {
    if (target) reset(target.matches('.card') ? target.querySelector<HTMLElement>('article')! : target);
    target = null; rect = null;
  };
  document.documentElement.addEventListener('pointerleave', clear);
  window.addEventListener('blur', clear);
}

/** Helix + timeline for the "concept to COA" section. */
function initPathway(reduced: boolean) {
  const section = document.querySelector<HTMLElement>('.path');
  const helix = section?.querySelector<SVGSVGElement>('[data-helix]');
  const list = section?.querySelector<HTMLElement>('[data-path-steps]');
  if (!section || !list) return;
  const nodes = [...list.querySelectorAll<HTMLElement>('.pnode')];

  // Build the helix: two phase-shifted sine strands joined by rungs.
  const rungs: SVGLineElement[] = [], dots: SVGCircleElement[] = [];
  if (helix) {
    const W = 160, H = 420, A = 52, cx = W / 2, period = 210, ns = 'http://www.w3.org/2000/svg';
    const x = (y: number, ph: number) => cx + A * Math.sin((y / period) * Math.PI * 2 + ph);
    const strand = (ph: number, cls: string) => {
      let d = '';
      for (let y = 0; y <= H; y += 6) d += `${y ? 'L' : 'M'}${x(y, ph).toFixed(1)} ${y} `;
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', d); p.setAttribute('class', `strand ${cls}`); p.setAttribute('pathLength', '1');
      return p;
    };
    const g = document.createDocumentFragment();
    for (let y = 10; y < H; y += 14) {
      const l = document.createElementNS(ns, 'line');
      l.setAttribute('x1', x(y, 0).toFixed(1)); l.setAttribute('x2', x(y, Math.PI).toFixed(1));
      l.setAttribute('y1', String(y)); l.setAttribute('y2', String(y)); l.setAttribute('class', 'rung');
      rungs.push(l); g.appendChild(l);
      if (Math.abs(Math.sin((y / period) * Math.PI * 2)) < 0.12) {
        const c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', x(y, 0).toFixed(1)); c.setAttribute('cy', String(y)); c.setAttribute('r', '4.5'); c.setAttribute('class', 'node');
        dots.push(c); g.appendChild(c);
      }
    }
    g.appendChild(strand(0, 'strand--a')); g.appendChild(strand(Math.PI, 'strand--b'));
    helix.appendChild(g);
    if (reduced) helix.classList.add('is-static');
  }
  if (reduced) { // finished state
    rungs.forEach((r) => r.classList.add('on')); dots.forEach((d) => d.classList.add('on'));
    nodes.forEach((n) => n.classList.add('is-lit'));
    return;
  }

  const strands = helix ? [...helix.querySelectorAll<SVGPathElement>('.strand')] : [];
  const tSec = track(section), tList = track(list);
  const tNodes = nodes.map((el) => ({ t: track(el), lit: false }));
  let last = -1;
  ticker.add(() => {
    if (!inView(tSec, 100)) return;
    const line = scroll.y + scroll.vh * 0.55;
    const p = Math.round(clamp((line - tList.top) / tList.height) * 500) / 500;
    if (p !== last) {
      last = p;
      section.style.setProperty('--p', String(p));
      strands.forEach((s) => (s.style.strokeDashoffset = String(1 - p)));
      rungs.forEach((r, i) => r.classList.toggle('on', i / rungs.length <= p));
      dots.forEach((d, i) => d.classList.toggle('on', (i + 0.5) / dots.length <= p));
    }
    for (const n of tNodes) {
      const lit = line > n.t.top + 24;
      if (lit !== n.lit) { n.lit = lit; n.t.el.classList.toggle('is-lit', lit); }
    }
  }, 0);
}
