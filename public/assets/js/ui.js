// Shared pieces: header, footer, menu, cards, drawer, toast, favorites, search.
import { t, pick, getLang, setLang, formatPrice, percentText, applyStatic } from './i18n.js';
import { FALLBACK_SETTINGS, SITE_URL } from './config.js';
import { isPreview, loadCatalog, searchProducts, filled, esc, imgAttrs, drawing, prices, available, favs, toggleFav, visitorId } from './data.js';
import { inOffer, offerEnded, offerWaits, offerOn, isReduced } from './pricing.js';

export const LOGO = '/assets/img/logo.webp';
export const QMAN = '/assets/img/qman.webp';

const TILES = ['coral', 'mustard', 'teal', 'sky', 'pink', 'sage', 'lilac', 'brick'];
/** Inline style giving a component its soft category color. */
export const tileStyle = c => `--tile:var(--t-${TILES.includes(c) ? c : 'lilac'})`;

/* ---------- Icons (24×24, stroked) ---------- */
const PATHS = {
  arrow: 'M5 12h14M13 6l6 6-6 6',
  menu: 'M4 7h16M4 12h16M4 17h16',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16.200 16.200L21 21',
  bag: 'M5 8h14l1 12H4zM8.500 8V7a3.500 3.500 0 017 0v1',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  heart: 'M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0112 7a4.500 4.500 0 019 1.500c0 3-2 6.500-9 11.500z',
  chat: 'M4 5h16v11H11l-5 4v-4H4zM8.500 10.500h.01M12 10.500h.01M15.500 10.500h.01',
  sliders: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  layers: 'M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  chart: 'M4 20V10M10 20V4M16 20v-8M21 20H3',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900L7 7M17 17l2.100 2.100M4.900 19.100L7 17M17 7l2.100-2.100',
  crop: 'M7 2v15h15M2 7h15v15',
  bell: 'M6 10a6 6 0 0112 0v5l2 2H4l2-2zM10 20h4',
  tag: 'M4 4h8l8.500 8.500-8 8L4 12zM8 8h.01',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 100 7 3.500 3.500 0 000-7z',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
};
export const icon = (name, cls = '') =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;

/* ---------- Small helpers ---------- */

/** Keeps sizes like 30×40 in the right order inside Arabic text. */
export const sizeText = s => esc(s).replace(/\d+(?:\s*[×xX*]\s*\d+)+(?: \+\d+)?/g, '<bdi dir="ltr">$&</bdi>');
/** "2026-12-24T14:05…" or "2026-12-24 14:05" → 24/12 · 14:05 */
export const when = at => `<bdi dir="ltr">${at.slice(8, 10)}/${at.slice(5, 7)} · ${at.slice(11, 16)}</bdi>`;
/** Escaped text whose phone numbers can be tapped. */
export const phoneText = s => esc(s).replace(/0\d{10}/g, '<a href="tel:$&"><bdi dir="ltr">$&</bdi></a>');

/** WhatsApp link, or '' when no number is set (sample data opens WhatsApp without a number). */
export function waUrl(text, settings = catalog?.settings || FALLBACK_SETTINGS) {
  const number = String(settings?.whatsapp_number || '').replace(/\D/g, '');
  if (!number && !isPreview) return '';
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
/** Our number the way people dial it: 07XXXXXXXXX. */
export const shopPhone = (s = catalog?.settings || FALLBACK_SETTINGS) => s.return_phone || String(s.whatsapp_number || '').replace(/^964/, '0');

/** Copies text. On an old phone that can't, shows it so it can be copied by hand. */
export async function copyText(text, done = t('copied')) {
  try { await navigator.clipboard.writeText(text); toast(done); } catch { prompt(t('copied'), text); }
}
// Customer messages to staff are always Arabic.
export const HELP_MESSAGE = 'هلا، محتار شنو أختار. ممكن تساعدوني؟';

/** Pill button. Pass href for a link; otherwise it is a <button>. attrs is raw HTML. */
export const pill = (label, { href = '', kind = 'primary', cls = '', attrs = '' } = {}) => (href
  ? `<a class="pill pill-${kind} ${cls}" href="${esc(href)}" ${attrs}>${esc(label)}</a>`
  : `<button type="button" class="pill pill-${kind} ${cls}" ${attrs}>${esc(label)}</button>`);
const NEW_TAB = 'target="_blank" rel="noopener"';
export const outLink = (label, href) => (/^https:\/\//.test(href || '') ? `<a class="text-link" href="${esc(href)}" ${NEW_TAB}>${esc(label)}</a>` : '');

/** The owner's own title, or ''. It comes and goes with the days of the offer. */
export const offerTitle = s => (s.promo_on === true && !offerWaits(s) && !offerEnded(s) ? pick(s, 'promo_title') : '');
/** What the offer is called: the owner's title, or "خصم 20%" when everything has the same discount. */
export const offerName = s => offerTitle(s) || (s.offer_type === 'percent' && offerOn(s) ? t('offer_flat', { off: percentText(s.offer_value) }) : '');

export const MAX_QTY = 99;
/** − 1 + control. Buttons carry data-qty="1|-1" and data-i. */
export const stepper = (qty, i = 0) => `<span class="stepper" role="group" aria-label="${t('quantity')}">
  <button type="button" data-qty="1" data-i="${i}" aria-label="${t('increase')}"${qty >= MAX_QTY ? ' disabled' : ''}>${icon('plus')}</button><output>${qty}</output>
  <button type="button" data-qty="-1" data-i="${i}" aria-label="${t('decrease')}"${qty <= 1 ? ' disabled' : ''}>${icon('minus')}</button></span>`;

/* ---------- Photos and cards ---------- */
const CARD_SIZES = '(min-width:1024px) 270px, (min-width:700px) 31vw, 46vw';

/** A photo hanging on a soft wall, never cut. Without a photo: the category's drawing. */
export const frame = (photo, slug, { sizes = CARD_SIZES, widths = [400, 600, 800], alt = '', first = false } = {}) =>
  `<span class="frame">${photo ? `<img ${imgAttrs(photo, widths, sizes)} alt="${esc(alt)}" ${first ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : drawing(slug)}</span>`;

// A photo with almost the same shape as its frame (within 10%) fills it.
document.addEventListener('load', e => {
  const box = e.target.parentElement;
  if (!box?.classList.contains('frame')) return;
  const shape = e.target.naturalWidth / e.target.naturalHeight / (box.clientWidth / box.clientHeight);
  box.classList.toggle('is-full', shape > .9 && shape < 1.1);
}, true);

export function priceHtml(p) {
  const all = prices(p), low = Math.min(...all), varies = Math.max(...all) !== low;
  const old = !varies && p.old_price_iqd > low ? `<s><span class="sr-only">${t('price_before')} </span>${formatPrice(p.old_price_iqd)}</s>` : '';
  return `<p class="price">${old}<strong>${varies ? `<small>${t('from')}</small>` : ''}${formatPrice(low)}</strong></p>`;
}

export const productUrl = p => `/p/${encodeURIComponent(p.code)}`;
export const categoryUrl = c => `/c/${encodeURIComponent(c.slug)}`;
/** The whole address of a customer's order page, for messages. The code is only there for the photo in WhatsApp's link preview. A private test link gives its own address. */
export const orderUrl = (token, code) => `${location.hostname.endsWith(new URL(SITE_URL).hostname) ? SITE_URL : location.origin}/o/${token}${code ? `-${encodeURIComponent(code)}` : ''}`;

export const heart = p => `<button type="button" class="heart" data-fav="${esc(p.code)}" aria-pressed="${favs().includes(p.code)}" aria-label="${esc(t('fav_add', { name: pick(p, 'name') }))}">${icon('heart')}</button>`;

export function offerTag(p) {
  const s = catalog?.settings || {}, title = offerName(s);
  return title && inOffer(p, s) ? `<span class="offer-tag">${esc(title)}</span>` : '';
}

export function productCard(p, category, why = '', first = false) {
  const name = pick(p, 'name');
  // Two sizes or more: "30×40 +1" keeps the line short on phones.
  const more = (p.options?.length || 0) - 1;
  const size = p.options?.length ? p.options[0].label + (more > 0 ? ` +${more}` : '') : p.size;
  const badge = ['new', 'best', 'offer'].includes(p.badge) ? `<span class="badge">${t(`badge_${p.badge}`)}</span>` : '';
  const soldOut = p.in_stock === false;
  const add = soldOut ? ''
    : p.options?.length > 1
      ? `<a class="add" href="${productUrl(p)}" aria-label="${esc(t('choose_size_named', { name }))}">${icon('plus')}</a>`
      : `<button type="button" class="add" data-add="${esc(p.code)}" aria-label="${esc(t('add_named', { name }))}">${icon('plus')}</button>`;
  return `<article class="card${soldOut ? ' is-sold' : ''}" style="${tileStyle(category?.color)}">
    ${soldOut ? `<span class="badge badge-sold">${t('sold_out')}</span>` : badge}${heart(p)}${frame(p.photos?.[0], p.category, { first })}
    <div class="card-body">
      <p class="card-meta"><bdi>${esc(p.code)}</bdi>${size ? ` · ${sizeText(size)}` : ''}</p>
      <h3 class="card-name"><a href="${productUrl(p)}">${esc(name)}</a></h3>${offerTag(p)}${why ? `<p class="why">${esc(why)}</p>` : ''}
      <div class="card-row">${priceHtml(p)}${add}</div>
    </div>
  </article>`;
}

export const skeletonCards = n => `<div class="grid">${Array.from({ length: n }, () =>
  '<div class="card skeleton" aria-hidden="true"><div class="frame"></div><div class="card-body"><i></i><i></i><i></i></div></div>').join('')}</div>`;

export const categoryTile = c => `<a class="cat" style="${tileStyle(c.color)}" href="${categoryUrl(c)}"><span class="cat-tile">${c.photo
  ? `<img ${imgAttrs(c.photo, [200, 400], '(min-width:700px) 180px, 31vw')} alt="" loading="lazy" decoding="async">` : drawing(c.slug)}</span>${esc(pick(c, 'name'))}</a>`;

/** A customer's own photo. Shown only with their permission. */
export function reviewCard(r) {
  const product = catalog?.all.find(p => p.code === r.code), text = getLang() === 'en' && r.text_en ? r.text_en : r.text_ar;
  const picture = r.photo ? `<img ${imgAttrs(r.photo, [400, 800], '62vw')} alt="" loading="lazy" decoding="async">` : '';
  return `<figure class="home-photo">${product && picture ? `<a href="${productUrl(product)}" aria-label="${esc(pick(product, 'name'))}">${picture}</a>` : picture}
    <figcaption>${text ? esc(text) : ''}<small>${[r.name, r.gov].filter(Boolean).map(esc).join('، ')}</small></figcaption></figure>`;
}

/** The three steps of a category, numbered. */
export const stepList = steps => `<ol class="steps3">${steps.map((s, i) => `<li data-n="${i + 1}"><span>${esc(s)}</span></li>`).join('')}</ol>`;
/** The way of an order, from top to bottom. rows: [{title, at, who, text, state: 'done' | 'now' | 'next'}] */
export const track = rows => `<ol class="track">${rows.map(r => `<li class="is-${r.state}"${r.state === 'now' ? ' aria-current="step"' : ''}><i>${r.state === 'done' ? icon('check') : ''}</i><div><b>${esc(r.title)}</b>
  <small class="num">${[r.at && when(r.at), r.who && esc(r.who)].filter(Boolean).join(' · ')}</small>${r.text ? `<p>${esc(r.text)}</p>` : ''}</div></li>`).join('')}</ol>`;
export const questions = list => list.map(([q, a]) => `<details class="more-fields"><summary>${esc(q)}</summary><p class="note">${phoneText(a)}</p></details>`).join('');

/* ---------- Toast ---------- */
let toastTimer;
export function toast(message, iconName = 'check') {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `${icon(iconName)}<span>${esc(message)}</span>`;
  // An open drawer covers the page, so the toast must live inside it.
  ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 2600);
}

/* ---------- Drawer ---------- */

/** Opens a side drawer and returns its <dialog>. Replace .drawer-body / .drawer-foot to update it. */
export function openDrawer({ title, body = '', foot = '', cls = '' }) {
  const d = document.createElement('dialog');
  d.className = `drawer ${cls}`;
  d.setAttribute('aria-label', title);
  d.innerHTML = `<div class="drawer-head"><h2>${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="${t('close')}">${icon('close')}</button></div>
    <div class="drawer-body">${body}</div><div class="drawer-foot">${foot}</div>`;
  document.body.append(d);
  document.documentElement.classList.add('is-locked');
  d.showModal();
  d.addEventListener('cancel', e => { e.preventDefault(); closeDrawer(d); });
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) closeDrawer(d); });
  return d;
}

export function closeDrawer(d) {
  if (!d || d.classList.contains('is-closing')) return;
  d.classList.add('is-closing');
  setTimeout(() => {
    d.close(); // also returns focus to the button that opened it
    d.remove();
    if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('is-locked');
  }, 220);
}

/* ---------- Header, footer, menu ---------- */
let catalog = null;
let cartCount = 0;

const PAGES = [['/gifts', 'gifts_title'], ['/about', 'about_us'], ['/delivery', 'p_delivery'], ['/faq', 'faq_title'], ['/privacy', 'privacy_link']];
/** A product to show under "price drops". */
export const isDrop = p => available(p) && isReduced(p);
/** Is there anything on /offers? Its link shows only then. */
export const hasOffers = ({ settings: s, products }) => offerOn(s) || products.some(isDrop);
const pageLinks = pages => pages.map(([href, key]) => `<li><a href="${href}">${t(key)}</a></li>`).join(''), offersLink = () => (catalog && hasOffers(catalog) ? `<li><a href="/offers"><i class="dot"></i>${t('offers_title')}</a></li>` : '');
const socials = s => ['instagram', 'facebook', 'tiktok'].filter(k => /^https?:\/\//.test(s[`${k}_url`] || ''))
  .map(k => `<li><a href="${esc(s[`${k}_url`])}" ${NEW_TAB}>${t(k)}</a></li>`).join('');
const categoryLinks = () => (catalog ? filled(catalog) : [])
  .map(c => `<li><a href="${categoryUrl(c)}"><i style="${tileStyle(c.color)}"></i>${esc(pick(c, 'name'))}</a></li>`).join('');

function contactBlock() {
  const s = catalog?.settings || {}, wa = waUrl(HELP_MESSAGE), phone = shopPhone(s), social = socials(s), address = pick(s, 'address'), hours = pick(s, 'hours');
  return `${wa || social || phone ? `<div><h2>${t('contact_us')}</h2><ul>${wa ? `<li><a href="${esc(wa)}" ${NEW_TAB}>${t('whatsapp')}</a></li>` : ''}${phone ? `<li><a href="tel:${esc(phone)}">${t('call_us')}&nbsp;<bdi dir="ltr">${esc(phone)}</bdi></a></li>` : ''}${social}</ul></div>` : ''}
    ${address || hours || s.licence_no ? `<div>${address ? `<h2>${t('address')}</h2><p>${esc(address)}</p>` : ''}${hours ? `<h2>${t('hours')}</h2><p>${esc(hours)}</p>` : ''}${s.licence_no ? `<h2>${t('licence')}</h2><p>${esc(s.licence_no)}</p>` : ''}</div>` : ''}`;
}

function renderHeader() {
  document.getElementById('site-header').innerHTML = `<a class="skip" href="#main">${t('skip')}</a><div class="wrap header-in">
    <a class="logo" href="/" aria-label="QStore — ${t('home')}"><img src="${LOGO}" alt="" width="171" height="216"></a>
    <div class="header-actions">
      <button type="button" class="lang-btn" data-ui="lang" aria-label="${t('switch_lang')}">${t('other_lang')}</button>
      <button type="button" class="icon-btn" data-ui="menu" aria-label="${t('open_menu')}">${icon('menu')}</button>
      <button type="button" class="icon-btn" data-ui="search" aria-label="${t('search')}">${icon('search')}</button>
      <button type="button" class="cart-btn" data-ui="cart">${icon('bag')}<span>${t('cart')}</span><b class="cart-count"></b></button>
    </div></div>`;
  setCartCount(cartCount);
}

export function setCartCount(n) {
  cartCount = n;
  const btn = document.querySelector('.cart-btn');
  if (!btn) return;
  btn.setAttribute('aria-label', t('open_cart', { n }));
  const bubble = btn.querySelector('.cart-count');
  bubble.textContent = n;
  bubble.hidden = !n;
}

/** Changes a text that is already in the HTML (one span per language), only when the Sheet says something else. */
export function syncText(el, settings, field) {
  ['ar', 'en'].forEach(lang => {
    const span = el?.querySelector(`.${lang}`), text = settings[`${field}_${lang}`] || (lang === 'en' ? settings[`${field}_ar`] : '');
    if (span && text && span.textContent !== text) span.textContent = text;
  });
}
function renderAnnounce() {
  const bar = document.querySelector('.announce'), s = catalog.settings;
  if (!bar) return;
  const field = offerTitle(s) ? 'promo_title' : 'announce';
  syncText(bar, s, field);
  bar.hidden = !s[`${field}_ar`];
}

function renderFooter() {
  const el = document.getElementById('site-footer');
  if (!el) return;
  el.innerHTML = `<svg class="wave" aria-hidden="true"><defs><pattern id="wave" width="56" height="22" patternUnits="userSpaceOnUse"><path d="M0 22V13Q14 1 28 13T56 13V22Z" fill="currentColor"/></pattern></defs><rect width="100%" height="22" fill="url(#wave)"/></svg>
  <div class="footer-in"><div class="wrap footer-grid">
    <div><a class="footer-logo" href="/" aria-label="QStore — ${t('home')}"><img src="${LOGO}" alt="" width="171" height="216" loading="lazy"></a><p class="slogan">${t('story_title')}</p></div>
    <div><h2>${t('categories')}</h2><ul class="footer-two">${categoryLinks()}</ul></div>
    <div><h2 class="latin">QStore</h2><ul>${offersLink()}${pageLinks(PAGES)}</ul></div>
    <div class="footer-contact">${contactBlock()}</div></div>
    <p class="wrap copyright"><bdi dir="ltr">© 2026 QStore</bdi></p></div>`;
}

function renderExtras() {
  document.querySelector('.help-pill')?.remove();
  const wa = waUrl(HELP_MESSAGE);
  if (wa) document.body.insertAdjacentHTML('beforeend', `<a class="help-pill" href="${esc(wa)}" ${NEW_TAB}>${icon('chat')}<span>${t('ask_us')}</span></a>`);
  document.querySelector('.ribbon')?.remove();
  if (isPreview) document.body.insertAdjacentHTML('beforeend', `<div class="ribbon">${t('sample_ribbon')}</div>`);
}

function openMenu() {
  const d = openDrawer({
    title: t('menu'), cls: 'menu-drawer',
    body: `<ul class="menu-list">${offersLink()}<li><button type="button" data-open-favs>${icon('heart')}${t('favs')}</button></li><li><button type="button" data-menu-lang>${t('other_lang')}</button></li>${categoryLinks()}${pageLinks(PAGES)}</ul><div class="menu-contact">${contactBlock()}</div>`,
  });
  d.addEventListener('click', e => {
    if (e.target.closest('[data-menu-lang]')) { closeDrawer(d); setLang(getLang() === 'ar' ? 'en' : 'ar'); }
    if (e.target.closest('[data-open-favs]')) { closeDrawer(d); openFavs(); }
  });
}

/** Call once per page. The cart button fires "qs:cart" on document. */
export function mountShell() {
  renderHeader();
  applyStatic();
  document.getElementById('site-header').addEventListener('click', e => {
    const action = e.target.closest('[data-ui]')?.dataset.ui;
    if (action === 'lang') {
      setLang(getLang() === 'ar' ? 'en' : 'ar');
      document.querySelector('.lang-btn').focus({ preventScroll: true });
    } else if (action === 'menu') openMenu();
    else if (action === 'search') openSearch();
    else if (action) document.dispatchEvent(new CustomEvent(`qs:${action}`));
  });
  document.addEventListener('qs:lang', () => { renderHeader(); if (catalog) { renderFooter(); renderExtras(); } });
}

/** Call when the catalog has loaded: fills the menu, footer and help button. */
export function setCatalog(data) {
  catalog = data;
  renderAnnounce();
  renderFooter();
  renderExtras();
  document.dispatchEvent(new CustomEvent('qs:catalog', { detail: data }));
}

export const categoryOf = p => catalog.categories.find(c => c.slug === p.category);
/** first = how many photos are on the first screen: they load before anything else. */
export const productGrid = (list, why = () => '', first = 0) => `<div class="grid">${list.map((p, i) => productCard(p, categoryOf(p), why(p), i < first)).join('')}</div>`;

/** Friendly message with buttons. Qman only where he is allowed: empty cart, lost page, order sent. */
export const emptyState = (text, buttons = '', qman = false) =>
  `<div class="empty">${qman ? `<img src="${QMAN}" alt="Qman" width="280" height="280">` : ''}<p>${esc(text)}</p>${buttons ? `<div class="row">${buttons}</div>` : ''}</div>`;
export const whatsappPill = (kind = 'secondary', label = t('ask_whatsapp'), message = HELP_MESSAGE) => {
  const href = waUrl(message);
  return href ? pill(label, { href, kind, attrs: NEW_TAB }) : '';
};

/** Runs a page: header, loading cards, catalog, error state, language changes. root = the part that waits for the catalog. */
export async function startPage(render, { isEnough, root = document.getElementById('main'), skeleton = `<div class="wrap section">${skeletonCards(8)}</div>` } = {}) {
  mountShell();
  document.addEventListener('qs:lang', () => { if (catalog) render(root, catalog); });
  root.innerHTML = `<div aria-label="${t('loading')}" role="status">${skeleton}</div>`;
  // New data arrived in the background. Don't redraw under someone who is typing.
  const update = fresh => {
    const apply = () => { setCatalog(fresh); render(root, fresh); };
    if (root.contains(document.activeElement) && document.activeElement.matches('input, select')) root.addEventListener('focusout', apply, { once: true });
    else apply();
  };
  let data;
  try {
    data = await loadCatalog({ isEnough, onUpdate: update });
  } catch (err) {
    console.error(err);
    root.innerHTML = `<div class="wrap section">${emptyState(t('load_error'), pill(t('retry'), { attrs: 'data-retry' }) + whatsappPill())}</div>`;
    root.querySelector('[data-retry]').addEventListener('click', () => location.reload());
    return;
  }
  setCatalog(data);
  render(root, data);
  initReveal(root);
}

// The quiz is loaded only when someone opens it.
document.addEventListener('click', async e => {
  if (!e.target.closest('[data-quiz]')) return;
  const quiz = import('./quiz.js');
  if (!catalog) await new Promise(ready => document.addEventListener('qs:catalog', ready, { once: true }));
  (await quiz).openQuiz(catalog);
});

// Coming back with the browser's Back button can restore a page with its drawer still open.
addEventListener('pageshow', e => { if (e.persisted) document.querySelectorAll('dialog[open]').forEach(closeDrawer); });

/* ---------- Favorites: kept on this phone, no account ---------- */

const markHearts = () => { const now = favs(); document.querySelectorAll('[data-fav]').forEach(b => b.setAttribute('aria-pressed', now.includes(b.dataset.fav))); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fav]');
  if (!b) return;
  toast(toggleFav(b.dataset.fav) ? t('fav_saved') : t('fav_removed'), 'heart');
  markHearts();
});
addEventListener('pageshow', markHearts);

function openFavs() {
  if (!catalog) return;
  const list = favs().map(code => catalog.products.find(p => p.code === code)).filter(Boolean);
  const text = `هاي الأشياء اللي عجبتني من QStore:\n${list.map(p => `• ${p.name_ar}\n${location.origin}${productUrl(p)}`).join('\n')}`;
  openDrawer({
    title: t('favs'), cls: 'quiz-result',
    body: list.length ? productGrid(list) : emptyState(t('favs_empty')),
    foot: list.length ? `<p class="note">${t('favs_hint')}</p>${pill(t('favs_send'), { href: `https://wa.me/?text=${encodeURIComponent(text)}`, attrs: NEW_TAB })}` : '',
  });
}

/* ---------- Search ---------- */
const SEARCH_PAGE = 48;
let missTimer;
const missed = new Set();
/** What people look for and we don't have. Sent once per word, after they stop typing. */
function reportMiss(text) {
  const term = text.trim().replace(/\s+/g, ' ');
  if (term.length < 3 || term.length > 40 || missed.has(term)) return;
  missTimer = setTimeout(() => { missed.add(term); try { navigator.sendBeacon('/api/miss', JSON.stringify({ term, visitor: visitorId() })); } catch { /* only a statistic */ } }, 1500);
}

function openSearch() {
  if (!catalog) return;
  const d = openDrawer({
    title: t('search_title'), cls: 'search-drawer',
    body: `<div class="wrap"><label class="field"><span class="sr-only">${t('search')}</span><input type="search" enterkeyhint="search" autocomplete="off" placeholder="${t('search_ph')}"></label>
      <p class="note" role="status"></p><div class="search-results"></div></div>`,
  });
  const input = d.querySelector('input'), status = d.querySelector('.note'), results = d.querySelector('.search-results');
  let limit, find = null;
  const show = () => {
    const query = input.value.trim();
    clearTimeout(missTimer);
    if (query && !find) return; // its file is on the way
    const { hits: found, also = [], meant = [], dropped = [] } = query ? find(query) : { hits: [] };
    if (query && !found.length) reportMiss(query);
    status.textContent = found.length ? [t('search_count', { n: found.length }), ...meant.map(([, w]) => t('search_meant', { w })), ...also.map(w => t('search_also', { w })), ...dropped.map(w => t('search_dropped', { w }))].join(' · ') : '';
    results.innerHTML = found.length ? productGrid(found.slice(0, limit))
      + (found.length > limit ? `<p class="more">${pill(t('show_more'), { kind: 'secondary', attrs: 'data-more' })}</p>` : '')
      : query ? emptyState(t('search_none'), whatsappPill()) : '';
  };
  input.addEventListener('input', () => { limit = SEARCH_PAGE; show(); });
  results.addEventListener('click', e => { if (e.target.closest('[data-more]')) { limit += SEARCH_PAGE; show(); } });
  input.focus(); // same tap, so the iPhone keyboard opens
  import('./search.js').then(s => { find = q => s.search(s.indexOf(catalog), q); }, () => { find = q => ({ hits: searchProducts(catalog.products, q) }); }).then(show);
}

/** Sections with class "reveal" fade up once when scrolled to. */
export function initReveal(root = document) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.remove('is-waiting');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -6% 0px' });
  root.querySelectorAll('.reveal').forEach(el => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('is-waiting'); io.observe(el); } });
}
