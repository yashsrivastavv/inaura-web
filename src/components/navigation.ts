import { ticker } from '../engine/timeline';
import { scroll, track, Tracked } from '../engine/scroll';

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
