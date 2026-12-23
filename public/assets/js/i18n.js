// Every UI string, Arabic + English. Use t('key') or t('key', {n: 5}).
// In HTML: data-i18n="key" (text), data-i18n-label="key" (aria-label).
// Product, category and settings text comes from the Sheet: use pick(row, 'name').

const S = {
  // header, menu, general
  brand: ['QStore', 'QStore'],
  home: ['الرئيسية', 'Home'],
  menu: ['القائمة', 'Menu'],
  open_menu: ['افتح القائمة', 'Open menu'],
  search: ['بحث', 'Search'],
  close: ['إغلاق', 'Close'],
  other_lang: ['English', 'عربي'],
  switch_lang: ['Switch to English', 'حوّل للعربي'],
  cart: ['السلة', 'Cart'],
  open_cart: ['افتح السلة، بيها {n}', 'Open cart, {n} items'],
  skip: ['روح للمحتوى', 'Skip to content'],
  sample_ribbon: ['بيانات تجريبية', 'Sample data'],
  currency: ['د.ع', 'IQD'],
  retry: ['جرّب مرة ثانية', 'Try again'],
  load_error: ['ما گدرنا نحمّل المنتجات. حدّث الصفحة أو راسلنا بالواتساب.', "We couldn't load the products. Refresh the page or message us on WhatsApp."],
  copied: ['انتسخ', 'Copied'],
  loading: ['لحظة، دنحمّل المنتجات', 'Loading products'],
  contact_us: ['تواصل ويانا', 'Contact us'],
  follow_us: ['تابعنا', 'Follow us'],
  whatsapp: ['واتساب', 'WhatsApp'],
  instagram: ['إنستغرام', 'Instagram'],
  facebook: ['فيسبوك', 'Facebook'],
  tiktok: ['تيك توك', 'TikTok'],
  address: ['العنوان', 'Address'],
  hours: ['أوقات الدوام', 'Opening hours'],
  ask_us: ['اسألنا', 'Ask us'],

  // home
  shop_categories: ['تسوّق الأقسام', 'Shop categories'],
  help_choose: ['محتار؟ نساعدك تختار', "Not sure? We'll help you pick"],
  new_arrivals: ['وصل حديثاً', 'New arrivals'],
  see_all: ['شوف الكل', 'See all'],
  what_today: ['شنو تحب تسوّي اليوم؟', 'What do you feel like making today?'],
  best_sellers: ['الأكثر طلباً', 'Best sellers'],
  why_us: ['ليش QStore؟', 'Why QStore?'],
  show_slide: ['اعرض المنتج {n}', 'Show product {n}'],

  // product cards
  badge_new: ['وصل حديثاً', 'New'],
  badge_best: ['الأكثر طلباً', 'Best seller'],
  badge_offer: ['عرض', 'Offer'],
  sold_out: ['نفد', 'Sold out'],
  from: ['من', 'From'],
  price_now: ['السعر', 'Price'],
  price_before: ['السعر قبل', 'Was'],
  add_named: ['أضف {name} للسلة', 'Add {name} to cart'],
  choose_size_named: ['اختار قياس {name}', 'Choose a size for {name}'],

  // category
  all_categories: ['كل الأقسام', 'All categories'],
  section_of: ['القسم {n} من {total}', 'Category {n} of {total}'],
  all: ['الكل', 'All'],
  search_ph: ['ابحث بالاسم أو الكود', 'Search by name or code'],
  sort: ['الترتيب', 'Sort'],
  sort_new: ['الأحدث', 'Newest'],
  sort_low: ['السعر: من الأقل', 'Price: low to high'],
  sort_high: ['السعر: من الأعلى', 'Price: high to low'],
  available_now: ['{n} متوفر هسه', '{n} available now'],
  category_empty: ['ماكو شي هنا هسه. راسلنا وندوّرلك عليه.', "Nothing here right now. Message us and we'll look for it."],
  category_missing: ['ما لگينا هذا القسم', "We couldn't find that category"],

  // search
  search_title: ['شنو دتدوّر؟', 'What are you looking for?'],
  search_none: ['ما لگينا شي بهذا الاسم. جرّب كلمة ثانية أو اسألنا.', 'No matches. Try another word, or ask us.'],
  search_count: ['{n} نتيجة', '{n} results'],
  clear: ['امسح', 'Clear'],
  show_more: ['شوف أكثر', 'Show more'],
  all_products: ['كل المنتجات', 'All products'],

  // product
  add_to_cart: ['أضف للسلة', 'Add to cart'],
  ask_whatsapp: ['اسألنا بالواتساب', 'Ask on WhatsApp'],
  share: ['مشاركة', 'Share'],
  link_copied: ['انتسخ الرابط', 'Link copied'],
  choose_size: ['اختار القياس', 'Choose a size'],
  quantity: ['العدد', 'Quantity'],
  increase: ['زيد العدد', 'Increase quantity'],
  decrease: ['قلّل العدد', 'Decrease quantity'],
  kit_card: ['بطاقة العدّة', 'Kit details'],
  kit_size: ['القياس', 'Size'],
  kit_pieces: ['عدد القطع', 'Pieces'],
  kit_difficulty: ['الصعوبة', 'Difficulty'],
  easy: ['سهل', 'Easy'],
  medium: ['متوسط', 'Medium'],
  hard: ['صعب', 'Hard'],
  kit_age: ['العمر', 'Age'],
  kit_time: ['وقت الإنجاز', 'Time to finish'],
  kit_contents: ['شنو داخل العلبة', "What's in the box"],
  description: ['الوصف', 'Description'],
  you_may_like: ['يمكن يعجبك هم', 'You may also like'],
  product_missing: ['ما لگينا هذا المنتج. يمكن خلص أو تغيّر رابطه.', "We couldn't find this product. It may be gone, or the link has changed."],
  photo_n: ['الصورة {n}', 'Photo {n}'],
  code: ['الكود', 'Code'],

  // cart
  your_cart: ['سلتك', 'Your cart'],
  cart_empty: ['سلتك بعدها فارغة', 'Your cart is still empty'],
  step_products: ['المنتجات', 'Products'],
  step_delivery: ['بيانات التوصيل', 'Delivery details'],
  added: ['انضاف للسلة', 'Added to cart'],
  remove: ['احذف', 'Remove'],
  subtotal: ['المجموع', 'Subtotal'],
  delivery_later: ['رسوم التوصيل نأكدها وياك بالواتساب', "We'll confirm the delivery fee on WhatsApp"],
  continue_delivery: ['كمّل لبيانات التوصيل', 'Continue to delivery'],
  back_products: ['ارجع للمنتجات', 'Back to products'],
  f_name: ['الاسم', 'Name'],
  f_phone: ['رقم الهاتف', 'Phone number'],
  f_gov: ['المحافظة', 'Governorate'],
  f_gov_ph: ['اختار المحافظة', 'Choose a governorate'],
  f_area: ['المنطقة وأقرب نقطة دالة', 'Area and nearest landmark'],
  f_notes: ['ملاحظات', 'Notes'],
  optional: ['اختياري', 'Optional'],
  err_name: ['اكتب اسمك', 'Enter your name'],
  err_phone: ['اكتب رقم عراقي من 11 رقم يبدي بـ 07', 'Enter an 11-digit Iraqi number starting with 07'],
  err_gov: ['اختار المحافظة', 'Choose a governorate'],
  err_area: ['اكتب المنطقة وأقرب نقطة دالة', 'Enter your area and nearest landmark'],
  send_order: ['أرسل الطلب بالواتساب', 'Send order on WhatsApp'],
  cart_changed: ['صار تغيير بسلتك', 'Your cart has changed'],
  price_changed: ['سعر {name} صار {price}', '{name} is now {price}'],
  item_gone: ['{name} ما بقى متوفر وشلناه من السلة', '{name} is no longer available, so we removed it'],
  order_ready: ['طلبك جاهز بالواتساب، بس اضغط إرسال', 'Your order is ready in WhatsApp. Just press send'],
  wa_not_open: ['إذا ما انفتح الواتساب، اضغط هنا', "If WhatsApp didn't open, tap here"],
  wa_problem: ['بعده ما انفتح؟', 'Still not open?'],
  err_whatsapp: ['ما گدرنا نفتح الواتساب. انسخ الطلب ودزّه على {phone}، ونكمّله وياك.', "We couldn't open WhatsApp. Copy your order, send it to {phone}, and we'll finish it with you."],
  err_whatsapp_no_phone: ['ما گدرنا نفتح الواتساب. انسخ الطلب ودزّه النا برسالة، ونكمّله وياك.', "We couldn't open WhatsApp. Copy your order, send it to us in a message, and we'll finish it with you."],
  copy_order: ['انسخ الطلب', 'Copy order'],
  empty_cart: ['فرّغ السلة', 'Empty the cart'],
  back_cart: ['ارجع للسلة', 'Back to cart'],
  order_no: ['رقم الطلب', 'Order number'],

  // 404
  nf_title: ['هاي الصفحة ضاعت', 'This page got lost'],
  nf_text: ['يمكن الرابط قديم أو مكتوب غلط.', 'The link may be old or mistyped.'],
  back_home: ['ارجع للرئيسية', 'Back to home'],

  // admin
  a_title: ['إدارة QStore', 'QStore admin'],
  a_password: ['كلمة المرور', 'Password'],
  a_login: ['دخول', 'Log in'],
  a_logout: ['خروج', 'Log out'],
  a_wrong_password: ['كلمة المرور غلط', 'Wrong password'],
  a_expired: ['خلصت الجلسة، ادخل مرة ثانية', 'Session expired. Log in again'],
  a_products: ['المنتجات', 'Products'],
  a_add: ['إضافة', 'Add'],
  a_categories: ['الأقسام', 'Categories'],
  a_settings: ['الإعدادات', 'Settings'],
  a_available: ['متوفر', 'In stock'],
  a_visible: ['ظاهر', 'Visible'],
  a_edit: ['تعديل المنتج', 'Edit product'],
  a_save: ['احفظ', 'Save'],
  a_saving: ['دنحفظ', 'Saving'],
  a_saved: ['انحفظ', 'Saved'],
  a_view_site: ['شوفه بالموقع', 'View on site'],
  a_add_photos: ['أضف صور', 'Add photos'],
  a_cover: ['الغلاف', 'Cover'],
  a_move_earlier: ['قدّم الصورة', 'Move earlier'],
  a_move_later: ['أخّر الصورة', 'Move later'],
  a_uploading: ['نرفع الصورة {n} من {total}', 'Uploading photo {n} of {total}'],
  a_upload_failed: ['ما انرفعت الصورة', 'Photo upload failed'],
  a_more: ['تفاصيل أكثر', 'More details'],
  a_name_ar: ['الاسم بالعربي', 'Arabic name'],
  a_name_en: ['الاسم بالإنكليزي', 'English name'],
  a_price: ['السعر (د.ع)', 'Price (IQD)'],
  a_old_price: ['السعر القديم (د.ع)', 'Old price (IQD)'],
  a_category: ['القسم', 'Category'],
  a_options: ['القياسات وأسعارها', 'Sizes and prices'],
  a_option_label: ['القياس', 'Size'],
  a_add_option: ['أضف قياس', 'Add a size'],
  a_badge: ['الشارة', 'Badge'],
  a_badge_none: ['بدون', 'None'],
  a_featured: ['يظهر بالأكثر طلباً', 'Show in best sellers'],
  a_short_ar: ['سطر قصير بالعربي', 'Short line, Arabic'],
  a_short_en: ['سطر قصير بالإنكليزي', 'Short line, English'],
  a_desc_ar: ['الوصف بالعربي', 'Description, Arabic'],
  a_desc_en: ['الوصف بالإنكليزي', 'Description, English'],
  a_contents_ar: ['محتويات العلبة بالعربي', 'Box contents, Arabic'],
  a_contents_en: ['محتويات العلبة بالإنكليزي', 'Box contents, English'],
  a_tags: ['كلمات البحث، بينها فارزة', 'Tags, separated by commas'],
  a_need_photo: ['أضف صورة وحدة على الأقل', 'Add at least one photo'],
  a_need_name: ['اكتب الاسم بالعربي', 'Enter the Arabic name'],
  a_need_price: ['اكتب السعر', 'Enter the price'],
  a_need_category: ['اختار القسم', 'Choose a category'],
  a_archive: ['أرشف المنتج', 'Archive product'],
  a_archive_ask: ['يختفي المنتج من الموقع ويبقى محفوظ بالشيت. نأرشفه؟', 'The product disappears from the site but stays in the Sheet. Archive it?'],
  a_cancel: ['إلغاء', 'Cancel'],
  a_bulk: ['أضف تصاميم بالجملة', 'Add designs in bulk'],
  a_bulk_hint: ['كل صورة تصير منتج. لحد 60 صورة.', 'Each photo becomes a product. Up to 60 photos.'],
  a_publish_now: ['انشر هسه', 'Publish now'],
  a_publish_all: ['نشر الكل', 'Publish all'],
  a_published: ['انشروا كلهم', 'All published'],
  a_move_up: ['صعّد', 'Move up'],
  a_move_down: ['نزّل', 'Move down'],
  a_blurb_ar: ['النبذة بالعربي', 'Arabic blurb'],
  a_blurb_en: ['النبذة بالإنكليزي', 'English blurb'],
  a_color: ['اللون', 'Color'],
  a_photo: ['الصورة', 'Photo'],
  a_prefix: ['بداية الكود (3 حروف)', 'Code prefix (3 letters)'],
  a_refresh_site: ['حدّث بيانات الموقع هسه', 'Refresh site data now'],
  a_refreshed: ['تحدّثت بيانات الموقع', 'Site data refreshed'],
  a_not_connected: ['الموقع بعده ما مربوط بالشيت. كمّل خطوات SETUP.md أول.', 'The site is not connected to the Sheet yet. Follow SETUP.md first.'],
  a_offline: ['ماكو اتصال. شيّك النت وجرّب مرة ثانية.', 'No connection. Check your internet and try again.'],
  a_login_hint: ['نفس كلمة المرور اللي حطيتها بالسكربت', 'The password you set in the script'],
  a_hidden: ['مخفي', 'Hidden'],
  a_new: ['منتج جديد', 'New product'],
  a_back: ['رجوع', 'Back'],
  a_remove_photo: ['شيل الصورة', 'Remove photo'],
  a_remove_option: ['شيل القياس', 'Remove size'],
  a_check_fields: ['كمّل الحقول المؤشرة', 'Fix the marked fields'],
  a_option_bad: ['كل قياس يحتاج اسم وسعر', 'Each size needs a label and a price'],
  a_archived: ['تأرشف المنتج', 'Product archived'],
  a_discard: ['عندك تغييرات ما محفوظة. تطلع وتخسرها؟', 'You have unsaved changes. Leave and lose them?'],
  a_choose_photos: ['اختار الصور', 'Choose photos'],
  a_start_upload: ['ارفع {n} صورة', 'Upload {n} photos'],
  a_some_failed: ['صور ما انرفعت: {n}', 'Photos that failed: {n}'],
  a_continue_without: ['كمّل بدونهم', 'Continue without them'],
  a_max_photos: ['أكثر شي 60 صورة بالمرة', 'Up to 60 photos at a time'],
  a_rename_hint: ['اكتب اسم كل تصميم. ينحفظ لوحده.', 'Name each design. Names save by themselves.'],
  a_bulk_more: ['أضف مجموعة ثانية', 'Add another batch'],
  a_order_saved: ['انحفظ الترتيب', 'Order saved'],
  a_on: ['شغّال', 'On'],
  a_lang_ar: ['عربي', 'Arabic'],
  a_lang_en: ['إنكليزي', 'English'],
  a_g_contact: ['التواصل', 'Contact'],
  a_g_hero: ['واجهة الصفحة الرئيسية', 'Home page top'],
  a_g_promo: ['بانر العرض', 'Promo banner'],
  a_g_trust: ['ليش QStore؟', 'Why QStore?'],
  a_g_shop: ['المتجر', 'Shop'],
  a_s_whatsapp_number: ['رقم الواتساب (9647XXXXXXXXX)', 'WhatsApp number (9647XXXXXXXXX)'],
  a_s_instagram_url: ['رابط الإنستغرام', 'Instagram link'],
  a_s_facebook_url: ['رابط الفيسبوك', 'Facebook link'],
  a_s_tiktok_url: ['رابط التيك توك', 'TikTok link'],
  a_s_address: ['العنوان', 'Address'],
  a_s_hours: ['أوقات الدوام', 'Opening hours'],
  a_s_hero_line1: ['العنوان، السطر الأول', 'Headline, line 1'],
  a_s_hero_line2: ['العنوان، السطر الثاني', 'Headline, line 2'],
  a_s_hero_sub: ['السطر الصغير تحت العنوان', 'Small line under the headline'],
  a_s_promo_on: ['أظهر البانر', 'Show the banner'],
  a_s_promo_title: ['عنوان البانر', 'Banner title'],
  a_s_promo_text: ['نص البانر', 'Banner text'],
  a_s_delivery_note: ['ملاحظة التوصيل تحت أزرار المنتج', 'Delivery note under the product buttons'],
  a_s_trust_title: ['العنوان {n}', 'Title {n}'],
  a_s_trust_text: ['النص {n}', 'Text {n}'],
  a_s_show_sold_out: ['أظهر المنتجات النافدة باللون الرمادي', 'Show sold-out products greyed out'],
  a_no_whatsapp: ['رقم الواتساب فارغ. الزبائن ما يگدرون يطلبون. اكتبه بالإعدادات.', "The WhatsApp number is empty. Customers can't order. Add it in Settings."],
  a_copy_reply: ['انسخ الرد', 'Copy reply'],
  a_reply_copied: ['انتسخ الرد. الصقه بالتعليق أو الرسالة.', 'Reply copied. Paste it in the comment or message.'],
  a_none: ['ماكو منتجات بهذا البحث', 'No products match'],
};

// Arabic name first: the order message always uses it.
export const GOVERNORATES = [
  ['نينوى', 'Nineveh'], ['بغداد', 'Baghdad'], ['البصرة', 'Basra'], ['أربيل', 'Erbil'],
  ['السليمانية', 'Sulaymaniyah'], ['دهوك', 'Duhok'], ['حلبجة', 'Halabja'], ['كركوك', 'Kirkuk'],
  ['صلاح الدين', 'Salah al-Din'], ['الأنبار', 'Anbar'], ['ديالى', 'Diyala'], ['بابل', 'Babil'],
  ['كربلاء', 'Karbala'], ['النجف', 'Najaf'], ['واسط', 'Wasit'], ['القادسية', 'Al-Qadisiyyah'],
  ['ميسان', 'Maysan'], ['ذي قار', 'Dhi Qar'], ['المثنى', 'Muthanna'],
];

const KEY = 'qs_lang';
let lang = 'ar';
try { if (localStorage.getItem(KEY) === 'en') lang = 'en'; } catch { /* private mode */ }

export const getLang = () => lang;

export function t(key, vars = {}) {
  const row = S[key];
  if (!row) { console.error('Missing string:', key); return key; }
  return row[lang === 'en' ? 1 : 0].replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
}

/** Localized field of a Sheet row: pick(product, 'name') → name_en or name_ar. */
export const pick = (row, field) =>
  (lang === 'en' && row?.[`${field}_en`]) || row?.[`${field}_ar`] || '';

/** 55000 → "55,000 د.ع" / "IQD 55,000". Western digits always. */
export function formatPrice(n) {
  const num = Number(n || 0).toLocaleString('en-US');
  return lang === 'en' ? `IQD ${num}` : `${num} د.ع`;
}

export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nLabel)));
}

function applyDir() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
}

/** Pages listen for "qs:lang" on document and re-render. */
export function setLang(next) {
  lang = next === 'en' ? 'en' : 'ar';
  try { localStorage.setItem(KEY, lang); } catch { /* private mode */ }
  applyDir();
  applyStatic();
  document.dispatchEvent(new CustomEvent('qs:lang'));
}

applyDir();
