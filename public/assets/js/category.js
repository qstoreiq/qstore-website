// /c/<slug> shows one category. /all lists every product; /all?who=kid or ?price=1 opens it already filtered.
import './cart.js';
import { t, pick, formatPrice } from './i18n.js';
import { newestFirst, recommended, searchProducts, withCategory, lowPrice, bandLimits, bandOf, esc } from './data.js';
import { list } from './pricing.js';
import { startPage, icon, pill, tileStyle, productGrid, stepList, outLink, emptyState, whatsappPill, openDrawer, categoryOf, sizeText } from './ui.js';
import { hasFigure, prepareFigure, figureFor, figureSlot, placeFigure, stepsOf } from './figure.js';

const slug = location.pathname.startsWith('/c/') ? decodeURIComponent(location.pathname.slice(3)) : '';
const link = new URLSearchParams(location.search);
const PAGE = 24, NONE = { tag: '', size: '', difficulty: '', price: '', who: '' };
let searcher = null; // search.js: it comes with the first letter someone types
const filter = { ...NONE, query: '', sort: 'best', price: link.get('price') || '', who: link.get('who') || '' }; // survives a language switch
let limit = PAGE;
prepareFigure(slug);

const SORTS = {
  best: recommended,
  new: newestFirst,
  low: x => [...x].sort((a, b) => lowPrice(a) - lowPrice(b)),
  high: x => [...x].sort((a, b) => lowPrice(b) - lowPrice(a)),
};
const sizesOf = p => [...(p.options || []).map(o => o.label), p.size].filter(Boolean);

/** How often each value appears, most common first. */
function tally(values) {
  const count = new Map();
  values.forEach(v => count.set(v, (count.get(v) || 0) + 1));
  return [...count].sort((a, b) => b[1] - a[1]).map(([v]) => v);
}

function render(main, { categories, products, settings }) {
  const category = categories.find(c => c.slug === slug);
  if (slug && !category) {
    main.innerHTML = `<div class="wrap section">${emptyState(t('category_missing'), pill(t('all_categories'), { href: '/#categories' }))}</div>`;
    return;
  }
  const all = products.filter(p => !category || p.category === slug).map(p => withCategory(p, categoryOf(p)));
  const title = category ? pick(category, 'name') : t('all_products'), blurb = category ? pick(category, 'blurb') : '';
  const limits = bandLimits(settings), craft = category ? figureFor(slug, all) : '', steps = category ? stepsOf(craft, pick(category, 'steps')) : [], figure = hasFigure(craft);
  const how = steps.length ? `${stepList(steps)}${outLink(t('watch_how'), category.video_url)}` : '';
  document.title = `${title} | QStore`;

  // One line per filter: which values the products really have, how to name them, and the test.
  const filters = {
    tag: { values: tally(all.flatMap(p => p.tags || [])).slice(0, 8), name: v => esc(v), test: (p, v) => p.tags?.includes(v) },
    size: { values: tally(all.flatMap(sizesOf)), name: v => sizeText(v), test: (p, v) => sizesOf(p).includes(v) },
    difficulty: { values: ['easy', 'medium', 'hard'].filter(v => all.some(p => p.difficulty === v)), name: v => t(v), test: (p, v) => p.difficulty === v },
    price: { values: ['1', '2', '3'].filter(v => all.some(p => bandOf(p, limits) === v - 1)), name: v => t(`band_${v}`, { a: formatPrice(limits[0]), b: formatPrice(limits[1]) }), test: (p, v) => bandOf(p, limits) === v - 1 },
    who: { values: ['me', 'gift', 'kid', 'together'].filter(v => all.some(p => list(p.who).includes(v))), name: v => t(`who_${v}`), test: (p, v) => list(p.who).includes(v) },
  };
  Object.keys(filters).forEach(k => { if (filter[k] && !filters[k].values.includes(filter[k])) filter[k] = ''; });
  // A filter that every product passes helps nobody.
  const useful = ['size', 'difficulty', 'price', 'who'].filter(k => filters[k].values.some(v => all.some(p => !filters[k].test(p, v))) || filter[k]);
  const chip = (k, v) => `<button type="button" class="chip" data-k="${k}" data-v="${esc(v)}" aria-pressed="${filter[k] === v}">${v ? filters[k].name(v) : t('all')}</button>`;
  const tags = filters.tag.values;

  const crumb = `<a class="crumb" href="/#categories">${icon('arrow', 'flip')}${t('all_categories')}</a>`, words = `<h1 class="title">${esc(title)}</h1>${blurb ? `<p>${esc(blurb)}</p>` : ''}`;
  main.innerHTML = `<div class="cat-head${figure ? ' has-figure' : ''}" style="${tileStyle(category?.color)}"><div class="wrap">
      ${figure ? `<div class="cat-top">${crumb}${all.length ? `<a class="crumb crumb-down" href="#products">${t('step_products')}${icon('down')}</a>` : ''}</div><div class="cat-words">${words}</div><h2 class="sr-only">${t('make_title')}</h2>${figureSlot(craft, how && `<div class="figure-how">${how}</div>`)}` : crumb + words}</div></div>
    ${all.length ? `<div class="filters" id="products"><div class="wrap">
      <div class="filters-row"><label class="field"><span class="sr-only">${t('search')}</span><input type="search" enterkeyhint="search" autocomplete="off" placeholder="${t('search_ph')}" value="${esc(filter.query)}"></label>
        <label class="field"><span class="sr-only">${t('sort')}</span><select>${Object.keys(SORTS).map(k => `<option value="${k}"${k === filter.sort ? ' selected' : ''}>${t(`sort_${k}`)}</option>`).join('')}</select></label>
        ${useful.length ? `<button type="button" class="chip" data-open-filters>${icon('sliders')}${t('filter')}</button>` : ''}</div>
      ${tags.length ? `<div class="chips" data-tags>${['', ...tags].map(v => chip('tag', v)).join('')}</div>` : ''}</div></div>` : ''}
    <div class="wrap"><div class="wrap-chips picked"></div><p class="count" role="status"></p><h2 class="sr-only">${t('step_products')}</h2><div class="results"></div></div>
    ${how && !figure ? `<section class="section"><div class="wrap"><div class="section-head"><h2 class="title">${t('make_title')}</h2></div>${how}</div></section>` : '<div class="section"></div>'}`;
  placeFigure(main, { see: all.length ? '#products' : '' });

  const find = q => main.querySelector(q), picked = find('.picked'), results = find('.results');
  const matching = q => (!q.trim() ? all : searcher ? searcher.search(searcher.indexOf({ products: all, categories }), q).hits : searchProducts(all, q));
  const found = () => matching(filter.query).filter(p => Object.keys(filters).every(k => !filter[k] || filters[k].test(p, filter[k])));
  const show = () => {
    const hits = filter.query.trim() && filter.sort === 'best' ? found() : SORTS[filter.sort](found()), on = useful.filter(k => filter[k]);
    main.querySelectorAll('[data-tags] .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === filter.tag));
    picked.hidden = !on.length;
    picked.innerHTML = on.map(k => { const name = filters[k].name(filter[k]); return `<button type="button" class="chip" data-drop="${k}" aria-label="${t('filter_remove', { name: name.replace(/<[^>]+>/g, '') })}">${name}${icon('close')}</button>`; }).join('');
    find('.count').textContent = hits.length ? t('available_now', { n: hits.filter(p => p.in_stock !== false).length }) : '';
    results.innerHTML = hits.length ? productGrid(hits.slice(0, limit), undefined, 2) + (hits.length > limit ? `<p class="more">${pill(t('show_more'), { kind: 'secondary', attrs: 'data-more' })}</p>` : '')
      : !all.length ? emptyState(t('category_empty'), whatsappPill('primary'))
        : emptyState(t(on.length || filter.tag ? 'filter_none' : 'search_none'), pill(t('clear'), { attrs: 'data-clear' }) + whatsappPill());
  };
  const change = (k, v) => { filter[k] = v; limit = PAGE; show(); };
  show();

  function openFilters() {
    const body = () => useful.map(k => `<div class="field"><span>${t({ who: 'filter_who', price: 'filter_price', size: 'fact_size', difficulty: 'fact_difficulty' }[k])}</span><div class="wrap-chips">${filters[k].values.map(v => chip(k, v)).join('')}</div></div>`).join('')
      + `<button type="button" class="link-btn" data-none>${t('filter_clear')}</button>`;
    const foot = () => pill(t('filter_show', { n: found().length }), { attrs: 'data-close' });
    const d = openDrawer({ title: t('filter'), body: body(), foot: foot() });
    d.addEventListener('click', e => {
      const c = e.target.closest('[data-k]');
      if (c) change(c.dataset.k, filter[c.dataset.k] === c.dataset.v ? '' : c.dataset.v);
      else if (e.target.closest('[data-none]')) { Object.assign(filter, NONE); change('tag', ''); } else return;
      d.querySelector('.drawer-body').innerHTML = body();
      d.querySelector('.drawer-foot').innerHTML = foot();
      if (c) d.querySelector(`[data-k="${c.dataset.k}"][data-v="${CSS.escape(c.dataset.v)}"]`)?.focus();
    });
  }

  // "on…", not listeners: a redraw replaces them instead of adding more.
  main.oninput = e => {
    if (!e.target.matches('.filters input')) return;
    if (!searcher) import('./search.js').then(s => { searcher = s; show(); }, () => { /* the simple search goes on */ });
    change('query', e.target.value);
  };
  main.onchange = e => { if (e.target.matches('.filters select')) change('sort', e.target.value); };
  main.onclick = e => {
    const hit = q => e.target.closest(q), tag = hit('[data-tags] .chip'), drop = hit('[data-drop]');
    if (tag) change('tag', tag.dataset.v);
    else if (drop) change(drop.dataset.drop, '');
    else if (hit('[data-open-filters]')) openFilters();
    else if (hit('[data-more]')) { const at = limit; limit += PAGE; show(); results.querySelectorAll('.card-name a')[at]?.focus({ preventScroll: true }); }
    else if (hit('[data-clear]')) { Object.assign(filter, NONE, { query: '' }); limit = PAGE; render(main, { categories, products, settings }); }
  };
}

startPage(render);
