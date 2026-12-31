// /about, /delivery, /faq, /privacy. Prices, days, phone, address and story come from Settings.
import './cart.js';
import { t, pick, getLang } from './i18n.js';
import { esc, filled } from './data.js';
import { deliverySentence, daysSentence, parcelPromise, faq } from './content.js';
import { startPage, icon, phoneText, shopPhone, questions, whatsappPill, categoryUrl } from './ui.js';

const L = (ar, en) => (getLang() === 'en' ? en : ar);
const part = (title, ...lines) => { const text = lines.filter(Boolean); return text.length ? `<h2>${title}</h2>${text.map(x => (x.startsWith('<') ? x : `<p>${phoneText(x)}</p>`)).join('')}` : ''; };
const bullets = lines => `<ul>${lines.filter(Boolean).map(x => `<li>${phoneText(x)}</li>`).join('')}</ul>`;

const PAGES = {
  about: {
    title: () => t('about_us'),
    body: ({ settings: s, categories, all }) => {
      const phone = shopPhone(s), points = [1, 2, 3, 4].map(n => [pick(s, `trust_${n}_title`), pick(s, `trust_${n}_text`)]).filter(([a]) => a);
      return `<p class="slogan">${t('story_title')}</p>${pick(s, 'story') ? `<p>${esc(pick(s, 'story'))}</p>` : ''}
        ${part(L('شنو نسوي؟', 'What we do'), L('نوفّر عدد كاملة لأشياء تسويها بإيدك، ونوصلها لباب بيتك.', 'We sell complete kits for things you make by hand, delivered to your door.'))}
        <div class="jump">${filled({ categories, all }).map(c => `<a class="chip" href="${categoryUrl(c)}">${esc(pick(c, 'name'))}</a>`).join('')}</div>
        ${points.length ? part(L('شلون نشتغل', 'How we work'), bullets(points.map(([a, b]) => (b ? `${a}: ${b}` : a)))) : ''}
        ${part(t('contact_us'), bullets([pick(s, 'address') && `${t('address')}: ${pick(s, 'address')}`, phone && `${t('call_us')}: ${phone}`, pick(s, 'hours') && `${t('hours')}: ${pick(s, 'hours')}`, s.licence_no && `${t('licence')}: ${s.licence_no}`]))}`;
    },
  },
  delivery: {
    title: () => t('p_delivery'),
    body: ({ settings: s }) => {
      const promise = parcelPromise(s), phone = shopPhone(s) || t('no_phone');
      return part(L('التوصيل', 'Delivery'), deliverySentence(s) || `${t('delivery_ask')}.`, daysSentence(s), L('نوصل لكل المحافظات، وسعر التوصيل ينكتب بالسلة قبل ما ترسل الطلب.', 'We deliver to every governorate, and the cart shows the delivery price before you send your order.'))
        + part(L('الدفع', 'Paying'), L('نقداً، من يوصلك الطلب.', 'In cash, when your order arrives.'))
        + (promise ? part(L('تأكد من طلبك', 'Checking your order'), `${promise.strong} ${promise.text}`) : '')
        + part(L('خلل أو قطعة ناقصة', 'Damaged or missing pieces'), L(`اتصل على ${phone} أو راسلنا بالواتساب ويا صورة، ونحلها وياك.`, `Call ${phone} or message us on WhatsApp with a photo, and we'll sort it out with you.`))
        + part(L('تغيّر الطلب أو تلغيه', 'Changing or cancelling an order'), L('راسلنا بالواتساب واكتب رقم الطلب، قبل ما يطلع ويا المندوب.', 'Message us on WhatsApp with your order number before the courier takes it.'));
    },
  },
  faq: { title: () => t('faq_title'), body: ({ settings: s }) => questions(faq(s)) },
  privacy: {
    title: () => t('privacy_link'),
    body: ({ settings: s, script }) => {
      const phone = shopPhone(s), pages = script >= 2; // an older script has no order pages, accounts or copies that go away
      const account = pages && s.social_on === true;
      return part(L('شنو نحفظ من طلبك؟', 'What we save from your order'), bullets([
        account ? L('اسمك، رقم هاتفك، حسابك بالانستغرام، محافظتك، عنوانك وملاحظاتك.', 'Your name, phone number, Instagram account, governorate, address and notes.')
          : L('اسمك، رقم هاتفك، محافظتك، عنوانك وملاحظاتك.', 'Your name, phone number, governorate, address and notes.'),
        L('المنتجات اللي طلبتها، الأسعار، وكلام بطاقة الهدية إذا كتبته.', 'The products you ordered, their prices, and the gift card message if you wrote one.'),
        L('منين جيت للموقع، مثلاً رابط بإنستغرام.', 'Where you came from, such as a link on Instagram.')]))
        + (pages ? part(L('صفحة طلبك', 'Your order page'), (s.track_on === true ? L('كل طلب إله رابط سرّي بيه اسمك الأول وصور المنتجات والمجموع ووين صار الطلب.', 'Every order has a secret link with your first name, the product photos, the total and where the order is.')
          : L('كل طلب إله رابط سرّي بيه اسمك الأول وصور المنتجات والمجموع.', 'Every order has a secret link with your first name, the product photos and the total.'))
          + L(' ما بيه رقمك ولا عنوانك. أي واحد عنده الرابط يگدر يفتحه.', " Your phone and address aren't on it. Anyone with the link can open it.")) : '')
        + part(L('ليش؟', 'Why'), L('حتى نأكد الطلب وياك ونوصله، ونعرف شنو يطلبون زبايننا أكثر.', 'To confirm and deliver your order, and to learn what our customers order most.')
          + (pages ? L(' وإذا طلبت منا قبل، نشوف طلباتك القديمة بنفس الرقم حتى نأكد الجديد.', ' If you ordered before, we look at your earlier orders with the same number to confirm the new one.') : '')
          + (account ? L(' حساب الانستغرام مطلوب بكل طلب، حتى نراسلك عليه إذا ما گدرنا نوصلك على رقمك.', " Every order needs an Instagram account, so we can message you there if we can't reach you on your number.") : ''))
        + part(L('منو يشوفها؟', 'Who sees it'), L('فريق المتجر بس. وننطي المندوب اسمك ورقمك وعنوانك حتى يوصلك الطلب. ما نبيع بياناتك لأحد.', 'Only our team. The courier gets your name, number and address so your order can reach you. We never sell your data.'),
          L('نحفظ الطلبات بملف خاص بالمتجر على Google، والموقع يشتغل على Cloudflare. والطلب نفسه يوصلنا برسالة واتساب.', 'Orders are kept in a private shop file on Google, and the site runs on Cloudflare. The order itself reaches us as a WhatsApp message.'))
        + part(L('شنو يبقى على تلفونك؟', 'What stays on your phone'), (pages ? L('سلتك، المفضلة، واسمك ورقمك وعنوانك وحسابك، حتى ما تكتبها كل مرة.', "Your cart, your favorites, and your name, number, address and account, so you don't type them every time.")
          : L('سلتك، المفضلة، واسمك وعنوانك، حتى ما تكتبها كل مرة.', "Your cart, your favorites, and your name and address, so you don't type them every time."))
          + (account ? L(' وإذا راسلتنا بالانستغرام، الرابط اللي ندزّه إلك ممكن يكتب حسابك بالسلة وحده.', ' If you message us on Instagram, the link we send you may fill in your account in the cart.') : '')
          + L(' وياها رقم عشوائي يحمي الموقع من الطلبات الوهمية. كلها تنمسح إذا مسحت بيانات المتصفح.', " Also a random number that protects the site from fake orders. Clearing your browser data removes all of it."))
        + part(L('البحث', 'Search'), L('إذا دوّرت شي وما لگيته عدنا، نحفظ الكلمة بس، بدون ما نعرف منو كتبها.', "If you search for something we don't have, we save only the word, without knowing who typed it."))
        + (s.meta_pixel_id ? part(L('الإعلانات', 'Ads'), L('نستخدم Meta Pixel حتى نعرف إعلاناتنا بإنستغرام وفيسبوك تفيد لو لا. يوصله كود المنتج والسعر، وما ننطيه اسمك ولا رقمك ولا عنوانك.', 'We use the Meta Pixel to learn whether our Instagram and Facebook ads work. It gets product codes and prices, never your name, number or address.')) : '')
        + part(L('تريد نمسح بياناتك؟', 'Want us to delete your data?'), L(`راسلنا بالواتساب${phone ? ` أو اتصل على ${phone}` : ''} من نفس الرقم اللي طلبت بيه، ونمسحها.`, `Message us on WhatsApp${phone ? ` or call ${phone}` : ''} from the number you ordered with, and we'll delete it.`)
          + (pages ? L(' النسخ الاحتياطية تنمسح وحدها خلال شهر ونص تقريباً.', ' Backup copies are deleted by themselves within about a month and a half.') : ''));
    },
  },
};

const page = PAGES[location.pathname.replace(/^\/|\.html$|\/$/g, '')] || PAGES.about;
startPage((main, catalog) => {
  document.title = `${page.title()} | QStore`;
  main.innerHTML = `<div class="wrap prose"><a class="crumb" href="/">${icon('arrow', 'flip')}${t('home')}</a><h1 class="title">${page.title()}</h1>${page.body(catalog)}<div class="row after">${whatsappPill()}</div></div>`;
}, { skeleton: '<div class="wrap prose"></div>' });
