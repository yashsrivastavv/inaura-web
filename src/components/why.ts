import { ticker, clamp } from '../engine/timeline';
import { scroll, track, Tracked } from '../engine/scroll';

/** Large editorial statements that come into full ink as they cross the reading line. */
export function initWhy(reduced: boolean) {
  const items = [...document.querySelectorAll<HTMLElement>('[data-why] > li')];
  if (!items.length) return;
  if (reduced) { items.forEach((el) => el.style.setProperty('--on', '1')); return; }
  const tracked: { t: Tracked; last: number }[] = items.map((el) => ({ t: track(el), last: -1 }));
  ticker.add(() => {
    const line = scroll.y + scroll.vh * 0.62;
    for (const it of tracked) {
      const c = it.t.top + it.t.height / 2;
      const d = Math.abs(line - c) / (scroll.vh * 0.42);
      const on = Math.round(clamp(1 - d) * 100) / 100;
      if (on !== it.last) { it.t.el.style.setProperty('--on', String(on)); it.last = on; }
    }
  }, 10);
}
