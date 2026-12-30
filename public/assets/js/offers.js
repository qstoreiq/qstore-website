// /offers: the offer box, the products whose price went down, and everything that takes part in the offer.
import { t, pick } from './i18n.js';
import { newestFirst, filled, esc } from './data.js';
import { startPage, pill, productGrid, emptyState, offerTitle, offerName, hasOffers, isDrop } from './ui.js';
import { theCart } from './cart.js';
import { hasBox, offerBox, offerProducts, placeOffer } from './offer.js';

const PAGE = 12;
let slug = '', limit = PAGE; // they survive a language switch

function render(main, data) {
  const { settings: s, categories, products } = data, drops = newestFirst(products).filter(isDrop), all = offerProducts(data);
  document.title = `${t('offers_title')} | QStore`;
  if (!hasOffers(data)) {
    main.innerHTML = `<div class="wrap section"><h1 class="title">${t('offers_title')}</h1>${emptyState(t('offers_none'), pill(t('new_arrivals'), { href: '/all' }))}</div>`;
    return;
  }
  const part = filled({ categories, all }), box = hasBox(data), text = offerTitle(s) ? pick(s, 'promo_text') : t('offer_flat_sub');
  main.innerHTML = `<div class="wrap section offers-head"><h1 class="title">${t('offers_title')}</h1><p class="note">${t('offers_sub')}</p></div>
    ${box ? `<div class="wrap section">${offerBox(data, { cart: theCart, more: false })}</div>` : offerName(s) ? `<div class="wrap section"><div class="offer"><h2 class="title">${esc(offerName(s))}</h2>${text ? `<p>${esc(text)}</p>` : ''}</div></div>` : ''}
    ${drops.length ? `<section class="section"><div class="wrap"><div class="section-head"><h2 class="title">${t('offer_drops')}</h2></div>${productGrid(drops)}</div></section>` : ''}
    ${all.length ? `<section class="section" id="all"><div class="wrap"><div class="section-head"><h2 class="title">${t('offer_all')}</h2></div>
      ${part.length > 1 ? `<div class="wrap-chips">${[['', t('all')], ...part.map(c => [c.slug, pick(c, 'name')])].map(([x, name]) => `<button type="button" class="chip" data-part="${esc(x)}" aria-pressed="${x === slug}">${esc(name)}</button>`).join('')}</div>` : ''}<div class="results"></div></div></section>` : ''}`;
  const results = main.querySelector('.results');
  const show = () => {
    const some = all.filter(p => !slug || p.category === slug);
    results.innerHTML = productGrid(some.slice(0, limit)) + (some.length > limit ? `<p class="more">${pill(t('show_more'), { kind: 'secondary', attrs: 'data-more' })}</p>` : '');
  };
  if (results) show();
  placeOffer(main, data, theCart);
  main.onclick = e => { // not a listener: a redraw replaces it
    const chip = e.target.closest('[data-part]');
    if (chip) { slug = chip.dataset.part; limit = PAGE; main.querySelectorAll('[data-part]').forEach(c => c.setAttribute('aria-pressed', c === chip)); show(); }
    else if (e.target.closest('[data-more]')) { const at = limit; limit += PAGE; show(); results.querySelectorAll('.card-name a')[at]?.focus({ preventScroll: true }); }
  };
}

startPage(render);
