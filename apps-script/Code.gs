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
const SCRIPT_VERSION = 5; // the launch script had no number. The site reads it and hides what an older script can't do
const SITE_URL = 'https://qstoreiq.com';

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
  // Orders, Searches and PrivateSettings never go into the public catalog.
  Orders: ['order_no', 'created_at', 'status', 'name', 'phone', 'gov', 'area', 'notes', 'gift', 'gift_note', 'items', 'codes', 'pieces',
    'products_total', 'discount', 'delivery', 'gift_fee', 'total', 'lang', 'source', 'campaign', 'updated_at',
    'token', 'lines', 'social', 'history', 'told', 'team_note', 'deleted_at', 'deleted_by'],
  Searches: ['day', 'term', 'count'],
  PrivateSettings: ['key', 'value', 'note'],
};
const NUMBERS = ['price_iqd', 'old_price_iqd', 'sort', 'stars', 'products_total', 'discount', 'delivery', 'gift_fee', 'total', 'count'];
const BOOLEANS = ['in_stock', 'featured', 'visible', 'consent', 'gift'];
const ORDER_STATUS = ['new', 'confirmed', 'packed', 'shipped', 'delivered', 'returned', 'cancelled'];
const CHAT_SOURCES = ['chat-instagram', 'chat-whatsapp', 'chat-facebook', 'chat-phone'];
const ORDERS_SHOWN = 300;
const EXPORTED = ['order_no', 'created_at', 'status', 'name', 'phone', 'social', 'gov', 'area', 'items', 'pieces', 'products_total', 'discount', 'delivery',
  'gift_fee', 'total', 'source', 'notes'];
// The secret part of an order page's address: 16 letters, without the ones people mix up (0 o, 1 i l).
const TOKEN_LETTERS = '23456789abcdefghjkmnpqrstuvwxyz', TOKEN = /^[2-9a-hjkmnp-z]{16}$/;
const COPIES_KEPT = 14;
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
  ["offer_value", "", "percent: 20 · tiers: 2=5; 3=10 (قطع=خصم) أو 50000=5 (مبلغ=خصم) · third_free: فارغ أو 1"],
  ["offer_categories", "", "أقسام العرض، بينها فارزة. فارغ = كل المنتجات"],
  ["offer_ends", "", "مثال: 2027-01-31"],
  ["offer_starts", "", "أول يوم للعرض. مثال: 2027-01-01"],
  ["offer_skip", "", "أكواد منتجات تبقى خارج العرض. مثال: PBN-001, GKR-002"],
  ["offer_skip_reduced", "FALSE", "TRUE = المنتج اللي نزل سعره يبقى خارج العرض"],
  ["offer_max", "", "أعلى خصم بالطلب الواحد. مثال: 15000"],
  ["offer_off_home", "FALSE", "TRUE = العرض يطلع بس بصفحة العروض"],
  ["free_delivery_stays", "FALSE", "TRUE = التوصيل علينا يبقى حتى بغير أيام العرض"],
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
  ["social_on", "TRUE", "TRUE = تظهر خانة حساب الانستغرام أو الفيسبوك بالسلة"],
  ["track_on", "FALSE", "TRUE = الزبون يشوف وين صار طلبه برابط الطلب"],
];

// Only for the team, in their own tab: everything in Settings is public.
const SEED_PRIVATE = [
  ["alert_wait_minutes", "60", "تذكير إذا بقى الطلب جديد هالكد دقيقة. فارغ = بدون تذكير"],
  ["alert_quiet", "23-9", "ساعات بدون تذكير، من - إلى. فارغ = بأي ساعة"],
  ["alert_email", "", "إيميل يوصله نفس التنبيه. فارغ = بدون إيميل"],
  ["team_names", "", "مثال: سارة | علي"],
  ["order_page_days", "60", "صفحة الطلب تنسد بعد هالكد يوم من آخر خطوة. فارغ = ما تنسد"],
];

/* ==================== Setup (run once; safe to run again) ==================== */

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book || book.getName().trim() !== SHEET_NAME) {
    throw new Error('Stopped: this script must live in a Google Sheet named exactly "' + SHEET_NAME + '". Nothing was changed.');
  }
  // 1. A dated copy first, so nothing can be lost. It is private to you, like the Sheet.
  const copyName = SHEET_NAME + ' backup ' + Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH-mm');
  if (book.getSheetByName('Products')) { copySheet_(copyName); Logger.log('Backup made: "' + copyName + '", in the Drive folder "QStore Backups"'); }

  // 2. Missing tabs, columns, categories and settings. Nothing is renamed or removed.
  book.setSpreadsheetTimeZone(TIMEZONE);
  Object.keys(HEADERS).forEach(name => createTab_(book, name));

  if (!readTable_('Categories').rows.length) {
    appendRows_('Categories', SEED_CATEGORIES.map((c, i) => ({
      slug: c[0], name_ar: c[1], name_en: c[2], blurb_ar: c[3], blurb_en: c[4], color: c[5], prefix: c[6], sort: i + 1, visible: true,
    })));
  }
  addNewCategories_();
  addMissing_('Settings', SEED_SETTINGS);
  addMissing_('PrivateSettings', SEED_PRIVATE);

  // 3. The key that lets only our own site save orders.
  const props = PropertiesService.getScriptProperties(), newKey = !props.getProperty('ORDER_KEY');
  if (newKey) props.setProperty('ORDER_KEY', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));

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

  // 5. Orders from before this script get their page address and their photos. Then the timer, only one.
  locked_(25000, completeOrders_);
  const timers = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'tick');
  timers.slice(1).forEach(t => ScriptApp.deleteTrigger(t));
  if (!timers.length) ScriptApp.newTrigger('tick').timeBased().everyMinutes(30).create();

  bumpVersion_();
  Logger.log('Setup finished. Script version ' + SCRIPT_VERSION + '.');
  Logger.log('Google reaches our site: ' + (siteAnswers_() ? 'yes' : 'NO. New orders still work, but reminders would not. Tell the developer.'));
  // Shown only once, so a picture of this log never gives the key away.
  Logger.log(newKey ? 'ORDER_KEY (paste it only where the steps say): ' + props.getProperty('ORDER_KEY') : 'ORDER_KEY: already there, nothing to do.');
  Logger.log(props.getProperty('ADMIN_PASSWORD')
    ? 'ADMIN_PASSWORD is set. Next: Deploy > Manage deployments > pencil > New version (first time only: New deployment).'
    : 'NEXT STEP: Project Settings (gear) > Script properties > add ADMIN_PASSWORD.');
}

function addMissing_(tab, seed) {
  const have = readTable_(tab).rows.map(r => r.key), missing = seed.filter(s => have.indexOf(s[0]) < 0);
  if (missing.length) appendRows_(tab, missing.map(s => ({ key: s[0], value: s[1], note: s[2] })));
}

/** Fills only what is empty: the address of the page, and the products with their photos. */
function completeOrders_() {
  const t = readTable_('Orders'), bare = t.rows.filter(r => !TOKEN.test(r.token));
  if (!bare.length) return;
  const products = productsByCode_();
  bare.forEach(r => {
    const changes = { token: newToken_() }, lines = r.lines ? [] : linesFromText_(r, products);
    if (lines.length) changes.lines = JSON.stringify(lines);
    updateRow_(t, r._row, changes);
  });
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
    if (FROM_SITE[body.action]) return fromSite_(body);
    checkToken_(body.token);
    if (READS[body.action]) return READS[body.action](body);
    if (body.action === 'uploadPhoto') return uploadPhoto_(body);
    const write = WRITES[body.action] || ORDER_WRITES[body.action];
    if (!write) throw apiError_('bad_action', 'طلب غير معروف');
    return locked_(20000, () => {
      const result = write(body);
      SpreadsheetApp.flush();
      if (WRITES[body.action]) bumpVersion_(); // orders are not part of the catalog
      return result;
    });
  });
}

/** One writer at a time. What it wrote is really in the Sheet before the next one starts, so two orders never land on the same row. */
function locked_(ms, work) {
  const lock = LockService.getScriptLock();
  try { lock.waitLock(ms); } catch (err) { throw apiError_('busy', 'الشيت مشغول هسه، جرّب بعد ثواني'); }
  try {
    const result = work();
    SpreadsheetApp.flush();
    return result;
  } finally { lock.releaseLock(); }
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

// The cache key contains the version, so every write makes the old cache unreachable. A newly pasted script doesn't read what an older one kept.
// all=1 is the new site: it also gets sold-out products (marked in_stock: false) and customers' photos.
function catalogJson_(fresh, all) {
  const version = PropertiesService.getScriptProperties().getProperty('VERSION') || '0';
  const cache = CacheService.getScriptCache(), key = 'catalog:' + SCRIPT_VERSION + ':' + (all ? 'all:' : '') + version + ':';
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
  SEED_PRIVATE.forEach(s => { delete settings[s[0]]; }); // even if someone types one into the public tab
  // The old site reads the plain catalog until the switch: it keeps its old texts.
  if (!all) SEED_SETTINGS.forEach(s => { if (NEW_TEXTS[s[0]] && settings[s[0]] === NEW_TEXTS[s[0]]) settings[s[0]] = s[1]; });
  const categories = sortedCategories_().filter(c => c.visible);
  const visible = categories.map(c => c.slug);
  const products = readTable_('Products').rows.map(product_)
    .filter(p => p.status === 'active' && visible.indexOf(p.category) >= 0 && p.price_iqd > 0 && (all || p.in_stock || settings.show_sold_out))
    .sort(byOrder_)
    .map(p => { delete p.status; delete p.sort; delete p.updated_at; return compact_(p); });
  const shown = compact_(settings);
  if (settings.gift_on === false) shown.gift_on = false; // the shop shows gifts unless it hears "off"
  const out = { ok: true, version: version, script: SCRIPT_VERSION, settings: shown, categories: categories.map(c => { delete c.visible; return compact_(c); }), products: products };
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

/**
 * Reads a tab by header name. Each row gets _row, its line number. Rows without an ID are skipped.
 * only = just these columns (and the ID): much faster on a tab with thousands of orders.
 */
function readTable_(name, only) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) throw new Error('Missing tab ' + name + '. Run setup().');
  const id = HEADERS[name][0], all = only ? null : sheet.getDataRange().getValues();
  const headers = (all ? all[0] : sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getValues()[0]).map(h => String(h).trim());
  if (headers.indexOf(id) < 0) throw new Error('Tab ' + name + ' has no "' + id + '" column.');
  const height = all ? all.length : Math.max(1, sheet.getLastRow()), columns = {}, rows = [];
  headers.forEach((h, c) => {
    if (!h || (only && h !== id && only.indexOf(h) < 0)) return;
    columns[h] = all ? all.map(r => r[c]) : sheet.getRange(1, c + 1, height, 1).getValues().map(r => r[0]);
  });
  let last = 1;
  for (let i = 1; i < height; i++) {
    const key = String(columns[id][i]).trim();
    if (key === '') continue;
    last = i + 1;
    const row = { _row: i + 1 };
    Object.keys(columns).forEach(h => { row[h] = columns[h][i]; });
    row[id] = key;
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

function appendRows_(name, objects, table) {
  const t = table || readTable_(name, []), first = t.last + 1;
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

const stamp_ = date => Utilities.formatDate(date, TIMEZONE, "yyyy-MM-dd'T'HH:mm:ssXXX");
const now_ = () => stamp_(new Date());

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
  const all = orders_(), orders = all.filter(o => !o.deleted_at), counts = {};
  orders.forEach(o => { counts[o.status] = (counts[o.status] || 0) + 1; });
  const latest = { script: SCRIPT_VERSION, orders: orders.slice(0, ORDERS_SHOWN).map(forList_), counts: counts, deleted: all.length - orders.length, numbers: numbers_(orders) };
  if (body.only === 'orders') return latest;
  const products = readTable_('Products').rows.map(product_).filter(p => body.includeArchived || p.status !== 'archived').sort(byOrder_);
  return Object.assign(latest, {
    products: products, categories: sortedCategories_(), settings: settings_(), private_settings: privateSettings_(),
    reviews: readTable_('Reviews').rows.map(review_),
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

/* ==================== Orders ==================== */

const text_ = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0009\u000B-\u001F]/g, ' ').trim().slice(0, max);
const amount_ = v => Math.min(1e9, Math.max(0, Math.round(Number(v) || 0)));

const digits_ = v => String(v == null ? '' : v).replace(/[٠-٩۰-۹]/g, d => String(d.charCodeAt(0) & 15));
/** One form for every way to write a number: "٠٧٧٠ …", "+964 770 …", "00964770…" and "770…" all become "0770…". */
const phone_ = v => digits_(v).replace(/\D/g, '').replace(/^(00)?9640?/, '0').replace(/^7(?=\d{9}$)/, '07');
const pieces_ = n => (n === 1 ? 'قطعة وحدة' : n === 2 ? 'قطعتين' : n + (n % 100 >= 3 && n % 100 <= 10 ? ' قطع' : ' قطعة'));
const iqd_ = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',') + ' د.ع';

/** 16 letters nobody can guess. */
function newToken_() {
  let out = '';
  while (out.length < 16) {
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid()).forEach(b => {
      const n = b & 255;
      if (n < 248 && out.length < 16) out += TOKEN_LETTERS[n % 31]; // 248 = 8 × 31, so every letter is equally likely
    });
  }
  return out;
}

/** The customer's account: an Instagram name in small letters, a Facebook link, or the words as they were written. */
function social_(v) {
  const s = text_(v, 300).replace(/\s+/g, ' ').replace(/^[@\s]+/, ''), short = s.split('?')[0].trim();
  const face = short.match(/^(?:https?:\/\/)?((?:[\w-]+\.)?(?:facebook\.com|fb\.com|fb\.me)\/\S+)$/i);
  if (face) {
    const id = /profile\.php$/i.test(face[1]) && s.match(/[?&]id=(\d+)/); // this kind of link is nothing without its number
    return ('https://' + face[1] + (id ? '?id=' + id[1] : '')).slice(0, 200);
  }
  const insta = short.match(/^(?:https?:\/\/)?(?:[\w-]+\.)?instagram\.com\/(?:stories\/)?@?([\w.]{1,30})(?:\/.*)?$/i);
  if (insta && !/^(p|reels?|tv|explore|share|direct|accounts)$/i.test(insta[1])) return insta[1].toLowerCase();
  return /^[\w.]{1,30}$/.test(short) ? short.toLowerCase() : short.slice(0, 60);
}

/* ---------- the steps of an order: "2026-12-24 14:05=confirmed=سارة | …" ---------- */

const who_ = v => text_(v, 30).replace(/[=|\n]/g, ' ').trim();
const addStep_ = (history, step, who) => (history ? history + ' | ' : '') + Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm') + '=' + step + '=' + who_(who);
const steps_ = text => String(text || '').split('|').map(x => x.trim().split('=')).filter(x => x.length > 1).map(x => ({ at: x[0], step: x[1], who: x[2] || '' }));

/* ---------- the products of an order ---------- */

function productsByCode_() {
  const out = {};
  readTable_('Products', ['photos', 'options', 'size']).rows.map(product_).forEach(p => { out[p.code] = p; });
  return out;
}

/**
 * {c: code, n: name, s: size, q: quantity, u: price of one, p: photo}
 * The photo is always one of that product's own photos, whatever was sent. A product that isn't on the site has none.
 */
function lines_(o) {
  const products = productsByCode_();
  let list = Array.isArray(o.lines) ? o.lines.slice(0, 100).filter(x => x && text_(x.n, 120)) : [];
  if (!list.length) list = linesFromText_(o, products);
  return list.map(x => {
    const code = text_(x.c, 40), photos = products[code] ? products[code].photos : [];
    return { c: code, n: text_(x.n, 120), s: tidySize_(text_(x.s, 40)), q: Math.max(1, amount_(x.q)), u: amount_(x.u), p: photos.indexOf(x.p) >= 0 ? x.p : photos[0] || '' };
  });
}

/** The site of the launch sent only words: "name (size) × 2 = 36,000 د.ع" on each line, and "PBN-001x2, STD-001x1". Anything else gives an empty list. */
function linesFromText_(o, products) {
  const texts = String(o.items || '').trim().split('\n').map(x => x.trim().match(/^(.+) × (\d+) = ([\d,]+) د\.ع$/)), codes = split_(o.codes).map(x => x.match(/^(.+)x(\d+)$/));
  if (texts.length !== codes.length || texts.some((x, i) => !x || !codes[i] || x[2] !== codes[i][2])) return [];
  return texts.map((x, i) => {
    const p = products[codes[i][1]], q = Number(x[2]), option = p && p.options.filter(a => x[1].slice(-a.label.length - 3) === ' (' + a.label + ')')[0];
    return { c: codes[i][1], n: option ? x[1].slice(0, -option.label.length - 3) : x[1], s: option ? option.label : p ? p.size : '', q: q, u: Math.round(number_(x[3]) / q), p: p ? p.photos[0] || '' : '' };
  });
}

/* ---------- saving an order ---------- */

/** One order as it goes into the Sheet. The amounts are the ones our site counted: nothing is calculated here. */
function orderRow_(o) {
  const row = {
    order_no: text_(o.order_no, 20), phone: phone_(text_(o.phone, 30)), name: text_(o.name, 80), gov: text_(o.gov, 30), area: text_(o.area, 200), notes: text_(o.notes, 500),
    gift: o.gift === true, gift_note: text_(o.gift_note, 150), items: text_(o.items, 12000), codes: text_(o.codes, 3000), pieces: String(amount_(o.pieces)),
    products_total: amount_(o.products_total), discount: amount_(o.discount), delivery: o.delivery === '' || o.delivery == null ? '' : amount_(o.delivery),
    gift_fee: amount_(o.gift_fee), total: amount_(o.total), lang: o.lang === 'en' ? 'en' : 'ar', source: text_(o.source, 60), campaign: text_(o.campaign, 60),
    social: social_(o.social), token: TOKEN.test(o.token) ? o.token : newToken_(),
  };
  const no = (message, field) => { throw apiError_('bad_order', message, field); };
  if (!/^QS-\d{6}-\d{4}$/.test(row.order_no)) no('رقم الطلب غلط');
  if (!row.name) no('اكتب الاسم', 'name');
  if (!/^07\d{9}$/.test(row.phone)) no('الرقم لازم يكون 11 رقم ويبدي بـ 07', 'phone');
  try {
    const lines = lines_(o);
    if (lines.length) row.lines = JSON.stringify(lines);
  } catch (err) { console.warn(row.order_no + ' saved without photos: ' + err); } // a photo never stops an order
  return row;
}

/**
 * Adds one order, inside the lock. Same number and the same secret or phone = the same order sent again: nothing changes.
 * The number alone is not enough: it has only 4 random digits, so two customers can share one.
 */
function addOrder_(row) {
  const t = readTable_('Orders', ['phone', 'token', 'social']);
  if (t.rows.some(r => r.order_no === row.order_no && (r.token === row.token || phone_(r.phone) === row.phone))) return { order_no: row.order_no, again: true };
  if (t.rows.some(r => r.token === row.token)) row.token = newToken_(); // someone else's secret never opens two orders
  if (!row.social) row.social = t.rows.filter(r => r.social && phone_(r.phone) === row.phone).map(r => String(r.social)).pop() || '';
  appendRows_('Orders', [row], t);
  return { order_no: row.order_no };
}

/** What our own server may ask, with the key we share. */
function fromSite_(body) {
  const key = PropertiesService.getScriptProperties().getProperty('ORDER_KEY');
  if (!key || String(body.key || '') !== key) throw apiError_('auth', 'مفتاح الطلبات غلط');
  return FROM_SITE[body.action](body);
}

const FROM_SITE = {
  logOrder(body) {
    const row = orderRow_(body.order || {}), sent = Number(body.at), now = Date.now();
    // An order that had to wait on our server keeps the time it was really sent.
    Object.assign(row, { status: 'new', created_at: stamp_(new Date(sent > now - 8 * 86400000 && sent < now ? sent : now)), updated_at: now_() });
    const saved = locked_(25000, () => addOrder_(row));
    if (!saved.again) mail_('طلب جديد', [pieces_(Number(row.pieces)), iqd_(row.total), row.gov].join('، '));
    return saved;
  },

  logSearch(body) {
    const term = text_(body.term, 40).toLowerCase(), day = now_().slice(0, 10);
    if (term.length < 3) throw apiError_('bad_term', 'كلمة قصيرة');
    return locked_(25000, () => {
      const t = readTable_('Searches'), same = t.rows.filter(r => dayText_(r.day) === day && String(r.term) === term)[0];
      if (same) updateRow_(t, same._row, { count: (Number(same.count) || 0) + 1 });
      else appendRows_('Searches', [{ day: day, term: term, count: 1 }], t);
      return {};
    });
  },

  /**
   * The customer's own page, by its secret address. Anyone with the link can open it, so this list is everything that may leave:
   * never the phone, address, notes, account, team note, who did what, or earlier returns.
   */
  orderPage(body) {
    if (!TOKEN.test(body.token)) throw apiError_('not_found', 'ما لگينا الطلب');
    const o = order_(findOrder_({ order_token: body.token }).row), last = o.history[o.history.length - 1], keep = Number(privateSettings_().order_page_days);
    const since = new Date(last ? last.at.replace(' ', 'T') + ':00+03:00' : o.created_at).getTime();
    if (keep > 0 && Date.now() - since > keep * 86400000) return { ended: true };
    return { order: {
      order_no: o.order_no, created_at: o.created_at, status: o.status, steps: o.history.map(x => ({ at: x.at, step: x.step })),
      gift: o.gift, name: o.gift ? '' : firstName_(o.name), // a gift order holds the name of the person who gets it
      lines: o.lines, items: o.lines.length ? '' : o.items, pieces: Number(o.pieces) || 0,
      products_total: o.products_total, discount: o.discount, delivery: o.delivery, gift_fee: o.gift_fee, total: o.total,
      lang: o.lang, days: o.status === 'shipped' ? forPlace_(settings_().delivery_days, o.gov) : '',
    } };
  },
};

/** What we call the customer: the first word, or the first two after عبد، أبو، أم، ابن، بنت. */
function firstName_(name) {
  const words = String(name || '').trim().split(/\s+/);
  return words.slice(0, /^(عبد|[أا]بو|[أا]م|[إا]بن|بنت)$/.test(words[0]) ? 2 : 1).join(' ');
}

/** "نينوى=1-2; *=2-4" and a governorate → "1-2" */
function forPlace_(text, gov) {
  const all = {};
  String(text || '').split(/[;؛\n]/).forEach(x => { const at = x.indexOf('='); if (at > 0) all[x.slice(0, at).trim()] = x.slice(at + 1).trim(); });
  return all[gov] || all['*'] || '';
}

/* ---------- orders in the admin ---------- */

/** A row as the admin and the order page use it: steps and products as lists. */
function order_(row) {
  const o = plain_('Orders', row);
  o.history = steps_(o.history);
  try { o.lines = JSON.parse(o.lines || '[]'); } catch (err) { o.lines = []; } // someone changed the cell by hand
  return o;
}

/** Every order, newest first, the deleted ones too. returned_before = how many earlier orders with the same phone number came back. */
function orders_() {
  const list = readTable_('Orders').rows.map(order_).sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0)), back = {};
  list.forEach(o => {
    const phone = phone_(o.phone);
    if (!phone || o.deleted_at) return; // no phone: emptied, because the customer asked us to delete their details
    if (back[phone]) o.returned_before = back[phone];
    if (o.status === 'returned') back[phone] = (back[phone] || 0) + 1;
  });
  return list.reverse();
}

/** The list needs no products: they come when an order is opened. */
const forList_ = o => { const out = Object.assign({}, o); delete out.lines; return out; };
/** Two customers can share a number, so it needs the order's secret, or the phone. (An admin request's own "token" is the login.) */
const isOrder_ = (o, id) => (id.order_token ? o.token === String(id.order_token) : o.order_no === String(id.order_no) && phone_(o.phone) === phone_(id.phone));

/** One row by its secret, or by number and phone, without reading the whole tab. */
function findOrder_(id) {
  const t = readTable_('Orders', ['phone', 'token']), hit = t.rows.filter(r => isOrder_(r, id))[0];
  if (!hit) throw apiError_('not_found', 'ما لگينا الطلب');
  const values = t.sheet.getRange(hit._row, 1, 1, t.headers.length).getValues()[0], row = { _row: hit._row };
  t.headers.forEach((h, c) => { if (h) row[h] = values[c]; });
  return { t: t, row: row };
}

/** One spelling for the letters people mix up, like the search on the site. */
const simple_ = v => digits_(v).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640@]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

/** The orders that fit: q (name, phone, account, order number or product), status, from and to (days). deleted = only the deleted ones, otherwise none of them. Newest first. */
function findOrders_(body) {
  const q = simple_(text_(body.q, 100)), words = q.split(/\s+/).filter(String), from = text_(body.from, 10), to = text_(body.to, 10);
  const plain = /^[\d\s()+-]+$/.test(q) ? q.replace(/\D/g, '') : '', number = phone_(plain);
  return orders_().filter(o => {
    const day = o.created_at.slice(0, 10);
    if (!!o.deleted_at !== !!body.deleted || (body.status && o.status !== body.status) || (from && day < from) || (to && day > to)) return false;
    if (plain) return phone_(o.phone).indexOf(number) >= 0 || o.order_no.replace(/\D/g, '').indexOf(plain) >= 0;
    const text = simple_([o.name, o.phone, o.social, o.order_no, o.items, o.codes].join(' '));
    return words.every(w => text.indexOf(w) >= 0);
  });
}

/** Nothing here changes the Sheet, so nobody waits for anybody. */
const READS = {
  adminList: adminList_,

  /** Our server asks this before it adds, shows or removes a phone that gets the alerts. */
  checkLogin() { return { script: SCRIPT_VERSION }; },

  getOrder(body) {
    const o = orders_().filter(x => isOrder_(x, body))[0];
    if (!o) throw apiError_('not_found', 'ما لگينا الطلب');
    return { order: o };
  },

  searchOrders(body) {
    const hits = findOrders_(body);
    return { orders: hits.slice(0, ORDERS_SHOWN).map(forList_), total: hits.length };
  },

  exportOrders(body) {
    return { columns: EXPORTED, rows: findOrders_(body).map(o => EXPORTED.map(h => o[h])) };
  },
};

const ORDER_WRITES = {
  /** Every step stays in the history, going back too. Pressing the same step twice writes it once. */
  setOrderStatus(body) {
    if (ORDER_STATUS.indexOf(body.status) < 0) throw apiError_('bad_value', 'قيمة غلط: status');
    const { t, row } = findOrder_(body), changes = row.status === body.status ? {} : { status: body.status, history: addStep_(row.history, body.status, body.who), updated_at: now_() };
    updateRow_(t, row._row, changes);
    return { order_no: row.order_no, status: body.status, order: order_(Object.assign(row, changes)) };
  },

  /** What the team may correct. Products, governorate and money stay as the customer sent them. */
  editOrder(body) {
    const input = body.changes || {}, changes = {}, { t, row } = findOrder_(body);
    if ('name' in input && !(changes.name = text_(input.name, 80))) throw apiError_('bad_order', 'اكتب الاسم', 'name');
    if ('phone' in input && !/^07\d{9}$/.test(changes.phone = phone_(input.phone))) throw apiError_('bad_order', 'الرقم لازم يكون 11 رقم ويبدي بـ 07', 'phone');
    if ('told' in input && ORDER_STATUS.indexOf(changes.told = input.told) < 0) throw apiError_('bad_value', 'قيمة غلط: told');
    if ('area' in input) changes.area = text_(input.area, 200);
    if ('notes' in input) changes.notes = text_(input.notes, 500);
    if ('social' in input) changes.social = social_(input.social);
    if ('team_note' in input) changes.team_note = text_(input.team_note, 500);
    if (Object.keys(changes).length) changes.updated_at = now_();
    updateRow_(t, row._row, changes);
    return { order: order_(Object.assign(row, changes)) };
  },

  /**
   * Deletes orders, or brings them back. A deleted order leaves the list, the search, the numbers, the Excel file and the reminder.
   * Its row always stays in the Sheet, with its step, so it comes back exactly as it was.
   */
  deleteOrders(body) {
    const t = readTable_('Orders', ['phone', 'token']), ids = Array.isArray(body.orders) ? body.orders.slice(0, ORDERS_SHOWN) : [];
    if (t.headers.indexOf('deleted_at') < 0) throw apiError_('not_ready', 'شغّل setup بالسكربت مرة وحدة، وبعدها جرّب');
    const rows = t.rows.filter(r => ids.some(id => isOrder_(r, id)));
    if (!rows.length) throw apiError_('not_found', 'ما لگينا الطلب');
    rows.forEach(r => updateRow_(t, r._row, body.back === true ? { deleted_at: '', deleted_by: '' } : { deleted_at: now_(), deleted_by: who_(body.who) }));
    return { done: rows.length };
  },

  /** An order from a chat or a call, written by the team. The customer already said yes, so it starts as confirmed. No alert. */
  saveChatOrder(body) {
    const o = body.order || {}, row = orderRow_(o), now = now_();
    if (CHAT_SOURCES.indexOf(row.source) < 0) throw apiError_('bad_order', 'اختار منين إجا الطلب', 'source');
    if (GOVERNORATES.indexOf(row.gov) < 0) throw apiError_('bad_order', 'اختار المحافظة', 'gov');
    if (!row.items) throw apiError_('bad_order', 'أضف منتج واحد بالأقل', 'items');
    addOrder_(Object.assign(row, { status: 'confirmed', history: addStep_('', 'confirmed', body.who), team_note: text_(o.team_note, 500), created_at: now, updated_at: now }));
    return { order: order_(findOrder_({ order_no: row.order_no, phone: row.phone }).row) };
  },
};

/* ==================== The team's own settings ==================== */

/** Before setup has made the tab, the start values count. Empty means switched off. */
function privateSettings_() {
  const out = {};
  SEED_PRIVATE.forEach(s => { out[s[0]] = s[1]; });
  if (SpreadsheetApp.getActiveSpreadsheet().getSheetByName('PrivateSettings')) {
    readTable_('PrivateSettings').rows.forEach(r => { if (r.key in out) out[r.key] = String(r.value == null ? '' : r.value).trim(); });
  }
  return out;
}

/* ==================== The timer: every 30 minutes ==================== */

/** Each job stands alone, so one that fails never stops the others. Only the saving of an order takes the lock. */
function tick() {
  [collectLate_, remind_, nightlyCopy_].forEach(job => { try { job(); } catch (err) { console.error(job.name + ': ' + err); } });
}

/** Asks our own server, with the key we share. null = no good answer, for example from an older site. */
function askSite_(path, body) {
  try {
    const key = PropertiesService.getScriptProperties().getProperty('ORDER_KEY');
    const res = UrlFetchApp.fetch(SITE_URL + path, {
      method: 'post', contentType: 'application/json', payload: JSON.stringify(Object.assign({ key: key }, body)), muteHttpExceptions: true, followRedirects: false,
    });
    const answer = JSON.parse(res.getContentText());
    return answer.ok ? answer : null;
  } catch (err) { console.warn(path + ': ' + err); return null; }
}
function siteAnswers_() {
  try { return UrlFetchApp.fetch(SITE_URL + '/api/catalog', { muteHttpExceptions: true }).getResponseCode() === 200; } catch (err) { return false; }
}

/** The same alert by email, when there is an address. It never says who the customer is. */
function mail_(title, text) {
  const to = privateSettings_().alert_email;
  if (!to) return false;
  try { MailApp.sendEmail(to, title, text + '\n\n' + SITE_URL + '/admin', { name: 'QStore' }); return true; } catch (err) { console.warn('Email: ' + err); return false; }
}

/** Orders that Google didn't save in time wait on our server for 7 days. */
function collectLate_() {
  const waiting = askSite_('/api/late', {}), saved = [];
  (waiting ? waiting.orders : []).forEach(x => {
    try { FROM_SITE.logOrder(x); saved.push(x.id); } catch (err) { console.error('Late order ' + x.id.slice(0, 19) + ': ' + err); }
  });
  if (saved.length) askSite_('/api/late', { saved: saved });
}

/** "23-9" → [23, 9]. Anything else → null. */
function hours_(text) {
  const m = String(text || '').match(/^(\d{1,2})-(\d{1,2})$/);
  return m && m[1] < 24 && m[2] < 24 ? [Number(m[1]), Number(m[2])] : null;
}
function isQuiet_(text) {
  const h = hours_(text), now = Number(Utilities.formatDate(new Date(), TIMEZONE, 'H'));
  return !!h && (h[0] <= h[1] ? now >= h[0] && now < h[1] : now >= h[0] || now < h[1]);
}

/** While orders wait for our answer: one reminder, then silence for 2 hours. */
function remind_() {
  const s = privateSettings_(), wait = Number(s.alert_wait_minutes), now = Date.now(), props = PropertiesService.getScriptProperties();
  if (!(wait > 0) || isQuiet_(s.alert_quiet) || now - Number(props.getProperty('LAST_REMINDER') || 0) < 2 * 3600000) return;
  const waiting = readTable_('Orders', ['created_at', 'status', 'deleted_at']).rows.map(r => plain_('Orders', r))
    .filter(o => o.status === 'new' && !o.deleted_at && new Date(o.created_at).getTime() <= now - wait * 60000).map(o => o.created_at).sort();
  if (!waiting.length) return;
  const oldest = waiting[0], time = oldest.slice(11, 16), day = oldest.slice(0, 10) === now_().slice(0, 10) ? '' : oldest.slice(8, 10) + '/' + oldest.slice(5, 7);
  const rung = askSite_('/api/notify', { kind: 'wait', n: waiting.length, time: time, day: day });
  const mailed = mail_('طلبات تنتظر التأكيد: ' + waiting.length, 'أقدمها من الساعة ' + time + (day ? ' يوم ' + day : ''));
  if ((rung && rung.phones > 0) || mailed) props.setProperty('LAST_REMINDER', String(now));
}

/* ==================== Copies of the Sheet ==================== */

/** Once a night, after 03:00. If a night fails, the next run tries again. */
function nightlyCopy_() {
  const props = PropertiesService.getScriptProperties(), now = new Date(), day = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
  if (Number(Utilities.formatDate(now, TIMEZONE, 'H')) < 3 || props.getProperty('LAST_COPY') === day) return;
  copySheet_(SHEET_NAME + ' ' + day);
  props.setProperty('LAST_COPY', day);
}

function copyFolder_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('BACKUPS_FOLDER_ID');
  if (id) { try { const folder = DriveApp.getFolderById(id); if (!folder.isTrashed()) return folder; } catch (err) { /* it is gone: a new one */ } }
  const folder = DriveApp.createFolder('QStore Backups'); // private, like the Sheet
  props.setProperty('BACKUPS_FOLDER_ID', folder.getId());
  return folder;
}

/** The whole Sheet, as a copy in our private folder. The last 14 stay. Older ones go to the Drive bin, but only copies that this script made and wrote down. */
function copySheet_(name) {
  const props = PropertiesService.getScriptProperties(), folder = copyFolder_(), made = JSON.parse(props.getProperty('BACKUPS') || '[]');
  const there = folder.getFilesByName(name);
  let file = null; // made a moment ago, by a run that was stopped before it wrote it down
  while (!file && there.hasNext()) { const found = there.next(); if (!found.isTrashed()) file = found; }
  const id = (file || DriveApp.getFileById(SpreadsheetApp.getActiveSpreadsheet().getId()).makeCopy(name, folder)).getId();
  const all = made.filter(x => x !== id).concat(id), old = all.slice(0, -COPIES_KEPT);
  props.setProperty('BACKUPS', JSON.stringify(all)); // written down first, so a copy is never forgotten
  const stuck = old.filter(x => { try { DriveApp.getFileById(x).setTrashed(true); return false; } catch (err) { return true; } }).slice(-20);
  if (old.length) props.setProperty('BACKUPS', JSON.stringify(stuck.concat(all.slice(-COPIES_KEPT))));
}

/* ==================== Photos and products ==================== */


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
    if ('offer_type' in input || 'offer_value' in input) {
      const now = settings_(), type = 'offer_type' in input ? input.offer_type : now.offer_type, value = String('offer_value' in input ? input.offer_value : now.offer_value || '');
      const ok = { percent: /^\d{1,2}$/, tiers: /^\d+=\d+(; \d+=\d+)*$/, third_free: /^\d{0,2}$/ }[type];
      if (type && !ok.test(value)) throw apiError_('bad_offer', { percent: 'قيمة العرض: نسبة مثل 20', tiers: 'قيمة العرض: مثل 2=5; 3=10 أو 50000=5', third_free: 'قيمة العرض: فارغة، أو 1 لقطعة وحدة بالطلب' }[type], 'offer_value');
    }
    if (input.offer_starts || input.offer_ends) {
      const now = settings_(), day = k => String((k in input ? input[k] : now[k]) || '');
      if (day('offer_starts') && day('offer_ends') && day('offer_ends') < day('offer_starts')) throw apiError_('bad_offer', 'آخر يوم صار قبل أول يوم', 'offer_ends');
    }
    [['Settings', SEED_SETTINGS], ['PrivateSettings', SEED_PRIVATE]].forEach(([tab, seed]) => {
      const known = seed.map(s => s[0]), mine = Object.keys(input).filter(k => known.indexOf(k) >= 0), add = [];
      if (!mine.length) return;
      const t = readTable_(tab);
      mine.forEach(key => {
        const value = typeof input[key] === 'boolean' ? String(input[key]).toUpperCase() : input[key];
        const row = t.rows.filter(r => r.key === key)[0];
        if (row) updateRow_(t, row._row, { value: value });
        else add.push({ key: key, value: value });
      });
      if (add.length) appendRows_(tab, add);
    });
    return { settings: settings_(), private_settings: privateSettings_() };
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
    case 'offer_value': return /=/.test(v) ? pairs((n, x) => /^\d+$/.test(n) && /^\d+$/.test(x), '2=5; 3=10') : v.replace(/[%\s]/g, '');
    case 'offer_type': return ['third_free', 'percent', 'tiers'].indexOf(v) >= 0 ? v : no('نوع العرض: third_free أو percent أو tiers');
    case 'offer_starts': case 'offer_ends': return /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v) ? v : no('التاريخ لازم يكون مثل 2027-01-31');
    case 'offer_categories': split_(v).forEach(findCategory_); return split_(v).join(', ');
    case 'offer_max': { const n = v.replace(/[,\s]/g, ''); return /^\d{3,7}$/.test(n) ? n : no('اكتب مبلغ بالدينار. مثال: 15000'); }
    // A code that isn't in the shop any more changes nothing, so it is left out without a word.
    case 'offer_skip': { const have = readTable_('Products', []).rows.map(r => r.code); return split_(v).map(x => x.toUpperCase()).filter(x => have.indexOf(x) >= 0).join(', '); }
    case 'parcel_check': return ['all', 'nineveh', 'outside'].indexOf(v) >= 0 ? v : no('اختار: all أو nineveh أو outside');
    case 'price_bands': { const n = split_(v).map(Number); return n.length === 2 && n[0] > 0 && n[1] > n[0] ? n.join(', ') : no('رقمين، الأصغر أول. مثال: 15000, 25000'); }
    case 'free_delivery_pieces': case 'free_delivery_from': case 'gift_wrap_price': case 'custom_days': {
      const n = v.replace(/[,\s]/g, ''); return /^\d{1,7}(-\d{1,3})?$/.test(n) ? n : no('اكتب رقم فقط'); }
    case 'return_phone': { const n = v.replace(/\D/g, '').replace(/^(00)?9640?/, '0'); return /^07\d{9}$/.test(n) ? n : no('الرقم لازم يكون 11 رقم ويبدي بـ 07'); }
    case 'instagram_url': case 'facebook_url': case 'tiktok_url': case 'how_video_url':
      return /^https:\/\//.test(v) ? v : 'https://' + v.replace(/^http:\/\//, '').replace(/^\/+/, '');
    case 'meta_pixel_id': return /^\d{5,20}$/.test(v) ? v : no('رقم البكسل أرقام فقط');
    case 'alert_wait_minutes': return /^\d{1,4}$/.test(v) ? v : no('اكتب عدد الدقائق فقط. مثال: 60');
    case 'order_page_days': return /^\d{1,3}$/.test(v) ? v : no('اكتب عدد الأيام فقط. مثال: 60');
    case 'alert_quiet': { const n = v.replace(/\s/g, ''); return hours_(n) ? n : no('من ساعة إلى ساعة، من 0 إلى 23. مثال: \u206623-9\u2069'); }
    case 'alert_email': return /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(v) ? v : no('إيميل واحد فقط. مثال: name@gmail.com');
    case 'team_names': {
      const names = v.split(/[|،,\n]/).map(who_).filter(String);
      return names.length <= 12 ? names.join(' | ') : no('12 اسم بالكثير. مثال: سارة | علي');
    }
  }
  return v;
}
