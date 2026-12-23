// Catalog loading, image URLs and placeholder tiles.
import { APPS_SCRIPT_URL } from './config.js';

export const isPreview = !APPS_SCRIPT_URL;

const CACHE_KEY = 'qs_catalog';
const wantFresh = new URLSearchParams(location.search).get('fresh') === '1';

async function getJson(url, seconds = 25) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), seconds * 1000);
  try {
    const res = await fetch(url, { signal: stop.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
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
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ url: APPS_SCRIPT_URL, data })); } catch { /* private mode or full */ }
  return data;
}

function readCache() {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY));
    return saved?.url === APPS_SCRIPT_URL ? saved.data : null;
  } catch { return null; }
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
  const saved = wantFresh || network ? null : readCache();
  if (saved && isEnough(saved)) {
    fetchLive().then(data => { if (data.version !== saved.version) onUpdate?.(forLists(data)); }).catch(() => { /* offline: keep the saved copy */ });
    return forLists(saved);
  }
  try { return forLists(await fetchLive()); } catch (err) {
    if (saved) return forLists(saved);
    throw err;
  }
}

/* ---------- Images: the only place image URLs are built ---------- */

const isUrl = s => /^(https?:|data:|\/)/.test(s);

/** Drive file ID or full URL → image URL at the given width. */
export function img(idOrUrl, width) {
  return isUrl(idOrUrl) ? idOrUrl : `https://lh3.googleusercontent.com/d/${encodeURIComponent(idOrUrl)}=w${width}`;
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

/** Same spelling for أ/إ/آ/ا, ة/ه, ى/ي; no tashkeel or tatweel; lower case. */
export const normalize = s => westernDigits(s).toLowerCase()
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

const haystacks = new WeakMap();
/** Products matching every typed word in name, code or tags. */
export function searchProducts(products, query) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return products.filter(p => {
    if (!haystacks.has(p)) haystacks.set(p, normalize([p.name_ar, p.name_en, p.code, ...(p.tags || [])].join(' ')));
    return words.every(w => haystacks.get(p).includes(w));
  });
}

export const newestFirst = products => [...products].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- Placeholder tiles (used when there is no photo) ---------- */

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
};

const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** SVG tile as a data URI. Without a label it is a light category picture. */
export function placeholder({ slug, color, label = '' }) {
  const tile = css(`--t-${color}`) || css('--t-lilac');
  const ink = css('--ink'), cream = css('--bg-2');
  const draw = MOTIFS[slug] || MOTIFS.giiker;
  const body = label
    ? `<rect width="400" height="500" fill="${tile}"/><circle cx="200" cy="210" r="160" fill="${cream}" opacity=".28"/>
       <g transform="translate(85 95) scale(2.3)">${draw(ink, cream)}</g>
       <text x="200" y="442" text-anchor="middle" font-family="'Readex Pro','Geeza Pro',Tahoma,sans-serif" font-weight="600" font-size="30" fill="${css(`--on-${color}`) || ink}">${esc(label)}</text>`
    : `<rect width="400" height="500" fill="${cream}"/><circle cx="200" cy="270" r="165" fill="${tile}" opacity=".45"/>
       <g transform="translate(80 150) scale(2.4)">${draw(ink, cream)}</g>`;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">${body}</svg>`)}`;
}
