// Cart state, cart drawer (2 steps) and the WhatsApp order message. All money comes from quote() in pricing.js.
// Importing this file is enough: it listens for the header cart button and the + buttons.
import { t, pick, getLang, formatPrice, GOVERNORATES } from './i18n.js';
import { loadCatalog, cleanPhone, esc, local, visitorId, lowPrice, available, cleanSocial } from './data.js';
import { quote, lineOf, inOffer, offerOn, list as codeList } from './pricing.js';
import { sumRows, orderNumber, newToken, orderParts, offerNow, deliveryNow } from './content.js';
import { source, pixel } from './track.js';
import { icon, pill, toast, copyText, phoneText, shopPhone, openDrawer, setCartCount, waUrl, frame, tileStyle, sizeText, emptyState, productUrl, orderUrl, stepList, stepper, MAX_QTY } from './ui.js';

const CART_KEY = 'qs_cart', CUSTOMER_KEY = 'qs_customer', GOV_KEY = 'qs_gov', UNSENT_KEY = 'qs_unsent';

/* ---------- State ---------- */
// line: {code, option, qty, price, name_ar, name_en}. price/name = what the customer last saw.
let lines = [];
let products = [], categories = [], settings = {}, script = 0;
// Kept while the page is open, not reused for the next order.
let notes = '', gift = { on: false, note: '', hidePrice: true };
let sent = { text: '', number: '', token: '' }; // the order that was sent last

const count = () => lines.reduce((n, l) => n + l.qty, 0);
function loadLines() {
  const saved = local.get(CART_KEY, []);
  lines = Array.isArray(saved) ? saved.filter(l => l?.code && l.qty > 0) : [];
  showCount();
}
function saveLines() {
  local.set(CART_KEY, lines);
  showCount();
}
function showCount() {
  setCartCount(count());
  document.dispatchEvent(new CustomEvent('qs:lines')); // the offer box follows the cart
}
const find = code => products.find(p => p.code === code);

/** The governorate the customer chose, on a product page or in the cart. '' until they choose. */
export const chosenGov = () => local.get(GOV_KEY, '');
export const chooseGov = gov => local.set(GOV_KEY, gov);

/** Current price of a product + option, or null when it can't be bought. */
function currentPrice(code, option) {
  const p = find(code);
  if (!p || !available(p)) return null;
  if (!p.options?.length) return option ? null : p.price_iqd;
  return p.options.find(o => o.label === option)?.price ?? null;
}

/** items: [{code, option, qty}]. One message for all of them. */
export function addAll(items) {
  const added = items.filter(({ code, option = '', qty = 1 }) => {
    const price = currentPrice(code, option), p = find(code);
    if (price === null) return false;
    const line = lines.find(l => l.code === code && l.option === option);
    if (line) line.qty = Math.min(MAX_QTY, line.qty + qty);
    else lines.push({ code, option, qty: Math.min(MAX_QTY, qty), price, name_ar: p.name_ar, name_en: p.name_en || '' });
    return true;
  });
  if (!added.length) return false;
  saveLines();
  pixel('AddToCart', { content_type: 'product', content_ids: added.map(i => i.code), currency: 'IQD', value: added.reduce((sum, i) => sum + currentPrice(i.code, i.option || '') * (i.qty || 1), 0) });
  return true;
}
export const addToCart = (code, option = '', qty = 1) => { if (addAll([{ code, option, qty }])) toast(t('added')); };

/** Matches the cart to the catalog. Returns sentences telling the customer what changed. */
function recheck() {
  const changes = [];
  lines = lines.filter(l => {
    const price = currentPrice(l.code, l.option), name = pick(l, 'name');
    if (price === null) { changes.push(t('item_gone', { name })); return false; }
    if (price !== l.price) { changes.push(t('price_changed', { name, price: formatPrice(price) })); l.price = price; }
    return true;
  });
  if (changes.length) saveLines();
  return changes;
}

const sum = (gov = chosenGov(), wrap = gift.on) => quote({ lines: lines.map(l => lineOf(find(l.code), l.price, l.qty)), gov, gift: wrap }, settings);

/** For the offer box: what the cart comes to, and every single piece in it. */
export const theCart = {
  quote: () => sum(),
  pieces: () => lines.flatMap(l => { const p = find(l.code); return Array(l.qty).fill({ ...lineOf(p), photo: p?.photos?.[0], name_ar: l.name_ar, name_en: l.name_en }); }),
};

/** The same rows in both steps. */
const sums = (gov = chosenGov()) => `<dl class="sum">${sumRows(sum(gov), gov, t(settings.delivery_fees && !gov ? 'delivery_choose' : 'delivery_ask'))}</dl>`;

/* ---------- WhatsApp order message (always Arabic) ---------- */
const arPrice = n => `${Number(n).toLocaleString('en-US')} د.ع`;
const oneLine = s => String(s || '').replace(/\s+/g, ' ').trim();
const LRM = '\u200E'; // invisible mark: without it WhatsApp shows 40×50 as 50×40 after Arabic text

/** link must stay the first link in the text: WhatsApp shows the photo behind the first one. */
export function orderMessage(number, customer, q, link = '') {
  const items = lines.map(l => {
    const p = find(l.code), category = categories.find(c => c.slug === p?.category), size = l.option || p?.size;
    return [
      `• ${category ? `${category.name_ar} - ` : ''}${l.name_ar}`,
      `  الكود: ${l.code}`,
      ...(size ? [`  القياس: ${LRM}${size}`] : []),
      `  العدد: ${l.qty}`,
      `  السعر: ${arPrice(l.price * l.qty)}`,
    ].join('\n');
  });
  return [
    `طلب جديد من موقع QStore\nرقم الطلب: ${number}`,
    ...(link ? [`صور الطلب: ${link}`] : []),
    ...items,
    [`مجموع المنتجات: ${arPrice(q.products)}`,
      q.discount && `الخصم: ${arPrice(q.discount)}`,
      q.free ? `التوصيل (${customer.gov}): علينا` : q.delivery === null ? 'التوصيل: نأكده وياك' : `التوصيل (${customer.gov}): ${arPrice(q.delivery)}`,
      q.gift && `تغليف الهدية: ${arPrice(q.gift)}`,
      `${q.delivery === null ? 'المجموع بدون التوصيل' : 'المجموع الكلي'}: ${arPrice(q.total)}`].filter(Boolean).join('\n'),
    [`الاسم: ${customer.name}`, customer.social && `الحساب: ${/^https:/.test(customer.social) ? customer.social : LRM + customer.social + LRM}`, `الهاتف: ${customer.phone}`, `المحافظة: ${customer.gov}`, `العنوان: ${customer.area}`,
      gift.on && `هدية: نعم${gift.hidePrice ? '، بدون سعر داخل العلبة' : ''}`,
      gift.on && oneLine(gift.note) && `رسالة البطاقة: ${oneLine(gift.note)}`,
      `ملاحظات: ${oneLine(customer.notes) || '-'}`,
      getLang() === 'en' && 'لغة الزبون: إنكليزي'].filter(Boolean).join('\n'),
  ].join('\n\n');
}

/* ---------- Drawer ---------- */
let drawer = null;

const stepsHead = n => `<ol class="steps">${[t('step_products'), t('step_delivery')].map((label, i) =>
  `<li${i + 1 === n ? ' aria-current="step"' : ''}>${i + 1} · ${label}</li>`).join('')}</ol>`;
const notice = changes => changes.length
  ? `<div class="notice" role="alert"><b>${t('cart_changed')}</b><ul>${changes.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : '';

function setView(body, foot) {
  drawer.querySelector('.drawer-body').innerHTML = body;
  drawer.querySelector('.drawer-foot').innerHTML = foot;
}
const toTop = () => { drawer.querySelector('.drawer-body').scrollTop = 0; };

/** How close the customer is to the next benefit. */
function benefit() {
  const q = sum();
  const all = [q.counted && offerNow(q), deliveryNow(q)].filter(Boolean), done = !q.next && !q.thirdIn && (q.free || !deliveryNow(q));
  return all.length ? `<p class="hint${done ? ' is-reached' : ''}">${icon(done ? 'check' : 'plus')}<span>${all.join('<br>')}</span></p>` : '';
}

/** Add-ons the owner chose for a category: in stock, one price. */
export const addonsOf = category => codeList(category?.addons).map(find).filter(p => p && available(p) && (p.options?.length || 0) < 2);
export const onlyOption = p => (p.options?.length === 1 ? p.options[0].label : '');

function suggestion() {
  const p = lines.flatMap(l => addonsOf(categories.find(c => c.slug === find(l.code)?.category))).find(a => !lines.some(l => l.code === a.code));
  return p ? `<div class="suggest" style="${tileStyle(categories.find(c => c.slug === p.category)?.color)}">${frame(p.photos?.[0], p.category, { sizes: '56px', widths: [200] })}
    <p>${esc(pick(p, 'name'))}<br><b class="num">${formatPrice(lowPrice(p))}</b></p><button type="button" class="chip" data-suggest="${esc(p.code)}">${icon('plus')}${t('add_short')}</button></div>` : '';
}

function showProducts(changes = []) {
  changes = [...changes, ...recheck()]; // every line below is buyable after this
  if (!lines.length) {
    setView(notice(changes) + emptyState(t('cart_empty'), pill(t('shop_categories'), { href: '/#categories', attrs: 'data-close' }), true), '');
    return;
  }
  setView(stepsHead(1) + notice(changes) + benefit() + lines.map((l, i) => {
    const p = find(l.code), c = categories.find(x => x.slug === p.category);
    return `<div class="line" style="${tileStyle(c?.color)}"><a href="${productUrl(p)}" tabindex="-1" aria-hidden="true">${frame(p.photos?.[0], p.category, { sizes: '76px', widths: [200, 400] })}</a><div>
      <p class="line-name"><a href="${productUrl(p)}">${esc(pick(p, 'name'))}</a></p>
      <p class="card-meta"><bdi>${esc(l.code)}</bdi>${l.option ? ` · ${sizeText(l.option)}` : ''}${offerOn(settings) && !inOffer(p, settings) ? ` · ${t('offer_out')}` : ''}</p>
      <p class="num"><b>${formatPrice(l.price * l.qty)}</b></p>
      <div class="line-row">${stepper(l.qty, i)}<button type="button" class="link-btn" data-remove="${i}">${t('remove')}</button></div></div></div>`;
  }).join('') + suggestion(), sums() + pill(t('continue_delivery'), { attrs: 'data-step2' }));
}

export const govOptions = selected => GOVERNORATES.map(g => `<option value="${g[0]}"${g[0] === selected ? ' selected' : ''}>${g[getLang() === 'en' ? 1 : 0]}</option>`).join('');

function showDelivery(changes = []) {
  const c = local.get(CUSTOMER_KEY, {}), gov = chosenGov();
  const field = (name, label, control) => `<div class="field"><label for="f-${name}">${label}</label>${control}<p class="field-error" id="e-${name}" hidden></p></div>`;
  const attrs = name => `id="f-${name}" name="${name}" aria-describedby="e-${name}"`;
  const wrap = Number(settings.gift_wrap_price) > 0 ? ` <small class="card-meta">${t('gift_wrap', { price: formatPrice(settings.gift_wrap_price) })}</small>` : '';
  setView(`${stepsHead(2)}${notice(changes)}<form novalidate>
    ${field('name', t('f_name'), `<input ${attrs('name')} autocomplete="name" maxlength="80" required value="${esc(c.name)}">`)}
    ${field('phone', t('f_phone'), `<input ${attrs('phone')} type="tel" autocomplete="tel" maxlength="24" required placeholder="07XXXXXXXXX" value="${esc(c.phone)}">`)}
    ${field('gov', t('f_gov'), `<select ${attrs('gov')} required><option value="">${t('f_gov_ph')}</option>${govOptions(gov)}</select>`)}
    ${field('area', t('f_area'), `<input ${attrs('area')} autocomplete="street-address" maxlength="200" required value="${esc(c.area)}">`)}
    ${settings.social_on === true ? field('social', `${t('f_social')} <small>(${t('optional')})</small>`, `<input ${attrs('social')} dir="auto" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="300" value="${esc(c.social)}"><p class="note">${t('social_hint')}</p>`) : ''}
    ${field('notes', `${t('f_notes')} <small>(${t('optional')})</small>`, `<textarea ${attrs('notes')} maxlength="500">${esc(notes)}</textarea>`)}
    ${settings.gift_on === false ? '' : `<div class="gift-box"><label class="tick"><input type="checkbox" name="gift"${gift.on ? ' checked' : ''}><span>${t('is_gift')}${wrap}</span></label>
      <div data-gift${gift.on ? '' : ' hidden'}><div class="field"><label for="f-card">${t('gift_note')}</label><textarea id="f-card" name="card" maxlength="150">${esc(gift.note)}</textarea></div>
        <label class="tick"><input type="checkbox" name="hide"${gift.hidePrice ? ' checked' : ''}><span>${t('no_price')}</span></label></div></div>`}
    <button type="button" class="link-btn" data-step1>${t('back_products')}</button></form>`,
  `<div data-sums>${sums()}</div>${pill(t('send_order'), { attrs: 'data-send' })}<p class="note">${t('save_note')} <a class="link-btn" href="/privacy">${t('privacy_link')}</a></p>`);
}

function formValues() {
  const f = drawer.querySelector('form').elements;
  return { name: oneLine(f.name.value), phone: cleanPhone(f.phone.value), gov: f.gov.value, area: oneLine(f.area.value), ...(f.social && { social: oneLine(f.social.value) }), notes: f.notes.value };
}

function saveForm() {
  const { notes: n, gov, ...customer } = formValues(), f = drawer.querySelector('form').elements;
  notes = n;
  if (f.gift) gift = { on: f.gift.checked, note: f.card.value, hidePrice: f.hide.checked };
  chooseGov(gov);
  local.set(CUSTOMER_KEY, { ...local.get(CUSTOMER_KEY, {}), ...customer }); // the account stays, also while its box is switched off
}

/** Shows messages under wrong fields. Returns true when everything is fine. */
function validate(v) {
  const bad = { name: !v.name, phone: !/^07\d{9}$/.test(v.phone), gov: !v.gov, area: !v.area };
  for (const [name, wrong] of Object.entries(bad)) {
    const input = drawer.querySelector(`#f-${name}`), error = drawer.querySelector(`#e-${name}`);
    if (wrong) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    error.hidden = !wrong;
    error.textContent = wrong ? t(`err_${name}`) : '';
  }
  drawer.querySelector('[aria-invalid="true"]')?.focus();
  return !Object.values(bad).some(Boolean);
}

// Orders our server hasn't confirmed yet: [{order, text, at}]. They stay on the phone and are sent again with the same number and secret,
// so the Sheet knows an order it already has. After 48 hours they are let go.
const KEEP_UNSENT = 48 * 3_600_000, ANSWER_TIME = 30_000;
const sending = new Map(); // number → true when another try was asked for meanwhile

function unsent() {
  const saved = local.get(UNSENT_KEY, []);
  return Array.isArray(saved) ? saved.filter(w => w?.order?.order_no && Date.now() - w.at < KEEP_UNSENT) : [];
}
const otherUnsent = number => unsent().filter(w => w.order.order_no !== number);

/** The request starts at once, before the first wait. Only the answer 202 takes the order off the phone. */
async function deliver(order) {
  const number = order.order_no;
  if (sending.has(number)) { sending.set(number, true); return; }
  sending.set(number, false);
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), ANSWER_TIME);
  let arrived = false;
  try { arrived = (await fetch('/api/order', { method: 'POST', body: JSON.stringify(order), keepalive: true, signal: stop.signal })).status === 202; } catch { /* no connection: it stays on the phone */ }
  clearTimeout(timer);
  const again = sending.get(number);
  sending.delete(number);
  if (arrived) local.set(UNSENT_KEY, otherUnsent(number));
  else if (again) deliver(order);
}

function sendUnsent() {
  const all = local.get(UNSENT_KEY, []), fresh = unsent();
  if (all.length !== fresh.length) local.set(UNSENT_KEY, fresh); // too old: no customer details stay behind
  fresh.forEach(w => deliver(w.order));
}

/** Puts the order in our Sheet even if the customer never presses send in WhatsApp. Never waits for the answer. */
function saveOrder({ number, token, text }, customer, q) {
  const { lines: parts, ...texts } = orderParts(lines.map(l => { const p = find(l.code); return { ...l, size: p.size, photo: p.photos?.[0] }; }));
  const order = {
    order_no: number, name: customer.name, phone: customer.phone, gov: customer.gov, area: customer.area, notes: oneLine(customer.notes),
    gift: gift.on, gift_note: gift.on ? [oneLine(gift.note), gift.hidePrice ? '' : '(السعر مسموح داخل العلبة)'].filter(Boolean).join(' ') : '',
    ...texts, products_total: q.products, discount: q.discount, delivery: q.delivery ?? '', gift_fee: q.gift, total: q.total, lang: getLang(), visitor: visitorId(), ...source(),
    ...(token && { token, social: customer.social || '', lines: parts }), // an older script has no place for these
  };
  local.set(UNSENT_KEY, [...otherUnsent(number), { order, text, at: Date.now() }]);
  deliver(order);
}

// Everything here is synchronous: iPhone blocks WhatsApp if we wait for anything after the tap.
function send() {
  const customer = formValues();
  saveForm();
  if (!validate(customer)) return;
  customer.social = cleanSocial(customer.social);
  const changes = recheck();
  if (changes.length) { // let the customer see the change before sending
    if (lines.length) showDelivery(changes); else showProducts(changes);
    toTop();
    return;
  }
  const q = sum(customer.gov), text = orderMessage('', customer, q);
  if (text !== sent.text) { // sent again without a change: still the same order, also when the page was opened anew before it arrived
    const same = unsent().find(w => w.text === text)?.order;
    sent = same ? { text, number: same.order_no, token: same.token || '' } : { text, number: orderNumber(), token: script >= 2 ? newToken() : '' };
  }
  const { number, token } = sent, page = token && orderUrl(token, lines[0].code);
  orderText = orderMessage(number, customer, q, page);
  const url = waUrl(orderText);
  saveOrder(sent, customer, q);
  if (url) window.open(url, '_blank', 'noopener');
  pixel('Lead', { content_ids: lines.map(l => l.code), currency: 'IQD', value: q.products - q.discount });
  sentAt = Date.now();
  setView(`<div class="done">${url ? emptyState(t('order_ready'), '', true) : cantOpen()}<p class="num">${t('order_no')}: <b><bdi>${number}</bdi></b></p><p>${t('thanks')}</p>
      ${url ? `<a class="text-link" href="${esc(url)}" target="_blank" rel="noopener">${t('wa_not_open')}</a><details class="more-fields"><summary>${t('wa_problem')}</summary>${cantOpen()}</details>` : ''}
      <div class="soft"><h3>${t('done_next')}</h3>${stepList([t('done_1'), t('done_2'), t(settings.parcel_check === 'all' ? 'done_3_check' : 'done_3')])}</div>
      <p>${t('done_share')}</p></div>`,
  `${page && settings.track_on === true ? pill(t('follow_order'), { href: page, attrs: 'target="_blank" rel="noopener"' }) : ''}${pill(t('empty_cart'), { kind: 'secondary', attrs: 'data-empty' })}<p class="more"><button type="button" class="link-btn" data-step1>${t('back_cart')}</button></p>`);
  toTop();
}

let orderText = '', sentAt = 0;
/** WhatsApp didn't open: say what to do, with our number and a button that copies the order. */
const cantOpen = () => `<div class="notice"><p>${phoneText(shopPhone() ? t('err_whatsapp', { phone: shopPhone() }) : t('err_whatsapp_no_phone'))}</p>
  ${pill(t('copy_order'), { kind: 'secondary', attrs: 'data-copy-order' })}</div>`;

/** Fetches the newest catalog in the background while the customer fills the form. */
async function refresh() {
  try { const fresh = await loadCatalog({ network: true }); ({ categories, settings, script = 0 } = fresh); products = fresh.all; } catch { /* keep what we have */ }
}

function toDelivery() {
  showDelivery();
  toTop();
  refresh();
  pixel('InitiateCheckout', { content_ids: lines.map(l => l.code), currency: 'IQD', value: sum().products });
}

function onClick(e) {
  const hit = sel => e.target.closest(sel);
  const qty = hit('[data-qty]'), remove = hit('[data-remove]'), extra = hit('[data-suggest]');
  if (qty) {
    const { i, qty: step } = qty.dataset;
    lines[i].qty = Math.min(MAX_QTY, Math.max(1, lines[i].qty + Number(step)));
    saveLines();
    showProducts();
    const same = drawer.querySelector(`[data-i="${i}"][data-qty="${step}"]`);
    (same.disabled ? drawer.querySelector(`[data-i="${i}"]:not(:disabled)`) : same).focus();
  } else if (remove) {
    lines.splice(Number(remove.dataset.remove), 1);
    saveLines();
    showProducts();
  } else if (extra) { addToCart(extra.dataset.suggest, onlyOption(find(extra.dataset.suggest))); showProducts(); }
  else if (hit('[data-step2]')) toDelivery();
  else if (hit('[data-step1]')) { showProducts(); toTop(); }
  else if (hit('[data-send]')) send();
  else if (hit('[data-copy-order]')) copyText(orderText);
  else if (hit('[data-empty]') && Date.now() - sentAt > 800) { // sooner, it is the second half of a double tap on "send"
    lines = []; notes = ''; gift = { on: false, note: '', hidePrice: true }; sent = {}; saveLines(); showProducts();
  }
}

/** delivery = go straight to the second step ("order now"). */
export function openCart({ delivery = false } = {}) {
  if (!products.length) return;
  drawer = openDrawer({ title: t('your_cart'), body: '', cls: 'cart-drawer' });
  drawer.addEventListener('click', onClick);
  drawer.addEventListener('input', e => {
    if (!e.target.form) return;
    saveForm();
    if (e.target.name === 'gift') drawer.querySelector('[data-gift]').hidden = !gift.on;
    // Only the sums change here. Redrawing the button could swallow the tap that is on its way to it.
    if (e.target.name === 'gift' || e.target.name === 'gov') drawer.querySelector('[data-sums]').innerHTML = sums();
  });
  drawer.addEventListener('submit', e => e.preventDefault());
  showProducts();
  if (delivery && lines.length) toDelivery();
}

/* ---------- Wiring ---------- */
document.addEventListener('qs:catalog', e => { ({ categories, settings, script = 0 } = e.detail); products = e.detail.all; loadLines(); });
document.addEventListener('qs:cart', () => openCart());
document.addEventListener('click', e => {
  const add = e.target.closest('[data-add]');
  if (add) addToCart(add.dataset.add, onlyOption(find(add.dataset.add) || {}));
});
// Another tab, or the Back button, may have changed the cart.
addEventListener('storage', e => {
  if (e.key !== CART_KEY) return;
  loadLines();
  if (drawer?.open && drawer.querySelector('[data-step2], .empty')) showProducts();
});
addEventListener('pageshow', e => { if (e.persisted) { loadLines(); sendUnsent(); } });
// An order that didn't arrive: now, when the customer comes back from WhatsApp, and when the phone is online again.
document.addEventListener('visibilitychange', () => { if (!document.hidden) sendUnsent(); });
addEventListener('online', sendUnsent);
sendUnsent();
