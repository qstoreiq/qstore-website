// /gifts: products by price band, then by person, and how the gift option works.
import './cart.js';
import { t, formatPrice } from './i18n.js';
import { withCategory, available, recommended, bandLimits, bandOf, esc } from './data.js';
import { list } from './pricing.js';
import { startPage, icon, pill, productGrid, emptyState, whatsappPill, categoryOf } from './ui.js';

function render(main, { products, settings }) {
  const limits = bandLimits(settings), all = recommended(products.filter(available)).map(p => withCategory(p, categoryOf(p)));
  // A stand is an extra, not a present.
  const gifts = all.filter(p => p.category !== 'stands');
  const groups = [
    ...[1, 2, 3].map(n => ({ id: `band-${n}`, title: t(`band_${n}`, { a: formatPrice(limits[0]), b: formatPrice(limits[1]) }), items: gifts.filter(p => bandOf(p, limits) === n - 1), link: `/all?price=${n}` })),
    ...['me', 'kid', 'together'].map(who => ({ id: `for-${who}`, title: t(`gift_for_${who}`), items: gifts.filter(p => list(p.who).includes(who)), link: `/all?who=${who}` })),
  ].filter(g => g.items.length);
  const jump = ids => ids.map(g => `<a class="chip" href="#${g.id}">${esc(g.title)}</a>`).join('');
  const byPrice = groups.filter(g => g.id.startsWith('band')), byPerson = groups.filter(g => g.id.startsWith('for'));
  document.title = `${t('gifts_title')} | QStore`;
  main.innerHTML = `<div class="wrap section"><h1 class="title">${t('gifts_title')}</h1><p class="note">${t('gifts_sub')}</p>
      ${byPrice.length ? `<b>${t('gifts_by_price')}</b><div class="jump">${jump(byPrice)}</div>` : ''}${byPerson.length ? `<b>${t('gifts_by_person')}</b><div class="jump">${jump(byPerson)}</div>` : ''}
      ${settings.gift_on === false ? '' : `<div class="soft"><h2 class="title">${t('gift_how')}</h2><ul class="ticks">${[1, 2, 3].map(n => `<li>${t(`gift_how_${n}`)}</li>`).join('')}</ul></div>`}</div>
    ${groups.length ? groups.map(g => `<section class="section" id="${g.id}"><div class="wrap"><div class="section-head"><h2 class="title">${esc(g.title)}</h2>${g.items.length > 4 ? `<a class="text-link" href="${g.link}">${t('see_all')}${icon('arrow', 'flip')}</a>` : ''}</div>${productGrid(g.items.slice(0, 4))}</div></section>`).join('')
      : `<div class="wrap section">${emptyState(t('category_empty'), whatsappPill('primary'))}</div>`}
    <div class="wrap section"><div class="row">${pill(t('quiz_title'), { attrs: 'data-quiz' })}${whatsappPill()}</div></div>`;
}

await startPage(render);
// "/gifts#band-2": the section exists only now.
if (/^#[\w-]+$/.test(location.hash)) document.querySelector(location.hash)?.scrollIntoView({ behavior: 'instant' });
