/**
 * DOM-side motion: reveal-on-enter and scroll parallax.
 * All animation itself lives in CSS (transform/opacity/clip-path); JS only toggles state
 * or writes a single transform per element per frame.
 */
import { ticker } from './timeline';
import { scroll, track, Tracked } from './scroll';

/** Adds `.is-in` once an element enters the viewport. */
export function initReveals(reduced: boolean) {
  const els = document.querySelectorAll<HTMLElement>('[data-reveal]:not([data-reveal="mask"])');
  const masks = [...document.querySelectorAll<HTMLElement>('[data-reveal="mask"]')];
  if (reduced || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
    masks.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
  els.forEach((el) => io.observe(el));

  // Mask wipes start fully clipped (clip-path), which IntersectionObserver reports as
  // zero-area. Trigger them from cached layout offsets instead.
  const pending = masks.map((el) => track(el));
  const off = ticker.add(() => {
    const line = scroll.y + scroll.vh * 0.9;
    for (let i = pending.length - 1; i >= 0; i--) {
      if (pending[i].top < line) { pending[i].el.classList.add('is-in'); pending.splice(i, 1); }
    }
    if (!pending.length) off();
  }, 5);
}

/** Observe dynamically created elements (e.g. product cards). */
export function revealLater(el: HTMLElement, reduced: boolean) {
  if (reduced) { el.classList.add('is-in'); return; }
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect(); }
  }, { rootMargin: '0px 0px -6% 0px' });
  io.observe(el);
}

/**
 * [data-parallax="0.1"]: translates the element by speed × (distance of its centre from the
 * viewport centre). Positive = moves slower than the page (sinks), negative = rises.
 */
export function initParallax(reduced: boolean) {
  if (reduced) return;
  const items: { t: Tracked; speed: number; last: number }[] = [];
  document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
    items.push({ t: track(el), speed: parseFloat(el.dataset.parallax || '0'), last: NaN });
  });
  ticker.add(() => {
    const mid = scroll.y + scroll.vh / 2;
    for (const it of items) {
      const { t } = it;
      if (t.top > scroll.y + scroll.vh * 1.5 || t.top + t.height < scroll.y - scroll.vh * 0.5) continue;
      const v = Math.round((mid - (t.top + t.height / 2)) * it.speed * 10) / 10;
      if (v !== it.last) { t.el.style.transform = `translate3d(0, ${v}px, 0)`; it.last = v; }
    }
  }, 10);
}
