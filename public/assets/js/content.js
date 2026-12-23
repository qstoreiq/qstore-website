// Sentences built from the owner's Settings: delivery, days, opening the parcel, common questions. Also the sums and the steps of an order.
// Every price, day, phone and promise comes from the Sheet. When a value is empty, its sentence is left out.
import { t, pick, getLang, formatPrice, GOVERNORATES } from './i18n.js';
import { esc } from './data.js';
import { byPlace } from './pricing.js';
import { shopPhone, frame, tileStyle, sizeText } from './ui.js';

const en = () => getLang() === 'en';
const say = ([ar, english]) => (en() ? english : ar);
export const govName = gov => (en() && GOVERNORATES.find(g => g[0] === gov)?.[1]) || gov;
const and = list => (en() ? list.join(', ').replace(/, ([^,]+)$/, ' and $1') : list.join(' و'));

/** "1-2" → "يوم إلى يومين" / "1 to 2 days" */
export function daysText(value, inLang = getLang()) {
  const [a, b] = String(value || '').split('-').map(Number);
  if (!a) return '';
  if (inLang === 'en') return b > a ? `${a} to ${b} days` : `${a} day${a > 1 ? 's' : ''}`;
  const word = n => (n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? `${n} أيام` : `${n} يوم`);
  return b > a ? `${a <= 2 ? word(a) : a} إلى ${word(b)}` : word(a);
}

export function deliverySentence(s) {
  const { base, others } = byPlace(s.delivery_fees);
  if (!base && !others.length) return '';
  const rest = others.map(([fee, govs]) => say([`ول${and(govs.map(govName)).replace(/ و/g, ' ول')} ${formatPrice(fee)}`, `${formatPrice(fee)} to ${and(govs.map(govName))}`]));
  if (!rest.length) return say([`التوصيل ${formatPrice(base)} لكل المحافظات.`, `Delivery is ${formatPrice(base)} to every governorate.`]);
  return say([`التوصيل ${formatPrice(base)}، ${rest.join('، ')}.`, `Delivery is ${formatPrice(base)}, and ${rest.join(', ')}.`]);
}
export function daysSentence(s) {
  const { base, others } = byPlace(s.delivery_days);
  const rest = others.map(([days, govs]) => `${and(govs.map(govName))}: ${daysText(days)}`);
  return [base ? `${t('ship_days', { days: daysText(base) })}.` : '', rest.length ? `${rest.join('، ')}.` : ''].filter(Boolean).join(' ');
}

/** "2026-12-24" → "24 كانون الأول" / "24 December" */
export const dateWords = day => new Intl.DateTimeFormat(en() ? 'en-GB' : 'ar-IQ-u-nu-latn', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`));

/** What we promise about opening the parcel: {strong, text}, or null while the owner hasn't chosen. */
export function parcelPromise(s) {
  const key = { all: 'check_all', nineveh: 'check_nineveh', outside: 'check_outside' }[s.parcel_check];
  return key ? { strong: t(key), text: t(`${key}_text`, { phone: shopPhone(s) || t('no_phone') }) } : null;
}

/** [[question, answer], …]. The home page shows the first five. */
export function faq(s) {
  const promise = parcelPromise(s), phone = shopPhone(s) || t('no_phone');
  return [
    [['ما أعرف أرسم، أگدر أسويها؟', "I can't draw. Can I still do it?"], ['إي. كل مساحة بيها رقم، وكل رقم إله لون. تمشي ويا الأرقام وتطلع اللوحة.', 'Yes. Every area has a number, and every number has a color. Follow the numbers and the picture appears.']],
    [['الفرش والألوان وياها؟', 'Are the brushes and paints included?'], ['إي. لوحة الرسم بالأرقام تجي على إطار خشب، ويا الألوان والفرش.', 'Yes. A paint-by-numbers canvas comes on a wooden frame, with the paints and the brushes.']],
    [['شنو يجي بالعلبة؟', 'What comes in the box?'], ['مكتوب بصفحة كل منتج. وإذا شي مو وياها، مثل الستاند، نكتبه بوضوح.', "It's written on every product's page. If something isn't included, like the stand, we say so clearly."]],
    [['شكد التوصيل؟ وشوكت يوصل؟', 'How much is delivery, and when does it arrive?'], [deliverySentence(s), daysSentence(s)].filter(Boolean).join(' ') || `${t('delivery_ask')}.`],
    promise && [['أگدر أفتح الطلب قبل ما أدفع؟', 'Can I open the order before I pay?'], `${promise.strong} ${promise.text}`],
    [['شلون أدفع؟', 'How do I pay?'], ['نقداً، من يوصلك الطلب.', 'In cash, when your order arrives.']],
    [['إذا بيه خلل أو قطعة ناقصة؟', 'What if something is damaged or missing?'], [`اتصل على ${phone} أو راسلنا بالواتساب ويا صورة، ونحلها وياك.`, `Call ${phone} or message us on WhatsApp with a photo, and we'll sort it out with you.`]],
    s.gift_on !== false && [['أگدر أدزها هدية لشخص ثاني؟', 'Can I send it to someone else as a gift?'], ['إي. اكتب اسمه وعنوانه ورقمه، وعلّم على «هذا الطلب هدية». السعر ما ينكتب بالعلبة.', 'Yes. Enter their name, address and number, and tick "This order is a gift". The price stays out of the box.']],
  ].filter(Boolean).map(([q, a]) => [say(q), Array.isArray(a) ? say(a) : a]);
}

/* ---------- An order ---------- */

export function orderNumber(now = new Date()) {
  const two = n => String(n).padStart(2, '0');
  const date = two(now.getFullYear() % 100) + two(now.getMonth() + 1) + two(now.getDate());
  return `QS-${date}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
}
/** The secret in the address of the order's own page. Nobody can guess it. */
export const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => '23456789abcdefghjkmnpqrstuvwxyz'[n % 31]).join('');

/**
 * What is saved about the products. list: [{code, name_ar, option, size, qty, price, photo}]; a product that isn't on the site has no code.
 * items = the text in the Sheet. lines = for the order's own page: what to pack, with its photo.
 */
export const orderParts = list => ({
  items: list.map(l => `${l.name_ar}${l.option ? ` (${l.option})` : ''} × ${l.qty} = ${formatPrice(l.price * l.qty, 'ar')}`).join('\n'),
  codes: list.filter(l => l.code).map(l => `${l.code}x${l.qty}`).join(', '),
  pieces: list.reduce((n, l) => n + l.qty, 0),
  lines: list.map(l => ({ c: l.code || '', n: l.name_ar, s: l.option || l.size || '', q: l.qty, u: l.price, p: l.photo || '' })),
});

/** Products, discount, delivery, gift, total. The same rows in the cart, on the order page and in the admin. unknown = what stands there without a delivery price. */
export function sumRows(q, gov, unknown = t('delivery_ask')) {
  const row = (label, value, cls = '') => `<div class="${cls}"><dt>${label}</dt><dd>${value}</dd></div>`;
  return row(t('sum_products'), formatPrice(q.products))
    + (q.discount ? row(t('sum_discount'), formatPrice(q.discount), 'sum-off') : '')
    + row(t('sum_delivery') + (gov ? ` (${esc(govName(gov))})` : ''), q.free ? t('free_done') : q.delivery !== null ? formatPrice(q.delivery) : `<span class="soft-value">${unknown}</span>`)
    + (q.gift ? row(t('sum_gift'), formatPrice(q.gift)) : '')
    + row(t(q.delivery === null ? 'sum_total_without' : 'sum_total'), formatPrice(q.total), 'sum-total');
}
/** The same for an order that is already in the Sheet: the saved amounts, nothing is calculated. */
export const savedSums = o => `<dl class="sum">${sumRows({ products: o.products_total, discount: o.discount, delivery: o.delivery === '' ? null : o.delivery, free: o.delivery === 0, gift: o.gift_fee, total: o.total }, o.gov)}</dl>`;

/** What is in a saved order: photo, name, code, size, quantity and the price of one. products and categories bring the English name and the colour. */
export function savedLines(o, products = [], categories = []) {
  if (!o.lines?.length) return `<p class="order-items">${sizeText(o.items)}</p>`; // an order from before the photos
  return `<div class="order-lines">${o.lines.map(l => {
    const p = products.find(x => x.code === l.c), color = categories.find(c => c.slug === p?.category)?.color;
    return `<div class="line" style="${tileStyle(color)}">${frame(l.p || p?.photos?.[0], l.c ? p?.category : 'supplies', { sizes: '116px', widths: [200, 400] })}<div>
      <p class="line-name">${esc(pick({ name_ar: l.n, name_en: p?.name_en }, 'name'))}</p>
      <p class="card-meta">${[l.c && `<bdi>${esc(l.c)}</bdi>`, l.s && sizeText(l.s)].filter(Boolean).join(' · ')}</p>
      <p>${t('quantity')}: <b class="num">${l.q}</b></p>
      <p class="num"><b>${l.q > 1 ? t('op_each', { price: formatPrice(l.u) }) : formatPrice(l.u)}</b></p></div></div>`;
  }).join('')}</div>`;
}

export const STEPS = ['new', 'confirmed', 'packed', 'shipped', 'delivered'];
export const rank = step => (STEPS.includes(step) ? STEPS.indexOf(step) : STEPS.length); // returned and cancelled come after everything
/** The way an order went, always in the right order: going back to a step takes the later ones away. → [{step, at}, …], the last one is where it is now. */
export function orderPath({ created_at, status }, history) {
  const start = { step: 'new', at: created_at }, all = history.at(-1)?.step === status ? history : [...history, { step: status, at: '' }]; // changed by hand in the Sheet
  return all.reduce((path, x) => {
    const before = path.findIndex(p => p.step === x.step);
    return before >= 0 ? path.slice(0, before + 1) : [...path.filter(p => rank(p.step) < rank(x.step)), x];
  }, [start]);
}
