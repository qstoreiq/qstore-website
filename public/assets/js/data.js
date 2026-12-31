// Catalog loading, image addresses, search, category values, things kept on the phone, line drawings.
import { APPS_SCRIPT_URL } from './config.js';

export const isPreview = !APPS_SCRIPT_URL;

/** Small things kept on this phone. Private mode or a full phone never breaks the page. */
export const local = {
  get(key, fallback = null) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode or full */ } },
};
/** A random id for this phone. It only stops one visitor from sending hundreds of orders. */
export function visitorId() {
  let id = local.get('qs_visitor', '');
  if (!id) local.set('qs_visitor', id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36));
  return id;
}
export const favs = () => local.get('qs_favs', []);
/** → true when the product is now a favorite. */
export function toggleFav(code) {
  const now = favs(), on = !now.includes(code);
  local.set('qs_favs', on ? [code, ...now] : now.filter(c => c !== code));
  return on;
}

const CACHE_KEY = 'qs_catalog';
const wantFresh = new URLSearchParams(location.search).get('fresh') === '1';

/** Throws when the answer isn't good. err.status = what the server said, if it said anything. */
export async function getJson(url, seconds = 25) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), seconds * 1000);
  try {
    const res = await fetch(url, { signal: stop.signal });
    if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
    return await res.json();
  } finally { clearTimeout(timer); }
}

/** Our own server answers at once. If it can't, ask Google directly. */
async function fetchLive() {
  let data;
  try {
    data = await getJson(`/api/catalog${wantFresh ? '?fresh=1' : ''}`, 12);
    if (!data.ok) throw new Error(data.error);
  } catch {
    data = await getJson(`${APPS_SCRIPT_URL}?action=catalog&all=1`);
    if (!data.ok) throw new Error(data.error || 'Bad answer');
  }
  local.set(CACHE_KEY, { url: APPS_SCRIPT_URL, data });
  return data;
}

function readCache() {
  const saved = local.get(CACHE_KEY);
  return saved?.url === APPS_SCRIPT_URL ? saved.data : null;
}

async function loadSample() {
  return forLists(await getJson(new URL('../../data/sample-catalog.json', import.meta.url)));
}

/** Sold-out products stay out of every list unless the owner shows them. A direct link still finds them in `all`. */
const forLists = data => ({ ...data, all: data.products, products: data.products.filter(p => p.in_stock !== false || data.settings.show_sold_out === true) });

/**
 * → {version, settings, categories, products, all, reviews}. products = what lists may show.
 * Returning visitors get the saved copy at once; onUpdate(data) is called if the site changed meanwhile.
 * network: true waits for the newest data. isEnough(data) can reject a saved copy (e.g. product not in it yet).
 */
export async function loadCatalog({ onUpdate, network = false, isEnough = () => true } = {}) {
  if (isPreview) return loadSample();
  const copy = wantFresh || network ? null : readCache(), saved = copy && forLists(copy);
  if (saved && isEnough(saved)) {
    fetchLive().then(data => { if (data.version !== saved.version) onUpdate?.(forLists(data)); }).catch(() => { /* offline: keep the saved copy */ });
    return saved;
  }
  try { return forLists(await fetchLive()); } catch (err) {
    if (saved) return saved;
    throw err;
  }
}

/* ---------- Images: the only place image URLs are built ---------- */

const isUrl = s => /^(https?:|data:|\/)/.test(s);

/** Drive file ID or full URL → image URL at the given width. */
export function img(idOrUrl, width) {
  return isUrl(idOrUrl) ? idOrUrl : `https://lh3.googleusercontent.com/d/${encodeURIComponent(idOrUrl)}=w${width}-rw`; // rw = WebP, a quarter lighter
}

/** src/srcset attributes for an <img>. widths e.g. [400, 600, 800]. */
export function imgAttrs(idOrUrl, widths, sizes) {
  const src = esc(img(idOrUrl, widths[0]));
  if (isUrl(idOrUrl)) return `src="${src}"`;
  const set = widths.map(w => `${esc(img(idOrUrl, w))} ${w}w`).join(', ');
  return `src="${src}" srcset="${set}" sizes="${sizes}" data-drive="${esc(idOrUrl)}" data-w="${widths.at(-1)}"`;
}

// If Google's fast image link fails, try Drive's thumbnail link once.
document.addEventListener('error', e => {
  const el = e.target;
  if (!(el instanceof HTMLImageElement) || !el.dataset.drive) return;
  const { drive, w } = el.dataset;
  delete el.dataset.drive;
  el.removeAttribute('srcset');
  el.src = `https://drive.google.com/thumbnail?id=${encodeURIComponent(drive)}&sz=w${w}`;
}, true);

/* ---------- Search ---------- */

/** Western digits for ٠١٢ (Arabic) and ۰۱۲ (Persian) digits. */
export const westernDigits = s => String(s ?? '').replace(/[٠-٩۰-۹]/g, d => d.charCodeAt(0) & 15);

/** "٠٧٧٠ ١٢٣ ٤٥٦٧", "+964 770…" or "770 123 4567" → "07701234567". */
export const cleanPhone = s => westernDigits(s).replace(/\D/g, '').replace(/^(00)?9640?/, '0').replace(/^7(?=\d{9}$)/, '07');

/** Same spelling for أ/إ/آ/ا, ة/ه, ى/ي; no tashkeel or tatweel; lower case. */
export const normalize = s => westernDigits(s).toLowerCase()
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

/** The customer's account: an Instagram name in small letters, a Facebook link, or the words as they were written. The same as social_() in Code.gs. */
export function cleanSocial(v) {
  const s = String(v ?? '').trim().slice(0, 300).replace(/\s+/g, ' ').replace(/^[@\s]+/, ''), short = s.split('?')[0].trim();
  const face = short.match(/^(?:https?:\/\/)?((?:[\w-]+\.)?(?:facebook\.com|fb\.com|fb\.me)\/\S+)$/i);
  if (face) {
    const id = /profile\.php$/i.test(face[1]) && s.match(/[?&]id=(\d+)/); // this kind of link is nothing without its number
    return `https://${face[1]}${id ? `?id=${id[1]}` : ''}`.slice(0, 200);
  }
  const insta = short.match(/^(?:https?:\/\/)?(?:[\w-]+\.)?instagram\.com\/(?:stories\/)?@?([\w.]{1,30})(?:\/.*)?$/i);
  if (insta && !/^(p|reels?|tv|explore|share|direct|accounts)$/i.test(insta[1])) return insta[1].toLowerCase();
  return /^[\w.]{1,30}$/.test(short) ? short.toLowerCase() : short.slice(0, 60);
}
/** What a customer typed or pasted → an Instagram name, or '' when it can't be one: Arabic words, spaces, only digits or dots, a phone number, a Facebook link. */
export function instagramName(v) {
  const typed = String(v ?? '').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, ''); // invisible marks that come along with copied text
  const name = cleanSocial(typed).replace(/^\.+|\.+$/g, ''); // an iPhone turns two spaces into a dot, and no account begins or ends with one
  return /^[\w.]{1,30}$/.test(name) && /[a-z_]/.test(name) && /[a-z\d]/.test(name) && !/\.\.|^(www\.|m\.)?(instagram|facebook|fb)\.(com|me)$/.test(name) ? name : '';
}
/** The address of a cleaned account, or '' when it is only a name someone wrote. */
export const socialUrl = s => (/^[\w.]{1,30}$/.test(s) ? `https://www.instagram.com/${s}/` : /^https:\/\/(?:[\w-]+\.)?(?:facebook\.com|fb\.com|fb\.me)\//i.test(s) ? s : '');

const haystacks = new WeakMap();
/** Products matching every typed word in name, code or tags. */
export function searchProducts(products, query) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return products.filter(p => {
    if (!haystacks.has(p)) haystacks.set(p, normalize([p.name_ar, p.name_en, p.code, ...(p.tags || [])].join(' ')));
    return words.every(w => haystacks.get(p).includes(w));
  });
}

/* ---------- Write once per category ---------- */

const SHARED = ['difficulty', 'time', 'age', 'photo_box', 'photo_size', 'photo_close', 'video_url', 'addons', 'who', 'mood'];
const SHARED_TEXTS = ['contents', 'not_included', 'steps', 'faq', 'safety']; // each has _ar and _en

/** The product with its category's difficulty, time, contents, steps… A value on the product itself wins. */
export function withCategory(p, category = {}) {
  const out = { ...p };
  SHARED.forEach(k => { out[k] ||= category[k]; });
  SHARED_TEXTS.forEach(k => { if (!p[`${k}_ar`] && !p[`${k}_en`]) { out[`${k}_ar`] = category[`${k}_ar`]; out[`${k}_en`] = category[`${k}_en`]; } });
  return out;
}
/** "a | b | c" → ['a', 'b', 'c'] */
export const items = text => String(text || '').split(/[|\n]/).map(x => x.trim()).filter(Boolean);

/** Departments that hold more than one craft: there the name or a tag decides. Each Giiker game is played differently, and the pixel sticker books stand among the kids' sheets. */
const MIXED = {
  'giiker': [['giiker-super-slide', /slid|سلايد/i], ['giiker-super-blocks', /block|بلوك/i], ['giiker-tic-tac-toe', /tic.?tac|bolt|تيك.?تاك|[اإ]كس.?[اأ]و|\bx ?o\b/i]],
  'kids-sheets': [['pixel-stickers', /بي?كسل|pixel/i]],
};
/** The craft of a product, for its figure and its search words. Nearly always its department. */
export const craftOf = p => MIXED[p.category]?.find(([, words]) => words.test([p.name_ar, p.name_en, ...(p.tags || [])].join(' ')))?.[0] || p.category;

/** The departments for menus and lists: only those that have products, sold out or not. The address of an empty one still works. */
export const filled = ({ categories, all }) => categories.filter(c => all.some(p => p.category === c.slug));

export const prices = p => (p.options?.length ? p.options.map(o => o.price) : [p.price_iqd]);
export const lowPrice = p => Math.min(...prices(p));
export const available = p => p.in_stock !== false;
/** Three price bands from "15000, 25000". → 0, 1 or 2 */
export const bandLimits = settings => { const n = String(settings.price_bands || '15000, 25000').split(/[,،]/).map(Number); return n[1] > n[0] ? n.slice(0, 2) : [15000, 25000]; };
export const bandOf = (p, [a, b]) => { const x = lowPrice(p); return x <= a ? 0 : x <= b ? 1 : 2; };
/** Best sellers first, then the newest. */
export const recommended = products => { const list = newestFirst(products); return [...list.filter(p => p.featured), ...list.filter(p => !p.featured)]; };

export const newestFirst = products => [...products].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- Line drawings (used when there is no photo) ---------- */

// Simple drawings on a 100×100 grid. a = main color, b = light color.
const beads = (rows, a, b) => rows.map((row, y) => [...row].map((c, x) => c === '.' ? '' :
  `<circle cx="${14 + x * 12}" cy="${20 + y * 12}" r="4.2" fill="none" stroke="${c === 'x' ? a : b}" stroke-width="3.4"/>`).join('')).join('');

const MOTIFS = {
  'paint-by-numbers': (a, b) => `<path d="M50 16C27 16 12 31 12 50s15 33 35 33c8 0 9-6 6-11-4-7 1-13 9-13h10c10 0 16-6 16-15 0-16-16-28-38-28z" fill="${b}" stroke="${a}" stroke-width="4"/><g fill="${a}"><circle cx="31" cy="44" r="5.5"/><circle cx="46" cy="32" r="5.5"/><circle cx="64" cy="35" r="5.5"/><circle cx="33" cy="62" r="5.5"/></g>`,
  'diamond-painting': (a, b) => `<path d="M28 24h44l16 20-38 40L12 44z" fill="${b}"/><path d="M28 24h44l16 20-38 40L12 44zM12 44h76M36 44l14 40 14-40M28 24l8 20 14-20 14 20 8-20" fill="none" stroke="${a}" stroke-width="4" stroke-linejoin="round"/>`,
  'diamond-stickers': (a, b) => `<path d="M50 12l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="${b}" stroke="${a}" stroke-width="4" stroke-linejoin="round"/><path d="M41 43h18l6 8-15 16-15-16z" fill="${a}"/>`,
  'wooden-puzzles': (a, b) => `<path d="M20 34h18c-5-14 4-20 11-20s16 6 11 20h20v18c14-5 19 4 19 10s-5 15-19 10v16H60c4-12-4-17-10-17s-15 5-11 17H20z" transform="translate(-7 2)" fill="${b}" stroke="${a}" stroke-width="4" stroke-linejoin="round"/>`,
  'doll-houses': (a, b) => `<path d="M18 46v38h64V46" fill="${b}"/><path d="M10 48L50 14l40 34M18 43v41h64V43" fill="none" stroke="${a}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M42 84V64a8 8 0 0116 0v20z" fill="${a}"/><path d="M26 54h11v11H26zM63 54h11v11H63z" fill="none" stroke="${a}" stroke-width="4"/>`,
  'embroidery': (a, b) => `<circle cx="48" cy="54" r="33" fill="${b}" stroke="${a}" stroke-width="5"/><path d="M42 16h12v8H42z" fill="${a}"/><g fill="${a}"><circle cx="48" cy="42" r="7"/><circle cx="59" cy="50" r="7"/><circle cx="55" cy="63" r="7"/><circle cx="41" cy="63" r="7"/><circle cx="37" cy="50" r="7"/></g><circle cx="48" cy="54" r="5" fill="${b}"/>`,
  'sewing-books': (a, b) => `<rect x="20" y="16" width="60" height="68" rx="6" fill="${b}" stroke="${a}" stroke-width="4"/><path d="M32 16v68" stroke="${a}" stroke-width="4"/><path d="M56 64c-14-9-15-25-5-25 4 0 5 4 5 4s1-4 5-4c10 0 9 16-5 25z" fill="none" stroke="${a}" stroke-width="4" stroke-dasharray="6 4"/>`,
  'coloring-books': (a, b) => `<path d="M50 30c-10-8-24-9-38-7v52c14-2 28-1 38 7 10-8 24-9 38-7V23c-14-2-28-1-38 7z" fill="${b}" stroke="${a}" stroke-width="4" stroke-linejoin="round"/><path d="M50 30v52" stroke="${a}" stroke-width="4"/><path d="M22 60c4-16 8-16 10-6s6 8 9-4" fill="none" stroke="${a}" stroke-width="4" stroke-linecap="round"/><circle cx="70" cy="48" r="9" fill="${a}"/>`,
  'pom-pom': (a, b) => `<g stroke="${a}" stroke-width="4" stroke-linecap="round">${Array.from({ length: 24 }, (_, i) => { const r = i * Math.PI / 12, o = i % 2 ? 37 : 32; return `<path d="M${(50 + 20 * Math.cos(r)).toFixed(1)} ${(50 + 20 * Math.sin(r)).toFixed(1)}L${(50 + o * Math.cos(r)).toFixed(1)} ${(50 + o * Math.sin(r)).toFixed(1)}"/>`; }).join('')}</g><circle cx="50" cy="50" r="24" fill="${b}"/><g fill="${a}"><circle cx="42" cy="47" r="3.5"/><circle cx="58" cy="47" r="3.5"/></g><path d="M44 56q6 6 12 0" fill="none" stroke="${a}" stroke-width="3.5" stroke-linecap="round"/>`,
  'heat-beads': (a, b) => beads(['.xx.xx.', 'xooxoox', 'xooooox', '.xooox.', '..xox..', '...x...'], a, b),
  'water-beads': (a, b) => `<path d="M50 12c16 21 26 33 26 47a26 26 0 01-52 0c0-14 10-26 26-47z" fill="${b}" stroke="${a}" stroke-width="4"/><g fill="${a}"><circle cx="42" cy="54" r="6"/><circle cx="57" cy="60" r="6"/><circle cx="44" cy="70" r="6"/><circle cx="51" cy="41" r="4.5"/></g>`,
  'giiker': (a, b) => `<path d="M50 12l35 19v38L50 88 15 69V31z" fill="${b}"/><path d="M50 12l35 19v38L50 88 15 69V31zM15 31l35 19 35-19M50 50v38M32 21.500l35 19v38M68 21.500l-35 19v38M15 50l35 19 35-19" fill="none" stroke="${a}" stroke-width="4" stroke-linejoin="round"/>`,
  'stands': (a, b) => `<rect x="27" y="14" width="46" height="46" rx="3" fill="${b}" stroke="${a}" stroke-width="4"/><path d="M33 52l12-15 9 10 6-6 8 11z" fill="${a}"/><circle cx="60" cy="28" r="4.500" fill="${a}"/><path d="M20 66h60M32 66L20 90M68 66l12 24M50 66v18" fill="none" stroke="${a}" stroke-width="4" stroke-linecap="round"/>`,
  'supplies': (a, b) => `<path d="M20 48h26v32a6 6 0 01-6 6H26a6 6 0 01-6-6z" fill="${b}" stroke="${a}" stroke-width="4" stroke-linejoin="round"/><path d="M24 36h18v12H24z" fill="${a}"/><path d="M70 14l10 10-22 40-12 6 2-13z" fill="${b}" stroke="${a}" stroke-width="4" stroke-linejoin="round"/><path d="M62 28l10 9M56 86c8-9 14 5 24-6" fill="none" stroke="${a}" stroke-width="4" stroke-linecap="round"/>`,
  'kids-sheets': (a, b) => `<rect x="34" y="14" width="46" height="60" rx="5" fill="${b}" stroke="${a}" stroke-width="4"/><rect x="20" y="26" width="46" height="60" rx="5" fill="${b}" stroke="${a}" stroke-width="4"/><path d="M43 38l4 8 9 1-6.500 6 1.500 9-8-4-8 4 1.500-9-6.500-6 9-1z" fill="${a}"/><path d="M30 74h26" stroke="${a}" stroke-width="4" stroke-linecap="round"/>`,
};

export const drawing = slug => `<svg viewBox="0 0 100 100" aria-hidden="true">${(MOTIFS[slug] || MOTIFS.giiker)('#303B51', '#fff')}</svg>`;
