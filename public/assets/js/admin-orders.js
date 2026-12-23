// For the team's orders, without touching the page: reading a customer's message, and writing the Excel file. Only the admin loads this.
import { westernDigits, cleanPhone } from './data.js';

/** "7701234567" is how some people write their number, and the script takes it too. */
export const orderPhone = v => cleanPhone(v).replace(/^7(?=\d{9}$)/, '07');
/** "50*40" → "40×50". The same as tidySize_() in Code.gs. */
export const tidySize = v => String(v ?? '').trim().replace(/\d+(?:\.\d+)?(?:\s*[x×X*]\s*\d+(?:\.\d+)?)+/g, m => {
  const n = m.split(/\s*[x×X*]\s*/);
  return (n.length === 2 ? n.sort((a, b) => a - b) : n).join('×');
});

/* ---------- A customer's message ---------- */

/** Without the invisible marks that come along with copied text, without vowel signs, and with single spaces. */
const bare = text => String(text ?? '').replace(/[\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u064B-\u065F\u0670\u0640]/g, '').replace(/\r\n?/g, '\n').replace(/[ \u00A0\t]+/g, ' ');
/** One spelling for every letter, sign for sign: what is found here stands at the same place in the message. */
const SAME = { أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ة: 'ه', ە: 'ه', ہ: 'ه', ھ: 'ه', ى: 'ي', ی: 'ي', ێ: 'ي', ک: 'ك', ۆ: 'و', '：': ':' };
const plain = text => westernDigits(text).replace(/[A-Z]/g, c => c.toLowerCase()).replace(/[أإآٱةەہھىیێکۆ：]/g, c => SAME[c]);

// All patterns below are written in that one spelling. No lookbehind: an older iPhone couldn't open the page.
const LETTER = 'ء-يٱ-ۓa-z', WORD_START = `(?:^|[^${LETTER}])`, EDGE = '[\\n،,;؛:/|.()_–-]';
const isLetter = c => !!c && new RegExp(`[${LETTER}]`).test(c), isDigit = c => /\d/.test(c || '');

// The governorate · its own name · its capital · the same two for words that can also be a street, a building or a colour: these count only when nothing surer is there.
const PLACES = [
  ['نينوى', 'نينو[ياه]|nineveh|ninawa', 'موصل|mosul'],
  ['بغداد', 'بغداد|bagh?dad'],
  ['البصرة', 'بصره|basrah?'],
  ['أربيل', 'اربيل|هولير|ههولير|erbil|arbil|irbil|hawler'],
  ['السليمانية', 'سليماني(?:ه|)|sulaymani[a-z]*|sulaimani[a-z]*|slemani'],
  ['دهوك', 'دهوك|duhok|dohuk|dahuk'],
  ['حلبجة', 'حلبجه|halabja'],
  ['كركوك', 'كركوك|kirkuk'],
  ['صلاح الدين', '', 'تكريت|tikrit', 'صلاح الدين|salah ?(?:al|ad)?[- ]?din'],
  ['الأنبار', 'الانبار|anbar', '', '', 'الرمادي|ramadi'],
  ['ديالى', 'ديال[يا]|diyala', 'بعقوبه|baqub[a-z]*'],
  ['بابل', '', 'الحله|hillah?', 'بابل|babil|babylon'],
  ['كربلاء', 'كربلا(?:ء|)|karbala|kerbala'],
  ['النجف', 'نجف|najaf'],
  ['واسط', 'واسط|wasit', 'الكوت|kut'],
  ['القادسية', '', 'ديوانيه|diwani[a-z]*', 'القادسيه|qadis[a-z]*'],
  ['ميسان', 'ميسان|maysan|missan', '', '', 'العماره|amarah?'],
  ['ذي قار', 'ذي ?قار|(?:dhi|thi) ?qar', 'ناصريه|nasiri[a-z]*'],
  ['المثنى', '', 'سماوه|samawah?', 'المثني|muthanna'],
];
/** With what people put in front: بغداد، ببغداد، للموصل. A name written with ال here needs it: كوت is a coat, الكوت is a city. */
const spelled = names => names.split('|').map(x => (/^[a-z(]/.test(x) ? `(?:al[- ]?)?${x}` : x.startsWith('ال') ? `و?(?:بال|لل|ال)${x.slice(2)}` : `و?(?:بال|لل|ال|ب|ل)?${x}`)).join('|');
const LOOK = PLACES.flatMap(([gov, ...names]) => names.map((x, i) => x && { gov, look: new RegExp(spelled(x), 'g'), own: i % 2 === 0, sure: i < 2 ? 2 : 1 }).filter(Boolean));

// شارع بغداد is in Mosul, باب بغداد in Karbala: after such a word a name says nothing about the city.
const NOT_A_CITY = new RegExp(`${WORD_START}(?:و?(?:بال|لل|ال|ب|ل)?)(?:حي|شارع|باب|سوق|اسواق|طريق|كراج|جسر|ساحه|مطعم|صيدليه|مستشفي|جامع|مدرسه|جامعه|كليه|معهد|مول|فندق|محلات|محل|مكتبه|مكتب|كافيه|كوفي|مقهي|كازينو|معرض|مخبز|فرن|بنايه|عماره|مجمع|تقاطع|فلكه|ملعب|نادي|حديقه|متنزه|بنك|مصرف|شركه|روضه|حسينيه|مرقد|بوابه|سيطره|قاعه|سينما|دكتوره|دكتور|ابو|ام) +$`);
const LABELLED = new RegExp(`${WORD_START}((?:بال|لل|ال|ب|ل)?محافظ(?:ه|تي)|governorate|province)[ :/=.-]*$`);
const ALONE_BEFORE = new RegExp(`(?:^|${EDGE}) *(من +|)$`), ALONE_AFTER = new RegExp(`^ *(?:$|${EDGE})`);

/** Every governorate or capital in the text: [{gov, sure, cut}]. cut = what leaves the address, because it stands in the governorate's own box. */
function places(text) {
  return LOOK.flatMap(({ gov, look, own, sure }) => [...text.matchAll(look)].map(m => {
    const from = m.index, to = from + m[0].length, before = text.slice(0, from), label = before.match(LABELLED);
    if (isLetter(text[from - 1]) || isLetter(text[to]) || (!label && NOT_A_CITY.test(before))) return null;
    if (label) { const start = from - label[0].length + label[0].indexOf(label[1]); return { gov, sure: 3, cut: [start, own ? to : from] }; }
    // The own name goes where it stands alone: بغداد الجديدة stays. A capital always stays: the courier needs the city.
    const alone = own && ALONE_AFTER.test(text.slice(to)) && before.match(ALONE_BEFORE);
    return { gov, sure, cut: alone ? [from - alone[1].length, to] : [from, from] };
  }).filter(Boolean));
}

const AFTER_PHONE = new RegExp(`^ *(?:واتساب|واتس|whatsapp)(?=$|[^${LETTER}])`);
const GAP = '[ .()/–-]*', MOBILE = `(?:(?:\\+|00)?${GAP}9${GAP}6${GAP}4${GAP}0?|0)?${GAP}7(?:${GAP}\\d){9}`;
const PHONE_LABEL = new RegExp(`${WORD_START}((?:و?(?:لل|ال|ل)?(?:رقم|هاتف|موبايل|تلفون|تليفون|نقال|جوال|واتساب|واتس|phone|mobile|number|whatsapp|tel)ي?[ :/=.()-]*)+(?:هو *)?)$`);

/** Every mobile number with the word in front of it: [{phone, from, to}]. A longer row of digits is not one. */
function mobiles(text) {
  const found = [], look = new RegExp(MOBILE, 'g');
  for (let m; (m = look.exec(text));) {
    const to = m.index + m[0].length;
    let from = m.index + m[0].search(/[+\d]/);
    if (isDigit(text[from - 1]) || isDigit(text[to])) { look.lastIndex = m.index + 1; continue; } // شقة 7 0770…: the real one starts later
    const phone = orderPhone(text.slice(from, to));
    if (text[from - 1] === '(') from--;
    found.push({ phone, from: from - (text.slice(0, from).match(PHONE_LABEL)?.[1].length || 0), to: to + (text.slice(to).match(AFTER_PHONE)?.[0].length || 0) });
  }
  return found;
}

const NAME = /(^|[\n،,])( *(?:(?:ال)?اسمي?(?: (?:الكامل|الثلاثي|المستلم|الزبون))? *[:/=-]+|(?:الاسم|اسمي)(?: (?:الكامل|الثلاثي))? |name *[:/=-]+) *)([^\n،,\d+]{2,80})/;
/** Only where the customer wrote الاسم. → {name, from, to} or null */
function named(text, message) {
  const m = text.match(NAME);
  if (!m) return null;
  const from = m.index + m[1].length, start = from + m[2].length, value = m[3].split(/ +(?=(?:و?(?:ال|ل)?)(?:رقم|هاتف|موبايل|تلفون|عنوان|محافظه|منطقه|phone|address))/)[0];
  return { name: message.slice(start, start + value.length).replace(/[\s:/=.-]+$/, ''), from, to: start + value.length };
}

const LABELS = /(^|[\n،,])( *(?:(?:العنوان|عنواني|عنوان)(?: *[:/=-]+| +)|(?:المنطقه|address) *[:/=-]+))/g;
const TRIM = /^[\s،,;؛:/|.=_–-]+|[\s،,;؛:/|.=_–-]+$/g;

/** Finds the phone number and the governorate, and the name where it is marked. The rest is the address. The team checks it before saving. */
export function readMessage(input) {
  const message = bare(input), cuts = [];
  let text = plain(message);
  /** What is understood is gone for the next question, and what stands beside it stands alone. */
  const take = (from, to) => { cuts.push([from, to]); text = text.slice(0, from) + '\n'.repeat(to - from) + text.slice(to); };

  const name = named(text, message);
  if (name) take(name.from, name.to); // before the places: ميسان is also a woman's name
  const numbers = mobiles(text), phone = numbers[0]?.phone || '';
  numbers.filter(n => n.phone === phone).forEach(n => take(n.from, n.to)); // another number stays in the address
  for (const m of text.matchAll(LABELS)) take(m.index + m[1].length, m.index + m[0].length);

  const all = places(text), best = Math.max(0, ...all.map(p => p.sure)), govs = new Set(all.filter(p => p.sure === best).map(p => p.gov));
  const gov = govs.size === 1 ? [...govs][0] : ''; // two different ones: the team chooses
  all.filter(p => p.gov === gov).forEach(p => cuts.push(p.cut));

  let rest = '', at = 0;
  cuts.sort((a, b) => a[0] - b[0]).forEach(([from, to]) => { rest += message.slice(at, Math.max(at, from)); at = Math.max(at, to); });
  rest += message.slice(at);
  const address = rest.split('\n').map(line => line.replace(/\( *\)/g, ' ').replace(/ +/g, ' ').replace(/ ?([،,])(?: ?[،,])+/g, '$1').replace(TRIM, '')).filter(Boolean).join('، ');
  return { name: name?.name || '', phone, gov, area: address };
}

/* ---------- The Excel file ---------- */

const HEADS = {
  order_no: ['رقم الطلب', 17], created_at: ['التاريخ', 17], status: ['الخطوة', 11], name: ['الاسم', 20], phone: ['رقم الهاتف', 15], social: ['الحساب', 20], gov: ['المحافظة', 13], area: ['العنوان', 34],
  items: ['المنتجات', 46], pieces: ['عدد القطع', 10], products_total: ['مجموع المنتجات', 15], discount: ['الخصم', 11], delivery: ['التوصيل', 11], gift_fee: ['تغليف الهدية', 12], total: ['المجموع الكلي', 14], source: ['إجا من', 18], notes: ['ملاحظات', 30],
};
const AMOUNTS = ['pieces', 'products_total', 'discount', 'delivery', 'gift_fee', 'total'];
const HEAD = 1, TEXT = 2, AMOUNT = 3, DATE = 4; // the places in cellXfs below

const xml = s => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const LRM = '\u200E', RLM = '\u200F'; // without them Excel turns 30×40 around, and the sum behind it
const keepSizes = s => String(s).replace(/\d+(?:\s*[×xX*]\s*\d+)+/g, `${LRM}$&${RLM}`);
/** "2026-12-24T14:05…" → the number Excel counts days with. The Sheet's times are Baghdad's, and so they stay. */
const day = s => { const m = String(s).match(/^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)/); return m && (Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5]) - Date.UTC(1899, 11, 30)) / 864e5; };

function cell(key, value, at) {
  const text = (s, style = TEXT) => (s === '' ? '' : `<c r="${at}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(s)}</t></is></c>`), number = (n, style) => `<c r="${at}" s="${style}"><v>${n}</v></c>`;
  if (AMOUNTS.includes(key)) return value === '' || value == null || isNaN(value) ? '' : number(Number(value), AMOUNT); // delivery that isn't known stays empty
  if (key === 'created_at') return day(value) ? number(day(value), DATE) : text(value);
  if (key === 'items' || key === 'notes') return text(keepSizes(value));
  return text(key === 'social' && value ? LRM + value + LRM : value);
}

const X = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', TOP = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PACK = 'http://schemas.openxmlformats.org/package/2006';
const font = bold => `<font>${bold ? '<b/>' : ''}<sz val="12"/><name val="Arial"/></font>`;
const look = (format, at = 0) => `<xf numFmtId="${format}" fontId="${at}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"${format === 49 ? ' readingOrder="2"' : ''}/></xf>`;
const STYLES = `${TOP}<styleSheet ${X}><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd\\ hh:mm"/></numFmts><fonts count="2">${font()}${font(true)}</fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${look(49, 1)}${look(49)}${look(3)}${look(164)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/** A real .xlsx: one sheet from right to left, always in Arabic. columns and rows as the script gives them. say(key, value) = the Arabic word for a step or a source. → bytes */
export function excelFile(columns, rows, say = (key, value) => value) {
  const letter = i => String.fromCharCode(65 + i), last = `${letter(columns.length - 1)}${rows.length + 1}`;
  const head = `<row r="1">${columns.map((key, i) => `<c r="${letter(i)}1" s="${HEAD}" t="inlineStr"><is><t>${xml(HEADS[key]?.[0] || key)}</t></is></c>`).join('')}</row>`;
  const body = rows.map((row, n) => `<row r="${n + 2}">${row.map((value, i) => cell(columns[i], ['status', 'source'].includes(columns[i]) ? say(columns[i], value) : value ?? '', `${letter(i)}${n + 2}`)).join('')}</row>`).join('');
  const sheet = `${TOP}<worksheet ${X}><sheetViews><sheetView rightToLeft="1" tabSelected="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>${columns.map((key, i) => `<col min="${i + 1}" max="${i + 1}" width="${HEADS[key]?.[1] || 16}" customWidth="1"/>`).join('')}</cols><sheetData>${head}${body}</sheetData><ignoredErrors><ignoredError sqref="A1:${last}" numberStoredAsText="1"/></ignoredErrors></worksheet>`;
  return zip([
    ['[Content_Types].xml', `${TOP}<Types xmlns="${PACK}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `${TOP}<Relationships xmlns="${PACK}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${TOP}<workbook ${X} xmlns:r="${REL}"><bookViews><workbookView/></bookViews><sheets><sheet name="الطلبات" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${TOP}<Relationships xmlns="${PACK}/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ['xl/worksheets/sheet1.xml', sheet],
  ]);
}

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
const checksum = bytes => { let c = 0xFFFFFFFF; for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
/** Numbers as a ZIP file writes them: [[bytes, value], …] */
function fields(list) {
  const out = new DataView(new ArrayBuffer(list.reduce((n, [size]) => n + size, 0)));
  let at = 0;
  for (const [size, value] of list) { if (size === 4) out.setUint32(at, value, true); else out.setUint16(at, value, true); at += size; }
  return new Uint8Array(out.buffer);
}
/** The files one after the other, not compressed: an .xlsx is a ZIP file, and it may be this simple. */
function zip(files) {
  const encoder = new TextEncoder(), parts = [], list = [];
  let at = 0;
  for (const [name, content] of files) {
    const title = encoder.encode(name), data = encoder.encode(content);
    const about = [[2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 33], [4, checksum(data)], [4, data.length], [4, data.length], [2, title.length], [2, 0]]; // 33 = 1 January 1980
    list.push(fields([[4, 0x02014B50], [2, 20], ...about, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), title);
    parts.push(fields([[4, 0x04034B50], ...about]), title, data);
    at += 30 + title.length + data.length;
  }
  const size = list.reduce((n, p) => n + p.length, 0);
  parts.push(...list, fields([[4, 0x06054B50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]]));
  const out = new Uint8Array(at + size + 22);
  let to = 0;
  parts.forEach(p => { out.set(p, to); to += p.length; });
  return out;
}
