/**
 * Native-scroll model. Reads window.scrollY once per frame; element geometry is
 * measured only on resize (ResizeObserver), never in the frame loop.
 */
import { ticker, clamp } from './timeline';

export interface Tracked {
  el: HTMLElement;
  top: number;     // document-space
  height: number;
  left: number;
  width: number;
}

const tracked = new Set<Tracked>();
const resizeSubs = new Set<() => void>();

export const scroll = {
  y: 0,
  vh: window.innerHeight,
  vw: window.innerWidth,
  velocity: 0,
  direction: 0 as -1 | 0 | 1,
  dirty: true,
};

function docOffset(el: HTMLElement) {
  // Sticky elements report their stuck position; measure from layout instead.
  let top = 0, left = 0, n: HTMLElement | null = el;
  while (n) { top += n.offsetTop; left += n.offsetLeft; n = n.offsetParent as HTMLElement | null; }
  return { top, left };
}

function measure(t: Tracked) {
  const { top, left } = docOffset(t.el);
  t.top = top; t.left = left; t.height = t.el.offsetHeight; t.width = t.el.offsetWidth;
}

export function track(el: HTMLElement): Tracked {
  const t: Tracked = { el, top: 0, height: 0, left: 0, width: 0 };
  measure(t);
  tracked.add(t);
  return t;
}

export function untrack(t: Tracked) { tracked.delete(t); }

export function onResize(fn: () => void) { resizeSubs.add(fn); return () => resizeSubs.delete(fn); }

export function remeasure() {
  scroll.vh = window.innerHeight;
  scroll.vw = window.innerWidth;
  tracked.forEach(measure);
  resizeSubs.forEach((f) => f());
  scroll.dirty = true;
}

/** 0 when the element's top meets the viewport bottom, 1 when its bottom meets the viewport top. */
export function passProgress(t: Tracked) {
  return clamp((scroll.y + scroll.vh - t.top) / (t.height + scroll.vh));
}

/** For tall sections with a sticky child: 0 at the start of pinning, 1 at the end. */
export function pinProgress(t: Tracked) {
  return clamp((scroll.y - t.top) / Math.max(1, t.height - scroll.vh));
}

/** Viewport-space rect of a tracked element, accounting for a sticky container. */
export function inView(t: Tracked, margin = 0) {
  return t.top < scroll.y + scroll.vh + margin && t.top + t.height > scroll.y - margin;
}

let ro: ResizeObserver | null = null;
let pending = 0;

export function initScroll() {
  scroll.y = window.scrollY;
  window.addEventListener('scroll', () => { scroll.dirty = true; }, { passive: true });
  const schedule = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(remeasure); };
  window.addEventListener('resize', schedule);
  ro = new ResizeObserver(schedule);
  ro.observe(document.body);
  document.fonts?.ready.then(schedule);
  window.addEventListener('load', schedule);

  ticker.add((_t, dt) => {
    const y = window.scrollY;
    const dy = y - scroll.y;
    scroll.velocity = dy / Math.max(dt, 1 / 240);
    if (dy !== 0) scroll.direction = dy > 0 ? 1 : -1;
    scroll.y = y;
  }, -100);
}
