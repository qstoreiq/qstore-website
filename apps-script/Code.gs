/**
 * QStore Website backend. Lives inside the Google Sheet "QStore Website"
 * (Extensions > Apps Script). Run setup() once, then deploy as a web app.
 * The password is NOT here: it is in Project Settings > Script properties (ADMIN_PASSWORD).
 */

const SHEET_NAME = 'QStore Website';
const TIMEZONE = 'Asia/Baghdad';
const CACHE_SECONDS = 600;
const CHUNK = 30000; // characters; Arabic is 2-3 bytes each, so a chunk stays under 90 KB
const TOKEN_DAYS = 30;

const HEADERS = {
  Products: ['code', 'category', 'name_ar', 'name_en', 'price_iqd', 'old_price_iqd', 'options', 'in_stock', 'status', 'badge',
    'featured', 'sort', 'photos', 'short_ar', 'short_en', 'desc_ar', 'desc_en', 'size', 'pieces', 'difficulty', 'age', 'time',
    'contents_ar', 'contents_en', 'tags', 'created_at', 'updated_at'],
  Categories: ['slug', 'name_ar', 'name_en', 'blurb_ar', 'blurb_en', 'color', 'photo', 'prefix', 'sort', 'visible'],
  Settings: ['key', 'value', 'note'],
};
const NUMBERS = ['price_iqd', 'old_price_iqd', 'sort'];
const BOOLEANS = ['in_stock', 'featured', 'visible'];
const CHOICES = {
  status: ['active', 'hidden', 'archived'],
  badge: ['new', 'best', 'offer'],
  difficulty: ['easy', 'medium', 'hard'],
  color: ['coral', 'mustard', 'teal', 'sky', 'pink', 'sage', 'lilac', 'brick'],
};

// slug, name_ar, name_en, blurb_ar, blurb_en, color, prefix
const SEED_CATEGORIES = [
  ["paint-by-numbers", "رسم بالأرقام", "Paint by Numbers", "لوّن حسب الرقم، واطلع بلوحة تعلّقها بإيدك", "Follow the numbers, hang the painting", "coral", "PBN"],
  ["diamond-painting", "رسم بالألماس", "Diamond Painting", "حبّة حبّة، وتطلعلك لوحة تلمع", "Gem by gem, a picture that sparkles", "mustard", "DPT"],
  ["diamond-stickers", "ملصقات الألماس", "Diamond Stickers", "ملصقات صغيرة تلمع، تخلص بقعدة وحدة", "Little sparkly stickers for one sitting", "teal", "DST"],
  ["wooden-puzzles", "بازل خشبي", "Wooden Puzzles", "قطع خشب وكل قطعة الها شكلها", "Wooden pieces, each with its own shape", "sky", "WPZ"],
  ["doll-houses", "بيوت الدمى المصغّرة", "Miniature Doll Houses", "ابني بيت صغير بكل تفاصيله", "Build a tiny house, down to the details", "pink", "DLH"],
  ["embroidery", "التطريز", "Embroidery Kits", "إبرة وخيط وقعدة رايقة", "A needle, some thread and a quiet hour", "sage", "EMB"],
  ["sewing-books", "كتب الخياطة", "Sewing Books", "كتاب تخيّطه بإيدك صفحة صفحة", "A book you sew, page by page", "lilac", "SEW"],
  ["coloring-books", "كتب التلوين", "Coloring Books", "افتح الكتاب ولوّن على كيفك", "Open it and color your way", "brick", "CLR"],
  ["pom-pom", "بوم بوم", "Pom Pom Kits", "كرات صوف ناعمة تصير أشكال حلوة", "Soft wool balls, turned into sweet shapes", "coral", "POM"],
  ["heat-beads", "الخرز الحراري", "Heat Beads", "صفّ الخرز، اكويه، ويثبت الشكل", "Place the beads, iron them, keep the shape", "mustard", "HBD"],
  ["water-beads", "الخرز المائي", "Water Beads", "رشّة ماي والخرز يلزگ ببعضه", "A splash of water and the beads stick", "teal", "WBD"],
  ["giiker", "ألعاب Giiker", "Giiker Games", "ألعاب ذكية تحرّك المخ", "Smart games that wake up your brain", "sky", "GKR"],
];
// key, value, note
const SEED_SETTINGS = [
  ["whatsapp_number", "", "رقم الواتساب بصيغة 9647XXXXXXXXX"],
  ["instagram_url", "", "رابط كامل يبدي بـ https://"],
  ["facebook_url", "", ""],
  ["tiktok_url", "", ""],
  ["address_ar", "الموصل، العراق", ""],
  ["address_en", "Mosul, Iraq", ""],
  ["hours_ar", "", ""],
  ["hours_en", "", ""],
  ["hero_line1_ar", "ما نبيعلك منتج…", ""],
  ["hero_line2_ar", "نبيعلك تجربة.", ""],
  ["hero_line1_en", "We don't just sell kits…", ""],
  ["hero_line2_en", "we sell the experience.", ""],
  ["hero_sub_ar", "رسم، بازل، تطريز وهواية جديدة لكل مزاج.", ""],
  ["hero_sub_en", "Painting, puzzles, embroidery and a new hobby for every mood.", ""],
  ["promo_on", "FALSE", "TRUE = يظهر البانر"],
  ["promo_title_ar", "", ""],
  ["promo_title_en", "", ""],
  ["promo_text_ar", "", ""],
  ["promo_text_en", "", ""],
  ["delivery_note_ar", "الدفع عند الاستلام، ونوصّل لكل المحافظات", ""],
  ["delivery_note_en", "Cash on delivery, to every governorate", ""],
  ["trust_1_title_ar", "الدفع عند الاستلام", ""],
  ["trust_1_title_en", "Cash on delivery", ""],
  ["trust_1_text_ar", "تدفع من يوصلك الطلب", ""],
  ["trust_1_text_en", "Pay when your order arrives", ""],
  ["trust_2_title_ar", "لكل المحافظات", ""],
  ["trust_2_title_en", "Every governorate", ""],
  ["trust_2_text_ar", "نوصّل لكل محافظات العراق", ""],
  ["trust_2_text_en", "We deliver all over Iraq", ""],
  ["trust_3_title_ar", "نجاوبك بالواتساب", ""],
  ["trust_3_title_en", "Real answers on WhatsApp", ""],
  ["trust_3_text_ar", "محتار؟ راسلنا ونساعدك تختار", ""],
  ["trust_3_text_en", "Not sure? Message us and we'll help you pick", ""],
  ["show_sold_out", "FALSE", "TRUE = المنتج النافد يظهر رمادي، FALSE = يختفي"],
];

/* ==================== Setup (run once; safe to run again) ==================== */

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book || book.getName().trim() !== SHEET_NAME) {
    throw new Error('Stopped: this script must live in a Google Sheet named exactly "' + SHEET_NAME + '". Nothing was changed.');
  }
  book.setSpreadsheetTimeZone(TIMEZONE);
  Object.keys(HEADERS).forEach(name => createTab_(book, name));

  if (!readTable_('Categories').rows.length) {
    appendRows_('Categories', SEED_CATEGORIES.map((c, i) => ({
      slug: c[0], name_ar: c[1], name_en: c[2], blurb_ar: c[3], blurb_en: c[4], color: c[5], prefix: c[6], sort: i + 1, visible: true,
    })));
  }
  const have = readTable_('Settings').rows.map(r => r.key);
  const missing = SEED_SETTINGS.filter(s => have.indexOf(s[0]) < 0);
  if (missing.length) appendRows_('Settings', missing.map(s => ({ key: s[0], value: s[1], note: s[2] })));

  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('PHOTOS_FOLDER_ID')) {
    props.setProperty('PHOTOS_FOLDER_ID', DriveApp.createFolder('QStore Website Photos').getId());
  }
  if (!props.getProperty('TOKEN_SECRET')) {
    props.setProperty('TOKEN_SECRET', Utilities.getUuid() + Utilities.getUuid());
  }
  bumpVersion_();
  Logger.log('Setup finished.');
  Logger.log(props.getProperty('ADMIN_PASSWORD')
    ? 'ADMIN_PASSWORD is set. Next: Deploy > New deployment.'
    : 'NEXT STEP: Project Settings (gear) > Script properties > add ADMIN_PASSWORD.');
}

function createTab_(book, name) {
  let sheet = book.getSheetByName(name);
  if (!sheet) sheet = book.insertSheet(name);
  const width = sheet.getLastColumn();
  const now = width ? sheet.getRange(1, 1, 1, width).getValues()[0].map(String) : [];
  const missing = HEADERS[name].filter(h => now.indexOf(h) < 0);
  if (missing.length) {
    const needed = width + missing.length - sheet.getMaxColumns();
    if (needed > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), needed);
    sheet.getRange(1, width + 1, 1, missing.length).setValues([missing]);
  }
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, width + missing.length).setFontWeight('bold');

  const all = now.concat(missing), rows = sheet.getMaxRows() - 1;
  all.forEach((header, i) => {
    if (HEADERS[name].indexOf(header) < 0) return; // a column the owner added
    const column = sheet.getRange(2, i + 1, rows, 1);
    // Plain text stops Sheets from turning "2-3" into a date.
    if (NUMBERS.indexOf(header) < 0 && BOOLEANS.indexOf(header) < 0) column.setNumberFormat('@');
    if (CHOICES[header]) column.setDataValidation(listRule_(CHOICES[header]));
    if (name === 'Products' && header === 'category') column.setDataValidation(listRule_(SEED_CATEGORIES.map(c => c[0])));
  });
}

const listRule_ = values => SpreadsheetApp.newDataValidation().requireValueInList(values, true).setAllowInvalid(true).build();

/** Runs by itself when the owner edits the Sheet by hand, so visitors get the change. */
function onEdit() { bumpVersion_(); }

/* ==================== Web endpoints ==================== */

function doGet(e) {
  return respond_(() => {
    const p = (e && e.parameter) || {};
    if (p.action !== 'catalog') throw apiError_('bad_action', 'طلب غير معروف');
    return catalogJson_(p.fresh === '1');
  });
}

function doPost(e) {
  return respond_(() => {
    const body = JSON.parse(e.postData.contents);
    if (body.action === 'login') return login_(body);
    checkToken_(body.token);
    if (body.action === 'adminList') return adminList_(body);
    if (body.action === 'uploadPhoto') return uploadPhoto_(body);
    const write = WRITES[body.action];
    if (!write) throw apiError_('bad_action', 'طلب غير معروف');

    const lock = LockService.getScriptLock();
    try { lock.waitLock(20000); } catch (err) { throw apiError_('busy', 'الشيت مشغول هسه، جرّب بعد ثواني'); }
    try {
      const result = write(body);
      SpreadsheetApp.flush();
      bumpVersion_();
      return result;
    } finally {
      lock.releaseLock();
    }
  });
}

function respond_(work) {
  let out;
  try {
    const result = work();
    out = typeof result === 'string' ? result : JSON.stringify(Object.assign({ ok: true }, result));
  } catch (err) {
    if (!err.api) console.error(err);
    out = JSON.stringify({ ok: false, error: err.api || 'server', message_ar: err.api ? err.message : 'صار خلل بالسيرفر، جرّب مرة ثانية' });
  }
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

function apiError_(code, messageAr) {
  const err = new Error(messageAr);
  err.api = code;
  return err;
}

/* ==================== Public catalog ==================== */

function bumpVersion_() {
  const props = PropertiesService.getScriptProperties();
  props.setProperty('VERSION', String(Math.max(Date.now(), Number(props.getProperty('VERSION') || 0) + 1)));
}

// The cache key contains the version, so every write makes the old cache unreachable.
function catalogJson_(fresh) {
  const version = PropertiesService.getScriptProperties().getProperty('VERSION') || '0';
  const cache = CacheService.getScriptCache(), key = 'catalog:' + version + ':';
  if (!fresh) {
    const count = Number(cache.get(key + 'n'));
    if (count) {
      const keys = Array.from({ length: count }, (_, i) => key + i), parts = cache.getAll(keys);
      if (keys.every(k => parts[k] != null)) return keys.map(k => parts[k]).join('');
    }
  }
  const json = JSON.stringify(buildCatalog_(version));
  const chunks = {};
  let n = 0;
  for (let i = 0; i < json.length; i += CHUNK) chunks[key + n++] = json.slice(i, i + CHUNK);
  chunks[key + 'n'] = String(n);
  try { cache.putAll(chunks, CACHE_SECONDS); } catch (err) { console.warn('Catalog not cached: ' + err); }
  return json;
}

function buildCatalog_(version) {
  const settings = settings_();
  const categories = sortedCategories_().filter(c => c.visible);
  const visible = categories.map(c => c.slug);
  const products = readTable_('Products').rows.map(product_)
    .filter(p => p.status === 'active' && visible.indexOf(p.category) >= 0 && p.price_iqd > 0 && (p.in_stock || settings.show_sold_out))
    .sort(byOrder_)
    .map(p => { delete p.status; delete p.sort; delete p.updated_at; return compact_(p); });
  return { ok: true, version: version, settings: compact_(settings), categories: categories.map(c => { delete c.visible; return compact_(c); }), products: products };
}

/** Drops empty values. in_stock stays, because false means something there. */
function compact_(o) {
  const out = {};
  Object.keys(o).forEach(k => {
    const v = o[k], empty = v === '' || v == null || (Array.isArray(v) && !v.length) || (v === false && k !== 'in_stock');
    if (!empty) out[k] = v;
  });
  return out;
}

/** Rows with a "sort" number come first, then newest first. */
function byOrder_(a, b) {
  const x = a.sort === '' ? Infinity : a.sort, y = b.sort === '' ? Infinity : b.sort;
  return x === y ? String(b.created_at).localeCompare(String(a.created_at)) : x < y ? -1 : 1;
}

/* ==================== Sheet rows <-> objects ==================== */

const isTrue_ = v => v === true || String(v).trim().toUpperCase() === 'TRUE';
const split_ = v => (Array.isArray(v) ? v : String(v == null ? '' : v).split(/[,،]/)).map(s => String(s).trim()).filter(String);

function number_(v) {
  if (v === '' || v == null) return '';
  const n = Number(String(v).replace(/[,\s]/g, ''));
  return isFinite(n) ? n : '';
}

/** "30×40=15000; 40×50=20000" -> [{label, price}] */
function parseOptions_(text) {
  return String(text || '').split(/[;؛\n]/).map(part => {
    const at = part.lastIndexOf('=');
    return at < 1 ? null : { label: part.slice(0, at).trim(), price: number_(part.slice(at + 1)) };
  }).filter(o => o && o.label && o.price > 0);
}

/** A Products row as the site and admin use it. */
function product_(row) {
  const p = {};
  HEADERS.Products.forEach(h => {
    const v = row[h];
    p[h] = BOOLEANS.indexOf(h) >= 0 ? isTrue_(v) : NUMBERS.indexOf(h) >= 0 ? number_(v)
      : v instanceof Date ? Utilities.formatDate(v, TIMEZONE, "yyyy-MM-dd'T'HH:mm:ssXXX") : String(v == null ? '' : v).trim();
  });
  p.options = parseOptions_(p.options);
  p.photos = split_(p.photos);
  p.tags = split_(p.tags);
  p.status = p.status || 'hidden';
  return p;
}

function category_(row) {
  const c = {};
  HEADERS.Categories.forEach(h => { c[h] = h === 'visible' ? isTrue_(row[h]) : h === 'sort' ? number_(row[h]) : String(row[h] == null ? '' : row[h]).trim(); });
  return c;
}

const sortedCategories_ = () => readTable_('Categories').rows.map(category_)
  .sort((a, b) => (a.sort === '' ? 999 : a.sort) - (b.sort === '' ? 999 : b.sort));

function settings_() {
  const out = {};
  readTable_('Settings').rows.forEach(r => {
    const v = r.value, text = String(v == null ? '' : v).trim();
    out[r.key] = /^(true|false)$/i.test(text) ? isTrue_(text) : text;
  });
  return out;
}

/** Reads a tab by header name. Each row gets _row, its line number. Rows without an ID are skipped. */
function readTable_(name) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) throw new Error('Missing tab ' + name + '. Run setup().');
  const values = sheet.getDataRange().getValues(), headers = values[0].map(h => String(h).trim()), id = HEADERS[name][0];
  const idAt = headers.indexOf(id);
  if (idAt < 0) throw new Error('Tab ' + name + ' has no "' + id + '" column.');
  const rows = [];
  let last = 1;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idAt]).trim() === '') continue;
    last = i + 1;
    const row = { _row: i + 1 };
    headers.forEach((h, c) => { if (h) row[h] = values[i][c]; });
    row[id] = String(row[id]).trim();
    rows.push(row);
  }
  return { sheet: sheet, headers: headers, rows: rows, last: last };
}

/** What goes into a cell. A leading "=" is kept as text, never run as a formula. */
function cell_(header, v) {
  if (BOOLEANS.indexOf(header) >= 0) return isTrue_(v);
  if (NUMBERS.indexOf(header) >= 0) return number_(v);
  if (header === 'options' && Array.isArray(v)) {
    v = v.map(o => ({ label: String(o.label || '').replace(/[;؛=\n]/g, ' ').trim(), price: number_(o.price) }))
      .filter(o => o.label && o.price > 0).map(o => o.label + '=' + o.price).join('; ');
  } else if (header === 'photos' || header === 'tags') {
    v = split_(v).join(', ');
  }
  v = String(v == null ? '' : v).trim();
  return v.charAt(0) === '=' ? "'" + v : v;
}

function appendRows_(name, objects) {
  const t = readTable_(name), first = t.last + 1;
  const short = first + objects.length - 1 - t.sheet.getMaxRows();
  if (short > 0) t.sheet.insertRowsAfter(t.sheet.getMaxRows(), short);
  t.headers.forEach((h, c) => {
    if (HEADERS[name].indexOf(h) < 0) return;
    const range = t.sheet.getRange(first, c + 1, objects.length, 1);
    if (BOOLEANS.indexOf(h) >= 0) range.setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
    else if (NUMBERS.indexOf(h) < 0) range.setNumberFormat('@');
    range.setValues(objects.map(o => [cell_(h, o[h])]));
  });
}

/** Changes only the given columns of one row, so the owner's own columns are never touched. */
function updateRow_(table, row, changes) {
  Object.keys(changes).forEach(h => {
    const c = table.headers.indexOf(h);
    if (c < 0) return;
    const range = table.sheet.getRange(row, c + 1);
    if (NUMBERS.indexOf(h) < 0 && BOOLEANS.indexOf(h) < 0) range.setNumberFormat('@');
    range.setValue(cell_(h, changes[h]));
  });
}

const now_ = () => Utilities.formatDate(new Date(), TIMEZONE, "yyyy-MM-dd'T'HH:mm:ssXXX");

/* ==================== Login ==================== */

// The password is part of the signature, so changing it logs everyone out.
function sign_(expires) {
  const props = PropertiesService.getScriptProperties();
  const secret = props.getProperty('TOKEN_SECRET'), password = props.getProperty('ADMIN_PASSWORD');
  if (!secret || !password) throw apiError_('not_ready', 'الإعداد ما كامل: شغّل setup وحط ADMIN_PASSWORD');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(expires + '|' + password, secret, Utilities.Charset.UTF_8));
}

function login_(body) {
  const expires = Date.now() + TOKEN_DAYS * 86400000, signature = sign_(expires);
  if (String(body.password || '') !== PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD')) {
    Utilities.sleep(1500); // slows down guessing
    throw apiError_('wrong_password', 'كلمة المرور غلط');
  }
  return { token: expires + '.' + signature, expires: expires };
}

function checkToken_(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2 || !(Number(parts[0]) > Date.now()) || sign_(parts[0]) !== parts[1]) {
    throw apiError_('auth', 'خلصت الجلسة، ادخل مرة ثانية');
  }
}

/* ==================== Admin actions ==================== */

function adminList_(body) {
  const products = readTable_('Products').rows.map(product_).filter(p => body.includeArchived || p.status !== 'archived').sort(byOrder_);
  return { products: products, categories: sortedCategories_(), settings: settings_() };
}

function uploadPhoto_(body) {
  if (!/^image\/(webp|jpeg|png)$/.test(body.mimeType)) throw apiError_('bad_photo', 'نوع الصورة ما مدعوم');
  const name = String(body.filename || 'photo').replace(/[\\/]/g, '-').slice(0, 100);
  const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('PHOTOS_FOLDER_ID'));
  const file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(body.base64), body.mimeType, name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { id: file.getId() };
}

/** Keeps known columns and checks the ones that were sent. */
function cleanProduct_(input, creating) {
  const p = {};
  HEADERS.Products.forEach(h => { if (h in input && ['code', 'created_at', 'updated_at'].indexOf(h) < 0) p[h] = input[h]; });
  if (creating || 'name_ar' in p) { if (!String(p.name_ar || '').trim()) throw apiError_('bad_name', 'اكتب الاسم بالعربي'); }
  if (creating || 'price_iqd' in p) {
    const price = number_(p.price_iqd);
    if (!(price > 0) || price % 1) throw apiError_('bad_price', 'السعر لازم يكون رقم صحيح');
  }
  if (creating || 'category' in p) findCategory_(p.category);
  ['status', 'badge', 'difficulty'].forEach(h => {
    if (p[h] && CHOICES[h].indexOf(p[h]) < 0) throw apiError_('bad_value', 'قيمة غلط: ' + h);
  });
  return p;
}

function findCategory_(slug) {
  const c = readTable_('Categories').rows.map(category_).filter(x => x.slug === slug)[0];
  if (!c) throw apiError_('bad_category', 'اختار القسم');
  return c;
}

function findRow_(table, id, value) {
  const row = table.rows.filter(r => r[id] === String(value))[0];
  if (!row) throw apiError_('not_found', 'ما لگينا: ' + value);
  return row;
}

/** Archived products keep their codes, so a number is never used twice. */
function nextNumber_(rows, prefix) {
  return rows.reduce((max, r) => {
    const m = r.code.match(/^(.+)-(\d+)$/);
    return m && m[1] === prefix ? Math.max(max, Number(m[2])) : max;
  }, 0) + 1;
}
const makeCode_ = (prefix, n) => prefix + '-' + String(n).padStart(3, '0');

function prefixOf_(category) {
  if (!/^[A-Z]{3}$/.test(category.prefix)) throw apiError_('bad_prefix', 'القسم يحتاج بداية كود من 3 حروف إنكليزية');
  return category.prefix;
}

const getProduct_ = code => product_(findRow_(readTable_('Products'), 'code', code));

// If the phone loses the answer and sends again, request_id finds the first save: no duplicates.
const remembered_ = id => (id ? CacheService.getScriptCache().get('req:' + id) : null);
const remember_ = (id, value) => { if (id) CacheService.getScriptCache().put('req:' + id, value, 21600); };

const WRITES = {
  saveProduct(body) {
    const input = body.product || {}, code = input.code || remembered_(body.request_id);
    if (code) {
      const changes = cleanProduct_(input, false), t = readTable_('Products'), row = findRow_(t, 'code', code);
      updateRow_(t, row._row, Object.assign(changes, { updated_at: now_() }));
      return { product: getProduct_(code) };
    }
    const p = cleanProduct_(input, true);
    const prefix = prefixOf_(findCategory_(p.category));
    const fresh = makeCode_(prefix, nextNumber_(readTable_('Products').rows, prefix));
    appendRows_('Products', [Object.assign({ status: 'active', in_stock: true }, p, { code: fresh, created_at: now_(), updated_at: now_() })]);
    remember_(body.request_id, fresh);
    return { product: getProduct_(fresh) };
  },

  /** One code, or many with codes[]. */
  setFlags(body) {
    const changes = { updated_at: now_() };
    if ('in_stock' in body) changes.in_stock = body.in_stock === true;
    if ('status' in body) {
      if (CHOICES.status.indexOf(body.status) < 0) throw apiError_('bad_value', 'قيمة غلط: status');
      changes.status = body.status;
    }
    const t = readTable_('Products'), codes = body.codes || [body.code];
    codes.map(code => findRow_(t, 'code', code)).forEach(row => updateRow_(t, row._row, changes));
    return { codes: codes };
  },

  archiveProduct(body) {
    return WRITES.setFlags({ code: body.code, status: 'archived' });
  },

  bulkCreate(body) {
    const before = remembered_(body.request_id);
    let codes = before ? JSON.parse(before) : null;
    if (!codes) {
      const ids = split_(body.photoIds || []);
      if (!ids.length || ids.length > 60) throw apiError_('bad_photos', 'اختار من 1 إلى 60 صورة');
      const category = findCategory_(body.category), prefix = prefixOf_(category);
      let n = nextNumber_(readTable_('Products').rows, prefix);
      const list = ids.map(id => {
        const code = makeCode_(prefix, n++);
        return { code: code, category: category.slug, name_ar: category.name_ar + ' ' + code, price_iqd: body.price_iqd, options: body.options || [],
          in_stock: true, status: body.publish === true ? 'active' : 'hidden', photos: [id], created_at: now_(), updated_at: now_() };
      });
      cleanProduct_(list[0], true);
      appendRows_('Products', list);
      codes = list.map(p => p.code);
      remember_(body.request_id, JSON.stringify(codes));
    }
    const rows = readTable_('Products').rows;
    return { products: rows.filter(r => codes.indexOf(r.code) >= 0).map(product_) };
  },

  saveCategory(body) {
    const input = body.category || {}, c = {};
    HEADERS.Categories.forEach(h => { if (h in input && h !== 'slug') c[h] = input[h]; });
    if ('name_ar' in c && !String(c.name_ar).trim()) throw apiError_('bad_name', 'اكتب الاسم بالعربي');
    if (c.color && CHOICES.color.indexOf(c.color) < 0) throw apiError_('bad_value', 'قيمة غلط: color');
    const t = readTable_('Categories'), row = findRow_(t, 'slug', input.slug);
    if ('prefix' in c) {
      c.prefix = String(c.prefix).trim().toUpperCase();
      prefixOf_(c);
      if (t.rows.some(r => r.slug !== row.slug && String(r.prefix).trim() === c.prefix)) throw apiError_('bad_prefix', 'بداية الكود مستخدمة بقسم ثاني');
    }
    updateRow_(t, row._row, c);
    return { category: findCategory_(row.slug) };
  },

  reorderCategories(body) {
    const t = readTable_('Categories');
    (body.slugs || []).map(slug => findRow_(t, 'slug', slug)).forEach((row, i) => updateRow_(t, row._row, { sort: i + 1 }));
    return { categories: sortedCategories_() };
  },

  saveSettings(body) {
    const input = Object.assign({}, body.settings);
    if (input.whatsapp_number) {
      input.whatsapp_number = String(input.whatsapp_number).replace(/\D/g, '');
      if (!/^9647\d{9}$/.test(input.whatsapp_number)) throw apiError_('bad_whatsapp', 'رقم الواتساب لازم يكون بصيغة 9647XXXXXXXXX');
    }
    const t = readTable_('Settings'), known = SEED_SETTINGS.map(s => s[0]), add = [];
    Object.keys(input).filter(k => known.indexOf(k) >= 0).forEach(key => {
      const value = typeof input[key] === 'boolean' ? String(input[key]).toUpperCase() : input[key];
      const row = t.rows.filter(r => r.key === key)[0];
      if (row) updateRow_(t, row._row, { value: value });
      else add.push({ key: key, value: value });
    });
    if (add.length) appendRows_('Settings', add);
    return { settings: settings_() };
  },

  /** "Refresh site data now": the version bump after every write does the work. */
  refresh() { return {}; },
};
