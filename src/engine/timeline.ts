/**
 * The single requestAnimationFrame loop. Every animated system subscribes here,
 * in priority order (scroll → sections → renderer), so a frame is read-then-write.
 */
export type TickFn = (t: number, dt: number) => void;

interface Sub { fn: TickFn; order: number }

const subs: Sub[] = [];
let raf = 0;
let last = 0;
let running = false;

function frame(now: number) {
  const t = now / 1000;
  const dt = Math.min(0.1, last ? t - last : 1 / 60);
  last = t;
  for (let i = 0; i < subs.length; i++) subs[i].fn(t, dt);
  raf = requestAnimationFrame(frame);
}

export const ticker = {
  add(fn: TickFn, order = 0) {
    subs.push({ fn, order });
    subs.sort((a, b) => a.order - b.order);
    return () => { const i = subs.findIndex((s) => s.fn === fn); if (i >= 0) subs.splice(i, 1); };
  },
  start() {
    if (running) return;
    running = true; last = 0;
    raf = requestAnimationFrame(frame);
  },
  stop() { running = false; cancelAnimationFrame(raf); },
};

// Pause everything while the tab is hidden.
document.addEventListener('visibilitychange', () => (document.hidden ? ticker.stop() : ticker.start()));

/* ── Easing & interpolation ─────────────────────────────────────────── */
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Frame-rate independent exponential smoothing. */
export const damp = (a: number, b: number, lambda: number, dt: number) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const ease = {
  outExpo: (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inOutSine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
};

/**
 * Maps a 0..1 progress through N "stages" into (index, transition).
 * Each stage holds still, then the last `blend` fraction cross-fades into the next.
 */
export function stagger(progress: number, steps: number, blend = 0.38) {
  const t = clamp(progress) * (steps - 1);
  const i = Math.min(steps - 2, Math.floor(t));
  const f = t - i;
  const mix = ease.inOutSine(range(f, 1 - blend, 1));
  return { from: i, to: i + 1, mix, active: mix > 0.5 ? i + 1 : i, raw: t };
}
