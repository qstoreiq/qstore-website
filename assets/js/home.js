import './cart.js';
import { t, pick } from './i18n.js';
import { newestFirst, esc } from './data.js';
import { startPage, pill, icon, wave, categoryCard, categoryOf, productGrid, productUrl, priceHtml, coverImg, tileStyle, whatsappPill, QMAN } from './ui.js';

let slideTimer;

function floatCard(p) {
  return `<a class="float-card swap" style="${tileStyle(categoryOf(p)?.color)}" href="${productUrl(p)}"><span class="line-photo">${coverImg(p, categoryOf(p), '64px')}</span>
    <span><small>${t('badge_new')}</small><b>${esc(pick(p, 'name'))}</b>${priceHtml(p).replace(/^<p/, '<span').replace(/p>$/, 'span>')}</span></a>`;
}

function hero(s, slides) {
  return `<div class="wrap hero">
    <div><h1 class="display"><span>${esc(pick(s, 'hero_line1'))}</span><span>${esc(pick(s, 'hero_line2'))}</span></h1>
      <p class="hero-sub">${esc(pick(s, 'hero_sub'))}</p>
      <div class="hero-actions">${pill(t('shop_categories'), { href: '#categories' })}${whatsappPill('secondary', t('help_choose'))}</div></div>
    <div class="showcase"><div class="canvas"><div class="canvas-frame"><i class="cloud cloud-1"></i><i class="cloud cloud-2"></i><i class="cloud cloud-3"></i><img class="canvas-qman" src="${QMAN}" alt="Qman" width="640" height="640"></div>
      <div class="slide">${slides.length ? floatCard(slides[0]) : ''}</div></div>
      ${slides.length > 1 ? `<div class="dots">${slides.map((_, i) => `<button type="button" data-slide="${i}" aria-label="${t('show_slide', { n: i + 1 })}"></button>`).join('')}</div>` : ''}</div>
  </div>`;
}

/** Rotates the floating product card every 5 s; pauses while hovered or focused. */
function startSlides(main, slides) {
  clearInterval(slideTimer);
  if (slides.length < 2) return;
  const box = main.querySelector('.showcase'), holder = box.querySelector('.slide'), dots = [...box.querySelectorAll('[data-slide]')];
  let now = 0;
  const mark = () => dots.forEach((d, i) => (i === now ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
  const go = i => { now = i % slides.length; holder.innerHTML = floatCard(slides[now]); mark(); };
  mark();
  box.addEventListener('click', e => { const d = e.target.closest('[data-slide]'); if (d) go(Number(d.dataset.slide)); });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  slideTimer = setInterval(() => {
    if (!document.hidden && !box.matches(':hover') && !box.querySelector(':focus-visible')) go(now + 1);
  }, 5000);
}

const section = (title, body, link = '', id = '') => `<section class="section reveal"${id ? ` id="${id}"` : ''}><div class="wrap">
  <div class="section-head"><h2 class="title">${title}</h2>${link}</div>${body}</div></section>`;

function promo(s) {
  const title = pick(s, 'promo_title'), text = pick(s, 'promo_text');
  if (s.promo_on !== true || !(title || text)) return '';
  return `<div class="wrap reveal"><div class="promo">${title ? `<h2 class="title">${esc(title)}</h2>` : ''}${text ? `<p>${esc(text)}</p>` : ''}${pill(t('shop_categories'), { href: '#categories' })}</div></div>`;
}

function trust(s) {
  const items = [1, 2, 3].map(n => [pick(s, `trust_${n}_title`), pick(s, `trust_${n}_text`)]).filter(([a, b]) => a || b);
  return items.length ? section(t('why_us'), `<ul class="trust">${items.map(([a, b]) => `<li><h3>${esc(a)}</h3><p>${esc(b)}</p></li>`).join('')}</ul>`) : '';
}

function render(main, { settings, categories, products }) {
  const newest = newestFirst(products);
  const slides = newest.filter(p => p.badge === 'new' && p.in_stock !== false).slice(0, 4);
  const featured = products.filter(p => p.featured).slice(0, 8);
  const seeAll = `<a class="text-link" href="category.html">${t('see_all')}${icon('arrow', 'flip')}</a>`;
  main.innerHTML = hero(settings, slides) + promo(settings)
    + (newest.length ? section(t('new_arrivals'), productGrid(newest.slice(0, 8)), seeAll) : '')
    + wave() + section(t('what_today'), `<div class="arch-row">${categories.map(categoryCard).join('')}</div>`, '', 'categories')
    + (featured.length ? section(t('best_sellers'), productGrid(featured)) : '')
    + trust(settings);
  startSlides(main, slides);
}

await startPage(render);
// "index.html#categories" from another page: the section only exists now.
if (location.hash === '#categories') document.getElementById('categories')?.scrollIntoView({ behavior: 'instant' });
