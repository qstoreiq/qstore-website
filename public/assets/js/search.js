// Search over everything a customer may type: the craft, the size, the theme, the name, the code, English, and everyday Iraqi words.
// Loaded only when someone searches. searchProducts() in data.js stays as it is: the admin uses it, and it helps out when this file can't load.
import { normalize, recommended, craftOf } from './data.js';

/* One line = one meaning. The first word is the one shown to the customer: دوّرنا على «قطة» هم. */
const SAME = `
قطة قط قطط بزونة بزون بزازين هرة cat cats kitten
كلب كلاب چلب dog dogs puppy
حصان خيل احصنة فرس horse horses
أرنب ارانب rabbit bunny
طائر طير طيور عصفور ببغاء bird birds
بومة البوم owl
ثعلب ثعالب fox
دب دببة bear
فراشة فراشات butterfly
سمكة سمك fish
ورد وردة زهرة زهور ازهار flower flowers rose roses
شجرة شجر اشجار tree trees
فتاة بنت بنية بنات girl girls
بيت بيوت house home
نافذة شباك شبابيك window
سيارة سيارات car cars
دراجة بايسكل bike bicycle
قارب قوارب سفينة boat ship
بحر شاطئ ساحل sea beach
شاي چاي استكان tea
قهوة كوفي coffee
مصحف قرآن quran
مناظر منظر طبيعة nature landscape scenery
حيوانات حيوان animal animals
كرتون كارتون انمي انيمي cartoon anime
أشخاص ناس people
ديكور decor
كوخ جوخ غوخ gogh
فان van
فانوس رمضان lantern ramadan
ألماس دايموند كرستال كريستال diamond
هدية هدايا gift gifts
أطفال طفل اولاد جهال kids kid children
موناليزا monalisa mona
فضاء رائد space astronaut
يونيكورن unicorn
ديناصورات ديناصور dinosaur dinosaurs
ستيتش stitch
كيتي kitty
كرومي kuromi`;

/* What people call each craft, beside the name of its department in the Sheet. */
const CRAFT = {
  'paint-by-numbers': 'لوحة لوحات تلوين كانفس canvas painting pbn',
  'diamond-painting': 'لوحة لوحات gems 5d',
  'diamond-stickers': 'ستيكر ستيكرات ملصق sticker',
  'wooden-puzzles': 'بزل تركيب خشب jigsaw wood',
  'doll-houses': 'بيت باربي مجسم مصغر ميني dollhouse miniature',
  'embroidery': 'خيط ابرة طارة نفاش stitch hoop punch needle',
  'sewing-books': 'كتاب خيط sew',
  'coloring-books': 'كتاب دفتر دفاتر colouring',
  'pom-pom': 'صوف كرات pompom wool',
  'heat-beads': 'مكواة اوتي fuse perler hama',
  'water-beads': 'مي ماء رش aqua',
  'giiker': 'مكعب ذكاء cube puzzle',
  'mould-paint': 'جبس جص قالب قوالب مجسم plaster mold',
  'pixel-stickers': 'pixel بكسل بيكسل مربعات دفتر البوم كتاب ستيكر ستيكرات ملصق sticker album book', // not a department: see craftOf()
};
const STOP = new Set('في من على مع عن او و اريد اكو عدكم by the of and with for a an to'.split(' '));

/* ---------- words ---------- */
const fold = s => normalize(s).replace(/بوم[\s-]*بوم/g, 'بومبوم').replace(/pom[\s-]*pom/g, 'pompom')
  .replace(/[گک]/g, 'ك').replace(/چ/g, 'ج').replace(/پ/g, 'ب').replace(/ژ/g, 'ز').replace(/ڤ/g, 'ف').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '');
const split = s => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** «بالألماس», «الألماس» and «ألماس» become one word; «وردة» = «ورد», «لوحات» = «لوحة». */
function stem(word) {
  let w = word, m;
  while ((m = w.match(/^[وف]?(?:(?:بال|كال|لل)(.{3,})|ال(.{2,}))$/))) w = m[1] || m[2];
  return w.replace(/^(.{3,})(?:ات|ه)$/, '$1');
}
/** «واستكان» is kept as it is and also as «استكان». */
const stems = s => split(s).flatMap(w => [stem(w), ...(/^و.{3,}/.test(w) ? [stem(w.slice(1))] : [])]);
const groups = SAME.trim().split('\n').map(line => ({ show: line.split(' ')[0], all: new Set(stems(line)) }));

/** 0 = same, 1 = one letter wrong, missing, extra or swapped. Stops at 3. */
function typos(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let before = [], last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const now = [i];
    for (let j = 1; j <= b.length; j++) {
      now[j] = Math.min(last[j] + 1, now[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) now[j] = Math.min(now[j], before[j - 2] + 1);
    }
    before = last; last = now;
  }
  return Math.min(3, last[b.length]);
}

/* ---------- sizes: 40×50, 40x50, 50*40, ٤٠ في ٥٠, A3 ---------- */
const SIZE = /(\d{2,3})\s*(?:×|x|\*|في|by)\s*(\d{2,3})/g;
const sizeKey = (a, b) => [Number(a), Number(b)].sort((x, y) => x - y).join('×');
const sizesOf = p => [...(p.options || []).map(o => o.label), p.size].filter(Boolean).flatMap(s => { const f = fold(s); return [...f.matchAll(SIZE)].map(m => sizeKey(m[1], m[2])).concat(f.match(/\ba[2-5]\b/g) || []); });

/* ---------- index ---------- */
const ready = new WeakMap();
/** Prepares a list of products once; search() then answers in a moment. */
export const indexOf = data => { if (!ready.has(data.products)) ready.set(data.products, buildIndex(data)); return ready.get(data.products); };
function buildIndex({ products, categories }) {
  const shown = new Map(); // how to write each word back to the customer
  const learn = s => String(s).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).forEach(raw => { const w = stem(fold(raw)); if (!shown.has(w)) shown.set(w, raw); });
  groups.forEach(g => learn(g.show));
  const craft = Object.fromEntries(categories.map(c => { const s = `${c.name_ar} ${c.name_en || ''} ${CRAFT[c.slug] || ''} ${(String(c.who || '').match(/kid|gift/g) || []).join(' ')}`; return [c.slug, new Set(stems(s))]; }));
  categories.forEach(c => { if (products.some(p => p.category === c.slug)) learn(c.name_ar); });
  const rows = recommended(products).map(p => {
    [p.name_ar, ...(p.tags || [])].forEach(learn);
    return { p, name: new Set(stems(`${p.name_ar} ${p.name_en || ''}`)), tag: new Set(stems((p.tags || []).join(' '))), craft: craftOf(p) === p.category ? craft[p.category] || new Set() : new Set([...(craft[p.category] || []), ...stems(CRAFT[craftOf(p)] || '')]), sizes: new Set(sizesOf(p)), code: fold(p.code).replace(/[^a-z0-9]/g, '').replace(/([a-z])0+(?=\d)/, '$1') };
  });
  return { rows, shown };
}

/** How well one word fits one product. 0 = not at all. Whole words beat beginnings, names beat themes, themes beat crafts. */
function fit(row, w, same) {
  let best = 0;
  for (const [set, points] of [[row.name, 9], [row.tag, 6], [row.craft, 3]]) {
    if (set.has(w)) best = Math.max(best, points);
    else if (same.some(x => set.has(x))) best = Math.max(best, points - 1);
    else if (w.length > 1 && [...set].some(x => x.startsWith(w))) best = Math.max(best, points - 2);
  }
  return best;
}

/**
 * → { hits, crafts: [[slug, n]…], also: ['قطة'], meant: [['الماز', 'ألماس']], dropped: ['لوحة'], gift: true }
 * also = the everyday word we searched for as well; meant = a spelling we corrected; dropped = words nothing matches; gift = the customer looks for a gift.
 */
export function search({ rows, shown }, query) {
  const out = { hits: [], crafts: [], also: [], meant: [], dropped: [] };
  let q = fold(query); const sizes = [];
  q = q.replace(SIZE, (_, a, b) => { sizes.push(sizeKey(a, b)); return ' '; }).replace(/\ba[2-5]\b/g, a => { sizes.push(a); return ' '; });
  const code = q.replace(/[^a-z0-9]/g, '').replace(/([a-z])0+(?=\d)/, '$1');
  let list = rows.map(row => ({ row, points: 0 }));
  if (sizes.length) list = list.filter(x => sizes.every(s => x.row.sizes.has(s)));
  if (/^[a-z]{3}\d+$/.test(code)) list = list.filter(x => x.row.code === code);
  else {
    const typed = q.split(/[^\p{L}\p{N}]+/u).filter(w => w && !STOP.has(w));
    for (const word of typed) {
      let w = stem(word), same = groups.filter(g => g.all.has(w)).flatMap(g => [...g.all]);
      const scan = () => list.map(x => ({ row: x.row, points: x.points, add: fit(x.row, w, same) })).filter(x => x.add);
      let next = scan();
      if (!next.length && !rows.some(r => fit(r, w, same)) && word.length > 3 && w.length > 2) { // a spelling mistake?
        const [near] = [...shown].map(([s, show]) => ({ s, show, d: typos(w, s) })).filter(x => x.d <= (w.length > 6 ? 2 : 1)).sort((a, b) => a.d - b.d); // the same distance: everyday words first, then crafts, then names
        if (near) { out.meant.push([word, near.show]); w = near.s; same = groups.filter(g => g.all.has(w)).flatMap(g => [...g.all]); next = scan(); }
      }
      if (!next.length && !rows.some(r => fit(r, w, same))) { out.dropped.push(word); continue; } // nothing has this word: go on with the others
      const g = groups.find(x => x.all.has(w)); if (g?.show === 'هدية') out.gift = true;
      else if (g && !rows.some(r => r.name.has(w) || r.tag.has(w) || r.craft.has(w))) out.also.push(g.show);
      list = next.map(x => ({ row: x.row, points: x.points + x.add }));
    }
    if (typed.length && out.dropped.length === typed.length && !sizes.length) list = [];
    if (!typed.length && !sizes.length) list = [];
  }
  out.hits = list.sort((a, b) => b.points - a.points).map(x => x.row.p); // same points: best sellers, then newest
  const n = {}; out.hits.forEach(p => { n[p.category] = (n[p.category] || 0) + 1; });
  out.crafts = Object.entries(n).sort((a, b) => b[1] - a[1]);
  return out;
}
