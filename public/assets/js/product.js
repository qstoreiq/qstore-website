// /p/<CODE>. Everything the product itself doesn't say comes from its category (withCategory).
import { addAll, openCart, govOptions, chosenGov, chooseGov, addonsOf, onlyOption } from './cart.js';
import { t, pick, formatPrice } from './i18n.js';
import { withCategory, items, craftOf, available, lowPrice, recommended, esc } from './data.js';
import { quote, lineOf, deliveryDays } from './pricing.js';
import { daysText, faq, parcelPromise, offerLine } from './content.js';
import { pixel } from './track.js';
import { startPage, icon, pill, heart, copyText, toast, productUrl, categoryUrl, tileStyle, categoryOf, frame, priceHtml, offerTag, outLink, phoneText,
  sizeText, stepList, stepper, questions, reviewCard, productGrid, emptyState, whatsappPill } from './ui.js';
import { figureSlot, placeFigure, stepsOf } from './figure.js';

const code = decodeURIComponent(location.pathname.slice(3)).trim().toUpperCase();
const FRAMED = ['paint-by-numbers', 'diamond-painting']; // every painting we sell comes on a wooden frame
let option = '', qty = 1, extras = []; // survive a language switch

/** Own photos first, then the category's box, size and close-up photos. → [{id, tag}] */
function photosOf(p) {
  const list = (p.photos || []).map((id, i) => ({ id, tag: p.photo_tags?.[i] || (i ? '' : 'final') }));
  for (const tag of ['box', 'size', 'close']) if (p[`photo_${tag}`] && !list.some(x => x.tag === tag)) list.push({ id: p[`photo_${tag}`], tag });
  return list;
}

function gallery(list, p, name) {
  const slide = ({ id }, i) => frame(id, p.category, { sizes: '(min-width:900px) 570px, 92vw', widths: [600, 800, 1200], alt: i ? '' : name, first: !i });
  const tab = ({ tag }, i) => (tag
    ? `<button type="button" class="tab" data-photo="${i}"${i ? '' : ' aria-current="true"'}>${t(`ph_${tag}`)}</button>`
    : `<button type="button" class="tab dot" data-photo="${i}" aria-label="${t('photo_n', { n: i + 1 })}"><i class="dot-mark"></i></button>`);
  return `<div class="gallery"><div class="slides"${list.length > 1 ? ' tabindex="0"' : ''}>${(list.length ? list : [{}]).map(slide).join('')}</div>
    ${list.length > 1 ? `<div class="tabs">${list.map(tab).join('')}</div>` : ''}</div>`;
}

function wireGallery(main) {
  const slides = main.querySelector('.slides'), buttons = main.querySelectorAll('[data-photo]');
  slides.addEventListener('scroll', () => {
    const now = Math.round(Math.abs(slides.scrollLeft) / slides.clientWidth); // scrollLeft is negative in RTL
    buttons.forEach(b => (Number(b.dataset.photo) === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  }, { passive: true });
  buttons.forEach(b => b.addEventListener('click', () => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    slides.children[b.dataset.photo].scrollIntoView({ behavior: calm ? 'instant' : 'smooth', block: 'nearest', inline: 'start' });
  }));
}

function facts(p) {
  const size = p.options?.length > 1 ? '' : p.size || p.options?.[0]?.label, level = ['easy', 'medium', 'hard'].includes(p.difficulty) ? t(p.difficulty) : '';
  const list = [['size', size && sizeText(size)], ['pieces', esc(p.pieces)], ['difficulty', level], ['time', esc(p.time)], ['age', esc(p.age)]].filter(([, v]) => v);
  return list.length ? `<ul class="facts">${list.map(([k, v]) => `<li><b>${v}</b><span>${t(`fact_${k}`)}</span></li>`).join('')}</ul>` : '';
}

const block = (title, body) => (body ? `<section class="info"><h2>${title}</h2>${body}</section>` : '');
const pageUrl = p => location.origin + productUrl(p);

async function share(p) {
  const data = { title: pick(p, 'name'), url: pageUrl(p) };
  if (navigator.share) { try { await navigator.share(data); } catch { /* closed by the customer */ } return; }
  copyText(data.url, t('link_copied'));
}

/** Three questions: the category's own first ("سؤال؟ جواب | سؤال؟ جواب"), then the common ones. */
function threeQuestions(p, settings) {
  const own = items(pick(p, 'faq')).map(x => { const at = x.search(/[؟?]/) + 1; return [x.slice(0, at).trim(), x.slice(at).trim()]; }).filter(([q, a]) => q && a);
  const common = faq(settings), painting = p.category === 'paint-by-numbers';
  return [...own, ...(painting ? common : common.slice(3))].slice(0, 3);
}

function render(main, { settings, products, all, reviews = [] }) {
  const raw = all.find(x => x.code.toUpperCase() === code);
  if (!raw) {
    main.innerHTML = `<div class="wrap section">${emptyState(t('product_missing'), pill(t('back_home'), { href: '/' }) + whatsappPill())}</div>`;
    return;
  }
  const category = categoryOf(raw), p = withCategory(raw, category), soldOut = !available(p);
  const name = pick(p, 'name'), short = pick(p, 'short'), desc = pick(p, 'desc'), safety = pick(p, 'safety'), note = pick(settings, 'delivery_note');
  const options = p.options || [], addons = addonsOf(p).filter(a => a.code !== p.code).slice(0, 3);
  if (options.length === 1) option = options[0].label;
  const chosen = () => options.find(o => o.label === option);
  const gov = () => chosenGov() || 'نينوى';
  const others = recommended(products.filter(x => x.code !== p.code && available(x) && x.category !== 'stands')), same = others.filter(x => x.category === p.category);
  const similar = (same.length ? same : others).slice(0, 4);
  const promise = parcelPromise(settings), video = outLink(t('watch_how'), p.video_url);
  const homes = reviews.filter(r => r.code === p.code || (!r.code && r.category === p.category)).slice(0, 8);
  const inBox = items(pick(p, 'contents')), missing = items(pick(p, 'not_included')), steps = stepsOf(craftOf(p), pick(p, 'steps'));
  // Staff read these, so they are always Arabic.
  const about = `${p.name_ar}\nالكود: ${p.code}\n${pageUrl(p)}`;
  document.title = `${name} | QStore`;

  main.innerHTML = `<div class="wrap product" style="${tileStyle(category?.color)}">${gallery(photosOf(p), p, name)}
    <div class="product-info">
      <div class="head-row"><div><p class="card-meta">${category ? `<a href="${categoryUrl(category)}">${esc(pick(category, 'name'))}</a> · ` : ''}<bdi>${esc(p.code)}</bdi></p>
        <h1>${esc(name)}</h1>${short ? `<p class="lead">${esc(short)}</p>` : ''}</div>${heart(p)}</div>
      <div data-price aria-live="polite"></div>${!soldOut && offerLine(p, settings) ? `<a class="offer-line" href="/offers">${esc(offerLine(p, settings))}${icon('arrow', 'flip')}</a>` : ''}
      ${soldOut ? `<div class="soft"><p><b>${t('sold_out')}</b></p>${whatsappPill('primary', t('notify_me'), `هلا، خبّروني من يتوفر: ${about}`)}</div>` : ''}
      ${facts(p)}
      ${soldOut ? '' : `${options.length > 1 ? `<div role="group" aria-label="${t('choose_size')}"><b>${t('choose_size')}</b><div class="wrap-chips">${options.map(o =>
        `<button type="button" class="chip" data-option="${esc(o.label)}">${sizeText(o.label)}</button>`).join('')}</div></div>` : ''}
      <div class="buy"><div data-stepper></div>${pill(t('add_to_cart'), { kind: 'secondary', attrs: 'data-buy' })}${pill(t('buy_now'), { cls: 'buy-now', attrs: 'data-buy-now' })}</div>
      <div class="soft ship">${promise ? `<p><b>${promise.strong}</b> ${phoneText(promise.text)}</p>` : ''}<div aria-live="polite"><dl class="ship-rows"></dl><p class="note ship-days"></p></div>${note ? `<p class="note">${esc(note)}</p>` : ''}</div>
      ${addons.length ? `<div class="box"><b>${t('complete_kit')}</b>${addons.map(a => `<label class="addon" style="${tileStyle(categoryOf(a)?.color)}"><input type="checkbox" value="${esc(a.code)}"${extras.includes(a.code) ? ' checked' : ''}>${frame(a.photos?.[0], a.category, { sizes: '56px', widths: [200] })}<span>${esc(pick(a, 'name'))}</span><b>${formatPrice(lowPrice(a))}</b></label>`).join('')}</div>` : ''}`}
      ${block(t('in_box'), (inBox.length ? `<ul class="ticks">${inBox.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '')
        + (FRAMED.includes(p.category) ? `<p><b>${t('frame_included')}</b></p>` : '') + (missing.length ? `<p>${t('not_included', { items: missing.map(esc).join('، ') })}</p>` : ''))}
      ${block(t(p.category === 'giiker' ? 'play_title' : 'make_title'), figureSlot(craftOf(p), steps.length ? stepList(steps) : '') + video)}
      ${block(t('description'), desc && `<p class="pre">${esc(desc)}</p>`)}
      ${safety ? `<p class="safety"><b>${t('safety')}:</b> ${esc(safety)}</p>` : ''}
      <div class="row">${whatsappPill('secondary', t('ask_whatsapp'), `هلا، أريد أستفسر عن: ${about}`)}<button type="button" class="link-btn" data-share>${t('share')}</button></div>
    </div></div>
    ${homes.length ? `<section class="section"><div class="wrap"><div class="section-head"><h2 class="title">${t('reviews_title')}</h2></div><div class="homes">${homes.map(reviewCard).join('')}</div><p class="note after">${t('reviews_note')}</p></div></section>` : ''}
    ${similar.length ? `<section class="section reveal"><div class="wrap"><div class="section-head"><h2 class="title">${t(soldOut && same.length ? 'similar' : 'you_may_like')}</h2></div>${productGrid(similar)}</div></section>` : ''}
    <section class="section"><div class="wrap">${questions(threeQuestions(p, settings))}</div></section>
    ${soldOut ? '' : `<div class="buybar"><div data-price></div>${pill(t('add_to_cart'), { attrs: 'data-buy' })}</div>`}`;

  const basket = () => [lineOf(p, chosen()?.price ?? lowPrice(p), qty), ...extras.map(c => addons.find(a => a.code === c)).filter(Boolean).map(a => lineOf(a, lowPrice(a), 1))];
  const showPrice = () => {
    const price = chosen()?.price, saved = !options.length && p.old_price_iqd > p.price_iqd ? p.old_price_iqd - p.price_iqd : 0;
    const html = (price ? `<p class="price"><strong>${formatPrice(price)}</strong></p>` : priceHtml(p));
    main.querySelectorAll('[data-price]').forEach((el, i) => { el.innerHTML = html + (i ? '' : `${saved ? `<span class="you-save">${t('you_save', { amount: formatPrice(saved) })}</span>` : ''} ${offerTag(p)}`); });
    main.querySelectorAll('[data-option]').forEach(b => b.setAttribute('aria-pressed', b.dataset.option === option));
  };
  const showShip = () => {
    const el = main.querySelector('.ship-rows');
    if (!el) return;
    const q = quote({ lines: basket(), gov: gov() }, settings), days = daysText(deliveryDays(settings, gov()));
    const row = (label, value, cls = '') => `<div class="${cls}"><dt>${label}</dt><dd>${value}</dd></div>`;
    el.innerHTML = `<div><dt><label for="ship-gov">${t('ship_to')}</label></dt><dd><select id="ship-gov" class="select">${govOptions(gov())}</select></dd></div>`
      + (q.discount ? row(t('sum_discount'), formatPrice(q.discount)) : '')
      + row(t('sum_delivery'), q.free ? t('free_done') : q.delivery === null ? `<span class="soft-value">${t('delivery_ask')}</span>` : formatPrice(q.delivery))
      + (q.delivery === null ? '' : row(t('total_delivered'), formatPrice(q.total), 'big'));
    main.querySelector('.ship-days').textContent = days ? t('ship_days', { days }) : '';
  };
  const showQty = () => { const el = main.querySelector('[data-stepper]'); if (el) el.innerHTML = stepper(qty); };
  const show = () => { showPrice(); showQty(); showShip(); };
  show();
  wireGallery(main);
  placeFigure(main, { late: true });

  /** Adds the chosen size, quantity and ticked extras. → false when a size is still missing. */
  const buy = () => {
    if (options.length && !option) { toast(t('choose_size'), 'layers'); main.querySelector('[data-option]').scrollIntoView({ block: 'center' }); main.querySelector('[data-option]').focus(); return false; }
    return addAll([{ code: p.code, option, qty }, ...extras.map(c => ({ code: c, option: onlyOption(addons.find(a => a.code === c) || {}), qty: 1 }))]);
  };
  // "onclick", not a listener: a redraw replaces it instead of adding a second one.
  main.onclick = e => {
    const chip = e.target.closest('[data-option]'), step = e.target.closest('[data-stepper] [data-qty]');
    if (chip) { option = chip.dataset.option; showPrice(); showShip(); }
    else if (step) {
      qty = Math.min(99, Math.max(1, qty + Number(step.dataset.qty)));
      showQty();
      showShip();
      main.querySelector(`[data-stepper] [data-qty="${step.dataset.qty}"]:not(:disabled), [data-stepper] button:not(:disabled)`).focus();
    } else if (e.target.closest('[data-buy]')) { if (buy()) toast(t('added')); }
    else if (e.target.closest('[data-buy-now]')) { if (buy()) openCart({ delivery: true }); }
    else if (e.target.closest('[data-share]')) share(p);
  };
  main.onchange = e => {
    if (e.target.id === 'ship-gov') { chooseGov(e.target.value); showShip(); main.querySelector('#ship-gov').focus({ preventScroll: true }); }
    else if (e.target.closest('.addon')) { extras = [...main.querySelectorAll('.addon input:checked')].map(i => i.value); showShip(); }
  };

  // The bar appears whenever the main buttons are off the screen.
  watcher?.disconnect();
  const bar = main.querySelector('.buybar');
  if (bar) {
    watcher = new IntersectionObserver(([entry]) => bar.classList.toggle('is-on', !entry.isIntersecting), { rootMargin: '-70px 0px 0px 0px' });
    watcher.observe(main.querySelector('.buy'));
  }
  if (!viewed) { viewed = true; pixel('ViewContent', { content_type: 'product', content_ids: [p.code], currency: 'IQD', value: lowPrice(p) }); }
}
let watcher = null, viewed = false;

// A shared link may point to a product newer than the saved copy: then wait for the network.
startPage(render, { isEnough: data => data.all.some(p => p.code.toUpperCase() === code) });
