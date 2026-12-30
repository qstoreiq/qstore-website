// The only place that calculates money. The product page, the cart, the saved order and the WhatsApp text all use quote().
// No imports and no page access, so it can be tested alone.

export const NOT_A_PIECE = 'stands'; // a stand is an extra: it never counts toward free delivery, and joins an offer only when the owner chooses its department
const MONEY = 1000; // a step of an offer from this number up counts dinars, not pieces: nobody buys 1,000 pieces

/** "نينوى=3000; *=5000" → Map */
export function pairs(text) {
  const map = new Map();
  String(text || '').split(/[;؛\n]/).forEach(part => {
    const at = part.indexOf('=');
    if (at > 0) map.set(part.slice(0, at).trim(), part.slice(at + 1).trim());
  });
  return map;
}
export const list = text => String(text || '').split(/[,،]/).map(x => x.trim()).filter(Boolean);
const whole = v => (/^\d+$/.test(String(v ?? '').trim()) ? Number(v) : null);

/** The value for a governorate, or for "*". Without a governorate: only when every place has the same value. */
function byGov(text, gov) {
  const map = pairs(text);
  if (gov) return map.get(gov) ?? map.get('*') ?? '';
  return map.size === 1 ? map.get('*') ?? '' : '';
}
/** Delivery price in dinars, or null when it isn't known. */
export const deliveryFee = (settings, gov) => whole(byGov(settings.delivery_fees, gov));
/** "1-2", or ''. */
export const deliveryDays = (settings, gov) => byGov(settings.delivery_days, gov);

/** Groups the places that share a value: {base: '5000', others: [['6000', ['أربيل', …]]]} */
export function byPlace(text) {
  const map = pairs(text), base = map.get('*') ?? '', others = new Map();
  map.forEach((value, gov) => { if (gov !== '*' && value !== base) others.set(value, [...(others.get(value) || []), gov]); });
  return { base, others: [...others] };
}

const baghdadDay = now => new Date(now + 3 * 3600_000).toISOString().slice(0, 10);
/** An offer runs until the end of its last day in Baghdad, */
export const offerEnded = (settings, now = Date.now()) => !!settings.offer_ends && baghdadDay(now) > String(settings.offer_ends).slice(0, 10);
/** and not before its first day. */
export const offerWaits = (settings, now = Date.now()) => !!settings.offer_starts && baghdadDay(now) < String(settings.offer_starts).slice(0, 10);
/** Can it take anything off? A kind without its number is no offer, even when the Sheet names one. */
export const offerWorks = s => (s.offer_type === 'tiers' ? allSteps(s).length > 0 : s.offer_type === 'percent' ? whole(s.offer_value) > 0 : s.offer_type === 'third_free');
export const offerOn = (settings, now) => offerWorks(settings) && !offerWaits(settings, now) && !offerEnded(settings, now);

/** Did this product's price go down? Only a product with one price: the same rule as the crossed-out price on its card. */
export function isReduced(p) {
  const all = p.options?.length ? p.options.map(o => o.price) : [p.price_iqd], low = Math.min(...all);
  return Math.max(...all) === low && p.old_price_iqd > low;
}
/** One line for quote(). p = the product, or undefined when it is gone from the shop. */
export const lineOf = (p, price, qty) => ({ code: p?.code, category: p?.category, reduced: !!p && isReduced(p), price, qty });

/** Did the owner choose this product for the offer? p = a product, or a line from lineOf(). */
export function chosen(p, settings) {
  const only = list(settings.offer_categories);
  if (only.length ? !only.includes(p.category) : p.category === NOT_A_PIECE) return false;
  if (list(settings.offer_skip).includes(p.code)) return false;
  return !(settings.offer_skip_reduced === true && (p.reduced ?? isReduced(p)));
}
/** The same, while the offer is running. */
export const inOffer = (p, settings, now) => offerOn(settings, now) && chosen(p, settings);

/** A percentage in dinars, always a multiple of 250: the smallest note there is. */
const part = (sum, percent) => Math.ceil(sum * percent / 100 / 250) * 250;

/**
 * "2=5; 3=10; 4=3000" → [{from: 2, percent: 5}, {from: 3, percent: 10}, {from: 4, amount: 3000}], the smallest step first.
 * "50000=5; 100000=10" → the same with money: true. From 1,000 up a step counts the dinars of the order, below it counts pieces.
 * A value under 100 is a percentage: nobody gives a discount of 5 dinars. [] while no offer of this kind is on.
 */
export const offerSteps = (settings, now) => (settings.offer_type === 'tiers' && offerOn(settings, now) ? allSteps(settings) : []);
function allSteps(settings) {
  const steps = [...pairs(settings.offer_value)].map(([from, off]) => [whole(from), whole(off)]).filter(([from, off]) => from > 0 && off > 0)
    .map(([from, off]) => ({ from, money: from >= MONEY, ...(off < 100 ? { percent: off } : { amount: off }) })).sort((a, b) => a.from - b.from);
  return steps.filter(x => x.money === steps[0].money); // pieces or dinars, never both: nobody could follow that
}
const stepOff = (step, sum) => (step.percent ? part(sum, step.percent) : step.amount);
/** Is a step reached with these pieces? */
const reached = (step, prices, sum) => (step.money ? sum : prices.length) >= step.from;

function discountOf(prices, settings, now) {
  const sum = prices.reduce((a, b) => a + b, 0), value = settings.offer_value;
  let off;
  if (settings.offer_type === 'third_free') off = [...prices].sort((a, b) => a - b).slice(0, Math.min(Math.floor(prices.length / 3), whole(value) || Infinity)).reduce((a, b) => a + b, 0);
  else if (settings.offer_type === 'percent') off = part(sum, whole(value) || 0);
  else off = Math.max(0, ...offerSteps(settings, now).filter(step => reached(step, prices, sum)).map(step => stepOff(step, sum)));
  return Math.min(off, sum, whole(settings.offer_max) || Infinity); // never more than the pieces cost, or than the owner gives in one order
}

/**
 * lines: from lineOf(). gov: Arabic name, or ''. gift: is wrapping wanted?
 * Only for an order from a chat: unlisted = products that aren't on the site, [{price, qty}]: they count as pieces, but never in an offer.
 * agreed = a discount in dinars, on top of the offer. Both together are never more than the products.
 * → {pieces, products, discount, delivery, free, gift, total, freeLeft, freeLeftPieces, thirdIn, freePieces, counted, countedSum, step, next, most}
 * thirdIn = how many pieces are missing for the next free one, freePieces = how many are free. counted, countedSum = the pieces that take part in the offer and what they cost.
 * step = the step of the offer the customer reached, next = the one after it: {from, money, percent or amount}, or undefined.
 * most = the biggest discount of one order, once it is reached, or 0. From then on there is no next step and no next free piece to promise.
 * delivery is null while it isn't known: then total is without delivery.
 */
export function quote({ lines, gov = '', gift = false, unlisted = [], agreed = 0 }, settings = {}, now = Date.now()) {
  const units = [];
  // Free delivery follows the days of the offer, unless the owner lets it stay.
  const away = settings.free_delivery_stays !== true && (offerEnded(settings, now) || offerWaits(settings, now));
  let products = 0, pieces = 0;
  lines.forEach(l => {
    products += l.price * l.qty;
    if (l.category !== NOT_A_PIECE) pieces += l.qty;
    if (inOffer(l, settings, now)) for (let i = 0; i < l.qty; i++) units.push(l.price);
  });
  unlisted.forEach(l => { products += l.price * l.qty; pieces += l.qty; });
  const off = units.length ? discountOf(units, settings, now) : 0, most = whole(settings.offer_max) || 0, discount = Math.min(products, off + agreed);

  const needPieces = away ? 0 : whole(settings.free_delivery_pieces) || 0, needAmount = away ? 0 : whole(settings.free_delivery_from) || 0;
  const amount = products - discount;
  const free = !!(lines.length + unlisted.length) && ((needPieces > 0 && pieces >= needPieces) || (needAmount > 0 && amount >= needAmount));
  const delivery = free ? 0 : deliveryFee(settings, gov);
  const giftFee = gift ? whole(settings.gift_wrap_price) || 0 : 0;

  const limit = settings.offer_type === 'third_free' && units.length ? whole(settings.offer_value) || Infinity : 0, thirds = Math.floor(units.length / 3);
  const steps = offerSteps(settings, now), countedSum = units.reduce((a, b) => a + b, 0), got = step => reached(step, units, countedSum), full = most > 0 && off >= most;
  return {
    pieces, products, discount, delivery, free, gift: giftFee, total: amount + (delivery || 0) + giftFee,
    freeLeft: !free && needAmount > amount ? needAmount - amount : 0,
    freeLeftPieces: !free && needPieces > pieces ? needPieces - pieces : 0,
    thirdIn: thirds < limit && units.length % 3 && !full ? 3 - units.length % 3 : 0, freePieces: Math.min(thirds, limit),
    counted: units.length, countedSum, step: steps.findLast(got), next: full ? undefined : steps.find(x => !got(x)), most: full ? most : 0,
  };
}
