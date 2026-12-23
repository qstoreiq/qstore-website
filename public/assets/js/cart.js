// Cart state, cart drawer (2 steps) and the WhatsApp order message.
// Importing this file is enough: it listens for the header cart button and the + buttons.
import { t, pick, getLang, formatPrice, GOVERNORATES } from './i18n.js';
import { loadCatalog, westernDigits, esc } from './data.js';
import { icon, pill, toast, copyText, shopPhone, openDrawer, setCartCount, waUrl, coverImg, tileStyle, sizeText, emptyState, productUrl } from './ui.js';

const CART_KEY = 'qs_cart', CUSTOMER_KEY = 'qs_customer', VISITOR_KEY = 'qs_visitor', MAX_QTY = 99;

const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode or full */ } };

/* ---------- State ---------- */
// line: {code, option, qty, price, name_ar, name_en}. price/name = what the customer last saw.
let lines = [];
let products = [], categories = [];
let notes = ''; // kept while the page is open, not reused for the next order

function loadLines() {
  const saved = read(CART_KEY, []);
  lines = Array.isArray(saved) ? saved.filter(l => l?.code && l.qty > 0) : [];
  setCartCount(lines.reduce((n, l) => n + l.qty, 0));
}
function saveLines() {
  write(CART_KEY, lines);
  setCartCount(lines.reduce((n, l) => n + l.qty, 0));
}

/** Current price of a product + option, or null when it can't be bought. */
function currentPrice(code, option) {
  const p = products.find(x => x.code === code);
  if (!p || p.in_stock === false) return null;
  if (!p.options?.length) return option ? null : p.price_iqd;
  return p.options.find(o => o.label === option)?.price ?? null;
}

export function addToCart(code, option = '', qty = 1) {
  const p = products.find(x => x.code === code);
  const price = currentPrice(code, option);
  if (price === null) return;
  const line = lines.find(l => l.code === code && l.option === option);
  if (line) line.qty = Math.min(MAX_QTY, line.qty + qty);
  else lines.push({ code, option, qty: Math.min(MAX_QTY, qty), price, name_ar: p.name_ar, name_en: p.name_en || '' });
  saveLines();
  toast(t('added'));
}

/** Matches the cart to the catalog. Returns sentences telling the customer what changed. */
function recheck() {
  const changes = [];
  lines = lines.filter(l => {
    const price = currentPrice(l.code, l.option);
    const name = pick(l, 'name');
    if (price === null) { changes.push(t('item_gone', { name })); return false; }
    if (price !== l.price) { changes.push(t('price_changed', { name, price: formatPrice(price) })); l.price = price; }
    return true;
  });
  if (changes.length) saveLines();
  return changes;
}

const total = () => lines.reduce((sum, l) => sum + l.price * l.qty, 0);

/* ---------- WhatsApp order message (always Arabic) ---------- */
const arPrice = n => `${Number(n).toLocaleString('en-US')} د.ع`;
const oneLine = s => String(s || '').replace(/\s+/g, ' ').trim();
const LRM = '\u200E'; // invisible mark: without it WhatsApp shows 40×50 as 50×40 after Arabic text

function orderNumber(now = new Date()) {
  const two = n => String(n).padStart(2, '0');
  const date = two(now.getFullYear() % 100) + two(now.getMonth() + 1) + two(now.getDate());
  return `QS-${date}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
}

export function orderMessage(number, customer) {
  const items = lines.map(l => {
    const p = products.find(x => x.code === l.code);
    const category = categories.find(c => c.slug === p?.category);
    return [
      `• ${category ? `${category.name_ar} - ` : ''}${l.name_ar}`,
      `  الكود: ${l.code}`,
      ...(l.option ? [`  القياس: ${LRM}${l.option}`] : []),
      `  العدد: ${l.qty}`,
      `  السعر: ${arPrice(l.price * l.qty)}`,
    ].join('\n');
  });
  return [
    `طلب جديد من موقع QStore\nرقم الطلب: ${number}`,
    ...items,
    `المجموع: ${arPrice(total())}\nرسوم التوصيل تنحسب بعدين`,
    [`الاسم: ${oneLine(customer.name)}`, `الهاتف: ${customer.phone}`, `المحافظة: ${customer.gov}`,
      `العنوان: ${oneLine(customer.area)}`, `ملاحظات: ${oneLine(customer.notes) || '-'}`,
      ...(getLang() === 'en' ? ['لغة الزبون: إنكليزي'] : [])].join('\n'),
  ].join('\n\n');
}

/** "٠٧٧٠ ١٢٣ ٤٥٦٧" or "+964 770…" → "07701234567". */
export const cleanPhone = s => westernDigits(s).replace(/\D/g, '').replace(/^(00)?9640?/, '0');

/* ---------- Drawer ---------- */
let drawer = null;

const stepsHead = n => `<ol class="steps">${[t('step_products'), t('step_delivery')].map((label, i) =>
  `<li${i + 1 === n ? ' aria-current="step"' : ''}>${i + 1} · ${label}</li>`).join('')}</ol>`;
const notice = changes => changes.length
  ? `<div class="notice" role="alert"><b>${t('cart_changed')}</b><ul>${changes.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : '';
const totalHtml = () => `<p class="total num"><span>${t('subtotal')}</span><span>${formatPrice(total())}</span></p><p class="note">${t('delivery_later')}</p>`;

function setView(body, foot) {
  drawer.querySelector('.drawer-body').innerHTML = body;
  drawer.querySelector('.drawer-foot').innerHTML = foot;
}
const toTop = () => { drawer.querySelector('.drawer-body').scrollTop = 0; };

function showProducts(changes = []) {
  changes = [...changes, ...recheck()]; // every line below is buyable after this
  if (!lines.length) {
    setView(notice(changes) + emptyState(t('cart_empty'), pill(t('shop_categories'), { href: '/#categories', attrs: 'data-close' })), '');
    return;
  }
  setView(stepsHead(1) + notice(changes) + lines.map((l, i) => {
    const p = products.find(x => x.code === l.code);
    const c = categories.find(x => x.slug === p.category);
    return `<div class="line" style="${tileStyle(c?.color)}"><a class="line-photo" href="${productUrl(p)}" tabindex="-1" aria-hidden="true">${coverImg(p, c, '76px')}</a><div>
      <p class="line-name"><a href="${productUrl(p)}">${esc(pick(p, 'name'))}</a></p>
      <p class="card-meta"><bdi>${esc(l.code)}</bdi>${l.option ? ` · ${sizeText(l.option)}` : ''}</p>
      <p class="num">${formatPrice(l.price * l.qty)}</p>
      <div class="line-row">${stepper(l.qty, i)}<button type="button" class="line-remove" data-remove="${i}">${t('remove')}</button></div></div></div>`;
  }).join(''), totalHtml() + pill(t('continue_delivery'), { attrs: 'data-step2' }));
}

/** − 1 + control. Buttons carry data-qty="1|-1" and data-i. */
export const stepper = (qty, i = 0) => `<span class="stepper" role="group" aria-label="${t('quantity')}">
  <button type="button" data-qty="1" data-i="${i}" aria-label="${t('increase')}"${qty >= MAX_QTY ? ' disabled' : ''}>${icon('plus')}</button><output>${qty}</output>
  <button type="button" data-qty="-1" data-i="${i}" aria-label="${t('decrease')}"${qty <= 1 ? ' disabled' : ''}>${icon('minus')}</button></span>`;

function showDelivery(changes = []) {
  const c = read(CUSTOMER_KEY, {});
  const en = getLang() === 'en' ? 1 : 0;
  const field = (name, label, control) => `<div class="field"><label for="f-${name}">${label}</label>${control}<p class="field-error" id="e-${name}" hidden></p></div>`;
  const attrs = name => `id="f-${name}" name="${name}" aria-describedby="e-${name}"`;
  setView(`${stepsHead(2)}${notice(changes)}<form novalidate>
    ${field('name', t('f_name'), `<input ${attrs('name')} autocomplete="name" maxlength="80" required value="${esc(c.name)}">`)}
    ${field('phone', t('f_phone'), `<input ${attrs('phone')} type="tel" autocomplete="tel" maxlength="24" required placeholder="07XXXXXXXXX" value="${esc(c.phone)}">`)}
    ${field('gov', t('f_gov'), `<select ${attrs('gov')} required><option value="">${t('f_gov_ph')}</option>${GOVERNORATES.map(g => `<option value="${g[0]}"${g[0] === c.gov ? ' selected' : ''}>${g[en]}</option>`).join('')}</select>`)}
    ${field('area', t('f_area'), `<input ${attrs('area')} autocomplete="street-address" maxlength="200" required value="${esc(c.area)}">`)}
    ${field('notes', `${t('f_notes')} <small>(${t('optional')})</small>`, `<textarea ${attrs('notes')} maxlength="500">${esc(notes)}</textarea>`)}</form>`,
  `${totalHtml()}${pill(t('send_order'), { attrs: 'data-send' })}<button type="button" class="line-remove" data-step1>${t('back_products')}</button>`);
}

function formValues() {
  const f = drawer.querySelector('form').elements;
  return { name: oneLine(f.name.value), phone: cleanPhone(f.phone.value), gov: f.gov.value, area: oneLine(f.area.value), notes: f.notes.value };
}

function saveForm() {
  const { notes: n, ...customer } = formValues();
  notes = n;
  write(CUSTOMER_KEY, customer);
}

/** Shows messages under wrong fields. Returns true when everything is fine. */
function validate(v) {
  const bad = { name: !v.name, phone: !/^07\d{9}$/.test(v.phone), gov: !v.gov, area: !v.area };
  for (const [name, wrong] of Object.entries(bad)) {
    const input = drawer.querySelector(`#f-${name}`), error = drawer.querySelector(`#e-${name}`);
    input.toggleAttribute('aria-invalid', wrong);
    if (wrong) input.setAttribute('aria-invalid', 'true');
    error.hidden = !wrong;
    error.textContent = wrong ? t(`err_${name}`) : '';
  }
  drawer.querySelector('[aria-invalid="true"]')?.focus();
  return !Object.values(bad).some(Boolean);
}

/** A random id for this phone. It only stops one visitor from sending hundreds of orders. */
function visitorId() {
  let id = read(VISITOR_KEY, '');
  if (!id) write(VISITOR_KEY, id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36));
  return id;
}

/** Puts the order in our Sheet even if the customer never presses send in WhatsApp. Never waits for the answer. */
function saveOrder(number, customer) {
  const order = {
    order_no: number, name: customer.name, phone: customer.phone, gov: customer.gov, area: customer.area, notes: oneLine(customer.notes),
    items: lines.map(l => `${l.name_ar}${l.option ? ` (${l.option})` : ''} × ${l.qty} = ${arPrice(l.price * l.qty)}`).join('\n'),
    codes: lines.map(l => `${l.code}x${l.qty}`).join(', '), pieces: lines.reduce((n, l) => n + l.qty, 0),
    products_total: total(), discount: 0, delivery: '', gift_fee: 0, total: total(), lang: getLang(), visitor: visitorId(),
  };
  try { navigator.sendBeacon('/api/order', JSON.stringify(order)); } catch { /* WhatsApp still opens */ }
}

// Everything here is synchronous: iPhone blocks WhatsApp if we wait for anything after the tap.
function send() {
  const customer = formValues();
  saveForm();
  if (!validate(customer)) return;
  const changes = recheck();
  if (changes.length) { // let the customer see the change before sending
    if (lines.length) showDelivery(changes); else showProducts(changes);
    toTop();
    return;
  }
  const number = orderNumber(), url = waUrl(orderMessage(number, customer));
  orderText = orderMessage(number, customer);
  saveOrder(number, customer);
  if (url) window.open(url, '_blank', 'noopener');
  setView(`<div class="done">${url ? emptyState(t('order_ready')) : cantOpen()}<p class="num">${t('order_no')}: <bdi>${number}</bdi></p>
      ${url ? `<a class="text-link" href="${esc(url)}" target="_blank" rel="noopener">${t('wa_not_open')}</a><details class="more-fields"><summary>${t('wa_problem')}</summary>${cantOpen()}</details>` : ''}</div>`,
  `${pill(t('empty_cart'), { kind: 'secondary', attrs: 'data-empty' })}<button type="button" class="line-remove" data-step1>${t('back_cart')}</button>`);
  toTop();
}

let orderText = '';
/** WhatsApp didn't open: say what to do, with our number and a button that copies the order. */
const cantOpen = () => `<div class="notice"><p>${esc(shopPhone() ? t('err_whatsapp', { phone: shopPhone() }) : t('err_whatsapp_no_phone')).replace(/0\d{10}/, '<a href="tel:$&"><bdi dir="ltr">$&</bdi></a>')}</p>
  ${pill(t('copy_order'), { kind: 'secondary', attrs: 'data-copy-order' })}</div>`;

/** Fetches the newest catalog in the background while the customer fills the form. */
async function refresh() {
  try { ({ products, categories } = await loadCatalog({ network: true })); } catch { /* keep what we have */ }
}

function onClick(e) {
  const hit = sel => e.target.closest(sel);
  const qty = hit('[data-qty]'), remove = hit('[data-remove]');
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
  } else if (hit('[data-step2]')) { showDelivery(); toTop(); refresh(); }
  else if (hit('[data-step1]')) { showProducts(); toTop(); }
  else if (hit('[data-send]')) send();
  else if (hit('[data-copy-order]')) copyText(orderText);
  else if (hit('[data-empty]')) { lines = []; notes = ''; saveLines(); showProducts(); }
}

function openCart() {
  if (!products.length) return;
  drawer = openDrawer({ title: t('your_cart'), body: '', cls: 'cart-drawer' });
  drawer.addEventListener('click', onClick);
  drawer.addEventListener('input', e => { if (e.target.form) saveForm(); });
  drawer.addEventListener('submit', e => e.preventDefault());
  showProducts();
}

/* ---------- Wiring ---------- */
document.addEventListener('qs:catalog', e => { ({ products, categories } = e.detail); loadLines(); });
document.addEventListener('qs:cart', openCart);
document.addEventListener('click', e => {
  const add = e.target.closest('[data-add]');
  if (add) addToCart(add.dataset.add);
});
// Another tab, or the Back button, may have changed the cart.
addEventListener('storage', e => {
  if (e.key !== CART_KEY) return;
  loadLines();
  if (drawer?.open && drawer.querySelector('[data-step2], .empty')) showProducts();
});
addEventListener('pageshow', e => { if (e.persisted) loadLines(); });
