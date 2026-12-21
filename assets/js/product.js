// product.html?p=<code>
import { addToCart, stepper } from './cart.js';
import { t, pick, formatPrice } from './i18n.js';
import { isPreview, imgAttrs, placeholder, esc } from './data.js';
import { startPage, icon, pill, toast, tileStyle, categoryOf, priceHtml, sizeText, productGrid, emptyState, whatsappPill } from './ui.js';

const code = (new URLSearchParams(location.search).get('p') || '').trim().toUpperCase();
let option = '', qty = 1; // survive a language switch

/** <img> attributes for each photo. Sample products get 3 tiles so the gallery can be tried. */
function photos(p, category) {
  if (p.photos?.length) return p.photos.map(id => [imgAttrs(id, [1200], '100vw'), imgAttrs(id, [400], '72px')]);
  const colors = isPreview ? [category?.color, 'lilac', 'mustard'] : [category?.color];
  return colors.map(color => { const src = `src="${placeholder({ slug: p.category, color, label: pick(p, 'name') })}"`; return [src, src]; });
}

function gallery(list, name) {
  const many = list.length > 1;
  const button = (i, inner = '') => `<button type="button" data-photo="${i}" aria-label="${t('photo_n', { n: i + 1 })}"${i ? '' : ' aria-current="true"'}>${inner}</button>`;
  return `<div class="gallery"><div class="slides"${many ? ' tabindex="0"' : ''}>${list.map(([big], i) =>
    `<img ${big} alt="${i ? '' : esc(name)}" width="1200" height="1500" decoding="async"${i ? ' loading="lazy"' : ''}>`).join('')}</div>
    ${many ? `<div class="dots">${list.map((_, i) => button(i)).join('')}</div>
    <div class="thumbs">${list.map(([, small], i) => button(i, `<img ${small} alt="" width="72" height="90" loading="lazy" decoding="async">`)).join('')}</div>` : ''}</div>`;
}

function wireGallery(main) {
  const slides = main.querySelector('.slides'), buttons = main.querySelectorAll('[data-photo]');
  slides.addEventListener('scroll', () => {
    const now = Math.round(Math.abs(slides.scrollLeft) / slides.clientWidth); // scrollLeft is negative in RTL
    buttons.forEach(b => (Number(b.dataset.photo) === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  }, { passive: true });
  buttons.forEach(b => b.addEventListener('click', () =>
    slides.children[b.dataset.photo].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' })));
}

function kitCard(p) {
  const size = p.size || p.options?.map(o => o.label).join('، ');
  const level = ['easy', 'medium', 'hard'].includes(p.difficulty) ? t(p.difficulty) : '';
  const rows = [['kit_size', size && sizeText(size)], ['kit_pieces', esc(p.pieces)], ['kit_difficulty', level], ['kit_age', esc(p.age)],
    ['kit_time', esc(p.time)], ['kit_contents', esc(pick(p, 'contents'))]].filter(([, v]) => v);
  return rows.length ? `<section class="kit"><h2>${t('kit_card')}</h2><dl>${rows.map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join('')}</dl></section>` : '';
}

const pageUrl = p => `${location.origin}${location.pathname}?p=${encodeURIComponent(p.code)}`;

async function share(p) {
  const data = { title: pick(p, 'name'), url: pageUrl(p) };
  if (navigator.share) { try { await navigator.share(data); } catch { /* closed by the customer */ } return; }
  try { await navigator.clipboard.writeText(data.url); toast(t('link_copied')); } catch { prompt(t('share'), data.url); }
}

function render(main, { settings, products }) {
  const p = products.find(x => x.code.toUpperCase() === code);
  if (!p) {
    main.innerHTML = `<div class="wrap section">${emptyState(t('product_missing'), pill(t('back_home'), { href: 'index.html' }) + whatsappPill())}</div>`;
    return;
  }
  const category = categoryOf(p), name = pick(p, 'name'), short = pick(p, 'short'), desc = pick(p, 'desc'), note = pick(settings, 'delivery_note');
  const options = p.options || [];
  if (options.length === 1) option = options[0].label;
  const soldOut = p.in_stock === false;
  const related = products.filter(x => x.category === p.category && x !== p && x.in_stock !== false).slice(0, 4);
  // Staff read this, so it is always Arabic.
  const question = `هلا، أريد أستفسر عن: ${p.name_ar}\nالكود: ${p.code}\n${pageUrl(p)}`;
  document.title = `${name} | QStore`;

  main.innerHTML = `<div class="wrap product" style="${tileStyle(category?.color)}">${gallery(photos(p, category), name)}
    <div class="product-info">
      <p class="card-meta">${category ? `<a href="category.html?c=${encodeURIComponent(category.slug)}">${esc(pick(category, 'name'))}</a> · ` : ''}<bdi>${esc(p.code)}</bdi></p>
      <h1>${esc(name)}</h1>${short ? `<p>${esc(short)}</p>` : ''}
      <div class="price-box" aria-live="polite"></div>
      ${options.length ? `<div role="group" aria-label="${t('choose_size')}"><b>${t('choose_size')}</b><div class="options">${options.map(o =>
        `<button type="button" class="chip" data-option="${esc(o.label)}">${sizeText(o.label)}</button>`).join('')}</div></div>` : ''}
      <div class="buy">${soldOut ? `<p><strong>${t('sold_out')}</strong></p>` : `<div class="qty"></div>${pill(t('add_to_cart'), { attrs: 'data-buy' })}`}
        ${whatsappPill('secondary', t('ask_whatsapp'), question)}
        <button type="button" class="line-remove" data-share>${t('share')}</button></div>
      ${note ? `<p class="delivery-note">${esc(note)}</p>` : ''}
      ${kitCard(p)}${desc ? `<section class="desc"><h2>${t('description')}</h2><p>${esc(desc)}</p></section>` : ''}
    </div></div>
    ${related.length ? `<section class="section reveal"><div class="wrap"><div class="section-head"><h2 class="title">${t('you_may_like')}</h2></div>${productGrid(related)}</div></section>` : ''}`;

  const showPrice = () => {
    const chosen = options.find(o => o.label === option);
    main.querySelector('.price-box').innerHTML = chosen ? `<p class="price"><strong>${formatPrice(chosen.price)}</strong></p>` : priceHtml(p);
    main.querySelectorAll('[data-option]').forEach(b => b.setAttribute('aria-pressed', b.dataset.option === option));
  };
  const showQty = () => { if (!soldOut) main.querySelector('.qty').innerHTML = stepper(qty); };
  showPrice();
  showQty();
  wireGallery(main);

  main.querySelector('.product-info').addEventListener('click', e => {
    const chip = e.target.closest('[data-option]'), step = e.target.closest('[data-qty]');
    if (chip) { option = chip.dataset.option; showPrice(); }
    else if (step) {
      qty = Math.min(99, Math.max(1, qty + Number(step.dataset.qty)));
      showQty();
      main.querySelector(`.qty [data-qty="${step.dataset.qty}"]:not(:disabled), .qty button:not(:disabled)`).focus();
    } else if (e.target.closest('[data-buy]')) {
      if (options.length && !option) { toast(t('choose_size')); main.querySelector('[data-option]').focus(); return; }
      addToCart(p.code, option, qty);
    } else if (e.target.closest('[data-share]')) share(p);
  });
}

// A shared link may point to a product newer than the saved copy: then wait for the network.
startPage(render, { isEnough: data => data.products.some(p => p.code.toUpperCase() === code) });
