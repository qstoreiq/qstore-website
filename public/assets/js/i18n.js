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
  search_also: ['دوّرنا على «{w}» هم.', 'We also searched for “{w}”.'],
  search_meant: ['تقصد «{w}»؟ هاي نتائجها.', 'Did you mean “{w}”? Here you go.'],
  search_dropped: ['ما لگينا «{w}»، هاي نتائج الباقي.', 'Nothing for “{w}”. Here is the rest.'],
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
  cart_empty: ['سلتك بعدها فارغة. خل ندوّرلك شي حلو تسويه.', "Your cart is still empty. Let's find you something nice to make."],
  step_products: ['المنتجات', 'Products'],
  step_delivery: ['التوصيل', 'Delivery'],
  step_confirm: ['التأكيد', 'Confirm'],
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
  area_ph: ['مثال: حي السلام، يم مدرسة الأمل', 'Example: Al-Salam, near Al-Amal school'],
  err_mobile: ['اكتب رقم موبايل عراقي: 11 رقم، ويبدي من 074 لـ 079', 'Enter an Iraqi mobile number: 11 digits, starting with 074 to 079'],
  f_social: ['حسابك بالانستغرام', 'Your Instagram'],
  social_hint: ['إذا ما گدرنا نوصلك على رقمك، نراسلك عليه.', "If we can't reach you on your number, we message you there."],
  err_social: ['اكتب اسم الحساب بالإنكليزي، مثل sara.art', 'Enter the account name, like sara.art'],
  no_instagram: ['ما عندك انستغرام؟ اطلب بالواتساب', 'No Instagram? Order on WhatsApp'],
  note_or_gift: ['ملاحظة أو هدية؟', 'A note or a gift?'],
  continue_confirm: ['كمّل للتأكيد', 'Continue to confirm'],
  confirm_title: ['رقمك وحسابك صحيحين؟', 'Are your number and account correct?'],
  confirm_title_phone: ['رقمك صحيح؟', 'Is your number correct?'],
  confirm_hint: ['المندوب يتصل بيك على هذا الرقم.', 'The courier calls you on this number.'],
  confirm_send: ['صحيح، أرسل الطلب بالواتساب', 'Correct, send on WhatsApp'],
  edit_details: ['عدّل المعلومات', 'Edit details'],
  cart_changed: ['صار تغيير بسلتك', 'Your cart has changed'],
  price_changed: ['سعر {name} صار {price}', '{name} is now {price}'],
  item_gone: ['{name} ما بقى متوفر وشلناه من السلة', '{name} is no longer available, so we removed it'],
  one_step_left: ['بقت خطوة وحدة: اضغط إرسال بالواتساب', 'One step left: press send in WhatsApp'],
  wa_again: ['افتح الواتساب مرة ثانية', 'Open WhatsApp again'],
  wa_problem: ['ما انفتح الواتساب؟', "WhatsApp didn't open?"],
  err_whatsapp: ['ما گدرنا نفتح الواتساب. انسخ الطلب ودزّه على {phone}، ونكمّله وياك.', "We couldn't open WhatsApp. Copy your order, send it to {phone}, and we'll finish it with you."],
  err_whatsapp_no_phone: ['ما گدرنا نفتح الواتساب. انسخ الطلب ودزّه النا برسالة، ونكمّله وياك.', "We couldn't open WhatsApp. Copy your order, send it to us in a message, and we'll finish it with you."],
  copy_order: ['انسخ الطلب', 'Copy order'],
  empty_cart: ['فرّغ السلة', 'Empty the cart'],
  back_cart: ['ارجع للسلة', 'Back to cart'],
  order_no: ['رقم الطلب', 'Order number'],
  follow_order: ['تابع طلبك', 'Follow your order'],
  your_order: ['طلبك', 'Your order'],

  // the customer's order page
  op_title: ['هلا {name}، هذا طلبك {no}', 'Hi {name}, this is your order {no}'],
  op_title_gift: ['هذا طلبك {no}', 'This is your order {no}'],
  op_change: ['تريد تغيّر شي أو تلغي؟ راسلنا', 'Want to change or cancel? Message us'],
  op_ask: ['اسألنا عن هذا الطلب', 'Ask us about this order'],
  op_saving: ['طلبك ديوصلنا. ثواني ويطلع هنا.', "We're receiving your order. It shows here in a few seconds."],
  op_none: ['ما لگينا هذا الطلب. راسلنا ونساعدك.', "We can't find this order. Message us and we'll help you."],
  op_ended: ['هذا الرابط انتهى. إذا عندك سؤال عن طلبك، راسلنا.', 'This link has ended. If you have a question about your order, message us.'],
  op_loading: ['لحظة، دنفتح طلبك', 'Opening your order'],
  op_busy: ['ما گدرنا نفتح طلبك هسه. جرّب بعد شوية أو راسلنا.', "We couldn't open your order right now. Try again in a moment, or message us."],
  op_copy_all: ['انسخ الطلب كله', 'Copy the whole order'],
  op_copied_all: ['انتسخ الطلب', 'Order copied'],
  op_copy_only: ['أو انسخ بس:', 'Or copy only:'],
  op_copy: ['انسخ {x}', 'Copy {x}'],
  op_copied: ['انتسخ: {x}', 'Copied: {x}'],
  op_team: ['معلومات التوصيل', 'Delivery details'],
  op_team_note: ['تطلع بس بتلفونات الفريق. الزبون ما يشوفها هنا.', "Shows only on the team's phones. Customers don't see it here."],
  op_each: ['{price} للقطعة', '{price} each'],
  st_new: ['وصلنا طلبك', 'We got your order'],
  st_new_text: ['نأكده وياك بالواتساب.', "We'll confirm it with you on WhatsApp."],
  st_confirmed: ['تأكد', 'Confirmed'],
  st_confirmed_text: ['هسه نجهّزه.', "We're getting it ready."],
  st_packed: ['تجهّز', 'Packed'],
  st_packed_text: ['ننطيه للمندوب قريباً.', 'It goes to the courier soon.'],
  st_shipped: ['ويا المندوب', 'With the courier'],
  st_shipped_days: ['يوصلك خلال {days}.', 'It arrives in {days}.'],
  st_shipped_check: ['افتحه وتأكد منه قبل ما تدفع.', 'Open it and check it before you pay.'],
  st_delivered: ['وصلك', 'Delivered'],
  st_delivered_text: ['من تخلّصها، دزّلنا صورتها.', 'When you finish it, send us a photo.'],
  st_returned: ['رجع إلنا', 'Returned to us'],
  st_returned_text: ['إذا بيه خلل، راسلنا ونبدّله أو نحلها وياك.', "If something was wrong, message us and we'll replace it or sort it out with you."],
  st_cancelled: ['انلغى', 'Cancelled'],
  st_cancelled_text: ['إذا تريد تطلب مرة ثانية، إحنا موجودين.', "If you want to order again, we're here."],

  // 404
  nf_title: ['هاي الصفحة ضاعت', 'This page got lost'],
  nf_text: ['Qman ديدوّر عليها. لحد ما يلگاها، ارجع للرئيسية.', 'Qman is looking for it. Until he finds it, head back home.'],
  back_home: ['ارجع للرئيسية', 'Back to home'],

  // home (the hero's own texts are in index.html, in both languages)
  pot_n: ['لون {n}', 'Color {n}'],
  play_done: ['حلوة! هسه تخيّلها 40×50 على حايطك.', 'Lovely! Now picture it 40×50 on your wall.'],
  play_cta: ['شوف لوحات الرسم بالأرقام', 'See paint by numbers'],
  trust_one_price: ['التوصيل {fee} لكل المحافظات', 'Delivery is {fee} everywhere'],
  trust_one_price_text: ['نفس السعر لكل مكان.', 'The same price in every governorate.'],
  trust_problem: ['أي خلل عند الاستلام', 'Any problem on arrival'],
  trust_problem_text: ['نبدّله أو نحلها وياك.', 'We replace it or sort it out with you.'],
  offer_until: ['لحد {date}', 'Until {date}'],
  offer_see: ['شوف منتجات العرض', 'See the offer'],

  // the offer box and /offers
  offers_title: ['العروض', 'Offers'],
  offers_sub: ['كل الخصومات بمكان واحد. تنحسب وحدها بالسلة.', 'Every discount in one place. The cart counts them for you.'],
  offer_title: ['هواية وحدة ما تكفي؟', "One hobby isn't enough?"],
  offer_sub: ['اختار {from}. كل ما تزيد القطع، يزيد الخصم.', 'Pick {from}. The more pieces, the bigger the discount.'],
  offer_sub_third: ['اختار {from}. من كل 3 قطع، الأقل سعراً هدية.', 'Pick {from}. Of every 3 pieces, the cheapest is free.'],
  offer_any: ['من أي قسم', 'from any department'],
  offer_from: ['من {names}', 'from {names}'],
  offer_from_but: ['من أي قسم إلا {names}', 'from any department except {names}'],
  offer_from_some: ['من {n} أقسام', 'from {n} departments'],
  offer_from_many: ['من {n} قسم', 'from {n} departments'],
  comma: ['، ', ', '],
  and: [' و', ' and '],
  offer_free: ['هدية', 'Free'],
  offer_tray: ['القطع اللي اخترتها', 'The pieces you picked'],
  offer_start: ['ابدي بأي قطعة تعجبك', 'Start with any piece you like'],
  offer_next: ['ضيف {pieces} بعد، وينزل {off}', 'Add {n} more and get {off} off'],
  offer_third: ['ضيف {pieces} بعد، والأقل سعراً هدية', 'Add {n} more and the cheapest is free'],
  offer_top: ['وصلت لأعلى خصم: {off}', 'You reached the biggest discount: {off}'],
  offer_got_free: ['عندك {pieces} هدية', '{pieces} free'],
  offer_next_money: ['باقيلك {amount}، وينزل {off}', '{amount} more and get {off} off'],
  offer_from_money: ['من {amount}', 'from {amount}'],
  offer_third_words: ['من كل 3 قطع، الأقل سعراً هدية', 'Of every 3 pieces, the cheapest is free'],
  offer_flat: ['خصم {off}', '{off} off'],
  offer_flat_sub: ['على منتجات العرض. ينحسب وحده بالسلة.', 'On everything in the offer. The cart counts it for you.'],
  offer_sub_money: ['اختار {from}. كل ما يكبر المجموع، يزيد الخصم.', 'Pick {from}. The bigger the total, the bigger the discount.'],
  offer_most: ['أعلى خصم بالطلب الواحد {amount}', 'At most {amount} off one order'],
  offer_out: ['خارج العرض', 'Not in the offer'],
  offer_line: ['الخصم: {steps}', 'Discount: {steps}'],
  offer_cart: ['شوف السلة', 'Open the cart'],
  offer_all: ['كل منتجات العرض', 'Everything in the offer'],
  offer_drops: ['نزل سعرها', 'Price drops'],
  offers_none: ['ماكو عرض هسه. بس اكو أشياء حلوة وصلتنا جديد.', 'No offer right now. But some lovely things just arrived.'],
  how_title: ['شلون تمشي السالفة؟', 'How it works'],
  how_1: ['تختار', 'Pick a kit'],
  how_1_text: ['والعدّة توصلك كاملة.', 'It arrives with everything inside.'],
  how_2: ['تگعد براحتك', 'Take your time'],
  how_2_text: ['ساعة هادية، بعيد عن الموبايل.', 'A quiet hour, away from your phone.'],
  how_3: ['تعلّقها', 'Hang it up'],
  how_3_text: ['وتگول: آني سويتها.', 'And say: I made this.'],
  reviews_title: ['من بيوت زبايننا', "From our customers' homes"],
  reviews_note: ['صور حقيقية، ننشرها بموافقة أصحابها.', 'Real photos, shared with permission.'],
  gifts_title: ['تدوّر هدية؟', 'Looking for a gift?'],
  band_1: ['لحد {a}', 'Up to {a}'],
  band_2: ['من {a} إلى {b}', '{a} to {b}'],
  band_3: ['فوق {b}', 'Over {b}'],
  story_title: ['ما نبيعلك منتج… نبيعلك تجربة.', "We don't just sell kits. We sell the experience."],
  faq_title: ['أسئلة تنسأل هواي', 'Questions we get a lot'],
  about_us: ['منو إحنا؟', 'About us'],
  licence: ['رقم الإجازة', 'Licence number'],
  call_us: ['اتصال', 'Call'],

  // product
  ph_final: ['الشكل النهائي', 'Finished'],
  ph_box: ['شنو بالعلبة', 'In the box'],
  ph_size: ['القياس', 'Size'],
  ph_close: ['عن قرب', 'Close up'],
  fact_size: ['القياس', 'Size'],
  fact_pieces: ['القطع', 'Pieces'],
  fact_difficulty: ['الصعوبة', 'Difficulty'],
  fact_time: ['الوقت', 'Time'],
  fact_age: ['العمر', 'Age'],
  buy_now: ['اطلب هسه', 'Order now'],
  you_save: ['وفّرت {amount}', 'You save {amount}'],
  check_all: ['افتح الطلب وتأكد منه قبل ما تدفع.', 'Open your order and check it before you pay.'],
  check_all_text: ['إذا بيه خلل، رجّعه ويا المندوب أو اتصل على {phone}، ونبدّله أو نحلها وياك.', "If something's wrong, send it back with the courier or call {phone}. We'll replace it or sort it out with you."],
  check_nineveh: ['داخل نينوى، افتح الطلب وتأكد منه قبل ما تدفع.', 'In Nineveh, open your order and check it before you pay.'],
  check_nineveh_text: ['لباقي المحافظات، إذا بيه خلل اتصل على {phone}، ونبدّله أو نحلها وياك.', "Elsewhere, if something's wrong, call {phone} and we'll replace it or sort it out."],
  check_outside: ['أي خلل عند الاستلام، نبدّله أو نحلها وياك.', 'Any problem on arrival, we replace it or sort it out with you.'],
  check_outside_text: ['اتصل على {phone}.', 'Call {phone}.'],
  no_phone: ['الواتساب', 'us on WhatsApp'],
  ship_to: ['التوصيل لـ', 'Delivery to'],
  ship_days: ['يوصلك خلال {days} تقريباً', 'Usually arrives in {days}'],
  total_delivered: ['يوصلك بـ', 'Delivered for'],
  delivery_ask: ['نأكده وياك بالواتساب', 'We confirm it with you on WhatsApp'],
  complete_kit: ['كمّل عدّتك', 'Complete your kit'],
  in_box: ['شنو بالعلبة؟', "What's in the box?"],
  not_included: ['مو وياها: {items}', 'Not included: {items}'],
  frame_included: ['اللوحة تجيك على إطار خشب، وداخل بالسعر.', 'The painting comes on a wooden frame, included in the price.'],
  make_title: ['شلون تسويها؟', 'How you make it'],
  play_title: ['شلون تنلعب؟', 'How you play it'],
  steps_pixel: ['اختار رقم وشوف لونه | شيل المربع وألصقه على رقمه | كمّل الشكل وطلّعه من الصفحة', 'Pick a number and find its color | Lift the square and stick it on its number | Finish the shape and pop it out of the page'],
  watch_how: ['شوف شلون تنسوى', "Watch how it's made"],
  notify_me: ['خبّروني من يتوفر', "Tell me when it's back"],
  similar: ['مثلها ومتوفرة هسه', 'Similar, and available now'],
  safety: ['انتبه', 'Please note'],
  fav_add: ['أضف {name} للمفضلة', 'Save {name}'],
  favs: ['المفضلة', 'Favorites'],
  favs_empty: ['بعدك ما حفظت شي. اضغط القلب على أي منتج ويبقى هنا.', 'Nothing saved yet. Tap the heart on any product and it stays here.'],
  favs_send: ['دزّها لأحد بالواتساب', 'Send them on WhatsApp'],
  favs_hint: ['تلميح حلو إذا أحد يسألك شنو تريد هدية.', 'A nice hint when someone asks what gift you want.'],
  fav_saved: ['انحفظ بالمفضلة', 'Saved to favorites'],
  fav_removed: ['انشال من المفضلة', 'Removed from favorites'],

  // category filters
  sort_best: ['المقترح', 'Recommended'],
  filter: ['فلترة', 'Filter'],
  filter_who: ['لمن', 'Who for'],
  filter_price: ['السعر', 'Price'],
  filter_show: ['شوف النتائج ({n})', 'Show results ({n})'],
  filter_clear: ['شيل كل الفلاتر', 'Clear all filters'],
  filter_none: ['ماكو منتج بهاي الاختيارات. شيل واحد منها.', 'Nothing matches these choices. Remove one of them.'],
  filter_remove: ['شيل: {name}', 'Remove: {name}'],

  // cart: sums, benefits, gift, thank you
  free_left: ['باقيلك {amount} ويصير التوصيل علينا', '{amount} more and delivery is on us'],
  free_left_pieces: ['ضيف قطعة ثانية والتوصيل علينا', 'Add one more and delivery is on us'],
  free_left_many: ['ضيف {pieces} بعد والتوصيل علينا', 'Add {n} more and delivery is on us'],
  free_done: ['التوصيل علينا', 'Delivery is on us'],
  sum_products: ['مجموع المنتجات', 'Products'],
  sum_discount: ['الخصم', 'Discount'],
  sum_delivery: ['التوصيل', 'Delivery'],
  sum_gift: ['تغليف الهدية', 'Gift wrap'],
  sum_total: ['المجموع الكلي', 'Total'],
  sum_total_without: ['المجموع بدون التوصيل', 'Total without delivery'],
  delivery_choose: ['اختار المحافظة حتى نحسب التوصيل', 'Choose a governorate to see the delivery price'],
  add_short: ['أضف', 'Add'],
  is_gift: ['هذا الطلب هدية', 'This order is a gift'],
  gift_wrap: ['نغلّفها كهدية بـ {price}', 'Gift wrapped for {price}'],
  gift_note: ['شنو نكتب بالبطاقة؟', 'What should the card say?'],
  no_price: ['بدون سعر داخل العلبة', 'Leave the price out of the box'],
  save_note: ['نحفظ طلبك حتى نكمّله وياك.', 'We save your order so we can follow up.'],
  privacy_link: ['الخصوصية', 'Privacy'],
  p_delivery: ['التوصيل والاسترجاع', 'Delivery and returns'],
  thanks: ['شكراً لاختياركم متجرنا 💞', 'Thank you for choosing us 💞'],
  done_next: ['شنو يصير هسه؟', 'What happens now?'],
  done_1: ['نأكد الطلب وياك بالواتساب', 'We confirm it with you on WhatsApp'],
  done_2: ['نجهّزه ونغلّفه', 'We pack it'],
  done_3_check: ['يوصلك، تفتحه وتتأكد، وبعدها تدفع', 'It arrives, you check it, then you pay'],
  done_3: ['يوصلك وتدفع عند الاستلام', 'It arrives and you pay on delivery'],
  done_share: ['من تخلّصها، دزّلنا صورتها.', 'When you finish it, send us a photo.'],

  // quiz
  quiz_title: ['محتار؟ جاوب 3 أسئلة', 'Not sure? Answer 3 questions'],
  quiz_sub: ['وQman يطلّعلك اللي يناسبك.', 'And Qman finds your match.'],
  quiz_start: ['يلا نبدي', "Let's start"],
  quiz_step: ['السؤال {n} من 3', 'Question {n} of 3'],
  quiz_result: ['هاي تناسبك', 'These suit you'],
  quiz_more: ['ما عجبتك؟ راسلنا ونختارلك', "Not quite? Message us and we'll choose for you"],
  quiz_again: ['ابدي من جديد', 'Start again'],
  quiz_back: ['السؤال اللي قبله', 'Previous question'],
  q_who: ['لمن؟', 'Who is it for?'],
  q_mood: ['شنو المزاج؟', "What's the mood?"],
  q_budget: ['شكد الميزانية؟', "What's the budget?"],
  who_me: ['إلي', 'Me'],
  who_gift: ['هدية', 'A gift'],
  who_kid: ['لطفل', 'A child'],
  who_together: ['نسويها سوية', 'To make together'],
  mood_calm: ['أرسم وأروّق', 'Paint and unwind'],
  mood_sparkle: ['شي يلمع', 'Something sparkly'],
  mood_build: ['أركّب وأحل', 'Build and solve'],
  mood_thread: ['إبرة وخيط', 'Needle and thread'],
  any_budget: ['ما تفرق', "Doesn't matter"],
  why_calm: ['ترسم وتروّق وياها.', 'Calm painting time.'],
  why_sparkle: ['تلمع من تخلّصها.', 'It sparkles when finished.'],
  why_build: ['تركيب وتفكير.', 'Building and thinking.'],
  why_thread: ['شغل إبرة وخيط.', 'Needle and thread work.'],
  why_me: ['قعدة حلوة إلك.', 'A nice hour for yourself.'],
  why_gift: ['هدية تنعمل باليد.', 'A gift to make by hand.'],
  why_kid: ['تناسب الأطفال.', 'Suits children.'],
  why_together: ['تسوونها سوية.', 'Made to do together.'],
  why_budget: ['خارج ميزانيتك، بس تستاهل نظرة.', 'Outside your budget, but worth a look.'],

  // gifts
  gifts_sub: ['اختار حسب الميزانية، أو حسب الشخص.', 'Choose by budget, or by person.'],
  gifts_by_price: ['حسب السعر', 'By price'],
  gifts_by_person: ['حسب الشخص', 'By person'],
  gift_for_me: ['لشخص يحب يروّق', 'Someone who needs a quiet hour'],
  gift_for_kid: ['لطفل', 'A child'],
  gift_for_together: ['للعائلة أو الأصدقاء', 'Family or friends, together'],
  gift_how: ['شلون ندزّها هدية؟', 'How gifts work'],
  gift_how_1: ['نكتب كلماتك ببطاقة', 'A card with your words'],
  gift_how_2: ['السعر ما ينكتب بالعلبة', 'No price in the box'],
  gift_how_3: ['توصل لعنوان الشخص مباشرة', 'Sent straight to their address'],

  categories: ['الأقسام', 'Categories'],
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
/** More texts for one page only (admin-text.js). */
export const addTexts = more => Object.assign(S, more);

/** inLang: for a message in the customer's language, whatever the page shows. */
export function t(key, vars = {}, inLang = lang) {
  const row = S[key];
  if (!row) { console.error('Missing string:', key); return key; }
  return row[inLang === 'en' ? 1 : 0].replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
}

/** Localized field of a Sheet row: pick(product, 'name') → name_en or name_ar. */
export const pick = (row, field) =>
  (lang === 'en' && row?.[`${field}_en`]) || row?.[`${field}_ar`] || '';

/** 55000 → "55,000 د.ع" / "IQD 55,000". Western digits always. */
export function formatPrice(n, inLang = lang) {
  const num = Number(n || 0).toLocaleString('en-US');
  return inLang === 'en' ? `IQD ${num}` : `${num} د.ع`;
}

/** 10 → "10%". The invisible signs shut it off from the words around it: it doesn't turn around in Arabic, and the number after it stays in its place. */
export const percentText = n => `\u2066${n}%\u2069`;

export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nLabel)));
}

function applyDir() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
}

/** An English order opens in English on a phone that never chose a language. Not kept, so the rest of the shop stays as it is. */
export function suggestLang(next) {
  try { if (localStorage.getItem(KEY)) return; } catch { /* private mode */ }
  if (next !== lang) setLang(next, false);
}
/** Pages listen for "qs:lang" on document and re-render. */
export function setLang(next, keep = true) {
  lang = next === 'en' ? 'en' : 'ar';
  try { if (keep) localStorage.setItem(KEY, lang); } catch { /* private mode */ }
  applyDir();
  applyStatic();
  document.dispatchEvent(new CustomEvent('qs:lang'));
}

applyDir();
