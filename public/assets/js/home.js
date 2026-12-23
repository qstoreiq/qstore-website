// Home page. The hero and the four short points are already in index.html, so they never wait for the catalog.
import './cart.js';
import { t, pick, getLang, formatPrice } from './i18n.js';
import { newestFirst, available, bandLimits, bandOf, img, esc } from './data.js';
import { list, byPlace } from './pricing.js';
import { faq } from './content.js';
import { startPage, icon, pill, categoryTile, productGrid, reviewCard, questions, outLink, offerTitle, syncText, QMAN } from './ui.js';

/* ---------- The picture the visitor finishes ---------- */
const art = document.querySelector('.art');
const left = n => art.querySelectorAll(`.pbn [data-n="${n}"]:not(.on)`);
art.querySelector('.pots').addEventListener('click', e => {
  const pot = e.target.closest('[data-pot]');
  if (!pot || pot.disabled) return;
  pot.disabled = true;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  left(pot.dataset.pot).forEach((cell, i) => setTimeout(() => cell.classList.add('on'), calm ? 0 : i * 90));
  if (!art.querySelector('[data-pot]:not(:disabled)')) art.classList.add('is-done');
});
const namePots = () => art.querySelectorAll('[data-pot]').forEach(b => b.setAttribute('aria-label', t('pot_n', { n: b.dataset.pot })));
namePots();

/* ---------- Sections ---------- */
const section = (title, body, { more = '', id = '' } = {}) => `<section class="section reveal"${id ? ` id="${id}"` : ''}><div class="wrap">
  <div class="section-head"><h2 class="title">${title}</h2>${more}</div>${body}</div></section>`;
const link = (text, href) => `<a class="text-link" href="${href}">${text}${icon('arrow', 'flip')}</a>`;

function trust(s) {
  const point = n => ({ title: pick(s, `trust_${n}_title`), text: pick(s, `trust_${n}_text`), href: n === 4 ? s.instagram_url : '' });
  const { base, others } = byPlace(s.delivery_fees), third = base && !others.length
    ? { title: t('trust_one_price', { fee: formatPrice(base) }), text: t('trust_one_price_text') } : point(3);
  const points = s.parcel_check && s.parcel_check !== 'all'
    ? [point(2), third, point(4), { title: t('trust_problem'), text: t('trust_problem_text') }] : [point(1), point(2), third, point(4)];
  return points.filter(p => p.title || p.text).map(p => {
    const inner = `<b>${esc(p.title)}</b><span>${esc(p.text)}</span>`;
    return /^https:/.test(p.href || '') ? `<a href="${esc(p.href)}" target="_blank" rel="noopener">${inner}</a>` : `<div>${inner}</div>`;
  }).join('');
}

const dateWords = day => new Intl.DateTimeFormat(getLang() === 'en' ? 'en-GB' : 'ar-IQ-u-nu-latn', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`));
function offer(s) {
  const title = offerTitle(s), text = pick(s, 'promo_text'), only = list(s.offer_categories);
  if (!title) return '';
  return `<div class="wrap section"><div class="offer"><h2 class="title">${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}
    ${s.offer_ends ? `<p>${t('offer_until', { date: dateWords(String(s.offer_ends).slice(0, 10)) })}</p>` : ''}${pill(t('offer_see'), { href: only.length === 1 ? `/c/${encodeURIComponent(only[0])}` : '/all' })}</div></div>`;
}

const bandName = (i, [a, b]) => t(`band_${i + 1}`, { a: formatPrice(a), b: formatPrice(b) });
function gifts(products, limits) {
  const count = [0, 0, 0];
  products.filter(available).forEach(p => { count[bandOf(p, limits)] += 1; });
  const bands = count.map((n, i) => (n >= 4 ? `<a class="band-link" href="/gifts#band-${i + 1}">${esc(bandName(i, limits))}${icon('arrow', 'flip')}</a>` : '')).join('');
  return bands && section(t('gifts_title'), `<div class="bands">${bands}</div>`);
}

function render(root, { settings: s, categories, products, reviews = [] }) {
  document.querySelectorAll('main [data-s]').forEach(el => syncText(el, s, el.dataset.s));
  document.querySelector('.trust').innerHTML = trust(s);
  namePots();
  if (s.hero_photo && !art.querySelector('.art-photo')) art.innerHTML = `<img class="art-photo" src="${esc(img(s.hero_photo, 1000))}" alt="">`;

  const featured = products.filter(p => p.featured && available(p)).slice(0, 8), best = featured.length >= 4 ? featured : [];
  const fresh = newestFirst(products).filter(p => available(p) && !best.includes(p)).slice(0, 8);
  const homes = reviews.filter(r => r.photo).slice(0, 12), story = pick(s, 'story');
  document.querySelector('[data-best]').href = best.length ? '#best' : '#categories';

  root.innerHTML = offer(s)
    + section(t('what_today'), `<div class="cats">${categories.map(categoryTile).join('')}</div>`, { id: 'categories' })
    + (best.length ? section(t('best_sellers'), productGrid(best), { more: link(t('see_all'), '/all'), id: 'best' }) : '')
    + `<section class="section reveal"><div class="wrap"><div class="quiz-card"><img src="${QMAN}" alt="Qman" width="280" height="280" loading="lazy"><div><h2 class="title">${t('quiz_title')}</h2><p>${t('quiz_sub')}</p>${pill(t('quiz_start'), { attrs: 'data-quiz' })}</div></div></div></section>`
    + section(t('how_title'), `<ol class="how">${[1, 2, 3].map(n => `<li data-n="${n}"><b>${t(`how_${n}`)}</b><span>${t(`how_${n}_text`)}</span></li>`).join('')}</ol>${s.how_video_url ? `<p class="after">${outLink(t('watch_how'), s.how_video_url)}</p>` : ''}`)
    + (homes.length >= 3 ? section(t('reviews_title'), `<div class="homes">${homes.map(reviewCard).join('')}</div><p class="note after">${t('reviews_note')}</p>`) : '')
    + gifts(products, bandLimits(s))
    + (fresh.length >= 4 ? section(t('new_arrivals'), productGrid(fresh), { more: link(t('see_all'), '/all') }) : '')
    + (story ? `<section class="section reveal"><div class="wrap"><div class="story"><h2 class="title">${t('story_title')}</h2><p>${esc(story)}</p>${link(t('about_us'), '/about')}</div></div></section>` : '')
    + section(t('faq_title'), questions(faq(s).slice(0, 5)), { more: link(t('see_all'), '/faq') });
}

await startPage(render, { root: document.getElementById('rest') });
// "/#categories" from another page: the section only exists now.
if (/^#(categories|best)$/.test(location.hash)) document.querySelector(location.hash)?.scrollIntoView({ behavior: 'instant' });
