// The only place that calculates money. The product page, the cart, the saved order and the WhatsApp text all use quote().
// No imports and no page access, so it can be tested alone.

const NOT_A_PIECE = 'stands'; // a stand is an extra: it never counts toward an offer or free delivery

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
/** An offer runs until the end of its last day in Baghdad. */
export const offerEnded = (settings, now = Date.now()) => !!settings.offer_ends && baghdadDay(now) > String(settings.offer_ends).slice(0, 10);

/** Does this product take part in the running offer? */
export function inOffer(category, settings, now) {
  if (!settings.offer_type || offerEnded(settings, now) || category === NOT_A_PIECE) return false;
  const only = list(settings.offer_categories);
  return !only.length || only.includes(category);
}

function discountOf(prices, settings) {
  const sum = prices.reduce((a, b) => a + b, 0), value = settings.offer_value;
  if (settings.offer_type === 'third_free') {
    const free = Math.min(Math.floor(prices.length / 3), whole(value) || Infinity);
    return [...prices].sort((a, b) => a - b).slice(0, free).reduce((a, b) => a + b, 0);
  }
  if (settings.offer_type === 'percent') return Math.ceil(sum * (whole(value) || 0) / 100 / 250) * 250;
  if (settings.offer_type === 'tiers') {
    let best = 0;
    pairs(value).forEach((off, from) => { if (prices.length >= Number(from)) best = Math.max(best, whole(off) || 0); });
    return best;
  }
  return 0;
}

/**
 * lines: [{category, price, qty}]. gov: Arabic name, or ''. gift: is wrapping wanted?
 * Only for an order from a chat: unlisted = products that aren't on the site, [{price, qty}]: they count as pieces, but never in an offer.
 * agreed = a discount in dinars, on top of the offer. Both together are never more than the products.
 * → {pieces, products, discount, delivery, free, gift, total, freeLeft, freeLeftPieces, thirdLeft}
 * delivery is null while it isn't known: then total is without delivery.
 */
export function quote({ lines, gov = '', gift = false, unlisted = [], agreed = 0 }, settings = {}, now = Date.now()) {
  const ended = offerEnded(settings, now), units = [];
  let products = 0, pieces = 0;
  lines.forEach(l => {
    products += l.price * l.qty;
    if (l.category !== NOT_A_PIECE) pieces += l.qty;
    if (inOffer(l.category, settings, now)) for (let i = 0; i < l.qty; i++) units.push(l.price);
  });
  unlisted.forEach(l => { products += l.price * l.qty; pieces += l.qty; });
  const discount = Math.min(products, (units.length ? discountOf(units, settings) : 0) + agreed);

  const needPieces = ended ? 0 : whole(settings.free_delivery_pieces) || 0, needAmount = ended ? 0 : whole(settings.free_delivery_from) || 0;
  const amount = products - discount;
  const free = !!(lines.length + unlisted.length) && ((needPieces > 0 && pieces >= needPieces) || (needAmount > 0 && amount >= needAmount));
  const delivery = free ? 0 : deliveryFee(settings, gov);
  const giftFee = gift ? whole(settings.gift_wrap_price) || 0 : 0;

  const limit = settings.offer_type === 'third_free' ? whole(settings.offer_value) || Infinity : 0;
  return {
    pieces, products, discount, delivery, free, gift: giftFee, total: amount + (delivery || 0) + giftFee,
    freeLeft: !free && needAmount > amount ? needAmount - amount : 0,
    freeLeftPieces: !free && needPieces > pieces ? needPieces - pieces : 0,
    thirdLeft: limit > 0 && units.length % 3 === 2 && Math.floor(units.length / 3) < limit,
  };
}
