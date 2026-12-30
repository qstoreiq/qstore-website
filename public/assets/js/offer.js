// The offer box: the bigger the cart, the bigger the discount. The pieces in the cart land on a tray, and a brush paints its way to the next step.
// Everything here comes from quote() and the Settings, so the box never promises something the cart doesn't give. Without such an offer there is no box.
// cart = {quote(), pieces()}: the customer's cart in the shop, or a pretended one on the Offers page of the admin. So this file never needs cart.js.
import { t, pick, formatPrice } from './i18n.js';
import { available, recommended, esc } from './data.js';
import { inOffer, offerOn, offerSteps, list } from './pricing.js';
import { piecesText, offText, offerNow, deliveryNow, dateWords } from './content.js';
import { icon, pill, frame, tileStyle, productCard, categoryOf, offerTitle } from './ui.js';

const MOST = 6; // with more pieces than this, a tray with a place for each gets too small for a phone
const OPEN = 4; // the places of a tray without a fixed number. The last one always waits for the next piece
const PAINT = ['#564B8F', '#9F569F', '#FD84AD', '#FFC2A0', '#FFE2A6', '#D9875C', '#303B51'];

/** The steps the brush passes: [{from, money, text}], or [] when the running offer has none. An amount stands without د.ع: it has to fit on the stroke. */
const stepsOf = s => (s.offer_type === 'third_free' ? (offerOn(s) ? [{ from: 3, text: t('offer_free') }] : [])
  : offerSteps(s).map(x => ({ from: x.from, money: x.money, text: x.percent ? offText(x) : x.amount.toLocaleString('en-US') })));
export const hasBox = ({ settings, products }) => stepsOf(settings).length > 0 && products.some(p => available(p) && inOffer(p, settings));

/** Every product in the offer: one of each department in turn, so the first ones already show how different they are. */
export function offerProducts({ settings, products, categories }) {
  const rows = categories.map(c => recommended(products.filter(p => p.category === c.slug && available(p) && inOffer(p, settings)))).filter(x => x.length);
  return Array.from({ length: Math.max(0, ...rows.map(x => x.length)) }, (_, i) => rows.map(x => x[i]).filter(Boolean)).flat();
}

/* A stroke of a wide brush, 400×60. It starts on the right like Arabic does; in English it is turned around. */
const STROKE = 'M394 17C396 9 384 7 372 9C330 13 292 5 246 9C196 13 150 4 104 9C70 12 44 7 22 11L8 14L20 18L2 23L16 27L0 33L17 36L5 42L22 45L12 50C40 55 78 50 112 53C160 57 206 49 254 53C300 57 344 50 378 53C392 54 399 46 396 38C394 32 398 25 394 17Z';
const stroke = fill => `<svg viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">${fill}</svg>`;
const BRUSH = `<svg class="offer-brush" viewBox="0 0 60 96" aria-hidden="true"><path d="M30 94C18 88 16 74 22 62H38C44 74 42 88 30 94Z" fill="#FD84AD"/><path d="M30 94C24 90 21 82 24 72" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.500" stroke-linecap="round"/><path d="M21 62L22 48H38L39 62Z" fill="#B9B2C6"/><path d="M21.500 56H38.500" stroke="#8D849B" stroke-width="1.500"/><path d="M23 48C24 30 26 14 30 2C34 14 36 30 37 48Z" fill="#D9875C"/></svg>`;

/** Where the customer stands. → {at (0…1), have, marks, places (on the tray, 0 = an open one)} */
function stand(s, q) {
  const steps = stepsOf(s), last = steps.at(-1).from, third = s.offer_type === 'third_free', { money } = steps[0];
  const have = money ? q.countedSum : !third ? q.counted : q.counted && !q.thirdIn ? 3 : q.counted % 3;
  if (!money && last <= MOST) return { places: last, at: Math.min(1, have / last), have, marks: Array.from({ length: last }, (_, i) => ({ name: piecesText(i + 1), text: steps.find(x => x.from === i + 1)?.text || '', on: have > i })) };
  const done = steps.filter(x => x.from <= have).length, before = steps[done - 1]?.from || 0, next = steps[done]?.from;
  return { places: 0, at: (done + (next ? (have - before) / (next - before) : 0)) / steps.length, have, marks: steps.map(x => ({ name: money ? x.from.toLocaleString('en-US') : piecesText(x.from), text: x.text, on: have >= x.from })) };
}

function play({ settings: s, categories }, cart) {
  const q = cart.quote(), { at, have, marks, places } = stand(s, q), mine = cart.pieces().filter(p => inOffer(p, s)), n = marks.length;
  const first = s.offer_type === 'third_free' ? Math.max(0, mine.length - have) : 0, here = mine.length - first, room = places || OPEN - 1;
  const slot = (_, i) => {
    const p = i < room ? mine[first + i] : null, more = i === room - 1 && here > room ? `<em class="num" dir="ltr">+${here - room}</em>` : '', next = i === Math.min(here, room);
    return p ? `<li class="is-full" style="${tileStyle(categories.find(c => c.slug === p.category)?.color)}">${frame(p.photo, p.category, { alt: pick(p, 'name'), sizes: '84px', widths: [200, 400] })}${more}</li>`
      : `<li${next ? ' class="is-next"' : ''}><span class="num">${next ? icon('plus') : places ? i + 1 : ''}</span></li>`;
  };
  return `<div class="offer-play${at === 1 ? ' is-done' : ''}" style="--at:${(at * 100).toFixed(1)}%">
      <ol class="offer-tray" style="--n:${places || OPEN}" aria-label="${t('offer_tray')}">${Array.from({ length: places || OPEN }, slot).join('')}</ol>
      <div class="offer-stroke" style="--n:${n}">${stroke(`<path d="${STROKE}" fill="#E4DCEC"/>`)}<div class="offer-paint">${stroke(`<path d="${STROKE}" fill="#9F569F"/><path d="${STROKE}" fill="url(#offer-ink)"/><path d="M380 20C300 26 200 14 60 22M384 34C290 40 170 28 40 37M372 45C300 48 220 42 120 46" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="2"/><defs><linearGradient id="offer-ink" x1="1" x2="0"><stop stop-color="#303B51"/><stop offset=".4" stop-color="#564B8F"/><stop offset="1" stop-color="#9F569F"/></linearGradient></defs>`)}</div>
        <ol>${marks.map((m, i) => `<li class="${m.on ? 'is-on' : ''}${at * n > i + .3 ? ' is-painted' : ''}"><b>${m.text ? `<bdi>${esc(m.text)}</bdi>` : '&nbsp;'}</b><small>${m.name}</small></li>`).join('')}</ol>${BRUSH}</div></div>`;
}
/** Plain words under the brush: what comes next, and what is saved already. */
function words(cart, shop) {
  const q = cart.quote();
  return `<p><b>${q.counted ? offerNow(q) : t('offer_start')}</b>${q.counted && deliveryNow(q) ? `<small>${deliveryNow(q)}</small>` : ''}${q.discount ? `<span class="num">${t('you_save', { amount: formatPrice(q.discount) })}</span>` : ''}</p>${q.counted && shop ? pill(t('offer_cart'), { attrs: 'data-open-cart' }) : ''}`;
}

/** "من أي قسم", "من أي قسم إلا التطريز", "من كتب التلوين ومستلزمات التلوين" or "من 5 أقسام" */
function fromWhere({ settings: s, categories, products }) {
  const only = list(s.offer_categories), full = categories.filter(c => products.some(p => p.category === c.slug)), some = full.filter(c => only.includes(c.slug)), out = full.filter(c => !only.includes(c.slug));
  const names = x => x.map((c, i) => (!i ? '' : t(i < x.length - 1 ? 'comma' : 'and')) + pick(c, 'name')).join('');
  if (!only.length || !out.length) return t('offer_any');
  return some.length < 4 ? t('offer_from', { names: names(some) }) : out.length < 3 ? t('offer_from_but', { names: names(out) }) : t(some.length > 10 ? 'offer_from_many' : 'offer_from_some', { n: some.length });
}

/** The whole box. more = the link to every product in the offer. shop = false on the Offers page of the admin: no products to add and no button to the cart. */
export function offerBox(data, { cart, more = true, level = 2, shop = true }) {
  const { settings: s } = data;
  if (!hasBox(data)) return '';
  const text = offerTitle(s) && pick(s, 'promo_text'), sub = s.offer_type === 'third_free' ? 'offer_sub_third' : stepsOf(s)[0].money ? 'offer_sub_money' : 'offer_sub';
  const notes = [s.offer_ends && t('offer_until', { date: dateWords(String(s.offer_ends).slice(0, 10)) }), s.offer_max && t('offer_most', { amount: formatPrice(s.offer_max) })].filter(Boolean).join(' · ');
  return `<section class="offer-box" data-offer><div class="offer-words"><h${level} class="title">${esc(offerTitle(s) || t('offer_title'))}</h${level}>
      <p>${esc(text || t(sub, { from: fromWhere(data) }))}</p>${notes ? `<p class="note">${notes}</p>` : ''}</div>
    <div data-offer-live><div>${play(data, cart)}</div><div class="offer-now" role="status">${words(cart, shop)}</div></div>
    ${shop ? `<div class="offer-pick" tabindex="0" role="group" aria-label="${t('offer_all')}">${offerProducts(data).slice(0, 12).map(p => productCard(p, categoryOf(p))).join('')}</div>` : ''}
    ${more ? `<p class="more"><a class="text-link" href="/offers">${t('offer_all')}${icon('arrow', 'flip')}</a></p>` : ''}</section>`;
}

/** A splash of the shop's seven colors when a step is reached. */
function splash(box) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !box.animate) return;
  const brush = box.querySelector('.offer-brush'), to = box.querySelector('.offer-play'), a = brush.getBoundingClientRect(), b = to.getBoundingClientRect();
  for (let i = 0; i < 26; i++) {
    const drop = document.createElement('i'), turn = i * 2.4, far = 40 + (i * 37) % 70, size = 5 + (i * 7) % 8;
    drop.className = 'offer-drop';
    drop.style.cssText = `left:${a.left - b.left + a.width / 2}px;top:${a.bottom - b.top - 14}px;width:${size}px;height:${size}px;background:${PAINT[i % 7]}`;
    to.append(drop);
    drop.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(turn) * far}px,${Math.sin(turn) * far * .7 - 26}px) scale(1)`, opacity: 1, offset: .55 }, { transform: `translate(${Math.cos(turn) * far * 1.2}px,${Math.sin(turn) * far * .7 + 26}px) scale(.8)`, opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.2,.7,.4,1)' }).finished.then(() => drop.remove(), () => drop.remove());
  }
}

let follow = null;
/** Call after the page is drawn: from then on the box follows the cart. → the same as a function, for a cart that doesn't tell by itself. */
export function placeOffer(root, data, cart, shop = true) {
  const box = root.querySelector('[data-offer]');
  let saved = box && cart.quote().discount;
  follow = box && (() => {
    if (!box.isConnected) return;
    const live = box.querySelector('[data-offer-live]'), old = live.querySelector('.offer-play').style.getPropertyValue('--at'), filledBefore = live.querySelectorAll('.is-full').length;
    live.firstElementChild.innerHTML = play(data, cart);
    live.lastElementChild.innerHTML = words(cart, shop);
    const now = live.querySelector('.offer-play'), to = now.style.getPropertyValue('--at'), save = cart.quote().discount;
    [...live.querySelectorAll('.is-full')].slice(filledBefore).forEach(li => li.classList.add('is-new'));
    now.style.setProperty('--at', old); // the brush walks from where it was
    now.getBoundingClientRect(); // without this the browser skips the way
    now.style.setProperty('--at', to);
    if (save > saved && parseFloat(to) > parseFloat(old)) setTimeout(() => splash(box), 520);
    saved = save;
  });
  return follow;
}
document.addEventListener('qs:lines', () => follow?.());
document.addEventListener('click', e => { if (e.target.closest('[data-open-cart]')) document.dispatchEvent(new CustomEvent('qs:cart')); });
