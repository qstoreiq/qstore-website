// Sentences built from the owner's Settings: delivery, days, opening the parcel, common questions.
// Every price, day, phone and promise comes from the Sheet. When a value is empty, its sentence is left out.
import { t, getLang, formatPrice, GOVERNORATES } from './i18n.js';
import { byPlace } from './pricing.js';
import { shopPhone } from './ui.js';

const en = () => getLang() === 'en';
const say = ([ar, english]) => (en() ? english : ar);
export const govName = gov => (en() && GOVERNORATES.find(g => g[0] === gov)?.[1]) || gov;
const and = list => (en() ? list.join(', ').replace(/, ([^,]+)$/, ' and $1') : list.join(' و'));

/** "1-2" → "يوم إلى يومين" / "1 to 2 days" */
export function daysText(value) {
  const [a, b] = String(value || '').split('-').map(Number);
  if (!a) return '';
  if (en()) return b > a ? `${a} to ${b} days` : `${a} day${a > 1 ? 's' : ''}`;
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
