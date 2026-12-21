// category.html?c=<slug> shows one category. Without ?c it lists all products ("See all").
import './cart.js';
import { t, pick } from './i18n.js';
import { newestFirst, searchProducts, esc } from './data.js';
import { startPage, icon, pill, waveEdge, tileStyle, productGrid, emptyState, whatsappPill } from './ui.js';

const slug = new URLSearchParams(location.search).get('c');
const filter = { tag: '', query: '', sort: 'new' }; // survives a language switch

const lowPrice = p => (p.options?.length ? Math.min(...p.options.map(o => o.price)) : p.price_iqd);
const SORTS = {
  new: newestFirst,
  low: list => [...list].sort((a, b) => lowPrice(a) - lowPrice(b)),
  high: list => [...list].sort((a, b) => lowPrice(b) - lowPrice(a)),
};

function topTags(products) {
  const count = new Map();
  products.flatMap(p => p.tags || []).forEach(tag => count.set(tag, (count.get(tag) || 0) + 1));
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([tag]) => tag);
}

function render(main, { categories, products }) {
  const index = categories.findIndex(c => c.slug === slug);
  const category = categories[index];
  const homeLink = pill(t('all_categories'), { href: 'index.html#categories' });
  if (slug && !category) {
    main.innerHTML = `<div class="wrap section">${emptyState(t('category_missing'), homeLink)}</div>`;
    return;
  }
  const all = category ? products.filter(p => p.category === slug) : products;
  const title = category ? pick(category, 'name') : t('all_products');
  const tags = topTags(all);
  document.title = `${title} | QStore`;

  main.innerHTML = `<div style="${tileStyle(category?.color)}"><div class="band"><div class="wrap band-in">
      <a class="back-pill" href="index.html#categories">${icon('arrow', 'flip')}${t('all_categories')}</a>
      ${category ? `<p>${t('section_of', { n: String(index + 1).padStart(2, '0'), total: categories.length })}</p>` : ''}
      <h1 class="display">${esc(title)}</h1>${category ? `<p>${esc(pick(category, 'blurb'))}</p>` : ''}</div></div>
      <div class="band-edge">${waveEdge()}</div></div>
    ${all.length ? `<div class="filters"><div class="wrap">
      <div class="filters-row"><label class="field"><span class="sr-only">${t('search')}</span><input type="search" enterkeyhint="search" autocomplete="off" placeholder="${t('search_ph')}" value="${esc(filter.query)}"></label>
        <label class="field"><span class="sr-only">${t('sort')}</span><select>${Object.keys(SORTS).map(k => `<option value="${k}"${k === filter.sort ? ' selected' : ''}>${t(`sort_${k}`)}</option>`).join('')}</select></label></div>
      ${tags.length ? `<div class="chips">${['', ...tags].map(tag => `<button type="button" class="chip" data-tag="${esc(tag)}" aria-pressed="${tag === filter.tag}">${tag ? esc(tag) : t('all')}</button>`).join('')}</div>` : ''}</div></div>` : ''}
    <div class="wrap"><p class="count" role="status"></p><div class="results"></div></div><div class="section"></div>`;

  const status = main.querySelector('.count'), results = main.querySelector('.results');
  const show = () => {
    const found = SORTS[filter.sort](searchProducts(all, filter.query).filter(p => !filter.tag || p.tags?.includes(filter.tag)));
    const available = found.filter(p => p.in_stock !== false).length;
    status.textContent = found.length ? t('available_now', { n: available }) : '';
    results.innerHTML = found.length ? productGrid(found)
      : !all.length ? emptyState(t('category_empty'), whatsappPill('primary'))
        : emptyState(t('search_none'), pill(t('clear'), { attrs: 'data-clear' }) + whatsappPill());
  };
  show();

  main.querySelector('.filters input')?.addEventListener('input', e => { filter.query = e.target.value; show(); });
  main.querySelector('.filters select')?.addEventListener('change', e => { filter.sort = e.target.value; show(); });
  main.querySelector('.chips')?.addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    filter.tag = chip.dataset.tag;
    main.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === chip));
    show();
  });
  results.addEventListener('click', e => {
    if (!e.target.closest('[data-clear]')) return;
    filter.tag = filter.query = '';
    render(main, { categories, products });
  });
}

startPage(render);
