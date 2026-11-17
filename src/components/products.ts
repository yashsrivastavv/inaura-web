import { asset } from '../engine/asset';
import { categories, products, CategoryId, Product } from '../content/content';
import { revealLater } from '../engine/transitions';
import { remeasure } from '../engine/scroll';
import { prefillInquiry } from './contact';

/** The formula collection: category filters + art-directed product grid. */
export function initProducts(reduced: boolean) {
  const grid = document.querySelector<HTMLUListElement>('[data-grid]');
  const filters = document.querySelector<HTMLElement>('[data-filters]');
  const status = document.querySelector<HTMLElement>('[data-filter-status]');
  if (!grid || !filters) return;

  const catLabel = (id: CategoryId) => categories.find((c) => c.id === id)!.short;

  /* filters */
  const all = [{ id: 'all', short: 'All formulas' }, ...categories];
  filters.innerHTML = all.map((c, i) => {
    const count = c.id === 'all' ? products.length : products.filter((p) => p.cats.includes(c.id as CategoryId)).length;
    return `<button type="button" class="filter" data-filter="${c.id}" aria-pressed="${i === 0}">${c.short}<sup>${String(count).padStart(2, '0')}</sup></button>`;
  }).join('');

  /* cards */
  grid.innerHTML = products.map((p, i) => card(p, i, catLabel)).join('');
  const cards = [...grid.querySelectorAll<HTMLElement>('.card')];
  cards.forEach((c) => revealLater(c, reduced));

  let current = 'all';
  let timer = 0;
  const apply = (id: string) => {
    if (id === current) return;
    current = id;
    filters.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === id)));
    const run = () => {
      let n = 0;
      cards.forEach((c) => {
        const show = id === 'all' || (c.dataset.cats || '').split(' ').includes(id);
        c.hidden = !show;
        if (show) c.style.setProperty('--k', String(n++));
      });
      grid.classList.remove('is-filtering');
      if (status) status.textContent = `${n} formula${n === 1 ? '' : 's'} shown`;
      remeasure();
    };
    window.clearTimeout(timer);
    if (reduced) run();
    else { grid.classList.add('is-filtering'); timer = window.setTimeout(run, 260); }
  };

  filters.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-filter]');
    if (b) apply(b.dataset.filter!);
  });

  // footer category links filter the grid
  const fc = document.querySelector('[data-footer-cats]');
  if (fc) {
    fc.innerHTML = categories.map((c) => `<li><a href="#formulas" data-cat-link="${c.id}">${c.short}</a></li>`).join('');
    fc.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-cat-link]');
      if (a) apply(a.dataset.catLink!);
    });
  }

  grid.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-product]');
    if (a) prefillInquiry('private-label', a.dataset.product!);
  });
}

function card(p: Product, i: number, catLabel: (id: CategoryId) => string) {
  const no = String(i + 1).padStart(2, '0');
  const media = p.image
    ? `<img src="${asset(`/images/products/${p.image}-360.webp`)}" srcset="${asset(`/images/products/${p.image}-360.webp`)} 360w, ${asset(`/images/products/${p.image}-720.webp`)} 720w" sizes="(max-width: 600px) 46vw, (max-width: 1100px) 30vw, 22vw" alt="InAura ${esc(p.name)} jar" width="360" height="800" loading="lazy" decoding="async" />`
    : `<div class="card__placeholder" role="img" aria-label="Product photography for ${esc(p.name)} in preparation"><span class="serif">${esc(shortName(p.name))}</span><small>Photography in preparation</small></div>`;
  return `<li class="card${p.image ? '' : ' card--empty'}" data-cats="${p.cats.join(' ')}" style="--tone:${p.tone};--k:${i}">
    <article>
      <div class="card__media">${media}</div>
      <div class="card__meta"><span class="num">No. ${no}</span><span>${catLabel(p.cats[0])}</span></div>
      <h3 class="card__name serif">${esc(p.name)}</h3>
      <p class="card__desc">${esc(p.descriptor)}${p.format ? ` <span aria-hidden="true">·</span> ${p.format}` : ''}</p>
      <a class="card__cta" href="#contact" data-product="${esc(p.name)}">Enquire<span class="sr-only"> about ${esc(p.name)}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12L12 4M6 4h6v6"/></svg></a>
    </article>
  </li>`;
}

/** "Glucosamine + MSM + Chondroitin + Collagen" → "Glucosamine", "Fish Oil" → "Fish Oil". */
const shortName = (name: string) => name.split(' + ')[0].replace(/ (Joint )?Capsule$/, '');
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
