// The small server in front of the site (Cloudflare Worker "qstore").
// Only the paths in wrangler.jsonc > run_worker_first come here. Everything else is a plain file and free.
import { APPS_SCRIPT_URL, SITE_URL } from '../public/assets/js/config.js';
import { ring, phones, publicKey } from './push.js';

const MAX_AGE = 60_000; // a catalog copy older than this is refreshed in the background
const SHARE_IMAGE = '/assets/img/share.jpg';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), path = url.pathname;
    try {
      if (path === '/api/catalog') return await catalogResponse(url, env, ctx);
      if (path === '/api/order') return await order(request, env, ctx);
      if (path === '/api/miss') return await miss(request, env, ctx);
      if (path === '/api/push') return await team(request, url, env);
      if (path === '/api/late') return await late(request, url, env);
      if (path === '/api/notify') return await notify(request, url, env);
      if (path.startsWith('/api/o/')) return await orderData(request, url, env, ctx);
      if (path.startsWith('/o/')) return await orderPage(request, url, env);
      if (path.startsWith('/img/')) return await linkPicture(url, env, ctx);
      if (path.startsWith('/p/') || path.startsWith('/c/')) return await page(request, url, env, ctx);
      if (path === '/sitemap.xml') return await sitemap(url, env, ctx);
      if (path === '/robots.txt') return robots(url);
      const moved = oldAddress(url);
      if (moved) return Response.redirect(new URL(moved, url), 301);
    } catch (err) {
      console.error(path, err);
      if (path.startsWith('/api/')) return json({ ok: false, error: 'server' }, 500);
    }
    return env.ASSETS.fetch(request); // the friendly 404 page, or the plain file
  },
};

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json;charset=utf-8', 'Cache-Control': 'no-store' } });
const scriptUrl = env => env.APPS_SCRIPT_URL || APPS_SCRIPT_URL;
/** Only the real address may be found by search engines, never a preview link. */
const isLive = url => !/\.workers\.dev$|^localhost$|^127\./.test(url.hostname);

/* ---------- Catalog: always answer with the last good copy ---------- */

const copyKey = url => new Request(new URL('/__catalog-copy', url));
let refreshing = null; // one refresh at a time in this instance

async function keep(url, text, at) {
  await caches.default.put(copyKey(url), new Response(text, { headers: { 'Cache-Control': 'public, max-age=604800', 'X-At': String(at) } }));
}

/** → {text, at} or null. Cloudflare's cache first, KV as the spare. */
async function readCopy(url, env) {
  const hit = await caches.default.match(copyKey(url));
  if (hit) return { text: await hit.text(), at: Number(hit.headers.get('X-At')) || 0 };
  const text = await env.KV.get('catalog');
  return text ? { text, at: 0 } : null;
}

// "version" changes on every save, even when nothing a customer sees has changed.
const withoutVersion = text => text.replace(/"version":"[^"]*",?/, '');

/** Asks Google for the newest catalog. KV is written only when something changed (free plan: 1,000 writes a day). */
function refresh(url, env) {
  refreshing ||= (async () => {
    const res = await fetch(`${scriptUrl(env)}?action=catalog&all=1`, { signal: AbortSignal.timeout(25_000) });
    const text = await res.text(), data = JSON.parse(text); // Google can answer with an error page: then this throws
    if (!data.ok || !Array.isArray(data.products)) throw new Error(`Bad catalog: ${data.error || res.status}`);
    const saved = await env.KV.get('catalog');
    if (!saved || withoutVersion(saved) !== withoutVersion(text)) await env.KV.put('catalog', text);
    const copy = { text, at: Date.now() };
    await keep(url, text, copy.at);
    return copy;
  })().finally(() => { refreshing = null; });
  return refreshing;
}

async function catalogCopy(url, env, ctx, { fresh = false, newerThan = 0 } = {}) {
  const copy = await readCopy(url, env);
  if (!copy) return refresh(url, env);
  const age = Date.now() - copy.at;
  if ((fresh && age > 5000) || (newerThan && age > newerThan)) return refresh(url, env).catch(() => copy);
  if (fresh) ctx.waitUntil(scheduler.wait(5000 - age).then(() => refresh(url, env)).catch(quiet)); // asked twice in 5 seconds
  else if (age > MAX_AGE) {
    // Marked as checked first, so other visitors don't all start a refresh.
    ctx.waitUntil(keep(url, copy.text, Date.now() - MAX_AGE / 2).then(() => refresh(url, env)).catch(quiet));
  }
  return copy;
}
const quiet = err => console.warn('Refresh failed, the last good copy stays:', err.message);

async function catalogResponse(url, env, ctx) {
  const fresh = url.searchParams.get('fresh') === '1';
  let copy;
  try { copy = await catalogCopy(url, env, ctx, { fresh }); } catch (err) { console.error(err); return json({ ok: false, error: 'catalog' }, 503); }
  return new Response(copy.text, { headers: { 'Content-Type': 'application/json;charset=utf-8', 'Cache-Control': fresh ? 'no-store' : 'public, max-age=60' } });
}

/* ---------- Product and category pages with their own link preview ---------- */

const iqd = n => `${Number(n).toLocaleString('en-US')} د.ع`;
const lowest = p => (p.options?.length ? Math.min(...p.options.map(o => o.price)) : p.price_iqd);
const attr = value => ({ element(el) { el.setAttribute('content', value); } });

async function page(request, url, env, ctx) {
  const isProduct = url.pathname.startsWith('/p/');
  const raw = decodeURIComponent(url.pathname.slice(3)).replace(/\/$/, ''), id = isProduct ? raw.toUpperCase() : raw.toLowerCase();
  if (raw !== id || url.pathname.endsWith('/')) return Response.redirect(new URL(`${isProduct ? '/p/' : '/c/'}${encodeURIComponent(id)}${url.search}`, url), 301);

  const shell = await env.ASSETS.fetch(new Request(new URL(isProduct ? '/product' : '/category', url)));
  const find = text => { const data = JSON.parse(text); return { data, row: isProduct ? data.products.find(p => p.code.toUpperCase() === id) : data.categories.find(c => c.slug === id) }; };
  let found;
  try {
    found = find((await catalogCopy(url, env, ctx)).text);
    if (!found.row) found = find((await catalogCopy(url, env, ctx, { newerThan: 30_000 })).text); // maybe added a moment ago
  } catch (err) { console.error(err); }

  const headers = { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'public, max-age=60', ...(isLive(url) ? {} : { 'X-Robots-Tag': 'noindex' }) };
  if (!found) return new Response(shell.body, { headers }); // no catalog at all: the page itself says so
  if (!found.row) return new Response(shell.body, { status: 404, headers });

  const { data, row } = found, address = `${isLive(url) ? SITE_URL : url.origin}${url.pathname}`; // the same page on www counts as this one
  const category = isProduct ? data.categories.find(c => c.slug === row.category) : row;
  const photo = (isProduct ? row.photos?.[0] : row.photo) || category?.photo;
  const title = `${row.name_ar} | QStore`;
  const text = isProduct
    ? [row.options?.length > 1 && lowest(row) !== Math.max(...row.options.map(o => o.price)) ? `من ${iqd(lowest(row))}` : iqd(lowest(row)), row.in_stock === false ? 'نفد' : '', row.short_ar || row.desc_ar || category?.name_ar].filter(Boolean).join(' · ')
    : row.blurb_ar || 'تصفح المنتجات واطلب بالواتساب.';
  const description = text.replace(/\s+/g, ' ').slice(0, 200);
  const image = photo ? pictureUrl(url, photo) : `${url.origin}${SHARE_IMAGE}`;
  const drop = { element(el) { if (photo) el.remove(); } }; // the fixed 1200×630 belongs to the general picture

  let head = `<link rel="canonical" href="${encodeURI(address)}">`;
  // The first photos start loading with the page, not after its scripts. Same order and sizes as recommended(), productCard() and product.js.
  const shown = isProduct ? [row] : data.products.filter(p => p.category === id && p.in_stock !== false)
    .sort((a, b) => Boolean(b.featured) - Boolean(a.featured) || String(b.created_at || '').localeCompare(String(a.created_at || ''))).slice(0, 2);
  head += shown.map(p => p.photos?.[0]).filter(Boolean).map(x => preloadPhoto(x, isProduct)).join('');
  if (isProduct) {
    const prices = row.options?.length ? row.options.map(o => o.price) : [row.price_iqd];
    const offer = { priceCurrency: 'IQD', availability: `https://schema.org/${row.in_stock === false ? 'OutOfStock' : 'InStock'}`, url: address };
    const ld = {
      '@context': 'https://schema.org', '@type': 'Product', name: row.name_ar, sku: row.code, image, ...(row.desc_ar ? { description: row.desc_ar } : {}),
      brand: { '@type': 'Brand', name: 'QStore' },
      offers: prices.length > 1 ? { '@type': 'AggregateOffer', lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: prices.length, ...offer } : { '@type': 'Offer', price: prices[0], ...offer },
    };
    head += `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
  }
  return new HTMLRewriter()
    .on('title', { element(el) { el.setInnerContent(title); } })
    .on('meta[name="description"]', attr(description))
    .on('meta[property="og:type"]', attr(isProduct ? 'product' : 'website'))
    .on('meta[property="og:title"]', attr(title))
    .on('meta[property="og:description"]', attr(description))
    .on('meta[property="og:image"]', attr(image))
    .on('meta[property="og:url"]', attr(address))
    .on('meta[property="og:image:width"]', drop)
    .on('meta[property="og:image:height"]', drop)
    .on('head', { element(el) { el.append(head, { html: true }); } })
    .transform(new Response(shell.body, { headers }));
}

function preloadPhoto(photo, large) {
  const start = '<link rel="preload" as="image" fetchpriority="high"', safe = s => s.replace(/[&"<>]/g, c => `&#${c.charCodeAt(0)};`);
  if (/^https?:/.test(photo)) return `${start} href="${safe(photo)}">`;
  const [widths, sizes] = large ? [[600, 800, 1200], '(min-width:900px) 570px, 92vw'] : [[400, 600, 800], '(min-width:1024px) 270px, (min-width:700px) 31vw, 46vw'];
  return `${start} imagesrcset="${widths.map(w => `https://lh3.googleusercontent.com/d/${encodeURIComponent(photo)}=w${w}-rw ${w}w`).join(', ')}" imagesizes="${sizes}">`;
}

// "s" for small. Phones keep a picture for a month, so another size needs another address. The one without "s" still works.
const pictureUrl = (url, photo) => (/^https:/.test(photo) ? photo : `${url.origin}/img/s/${encodeURIComponent(photo)}.jpg`);

/** JPEG for link previews only (WhatsApp can't read every format). Only photos that are in the catalog. */
async function linkPicture(url, env, ctx) {
  const id = decodeURIComponent(url.pathname.split('/').pop()).replace(/\.jpg$/, ''), general = () => Response.redirect(new URL(SHARE_IMAGE, url), 302);
  if (!/^[\w-]{10,80}$/.test(id)) return general();
  const key = new Request(new URL(`/img/s/${id}.jpg`, url)), saved = await caches.default.match(key);
  if (saved) return saved;
  const data = JSON.parse((await catalogCopy(url, env, ctx)).text);
  const known = data.products.some(p => p.photos?.includes(id)) || data.categories.some(c => c.photo === id);
  if (!known) return general();
  let res;
  for (const width of [800, 600, 400]) { // WhatsApp's guide allows 600 KB, but many shops report that it shows nothing above 300
    await res?.body?.cancel();
    res = await fetch(`https://lh3.googleusercontent.com/d/${id}=w${width}-rj`, { signal: AbortSignal.timeout(10_000) });
    if (!(Number(res.headers.get('Content-Length')) > 250_000)) break;
  }
  if (!res.ok || !(res.headers.get('Content-Type') || '').startsWith('image/')) return general();
  const picture = new Response(res.body, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=2592000' } });
  ctx.waitUntil(caches.default.put(key, picture.clone()));
  return picture;
}

/* ---------- A customer's own order: /o/<secret>-<code of the first product> ---------- */

/**
 * The page comes without the order. Only the photo of the first product is in its tags, for the link preview in WhatsApp.
 * WhatsApp waits for about 3 seconds, so this never asks Google.
 */
async function orderPage(request, url, env) {
  const [, token, code = ''] = url.pathname.match(/^\/o\/([^-]+)(?:-(.+))?$/) || [];
  if (!TOKEN.test(token)) return env.ASSETS.fetch(request); // the friendly 404 page
  const shell = await env.ASSETS.fetch(new Request(new URL('/order', url)));
  const headers = { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'private, no-cache', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' };
  let product;
  try {
    const wanted = decodeURIComponent(code).toUpperCase(), copy = await readCopy(url, env);
    product = copy && JSON.parse(copy.text).products.find(p => p.code.toUpperCase() === wanted);
  } catch (err) { console.error('Order preview:', err.message); }
  // WhatsApp wants the page's own address in its tags. Whoever reads it here came from that address.
  const photo = product?.photos?.[0], own = `${isLive(url) ? SITE_URL : url.origin}/o/${token}${product ? `-${encodeURIComponent(product.code)}` : ''}`;
  const tags = new HTMLRewriter().on('meta[property="og:url"]', attr(own));
  if (photo) {
    const drop = { element(el) { el.remove(); } }; // the fixed 1200×630 belongs to the general picture
    tags.on('meta[property="og:image"]', attr(pictureUrl(url, photo))).on('meta[property="og:image:width"]', drop).on('meta[property="og:image:height"]', drop);
  }
  return tags.transform(new Response(shell.body, { headers }));
}

/** A customer sees where an order is only while the owner's switch is on: it needs a team that keeps every step up to date. */
async function canFollow(url, env) {
  const copy = await readCopy(url, env);
  return !!copy && JSON.parse(copy.text).settings.track_on === true;
}

/** What the script lets out about one order. Kept for 30 seconds, so an open page doesn't ask Google every time. */
async function orderData(request, url, env, ctx) {
  const token = url.pathname.slice('/api/o/'.length), none = () => json({ ok: false, error: 'not_found' }, 404);
  const { success } = await env.PAGE_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
  if (!success) return json({ ok: false, error: 'slow_down' }, 429);
  if (!TOKEN.test(token)) return none();
  const key = new Request(new URL(`/__order/${token}`, url)), kept = await caches.default.match(key);
  if (kept) return json(await kept.json());
  let answer;
  try { answer = await askScript(env, { action: 'orderPage', token, key: env.ORDER_KEY }); } catch (err) { console.warn('Order page:', err.message); }
  if (answer?.error === 'not_found') return none();
  if (!answer?.ok) return json({ ok: false, error: 'busy' }, 503);
  if (answer.order && !(await canFollow(url, env))) ['status', 'steps', 'days'].forEach(k => { delete answer.order[k]; });
  ctx.waitUntil(caches.default.put(key, new Response(JSON.stringify(answer), { headers: { 'Cache-Control': 'public, max-age=30' } })));
  return json(answer);
}

/* ---------- Orders and searches: passed on to the Google Sheet ---------- */

async function readBody(request, url, max) {
  if (request.method !== 'POST') return [null, 405];
  const from = request.headers.get('Origin');
  if (from && from !== url.origin) return [null, 403];
  if (Number(request.headers.get('Content-Length') || 0) > max) return [null, 413];
  const text = await request.text();
  if (new TextEncoder().encode(text).length > max) return [null, 413];
  try { const data = JSON.parse(text); return data && typeof data === 'object' ? [data, 200] : [null, 400]; } catch { return [null, 400]; }
}

/**
 * 5 a minute per visitor. Many phones here share one IP address, so the visitor is a random id kept on the phone,
 * and the address itself gets a wider limit.
 */
async function allowed(request, env, visitor, kind) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown', id = /^[\w-]{8,40}$/.test(visitor || '') ? visitor : ip;
  const [one, many] = await Promise.all([env.VISITOR_LIMIT.limit({ key: `${kind}:${id}` }), env.ADDRESS_LIMIT.limit({ key: `${kind}:${ip}` })]);
  return one.success && many.success;
}

async function askScript(env, body) {
  const res = await fetch(scriptUrl(env), { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: AbortSignal.timeout(12_000) });
  return res.json();
}

/** Google is slow at times, so try again before giving up. → its answer, or null when nothing was saved. The customer never waits for this. */
async function toSheet(env, body) {
  if (!env.ORDER_KEY) { console.error('ORDER_KEY is not set: nothing was saved'); return null; }
  for (let i = 0; i < 3; i++) {
    if (i) await scheduler.wait(1000 * i);
    try {
      const answer = await askScript(env, { ...body, key: env.ORDER_KEY });
      if (answer.ok) return i ? { ...answer, again: false } : answer; // "again" on a later try: it was our own first try that got through
      if (answer.error !== 'busy' && answer.error !== 'server') { console.error('Sheet refused:', body.action, answer.error); return null; }
    } catch (err) { console.warn('Sheet, try', i + 1, err.message); }
  }
  console.error('Not saved in the Sheet:', body.action);
  return null;
}

/** The same checks as the form on the site. */
export function badOrder(o) {
  const filled = v => typeof v === 'string' && v.trim() !== '';
  return !(filled(o.name) && /^07\d{9}$/.test(o.phone || '') && filled(o.gov) && filled(o.area)
    && /^QS-\d{6}-\d{4}$/.test(o.order_no || '') && filled(o.codes) && o.pieces > 0 && o.total >= 0);
}

async function order(request, env, ctx) {
  const url = new URL(request.url), [o, status] = await readBody(request, url, 40_000);
  if (!o) return json({ ok: false }, status);
  if (badOrder(o)) return json({ ok: false, error: 'bad_order' }, 400);
  if (!await allowed(request, env, o.visitor, 'order')) return json({ ok: false, error: 'slow_down' }, 429);
  const { visitor, ...row } = o;
  ctx.waitUntil(saveAndRing(url, env, row));
  return json({ ok: true }, 202);
}

const LETTERS = '23456789abcdefghjkmnpqrstuvwxyz', TOKEN = /^[2-9a-hjkmnp-z]{16}$/, LATE = /^late:QS-\d{6}-\d{4}:[2-9a-hjkmnp-z]{16}$/;

/** Runs after the customer got the answer. Cloudflare stops it after 30 seconds, so what isn't saved after 8 is written down here first. */
async function saveAndRing(url, env, row) {
  if (!TOKEN.test(row.token)) row.token = await tokenFor(env, row);
  const at = Date.now(), name = `late:${row.order_no}:${row.token}`, first = await firstTime(url, name);
  const saving = toSheet(env, { action: 'logOrder', order: row, at });
  const answer = await Promise.race([saving, scheduler.wait(8000)]);
  if (answer) {
    if (first && !answer.again) await ring(env, 'new', row);
    return;
  }
  // The script collects it within 30 minutes. A week is the longest we keep it. When it is sent again, the first one stays here with its time.
  try { if (first || !await env.KV.get(name)) await env.KV.put(name, JSON.stringify({ order: row, at }), { expirationTtl: 7 * 86400 }); } catch (err) { console.error('Late order not kept:', err.message); }
  if (first) await ring(env, 'late', row);
  if (await saving) await env.KV.delete(name);
}

/** The secret of an order from a page that doesn't make one. The same order gets the same secret, however often it is sent. */
async function tokenFor(env, row) {
  const text = new TextEncoder(), key = await crypto.subtle.importKey('raw', text.encode(env.ORDER_KEY || crypto.randomUUID()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const hash = new Uint8Array(await crypto.subtle.sign('HMAC', key, text.encode(`${row.order_no} ${row.phone}`)));
  return Array.from(hash.slice(0, 16), n => LETTERS[n % LETTERS.length]).join('');
}

/** false when this order was here before: the customer pressed send again, or the phone sent it twice. */
async function firstTime(url, name) {
  const key = new Request(new URL(`/__${name}`, url));
  if (await caches.default.match(key)) return false;
  await caches.default.put(key, new Response('', { headers: { 'Cache-Control': 'public, max-age=604800' } }));
  return true;
}

/* ---------- Only for our script in Google, with the key we share ---------- */

/** Takes the same time for every wrong key, so nobody can guess it letter by letter. */
async function sameKey(env, key) {
  const hash = text => crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(text || '')));
  const [a, b] = await Promise.all([hash(key), hash(env.ORDER_KEY)]);
  return Boolean(env.ORDER_KEY) && crypto.subtle.timingSafeEqual(a, b);
}
async function fromScript(request, url, env) {
  const [body, status] = await readBody(request, url, 10_000);
  if (!body) return [null, json({ ok: false }, status)];
  return await sameKey(env, body.key) ? [body] : [null, json({ ok: false, error: 'auth' }, 403)];
}

/** The orders that Google didn't save in time. The script saves them, then says which ones we can let go. */
async function late(request, url, env) {
  const [body, refused] = await fromScript(request, url, env);
  if (!body) return refused;
  if (Array.isArray(body.saved)) {
    await Promise.all(body.saved.filter(name => LATE.test(name)).slice(0, 40).map(name => env.KV.delete(name)));
    return json({ ok: true });
  }
  const { keys } = await env.KV.list({ prefix: 'late:', limit: 40 }); // the rest comes with the next run
  const orders = await Promise.all(keys.map(async ({ name }) => { const kept = await env.KV.get(name, 'json'); return kept && { id: name, ...kept }; }));
  return json({ ok: true, orders: orders.filter(Boolean) });
}

/** The reminder that orders are waiting. → how many phones rang. */
async function notify(request, url, env) {
  const [body, refused] = await fromScript(request, url, env);
  if (!body) return refused;
  const { kind, n, time, day = '' } = body;
  if (kind !== 'wait' || !(n > 0) || !/^\d\d:\d\d$/.test(time) || !/^(\d\d\/\d\d)?$/.test(day)) return json({ ok: false, error: 'bad_value' }, 400);
  return json({ ok: true, phones: await ring(env, 'wait', { n, time, day }) });
}

/* ---------- The phones that get the alerts: only with a valid admin login ---------- */

async function team(request, url, env) {
  if (!env.VAPID_PRIVATE) return json({ ok: false, error: 'off', message_ar: 'التنبيه بعده ما جاهز بالموقع.' }, 503);
  if (request.method === 'GET') return json({ ok: true, key: publicKey(env) }); // the public half: every phone needs it
  const [body, status] = await readBody(request, url, 4000);
  if (!body) return json({ ok: false }, status);
  const { success } = await env.ADDRESS_LIMIT.limit({ key: `push:${request.headers.get('CF-Connecting-IP') || 'unknown'}` });
  if (!success) return json({ ok: false, error: 'slow_down', message_ar: 'هواية محاولات. جرّب بعد دقيقة.' }, 429);
  let login; // only the script knows the logins
  try { login = await askScript(env, { action: 'checkLogin', token: String(body.token || '') }); } catch (err) { console.warn('Login check:', err.message); }
  if (login?.ok) return json(await phones(env, !isLive(url), body));
  return login?.error === 'auth' ? json({ ok: false, error: 'auth' }, 401) : json({ ok: false, error: 'busy', message_ar: 'گوگل ما جاوب. جرّب بعد شوية.' }, 503);
}

async function miss(request, env, ctx) {
  const [m, status] = await readBody(request, new URL(request.url), 1000);
  if (!m) return json({ ok: false }, status);
  const term = String(m.term || '').replace(/\s+/g, ' ').trim();
  if (term.length < 3 || term.length > 40) return json({ ok: false }, 400);
  if (!await allowed(request, env, m.visitor, 'miss')) return json({ ok: false }, 429);
  ctx.waitUntil(toSheet(env, { action: 'logSearch', term }));
  return json({ ok: true }, 202);
}

/* ---------- Search engines and old addresses ---------- */

async function sitemap(url, env, ctx) {
  const { products, categories, settings } = JSON.parse((await catalogCopy(url, env, ctx)).text);
  const filled = new Set(products.map(p => p.category));
  const offers = settings.offer_type || products.some(p => p.old_price_iqd > p.price_iqd);
  const paths = ['/', '/all', ...(offers ? ['/offers'] : []), '/gifts', '/about', '/delivery', '/faq', '/privacy',
    ...categories.filter(c => filled.has(c.slug)).map(c => `/c/${c.slug}`), ...products.filter(p => p.in_stock !== false).map(p => `/p/${encodeURIComponent(p.code)}`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `<url><loc>${isLive(url) ? SITE_URL : url.origin}${p}</loc></url>`).join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml;charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}

const robots = url => new Response(isLive(url)
  ? `User-agent: *\nDisallow: /admin\nDisallow: /styleguide\nDisallow: /api/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
  : 'User-agent: WhatsApp\nUser-agent: facebookexternalhit\nAllow: /\n\nUser-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain;charset=utf-8' } }); // a private copy is tried out in WhatsApp too

function oldAddress(url) {
  const q = url.searchParams, fresh = q.get('fresh') === '1' ? '?fresh=1' : '';
  if (url.pathname === '/index.html') return '/';
  if (url.pathname === '/admin.html') return '/admin';
  if (url.pathname === '/category.html') return q.get('c') ? `/c/${encodeURIComponent(q.get('c'))}` : '/all';
  if (url.pathname === '/product.html') return q.get('p') ? `/p/${encodeURIComponent(q.get('p').trim().toUpperCase())}${fresh}` : '/all';
  return '';
}
