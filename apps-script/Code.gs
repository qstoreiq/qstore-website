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
    'contents_ar', 'contents_en', 'tags', 'created_at', 'updated_at', 'photo_tags', 'safety_ar', 'safety_en'],
  // Products inherit difficulty, time, age, contents, steps, questions, safety and extra photos from their category.
  Categories: ['slug', 'name_ar', 'name_en', 'blurb_ar', 'blurb_en', 'color', 'photo', 'prefix', 'sort', 'visible',
    'who', 'mood', 'difficulty', 'time', 'age', 'contents_ar', 'contents_en', 'not_included_ar', 'not_included_en', 'steps_ar', 'steps_en',
    'faq_ar', 'faq_en', 'safety_ar', 'safety_en', 'photo_box', 'photo_size', 'photo_close', 'video_url', 'addons'],
  Settings: ['key', 'value', 'note'],
  Reviews: ['id', 'created_at', 'name', 'gov', 'text_ar', 'text_en', 'stars', 'photo', 'code', 'category', 'consent', 'visible', 'sort'],
  // Orders and Searches hold customers' data: they never go into the public catalog.
  Orders: ['order_no', 'created_at', 'status', 'name', 'phone', 'gov', 'area', 'notes', 'gift', 'gift_note', 'items', 'codes', 'pieces',
    'products_total', 'discount', 'delivery', 'gift_fee', 'total', 'lang', 'source', 'campaign', 'updated_at'],
  Searches: ['day', 'term', 'count'],
};
const NUMBERS = ['price_iqd', 'old_price_iqd', 'sort', 'stars', 'products_total', 'discount', 'delivery', 'gift_fee', 'total', 'count'];
const BOOLEANS = ['in_stock', 'featured', 'visible', 'consent', 'gift'];
const ORDER_STATUS = ['new', 'confirmed', 'shipped', 'delivered', 'returned', 'cancelled'];
const ORDERS_SHOWN = 300;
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
// Added switched off, so an empty category doesn't show. Switch each one on when it has products.
const NEW_CATEGORIES = [
  ["stands", "ستاندات اللوحات", "Stands for Paintings", "ستاند يشيل لوحتك ويخليها تبين", "A stand to show off your painting", "sage", "STD"],
  ["supplies", "ألوان وأقلام", "Paints and Markers", "ألوان وأقلام للرسم والتلوين", "Paints and markers for drawing and coloring", "pink", "SUP"],
  ["kids-sheets", "كارتات وأوراق عمل للأطفال", "Children's Cards and Worksheets", "كارتات وأوراق عمل للصغار", "Cards and worksheets for little ones", "mustard", "KDS"],
];
const SMALL_PARTS = ["قطع صغيرة، خطر اختناق. مو للأطفال الأقل من 3 سنين.", "Small parts, choking hazard. Not for children under 3."];
// Start values per category. setup() fills only empty cells. Lists use | between items.
const CATEGORY_START = {
  "paint-by-numbers": { who: "me, gift", mood: "calm",
    steps_ar: "اختار رقم وافتح لونه | لوّن كل المساحات اللي بيها نفس الرقم | خلّيها تنشف وعلّقها",
    steps_en: "Pick a number and open its paint | Fill every area with that number | Let it dry and hang it up",
    contents_ar: "قماش كانفاس مرقّم على إطار خشب | ألوان أكرلك | فرش للتلوين", contents_en: "Numbered canvas on a wooden frame | Acrylic paints | Brushes",
    not_included_ar: "الستاند", not_included_en: "the stand" },
  "diamond-painting": { who: "me, gift", mood: "sparkle, calm",
    steps_ar: "افتح جزء صغير من الغلاف | القط الحبّة بالقلم | حطّها على رمزها",
    steps_en: "Peel back a small part of the cover | Pick up a gem with the pen | Place it on its symbol",
    contents_ar: "لوحة على إطار خشب | خرز مربع | أدوات العمل", contents_en: "Canvas on a wooden frame | Square gems | Tools",
    not_included_ar: "الستاند", not_included_en: "the stand", safety_ar: SMALL_PARTS[0], safety_en: SMALL_PARTS[1] },
  "diamond-stickers": { who: "me, kid", mood: "sparkle",
    steps_ar: "اختار الملصق | رصّع الحبّات على الرموز | ألصقه وين ما تحب", steps_en: "Choose a sticker | Set the gems on the symbols | Stick it wherever you like",
    safety_ar: SMALL_PARTS[0], safety_en: SMALL_PARTS[1] },
  "wooden-puzzles": { who: "me, gift, together", mood: "build",
    steps_ar: "افرش القطع وشوف أشكالها | ابدي بالحواف | ركّبها لآخر قطعة", steps_en: "Spread out the pieces and look at their shapes | Start with the edges | Fit them to the last piece",
    safety_ar: SMALL_PARTS[0], safety_en: SMALL_PARTS[1] },
  "doll-houses": { who: "me, gift", mood: "build",
    steps_ar: "رتّب القطع حسب الدليل | ركّب غرفة غرفة | كمّل التفاصيل الصغيرة", steps_en: "Sort the parts with the guide | Build it room by room | Finish the small details",
    contents_ar: "قطع البيت | إنارة LED | صندوق موسيقى | غطاء ضد الغبار", contents_en: "House parts | LED lights | Music box | Dust cover",
    safety_ar: SMALL_PARTS[0], safety_en: SMALL_PARTS[1] },
  "embroidery": { who: "me, gift", mood: "thread",
    steps_ar: "ثبّت القماش بالطارة | امشي على الرسمة بالغرزة | علّقها بطارتها", steps_en: "Fix the fabric in the hoop | Stitch along the drawing | Hang it in its hoop" },
  "sewing-books": { who: "me, together", mood: "thread",
    steps_ar: "اختار الصفحة | خيّط القطع ويا الدليل | كمّل كتابك صفحة صفحة", steps_en: "Choose a page | Sew the pieces with the guide | Finish your book page by page" },
  "coloring-books": { who: "me, kid, together", mood: "calm",
    steps_ar: "اختار صفحة | لوّن ويا الأرقام | اقلب للصفحة الجاية", steps_en: "Choose a page | Color by the numbers | Turn to the next page" },
  "pom-pom": { who: "me, kid, together", mood: "calm",
    steps_ar: "اختار الكرة حسب لونها | ثبّتها بمكانها | كمّل الشكل", steps_en: "Choose a ball by its color | Fix it in its place | Complete the shape",
    contents_ar: "لوحة بإطار خشب | كرات بوم بوم | صمغ | ملقط", contents_en: "Board with a wooden frame | Pom-poms | Glue | Tweezers",
    safety_ar: SMALL_PARTS[0], safety_en: SMALL_PARTS[1] },
  "heat-beads": { who: "kid, together", mood: "build",
    steps_ar: "صفّ الخرز على القاعدة | غطّيه بالورق واكويه | خلّيه يبرد وشيله", steps_en: "Place the beads on the base | Cover with the paper and iron it | Let it cool and lift it off",
    safety_ar: SMALL_PARTS[0] + " الكوي يسويه شخص كبير.", safety_en: SMALL_PARTS[1] + " An adult does the ironing." },
  "water-beads": { who: "kid, together", mood: "build",
    steps_ar: "رتّب الخرز على القالب | رشّه بالماي وانتظر 30 إلى 45 دقيقة | شيل الشكل بالأداة", steps_en: "Arrange the beads on the mold | Spray with water and wait 30 to 45 minutes | Lift the shape off with the tool",
    contents_ar: "خرز بكل الألوان | قوالب ونماذج | بخاخ ماي | أداة لرفع الشكل", contents_en: "Beads in every color | Molds and patterns | Water spray | Lifting tool",
    safety_ar: SMALL_PARTS[0], safety_en: SMALL_PARTS[1] },
  "giiker": { who: "kid, together, gift", mood: "build" },
};

// The owner's own start values (phone, delivery prices…). Empty here because this repo is public:
// the private copy that gets pasted into Google has them filled in. setup() never replaces a value that is already there.
const OWNER_VALUES = {};

// Default texts of the first version → new ones. setup() replaces a text only if the owner never changed it.
const NEW_TEXTS = {
  hero_line1_ar: "وقت إلك، وشي حلو", hero_line2_ar: "من صنع إيدك.", hero_line1_en: "Time for yourself,", hero_line2_en: "and something lovely you made.",
  hero_sub_ar: "رسم بالأرقام، ألماس، بازل خشبي وتطريز. عدّة كاملة توصلك للبيت، وما تحتاج أي خبرة.",
  hero_sub_en: "Paint by numbers, diamond art, wooden puzzles and embroidery. A full kit comes to your door. No experience needed.",
  trust_1_title_ar: "تأكد قبل ما تدفع", trust_1_title_en: "Check before you pay",
  trust_1_text_ar: "افتح الطلب يم المندوب، وإذا بيه خلل رجّعه وياه.", trust_1_text_en: "Open it with the courier there. If something's wrong, send it back with them.",
  trust_2_title_ar: "الدفع عند الاستلام", trust_2_title_en: "Cash on delivery", trust_2_text_ar: "تدفع من يوصلك الطلب.", trust_2_text_en: "Pay when it arrives.",
  trust_3_title_ar: "لكل المحافظات", trust_3_title_en: "Every governorate",
  trust_3_text_ar: "وسعر التوصيل مكتوب قبل ما تطلب.", trust_3_text_en: "You see the delivery price before you order.",
};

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
  // Added with the store upgrade. Empty = the feature is hidden.
  ["announce_ar", "", "سطر واحد فوق الموقع"],
  ["announce_en", "", ""],
  ["hero_photo", "", "صورة بدل اللوحة بالصفحة الرئيسية"],
  ["trust_4_title_ar", "متجر معروف", ""],
  ["trust_4_title_en", "A shop people know", ""],
  ["trust_4_text_ar", "حسابنا موثّق بإنستغرام ويتابعه أكثر من 31 ألف.", ""],
  ["trust_4_text_en", "Our Instagram is verified, with over 31,000 followers.", ""],
  ["return_phone", "", "رقم الاسترجاع 07XXXXXXXXX"],
  ["parcel_check", "", "all أو nineveh أو outside"],
  ["delivery_fees", "", "مثال: نينوى=3000; *=5000 (النجمة = باقي المحافظات)"],
  ["delivery_days", "", "مثال: نينوى=1-2; *=2-4"],
  ["offer_type", "", "third_free أو percent أو tiers أو فارغ"],
  ["offer_value", "", "percent: 20 · tiers: 3=3000; 4=6000 · third_free: فارغ أو 1"],
  ["offer_categories", "", "أقسام العرض، بينها فارزة. فارغ = كل المنتجات"],
  ["offer_ends", "", "مثال: 2027-01-31"],
  ["free_delivery_pieces", "", "مثال: 2"],
  ["free_delivery_from", "", "مثال: 50000"],
  ["how_video_url", "", "رابط ريل من صفحتنا"],
  ["price_bands", "15000, 25000", "حدود الأسعار للهدايا والأسئلة"],
  ["gift_on", "TRUE", "TRUE = يظهر خيار الهدية"],
  ["gift_wrap_price", "", "سعر التغليف، فارغ = بدون تغليف"],
  ["custom_on", "FALSE", "TRUE = تظهر صفحة صورتك لوحة"],
  ["custom_prices", "", "مثال: 40×50=45000; 60×75=65000"],
  ["custom_days", "", "مثال: 50"],
  ["story_ar", "العالم مليان أشياء جاهزة، وإحنا نحب الشي اللي تسويه بإيدك. بدينا بفكرة صغيرة عند عائلة من الموصل، وكبرت ويانا.", ""],
  ["story_en", "The world is full of ready-made things. We love the ones you make yourself. We started as a small idea in a family from Mosul, and it grew with us.", ""],
  ["meta_pixel_id", "", ""],
  ["licence_no", "", ""],
];

/* ==================== Setup (run once; safe to run again) ==================== */

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book || book.getName().trim() !== SHEET_NAME) {
    throw new Error('Stopped: this script must live in a Google Sheet named exactly "' + SHEET_NAME + '". Nothing was changed.');
  }
  // 1. A dated copy first, so nothing can be lost. It is private to you, like the Sheet.
  const copyName = SHEET_NAME + ' backup ' + Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH-mm');
  if (book.getSheetByName('Products')) { book.copy(copyName); Logger.log('Backup made: "' + copyName + '"'); }

  // 2. Missing tabs, columns, categories and settings. Nothing is renamed or removed.
  book.setSpreadsheetTimeZone(TIMEZONE);
  Object.keys(HEADERS).forEach(name => createTab_(book, name));

  if (!readTable_('Categories').rows.length) {
    appendRows_('Categories', SEED_CATEGORIES.map((c, i) => ({
      slug: c[0], name_ar: c[1], name_en: c[2], blurb_ar: c[3], blurb_en: c[4], color: c[5], prefix: c[6], sort: i + 1, visible: true,
    })));
  }
  addNewCategories_();
  const have = readTable_('Settings').rows.map(r => r.key);
  const missing = SEED_SETTINGS.filter(s => have.indexOf(s[0]) < 0);
  if (missing.length) appendRows_('Settings', missing.map(s => ({ key: s[0], value: s[1], note: s[2] })));

  // 3. The key that lets only our own site save orders.
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ORDER_KEY')) props.setProperty('ORDER_KEY', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));

  // 4. The owner's values go into empty cells only; old default texts are replaced only if they were never changed.
  const t = readTable_('Settings'), old = {};
  SEED_SETTINGS.forEach(s => { old[s[0]] = s[1]; });
  t.rows.forEach(r => {
    const now = String(r.value == null ? '' : r.value).trim();
    if (OWNER_VALUES[r.key] && !now) updateRow_(t, r._row, { value: OWNER_VALUES[r.key] });
    else if (NEW_TEXTS[r.key] && now === old[r.key]) updateRow_(t, r._row, { value: NEW_TEXTS[r.key] });
  });

  if (!props.getProperty('PHOTOS_FOLDER_ID')) {
    props.setProperty('PHOTOS_FOLDER_ID', DriveApp.createFolder('QStore Website Photos').getId());
  }
  if (!props.getProperty('TOKEN_SECRET')) {
    props.setProperty('TOKEN_SECRET', Utilities.getUuid() + Utilities.getUuid());
  }
  bumpVersion_();
  Logger.log('Setup finished.');
  Logger.log('ORDER_KEY (paste it only where the steps say): ' + props.getProperty('ORDER_KEY'));
  Logger.log(props.getProperty('ADMIN_PASSWORD')
    ? 'ADMIN_PASSWORD is set. Next: Deploy > Manage deployments > pencil > New version (first time only: New deployment).'
    : 'NEXT STEP: Project Settings (gear) > Script properties > add ADMIN_PASSWORD.');
}

function addNewCategories_() {
  const slugs = readTable_('Categories').rows.map(r => r.slug);
  const fresh = NEW_CATEGORIES.filter(c => slugs.indexOf(c[0]) < 0);
  if (fresh.length) appendRows_('Categories', fresh.map((c, i) => ({
    slug: c[0], name_ar: c[1], name_en: c[2], blurb_ar: c[3], blurb_en: c[4], color: c[5], prefix: c[6], sort: slugs.length + i + 1, visible: false,
  })));
  const t = readTable_('Categories');
  t.rows.forEach(r => {
    const start = CATEGORY_START[r.slug], changes = {};
    Object.keys(start || {}).forEach(h => { if (String(r[h] == null ? '' : r[h]).trim() === '') changes[h] = start[h]; });
    updateRow_(t, r._row, changes);
  });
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
    const choices = name === 'Orders' && header === 'status' ? ORDER_STATUS : CHOICES[header];
    if (choices) column.setDataValidation(listRule_(choices));
    if (name === 'Products' && header === 'category') column.setDataValidation(listRule_(SEED_CATEGORIES.concat(NEW_CATEGORIES).map(c => c[0])));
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
    return catalogJson_(p.fresh === '1', p.all === '1');
  });
}

function doPost(e) {
  return respond_(() => {
    const body = JSON.parse(e.postData.contents);
    if (body.action === 'login') return login_(body);
    if (LOGS[body.action]) return log_(body);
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
      if (body.action !== 'setOrderStatus') bumpVersion_(); // orders are not part of the catalog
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
    out = JSON.stringify({ ok: false, error: err.api || 'server', message_ar: err.api ? err.message : 'صار خلل بالسيرفر، جرّب مرة ثانية', field: err.field });
  }
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

/** field = the setting or input the message is about, so the admin can show it in the right place. */
function apiError_(code, messageAr, field) {
  const err = new Error(messageAr);
  err.api = code;
  err.field = field;
  return err;
}

/* ==================== Public catalog ==================== */

function bumpVersion_() {
  const props = PropertiesService.getScriptProperties();
  props.setProperty('VERSION', String(Math.max(Date.now(), Number(props.getProperty('VERSION') || 0) + 1)));
}

// The cache key contains the version, so every write makes the old cache unreachable.
// all=1 is the new site: it also gets sold-out products (marked in_stock: false) and customers' photos.
function catalogJson_(fresh, all) {
  const version = PropertiesService.getScriptProperties().getProperty('VERSION') || '0';
  const cache = CacheService.getScriptCache(), key = 'catalog:' + (all ? 'all:' : '') + version + ':';
  if (!fresh) {
    const count = Number(cache.get(key + 'n'));
    if (count) {
      const keys = Array.from({ length: count }, (_, i) => key + i), parts = cache.getAll(keys);
      if (keys.every(k => parts[k] != null)) return keys.map(k => parts[k]).join('');
    }
  }
  const json = JSON.stringify(buildCatalog_(version, all));
  const chunks = {};
  let n = 0;
  for (let i = 0; i < json.length; i += CHUNK) chunks[key + n++] = json.slice(i, i + CHUNK);
  chunks[key + 'n'] = String(n);
  try { cache.putAll(chunks, CACHE_SECONDS); } catch (err) { console.warn('Catalog not cached: ' + err); }
  return json;
}

function buildCatalog_(version, all) {
  const settings = settings_();
  // The old site reads the plain catalog until the switch: it keeps its old texts.
  if (!all) SEED_SETTINGS.forEach(s => { if (NEW_TEXTS[s[0]] && settings[s[0]] === NEW_TEXTS[s[0]]) settings[s[0]] = s[1]; });
  const categories = sortedCategories_().filter(c => c.visible);
  const visible = categories.map(c => c.slug);
  const products = readTable_('Products').rows.map(product_)
    .filter(p => p.status === 'active' && visible.indexOf(p.category) >= 0 && p.price_iqd > 0 && (all || p.in_stock || settings.show_sold_out))
    .sort(byOrder_)
    .map(p => { delete p.status; delete p.sort; delete p.updated_at; return compact_(p); });
  const out = { ok: true, version: version, settings: compact_(settings), categories: categories.map(c => { delete c.visible; return compact_(c); }), products: products };
  if (all) {
    out.reviews = readTable_('Reviews').rows.map(review_).filter(r => r.consent && r.visible).sort(byOrder_)
      .map(r => { delete r.consent; delete r.visible; delete r.sort; return compact_(r); });
  }
  return out;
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
  p.photo_tags = String(p.photo_tags || '').split(',').map(x => x.trim());
  while (p.photo_tags.length && !p.photo_tags[p.photo_tags.length - 1]) p.photo_tags.pop();
  p.size = tidySize_(p.size);
  p.options.forEach(o => { o.label = tidySize_(o.label); });
  p.status = p.status || 'hidden';
  return p;
}

/** "50*40", "40x50" and "40 × 50" all become "40×50", smaller number first. */
function tidySize_(v) {
  return String(v == null ? '' : v).replace(/\d+(?:\.\d+)?(?:\s*[x×X*]\s*\d+(?:\.\d+)?)+/g, m => {
    const n = m.split(/\s*[x×X*]\s*/);
    return (n.length === 2 ? n.sort((a, b) => a - b) : n).join('×');
  });
}

function plain_(name, row) {
  const o = {};
  HEADERS[name].forEach(h => {
    const v = row[h];
    o[h] = BOOLEANS.indexOf(h) >= 0 ? isTrue_(v) : NUMBERS.indexOf(h) >= 0 ? number_(v)
      : v instanceof Date ? Utilities.formatDate(v, TIMEZONE, "yyyy-MM-dd'T'HH:mm:ssXXX") : String(v == null ? '' : v).trim();
  });
  return o;
}
const review_ = row => plain_('Reviews', row);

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
  } else if (header === 'photo_tags' && Array.isArray(v)) {
    v = v.join(','); // empty places matter: one label per photo
  }
  if (header === 'size' || header === 'options') v = tidySize_(v);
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
  const orders = readTable_('Orders').rows.map(r => plain_('Orders', r)), latest = { orders: orders.slice(-ORDERS_SHOWN).reverse(), numbers: numbers_(orders) };
  if (body.only === 'orders') return latest;
  const products = readTable_('Products').rows.map(product_).filter(p => body.includeArchived || p.status !== 'archived').sort(byOrder_);
  return Object.assign(latest, {
    products: products, categories: sortedCategories_(), settings: settings_(), reviews: readTable_('Reviews').rows.map(review_),
  });
}

/** This week beside last week (weeks of 7 days, ending now). Money counts orders that were not returned or cancelled. */
function numbers_(orders) {
  const day = 86400000, now = Date.now(), at = o => new Date(o.created_at).getTime();
  const count = (list, key) => {
    const c = {};
    list.forEach(x => { const k = key(x); if (k) c[k] = (c[k] || 0) + 1; });
    return Object.keys(c).map(k => [k, c[k]]).sort((a, b) => b[1] - a[1]);
  };
  const week = (from, to) => {
    const list = orders.filter(o => at(o) >= from && at(o) < to), kept = list.filter(o => ['returned', 'cancelled'].indexOf(o.status) < 0);
    const value = kept.reduce((n, o) => n + (Number(o.total) || 0), 0), pieces = {};
    kept.forEach(o => split_(o.codes).forEach(x => { const m = x.match(/^(.+?)(?:x(\d+))?$/); pieces[m[1]] = (pieces[m[1]] || 0) + Number(m[2] || 1); }));
    return {
      orders: list.length, value: value, average: kept.length ? Math.round(value / kept.length) : 0,
      delivered: list.filter(o => o.status === 'delivered').length, returned: list.filter(o => o.status === 'returned').length,
      products: Object.keys(pieces).map(k => [k, pieces[k]]).sort((a, b) => b[1] - a[1]),
      govs: count(list, o => o.gov), sources: count(list, o => o.source || 'direct'),
    };
  };
  const terms = {}, limit = Utilities.formatDate(new Date(now - 30 * day), TIMEZONE, 'yyyy-MM-dd');
  readTable_('Searches').rows.forEach(r => { if (dayText_(r.day) >= limit) terms[r.term] = (terms[r.term] || 0) + (Number(r.count) || 0); });
  return {
    week: week(now - 7 * day, now + day), last: week(now - 14 * day, now - 7 * day),
    searches: Object.keys(terms).map(k => [k, terms[k]]).sort((a, b) => b[1] - a[1]).slice(0, 20),
  };
}
const dayText_ = v => (v instanceof Date ? Utilities.formatDate(v, TIMEZONE, 'yyyy-MM-dd') : String(v || '').slice(0, 10));

/* ==================== Orders and searches (sent by our own site only) ==================== */

const text_ = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0009\u000B-\u001F]/g, ' ').trim().slice(0, max);
const amount_ = v => Math.min(1e9, Math.max(0, Math.round(Number(v) || 0)));

function log_(body) {
  const key = PropertiesService.getScriptProperties().getProperty('ORDER_KEY');
  if (!key || String(body.key || '') !== key) throw apiError_('auth', 'مفتاح الطلبات غلط');
  const lock = LockService.getScriptLock();
  try { lock.waitLock(25000); } catch (err) { throw apiError_('busy', 'الشيت مشغول هسه، جرّب بعد ثواني'); }
  try { return LOGS[body.action](body); } finally { lock.releaseLock(); }
}

const LOGS = {
  /** Same number and phone again = the same order, so its row is updated. */
  logOrder(body) {
    const o = body.order || {}, no = text_(o.order_no, 20), phone = text_(o.phone, 11);
    if (!/^QS-\d{6}-\d{4}$/.test(no) || !/^07\d{9}$/.test(phone) || !text_(o.name, 80)) throw apiError_('bad_order', 'الطلب ناقص');
    const row = {
      name: text_(o.name, 80), gov: text_(o.gov, 30), area: text_(o.area, 200), notes: text_(o.notes, 500),
      gift: o.gift === true, gift_note: text_(o.gift_note, 150), items: text_(o.items, 4000), codes: text_(o.codes, 1500), pieces: String(amount_(o.pieces)),
      products_total: amount_(o.products_total), discount: amount_(o.discount), delivery: o.delivery === '' || o.delivery == null ? '' : amount_(o.delivery),
      gift_fee: amount_(o.gift_fee), total: amount_(o.total), lang: o.lang === 'en' ? 'en' : 'ar',
      source: text_(o.source, 60), campaign: text_(o.campaign, 60), updated_at: now_(),
    };
    const t = readTable_('Orders'), same = t.rows.filter(r => r.order_no === no && String(r.phone).trim() === phone)[0];
    if (same) updateRow_(t, same._row, row);
    else appendRows_('Orders', [Object.assign({ order_no: no, phone: phone, status: 'new', created_at: now_() }, row)]);
    return { order_no: no };
  },

  logSearch(body) {
    const term = text_(body.term, 40).toLowerCase(), day = now_().slice(0, 10);
    if (term.length < 3) throw apiError_('bad_term', 'كلمة قصيرة');
    const t = readTable_('Searches'), same = t.rows.filter(r => dayText_(r.day) === day && String(r.term) === term)[0];
    if (same) updateRow_(t, same._row, { count: (Number(same.count) || 0) + 1 });
    else appendRows_('Searches', [{ day: day, term: term, count: 1 }]);
    return {};
  },
};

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
  if (creating || 'name_ar' in p) { if (!String(p.name_ar || '').trim()) throw apiError_('bad_name', 'اكتب الاسم بالعربي', 'name_ar'); }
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
  if (!/^[A-Z]{3}$/.test(category.prefix)) throw apiError_('bad_prefix', 'القسم يحتاج بداية كود من 3 حروف إنكليزية', 'prefix');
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

  /** One code, or many with codes[]: in_stock, status, featured, size, and add_tags (keeps the tags that are there). */
  setFlags(body) {
    const changes = { updated_at: now_() };
    ['in_stock', 'featured'].forEach(h => { if (h in body) changes[h] = body[h] === true; });
    if ('size' in body) changes.size = body.size;
    if ('status' in body) {
      if (CHOICES.status.indexOf(body.status) < 0) throw apiError_('bad_value', 'قيمة غلط: status');
      changes.status = body.status;
    }
    const t = readTable_('Products'), codes = body.codes || [body.code];
    codes.map(code => findRow_(t, 'code', code)).forEach(row => {
      const tags = split_(row.tags), fresh = split_(body.add_tags || '').filter(x => tags.indexOf(x) < 0);
      updateRow_(t, row._row, Object.assign({}, changes, fresh.length ? { tags: tags.concat(fresh) } : {}));
    });
    if (!body.codes) return { codes: codes };
    return { codes: codes, products: readTable_('Products').rows.filter(r => codes.indexOf(r.code) >= 0).map(product_) };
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
        return { code: code, category: category.slug, name_ar: category.name_ar + ' ' + code, price_iqd: body.price_iqd, options: body.options || [], tags: body.tags || [], size: body.size || '',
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
    if ('name_ar' in c && !String(c.name_ar).trim()) throw apiError_('bad_name', 'اكتب الاسم بالعربي', 'name_ar');
    if (c.color && CHOICES.color.indexOf(c.color) < 0) throw apiError_('bad_value', 'قيمة غلط: color');
    if (c.difficulty && CHOICES.difficulty.indexOf(c.difficulty) < 0) throw apiError_('bad_value', 'قيمة غلط: difficulty');
    const t = readTable_('Categories'), creating = body.create === true, slug = String(input.slug || '').trim().toLowerCase();
    if (creating) {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 40) throw apiError_('bad_slug', 'رابط القسم: حروف إنكليزية وأرقام وشارطة، مثل wood-toys', 'slug');
      if (!String(c.name_ar || '').trim()) throw apiError_('bad_name', 'اكتب الاسم بالعربي', 'name_ar');
      if (t.rows.some(r => r.slug === slug)) throw apiError_('bad_slug', 'هذا الرابط مستخدم بقسم ثاني', 'slug');
      c.prefix = c.prefix || '';
    }
    const row = creating ? null : findRow_(t, 'slug', input.slug);
    if ('prefix' in c) {
      c.prefix = String(c.prefix).trim().toUpperCase();
      prefixOf_(c);
      if (t.rows.some(r => r.slug !== slug && String(r.prefix).trim() === c.prefix)) throw apiError_('bad_prefix', 'بداية الكود مستخدمة بقسم ثاني', 'prefix');
    }
    if (creating) appendRows_('Categories', [Object.assign({ color: 'lilac', visible: false, sort: t.rows.length + 1 }, c, { slug: slug })]);
    else updateRow_(t, row._row, c);
    return { category: findCategory_(slug) };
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
      if (!/^9647\d{9}$/.test(input.whatsapp_number)) throw apiError_('bad_whatsapp', 'رقم الواتساب لازم يكون بصيغة 9647XXXXXXXXX', 'whatsapp_number');
    }
    Object.keys(input).forEach(k => { input[k] = checkSetting_(k, input[k]); });
    if (input.offer_type || input.offer_value) {
      const now = settings_(), type = 'offer_type' in input ? input.offer_type : now.offer_type, value = String('offer_value' in input ? input.offer_value : now.offer_value || '');
      const ok = { percent: /^\d{1,2}$/, tiers: /^\d+=\d+(; \d+=\d+)*$/, third_free: /^\d{0,2}$/ }[type];
      if (type && !ok.test(value)) throw apiError_('bad_offer', { percent: 'قيمة العرض: نسبة مثل 20', tiers: 'قيمة العرض: مثل 3=3000; 4=6000', third_free: 'قيمة العرض: فارغة، أو 1 لقطعة وحدة بالطلب' }[type], 'offer_value');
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

  /** Two different customers can share an order number, so the phone is needed too. */
  setOrderStatus(body) {
    if (ORDER_STATUS.indexOf(body.status) < 0) throw apiError_('bad_value', 'قيمة غلط: status');
    const t = readTable_('Orders'), row = t.rows.filter(r => r.order_no === String(body.order_no) && String(r.phone).trim() === String(body.phone))[0];
    if (!row) throw apiError_('not_found', 'ما لگينا: ' + body.order_no);
    updateRow_(t, row._row, { status: body.status, updated_at: now_() });
    return { order_no: row.order_no, status: body.status };
  },

  saveReview(body) {
    const input = body.review || {}, r = {};
    HEADERS.Reviews.forEach(h => { if (h in input && h !== 'id' && h !== 'created_at') r[h] = input[h]; });
    if (r.stars && !(r.stars >= 1 && r.stars <= 5)) throw apiError_('bad_value', 'النجوم من 1 إلى 5');
    const t = readTable_('Reviews'), row = input.id ? findRow_(t, 'id', input.id) : null;
    const consent = 'consent' in r ? isTrue_(r.consent) : row ? isTrue_(row.consent) : false;
    if (!consent) r.visible = false; // never shown without the customer's yes
    const id = row ? row.id : 'R' + Date.now().toString(36).toUpperCase();
    if (row) updateRow_(t, row._row, r);
    else {
      if (!r.photo && !String(r.text_ar || '').trim()) throw apiError_('bad_review', 'أضف صورة أو كلام الزبون');
      appendRows_('Reviews', [Object.assign({ consent: false, visible: false }, r, { id: id, created_at: now_() })]);
    }
    return { review: review_(findRow_(readTable_('Reviews'), 'id', id)) };
  },

  /** "Refresh site data now": the version bump after every write does the work. */
  refresh() { return {}; },
};

/* ==================== Checking settings ==================== */

const GOVERNORATES = ['نينوى', 'بغداد', 'البصرة', 'أربيل', 'السليمانية', 'دهوك', 'حلبجة', 'كركوك', 'صلاح الدين', 'الأنبار', 'ديالى', 'بابل',
  'كربلاء', 'النجف', 'واسط', 'القادسية', 'ميسان', 'ذي قار', 'المثنى'];

/** Tidies one setting, or refuses it with an example of the right format. Empty is always allowed. */
function checkSetting_(key, value) {
  if (typeof value === 'boolean') return value;
  const v = String(value == null ? '' : value).trim().replace(/[٠-٩]/g, d => String(d.charCodeAt(0) & 15)).replace(/؛/g, ';');
  if (!v) return '';
  const no = msg => { throw apiError_('bad_setting', msg, key); };
  const pairs = (test, example) => v.split(/[;\n]/).map(x => x.trim()).filter(String).map(part => {
    const at = part.indexOf('='), name = part.slice(0, at).trim(), val = part.slice(at + 1).replace(/[,\s]/g, '');
    if (at < 1 || !test(name, val)) no('الصيغة غلط. مثال صحيح: ' + example);
    return name + '=' + val;
  }).join('; ');
  const gov = name => name === '*' || GOVERNORATES.indexOf(name) >= 0;
  switch (key) {
    case 'delivery_fees': return pairs((n, x) => gov(n) && /^\d{1,6}$/.test(x), 'نينوى=3000; *=5000');
    case 'delivery_days': return pairs((n, x) => gov(n) && /^\d{1,2}(-\d{1,2})?$/.test(x), 'نينوى=1-2; *=2-4');
    case 'custom_prices': return pairs((n, x) => /\d/.test(n) && /^\d{3,7}$/.test(x), '40×50=45000; 60×75=65000');
    case 'offer_value': return /=/.test(v) ? pairs((n, x) => /^\d+$/.test(n) && /^\d+$/.test(x), '3=3000; 4=6000') : v.replace(/[%\s]/g, '');
    case 'offer_type': return ['third_free', 'percent', 'tiers'].indexOf(v) >= 0 ? v : no('نوع العرض: third_free أو percent أو tiers');
    case 'offer_ends': return /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v) ? v : no('التاريخ لازم يكون مثل 2027-01-31');
    case 'offer_categories': split_(v).forEach(findCategory_); return split_(v).join(', ');
    case 'parcel_check': return ['all', 'nineveh', 'outside'].indexOf(v) >= 0 ? v : no('اختار: all أو nineveh أو outside');
    case 'price_bands': { const n = split_(v).map(Number); return n.length === 2 && n[0] > 0 && n[1] > n[0] ? n.join(', ') : no('رقمين، الأصغر أول. مثال: 15000, 25000'); }
    case 'free_delivery_pieces': case 'free_delivery_from': case 'gift_wrap_price': case 'custom_days': {
      const n = v.replace(/[,\s]/g, ''); return /^\d{1,7}(-\d{1,3})?$/.test(n) ? n : no('اكتب رقم فقط'); }
    case 'return_phone': { const n = v.replace(/\D/g, '').replace(/^(00)?9640?/, '0'); return /^07\d{9}$/.test(n) ? n : no('الرقم لازم يكون 11 رقم ويبدي بـ 07'); }
    case 'instagram_url': case 'facebook_url': case 'tiktok_url': case 'how_video_url':
      return /^https:\/\//.test(v) ? v : 'https://' + v.replace(/^http:\/\//, '').replace(/^\/+/, '');
    case 'meta_pixel_id': return /^\d{5,20}$/.test(v) ? v : no('رقم البكسل أرقام فقط');
  }
  return v;
}
