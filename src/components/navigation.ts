import { ticker } from '../engine/timeline';
import { scroll, track, onResize, Tracked } from '../engine/scroll';

/**
 * Sticky minimal navigation:
 *  - transparent over the hero, gains a tinted background once scrolled
 *  - adopts the light/dark theme of the section underneath it
 *  - hides while scrolling down, returns on scroll up
 *  - accessible full-screen menu on small screens
 */
export function initNavigation() {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  if (!nav) return;
  const sections: { t: Tracked; theme: string }[] = [];
  document.querySelectorAll<HTMLElement>('[data-nav-theme]').forEach((el) => {
    sections.push({ t: track(el), theme: el.dataset.navTheme || 'light' });
  });

  // reading progress bar, active-section link and the floating enquiry pill
  const bar = nav.querySelector<HTMLElement>('[data-nav-progress]');
  const pill = document.querySelector<HTMLAnchorElement>('[data-enquire]');
  const contact = document.getElementById('contact');
  const tContact = contact ? track(contact) : null;
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('.nav__links a')].map((a) => {
    const el = document.querySelector<HTMLElement>(a.getAttribute('href') || '#');
    return { a, t: el ? track(el) : null };
  });
  let docRead = 0, docH = document.documentElement.scrollHeight, lastP = -1, pillOn = false, current: HTMLAnchorElement | null = null;
  onResize(() => { docH = document.documentElement.scrollHeight; });

  let theme = '', scrolled = false, hidden = false, travel = 0;
  const menu = document.getElementById('menu')!;
  const toggle = nav.querySelector<HTMLButtonElement>('.nav__toggle')!;
  let menuOpen = false;

  ticker.add(() => {
    const probe = scroll.y + 36;
    let next = 'dark';
    for (const s of sections) if (probe >= s.t.top && probe < s.t.top + s.t.height) next = s.theme;
    if (menuOpen) next = 'dark';
    if (next !== theme) { theme = next; nav.dataset.theme = next; }

    const sc = scroll.y > 24;
    if (sc !== scrolled) { scrolled = sc; nav.classList.toggle('is-scrolled', sc); }

    // layout can still settle after load (fonts, images, filters): re-read near the bottom only
    if (scroll.y + scroll.vh > docH - 200 && performance.now() - docRead > 500) { docRead = performance.now(); docH = document.documentElement.scrollHeight; }
    if (bar) {
      const p = Math.round(Math.min(1, scroll.y / Math.max(1, docH - scroll.vh)) * 1000) / 1000;
      if (p !== lastP) { lastP = p; bar.style.transform = `scaleX(${p})`; }
    }
    let now: HTMLAnchorElement | null = null;
    for (const l of links) if (l.t && probe >= l.t.top && probe < l.t.top + l.t.height) now = l.a;
    if (now !== current) {
      current?.removeAttribute('aria-current');
      now?.setAttribute('aria-current', 'true');
      current = now;
    }
    if (pill && tContact) {
      const on = !menuOpen && scroll.y > scroll.vh * 0.9 && scroll.y + scroll.vh < tContact.top + 120;
      if (on !== pillOn) { pillOn = on; pill.classList.toggle('is-on', on); pill.tabIndex = on ? 0 : -1; }
    }

    // hide after travelling 80px down, reveal after 40px up
    if (scroll.direction > 0) travel = Math.max(0, travel) + Math.abs(scroll.velocity) / 60;
    else if (scroll.direction < 0) travel = Math.min(0, travel) - Math.abs(scroll.velocity) / 60;
    const h = !menuOpen && scroll.y > scroll.vh * 0.8 && travel > 80;
    const show = travel < -40 || scroll.y < scroll.vh * 0.8;
    if (h && !hidden) { hidden = true; nav.classList.add('is-hidden'); }
    else if (show && hidden) { hidden = false; nav.classList.remove('is-hidden'); }
  }, 20);

  // keep the nav visible while anything inside it has keyboard focus
  nav.addEventListener('focusin', () => { hidden = false; travel = -100; nav.classList.remove('is-hidden'); });

  const setMenu = (open: boolean) => {
    menuOpen = open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.sr-only')!.textContent = open ? 'Close menu' : 'Open menu';
    document.documentElement.classList.toggle('menu-open', open);
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add('is-open'));
      menu.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
    } else {
      menu.classList.remove('is-open');
      window.setTimeout(() => { if (!menuOpen) menu.hidden = true; }, 500);
    }
  };
  toggle.addEventListener('click', () => setMenu(!menuOpen));
  menu.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (!menuOpen) return;
    if (e.key === 'Escape') { setMenu(false); toggle.focus(); }
    if (e.key === 'Tab') {
      // focus trap: toggle + menu links
      const items = [toggle, ...menu.querySelectorAll<HTMLElement>('a')];
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
    }
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (m) => { if (m.matches && menuOpen) setMenu(false); });
}
