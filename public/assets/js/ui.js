// Shared pieces: header, footer, menu, cards, waves, drawer, toast.
import { t, pick, getLang, setLang, formatPrice, applyStatic } from './i18n.js';
import { FALLBACK_SETTINGS } from './config.js';
import { isPreview, loadCatalog, searchProducts, esc, imgAttrs, placeholder } from './data.js';

export const LOGO = '/assets/img/logo.png';
export const QMAN = '/assets/img/qman.png';

const TILES = ['coral', 'mustard', 'teal', 'sky', 'pink', 'sage', 'lilac', 'brick'];
const tileName = c => (TILES.includes(c) ? c : 'lilac');
/** Inline style giving a component its category color + readable text color. */
export const tileStyle = c => `--tile:var(--t-${tileName(c)});--on-tile:var(--on-${tileName(c)})`;

/* ---------- Icons (24×24, stroked) ---------- */
const PATHS = {
  arrow: 'M5 12h14M13 6l6 6-6 6',
  menu: 'M4 7h16M4 12h16M4 17h16',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16.200 16.200L21 21',
  bag: 'M5 8h14l1 12H4zM8.500 8V7a3.500 3.500 0 017 0v1',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  layers: 'M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5',
  gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900L7 7M17 17l2.100 2.100M4.900 19.100L7 17M17 7l2.100-2.100',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 100 7 3.500 3.500 0 000-7z',
  check: 'M5 12.500l4.500 4.500L19 7.500',
};
export const icon = (name, cls = '') =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;
const arrow = icon('arrow', 'flip');

/* ---------- Small helpers ---------- */

/** Keeps sizes like 30×40 in the right order inside Arabic text. */
export const sizeText = s => esc(s).replace(/\d+(?:\s*[×xX*]\s*\d+)+(?: \+\d+)?/g, '<bdi dir="ltr">$&</bdi>');

/** WhatsApp link, or '' when no number is set (preview opens WhatsApp without a number). */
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
export function pill(label, { href = '', kind = 'primary', attrs = '' } = {}) {
  const inner = `<span>${esc(label)}</span><span class="pill-chip">${arrow}</span>`;
  return href
    ? `<a class="pill pill-${kind}" href="${esc(href)}" ${attrs}>${inner}</a>`
    : `<button type="button" class="pill pill-${kind}" ${attrs}>${inner}</button>`;
}

/* ---------- Waves ---------- */
let waveId = 0;
const waveSvg = (cls, h, path) => {
  const id = `wave${++waveId}`;
  return `<svg class="${cls}" width="100%" height="${h}" aria-hidden="true"><defs><pattern id="${id}" width="56" height="${h + 8}" patternUnits="userSpaceOnUse">${path}</pattern></defs><rect width="100%" height="${h}" fill="url(#${id})"/></svg>`;
};
/** Thick wavy line between sections. */
export const wave = () => waveSvg('wave', 24,
  '<path d="M-28 12Q-14 24 0 12T28 12T56 12T84 12" fill="none" stroke="currentColor" stroke-width="8"/>');
/** Wavy edge that closes a colored band. Takes its color from CSS `color`. */
export const waveEdge = (cls = '') => waveSvg(`wave-edge ${cls}`, 24,
  '<path d="M0 0H56V10Q42 -2 28 10T0 10Z" transform="translate(0 2)" fill="currentColor"/><path d="M0 0H56V4H0Z" fill="currentColor"/>');

/* ---------- Cards ---------- */
const CARD_SIZES = '(min-width:1024px) 290px, (min-width:700px) 31vw, 46vw';

export function coverImg(product, category, sizes = CARD_SIZES) {
  const photo = product.photos?.[0];
  const attrs = photo
    ? imgAttrs(photo, [400, 600, 800], sizes)
    : `src="${placeholder({ slug: product.category, color: tileName(category?.color), label: pick(product, 'name') })}"`;
  return `<img ${attrs} alt="" width="400" height="500" loading="lazy" decoding="async">`;
}

export function priceHtml(product) {
  const prices = (product.options || []).map(o => o.price);
  const low = prices.length ? Math.min(...prices) : product.price_iqd;
  const varies = prices.length > 1 && Math.max(...prices) !== low;
  const old = !varies && product.old_price_iqd > low
    ? `<s><span class="sr-only">${t('price_before')} </span>${formatPrice(product.old_price_iqd)}</s>` : '';
  return `<p class="price">${old}<strong>${varies ? `<small>${t('from')}</small>` : ''}${formatPrice(low)}</strong></p>`;
}

export const productUrl = p => `/p/${encodeURIComponent(p.code)}`;
export const categoryUrl = c => `/c/${encodeURIComponent(c.slug)}`;

export function productCard(p, category) {
  const name = pick(p, 'name');
  // Two sizes or more: "30×40 +1" keeps the line short on phones.
  const more = (p.options?.length || 0) - 1;
  const size = p.options?.length ? p.options[0].label + (more > 0 ? ` +${more}` : '') : p.size;
  const badge = ['new', 'best', 'offer'].includes(p.badge) ? `<span class="badge">${t(`badge_${p.badge}`)}</span>` : '';
  const soldOut = p.in_stock === false;
  const add = soldOut ? ''
    : p.options?.length
      ? `<a class="add" href="${productUrl(p)}" aria-label="${esc(t('choose_size_named', { name }))}">${icon('plus')}</a>`
      : `<button type="button" class="add" data-add="${esc(p.code)}" aria-label="${esc(t('add_named', { name }))}">${icon('plus')}</button>`;
  return `<article class="card${soldOut ? ' is-sold' : ''}" style="${tileStyle(category?.color)}">
    <div class="card-photo">${coverImg(p, category)}${soldOut ? `<span class="badge badge-sold">${t('sold_out')}</span>` : badge}</div>
    <div class="card-body">
      <p class="card-meta"><bdi>${esc(p.code)}</bdi>${size ? ` · ${sizeText(size)}` : ''}</p>
      <h3 class="card-name"><a href="${productUrl(p)}">${esc(name)}</a></h3>
      <div class="card-row">${priceHtml(p)}${add}</div>
    </div>
  </article>`;
}

export const skeletonCards = n => Array.from({ length: n }, () =>
  '<div class="card skeleton" aria-hidden="true"><div class="card-photo"></div><div class="card-body"><i></i><i></i><i></i></div></div>').join('');

export function categoryCard(c, index) {
  const attrs = c.photo
    ? imgAttrs(c.photo, [400, 600, 800], '(min-width:1024px) 290px, 72vw')
    : `src="${placeholder({ slug: c.slug, color: tileName(c.color) })}"`;
  return `<a class="arch" style="${tileStyle(c.color)}" href="${categoryUrl(c)}">
    <span class="arch-photo"><img ${attrs} alt="" width="400" height="500" loading="lazy" decoding="async"></span>
    <span class="arch-num">${String(index + 1).padStart(2, '0')}</span>
    <span class="arch-title">${esc(pick(c, 'name'))}</span>
    <span class="arch-blurb">${esc(pick(c, 'blurb'))}</span>
  </a>`;
}

/* ---------- Toast ---------- */
let toastTimer;
export function toast(message, iconName = 'check') {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `${icon(iconName)}<span>${esc(message)}</span>`;
  // An open drawer covers the page, so the toast must live inside it.
  (document.querySelector('dialog[open]') || document.body).append(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 2600);
}

/* ---------- Drawer (cart + menu) ---------- */

/** Opens a side drawer and returns its <dialog>. Replace .drawer-body / .drawer-foot to update it. */
export function openDrawer({ title, body, foot = '', cls = '' }) {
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

const socials = s => ['instagram', 'facebook', 'tiktok'].filter(k => /^https?:\/\//.test(s[`${k}_url`] || ''))
  .map(k => `<li><a href="${esc(s[`${k}_url`])}" target="_blank" rel="noopener">${t(k)}</a></li>`).join('');

const categoryLinks = () => (catalog?.categories || [])
  .map(c => `<li><a href="${categoryUrl(c)}"><i style="${tileStyle(c.color)}"></i>${esc(pick(c, 'name'))}</a></li>`).join('');

function contactBlock() {
  const s = catalog?.settings || {};
  const wa = waUrl(HELP_MESSAGE);
  const social = socials(s), address = pick(s, 'address'), hours = pick(s, 'hours');
  return `${wa || social ? `<div><h3>${t('contact_us')}</h3><ul>${wa ? `<li><a href="${esc(wa)}" target="_blank" rel="noopener">${t('whatsapp')}</a></li>` : ''}${social}</ul></div>` : ''}
    ${address ? `<div><h3>${t('address')}</h3><p>${esc(address)}</p></div>` : ''}
    ${hours ? `<div><h3>${t('hours')}</h3><p>${esc(hours)}</p></div>` : ''}`;
}

function renderHeader() {
  document.getElementById('site-header').innerHTML = `<a class="skip" href="#main">${t('skip')}</a><div class="wrap header-in">
    <a class="logo" href="/" aria-label="QStore — ${t('home')}"><img src="${LOGO}" alt="" width="285" height="360"></a>
    <div class="header-actions">
      <button type="button" class="icon-btn" data-ui="menu" aria-label="${t('open_menu')}">${icon('menu')}</button>
      <button type="button" class="icon-btn" data-ui="search" aria-label="${t('search')}">${icon('search')}</button>
      <button type="button" class="lang-btn" data-ui="lang" aria-label="${t('switch_lang')}">${t('other_lang')}</button>
      <button type="button" class="cart-btn" data-ui="cart">${icon('bag')}<span class="cart-label">${t('cart')}</span><b class="cart-count"></b></button>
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

function renderFooter() {
  const el = document.getElementById('site-footer');
  if (!el) return;
  el.innerHTML = `${wave()}<div class="footer-in"><div class="wrap footer-grid">
    <a class="footer-logo" href="/" aria-label="QStore — ${t('home')}"><img src="${LOGO}" alt="" width="285" height="360" loading="lazy"></a>
    <div class="footer-cats"><h3>${t('a_categories')}</h3><ul>${categoryLinks()}</ul></div>
    ${contactBlock()}</div>
    <p class="wrap copyright"><bdi dir="ltr">© 2026 QStore</bdi></p></div>`;
}

function renderExtras() {
  document.querySelector('.help-pill')?.remove();
  const wa = waUrl(HELP_MESSAGE);
  if (wa) document.body.insertAdjacentHTML('beforeend',
    `<a class="help-pill" href="${esc(wa)}" target="_blank" rel="noopener"><img src="${QMAN}" alt="" width="36" height="36"><span>${t('ask_us')}</span></a>`);
  if (isPreview) {
    document.querySelector('.ribbon')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="ribbon">${t('sample_ribbon')}</div>`);
  }
}

const openMenu = () => openDrawer({
  title: t('menu'), cls: 'menu-drawer',
  body: `<ul class="menu-cats">${categoryLinks()}</ul><div class="menu-contact">${contactBlock()}</div>`,
});

/** Call once per page. Search and cart buttons fire "qs:search" / "qs:cart" on document. */
export function mountShell() {
  renderHeader();
  applyStatic();
  document.getElementById('site-header').addEventListener('click', e => {
    const action = e.target.closest('[data-ui]')?.dataset.ui;
    if (action === 'lang') {
      setLang(getLang() === 'ar' ? 'en' : 'ar');
      document.querySelector('.lang-btn').focus({ preventScroll: true });
    } else if (action === 'menu') openMenu();
    else if (action) document.dispatchEvent(new CustomEvent(`qs:${action}`));
  });
  document.addEventListener('qs:lang', () => { renderHeader(); if (catalog) { renderFooter(); renderExtras(); } });
}

/** Call when the catalog has loaded: fills the menu, footer and help button. */
export function setCatalog(data) {
  catalog = data;
  renderFooter();
  renderExtras();
  document.dispatchEvent(new CustomEvent('qs:catalog', { detail: data }));
}

export const categoryOf = p => catalog.categories.find(c => c.slug === p.category);
export const productGrid = list => `<div class="grid">${list.map(p => productCard(p, categoryOf(p))).join('')}</div>`;

/** Friendly message with buttons, for empty and error states. */
export const emptyState = (text, buttons = '') =>
  `<div class="empty"><img src="${QMAN}" alt="" width="140" height="140"><p>${esc(text)}</p><div class="hero-actions">${buttons}</div></div>`;
export const whatsappPill = (kind = 'secondary', label = t('ask_whatsapp'), message = HELP_MESSAGE) => {
  const href = waUrl(message);
  return href ? pill(label, { href, kind, attrs: 'target="_blank" rel="noopener"' }) : '';
};

/** Runs a page: header, loading cards, catalog, error state, language changes. */
export async function startPage(render, { isEnough } = {}) {
  const main = document.getElementById('main');
  mountShell();
  document.addEventListener('qs:search', openSearch);
  document.addEventListener('qs:lang', () => { if (catalog) render(main, catalog); });
  main.innerHTML = `<div class="wrap section" aria-label="${t('loading')}"><div class="grid">${skeletonCards(8)}</div></div>`;
  // New data arrived in the background. Don't redraw under someone who is typing.
  const update = fresh => {
    const apply = () => { setCatalog(fresh); render(main, fresh); };
    if (main.contains(document.activeElement) && document.activeElement.matches('input, select')) main.addEventListener('focusout', apply, { once: true });
    else apply();
  };
  let data;
  try {
    data = await loadCatalog({ isEnough, onUpdate: update });
  } catch (err) {
    console.error(err);
    main.innerHTML = `<div class="wrap section">${emptyState(t('load_error'), pill(t('retry'), { attrs: 'data-retry' }) + whatsappPill())}</div>`;
    main.querySelector('[data-retry]').addEventListener('click', () => location.reload());
    return;
  }
  setCatalog(data);
  render(main, data);
  initReveal(main);
}

// Coming back with the browser's Back button can restore a page with its drawer still open.
addEventListener('pageshow', e => { if (e.persisted) document.querySelectorAll('dialog[open]').forEach(closeDrawer); });

/* ---------- Search overlay ---------- */
const SEARCH_PAGE = 48;

function openSearch() {
  if (!catalog) return;
  const d = openDrawer({
    title: t('search_title'), cls: 'search-drawer',
    body: `<div class="wrap"><label class="field"><span class="sr-only">${t('search')}</span><input type="search" enterkeyhint="search" autocomplete="off" placeholder="${t('search_ph')}"></label>
      <p class="note" role="status"></p><div class="search-results"></div></div>`,
  });
  const input = d.querySelector('input'), status = d.querySelector('.note'), results = d.querySelector('.search-results');
  let limit;
  const show = () => {
    const found = input.value.trim() ? searchProducts(catalog.products, input.value) : [];
    status.textContent = !input.value.trim() ? '' : found.length ? t('search_count', { n: found.length }) : '';
    results.innerHTML = found.length ? productGrid(found.slice(0, limit))
      + (found.length > limit ? `<p class="more">${pill(t('show_more'), { kind: 'secondary', attrs: 'data-more' })}</p>` : '')
      : input.value.trim() ? emptyState(t('search_none'), whatsappPill()) : '';
  };
  input.addEventListener('input', () => { limit = SEARCH_PAGE; show(); });
  results.addEventListener('click', e => { if (e.target.closest('[data-more]')) { limit += SEARCH_PAGE; show(); } });
  input.focus(); // same tap, so the iPhone keyboard opens
}

/** Sections with class "reveal" fade up once when scrolled to. */
export function initReveal(root = document) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.remove('is-waiting');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  root.querySelectorAll('.reveal').forEach(el => { el.classList.add('is-waiting'); io.observe(el); });
}
