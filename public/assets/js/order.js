// /o/<secret>-<code>: one customer's order with its photos and its sums. Everything is shown as it was saved.
// The steps come only while the owner's switch track_on is on. Without it our server sends no status and no steps.
// The address is a secret: never import cart.js or track.js here, they bring the Meta Pixel.
import { t, suggestLang } from './i18n.js';
import { loadCatalog, getJson, esc } from './data.js';
import { STEPS, orderPath, savedLines, savedSums, daysText, dateWords } from './content.js';
import { mountShell, setCatalog, track, emptyState, pill, whatsappPill } from './ui.js';

const token = location.pathname.match(/^\/o\/([^-]+)/)?.[1], main = document.getElementById('main');
const TRY_AGAIN = [5, 15, 30], LOOK_AGAIN = 31; // seconds: while the order isn't in the Sheet yet, and while the page stays open (our server keeps an answer for 30)
let state = 'loading', order = null, catalog = null, tries = 0, looks = 0, askedAt = 0, timer;
const isOpen = () => ['new', 'confirmed', 'packed', 'shipped'].includes(order.status), changeable = () => isOpen() && order.status !== 'shipped'; // without a status: neither

/** The line under the step where the order is now. */
function stepText(step) {
  if (step !== 'shipped') return t(`st_${step}_text`);
  return [order.days && t('st_shipped_days', { days: daysText(order.days) }), catalog?.settings.parcel_check === 'all' && t('st_shipped_check')].filter(Boolean).join(' ');
}
function steps() {
  const path = orderPath(order, order.steps), at = Object.fromEntries(path.map(p => [p.step, p.at])), now = path.at(-1).step;
  const all = STEPS.includes(now) ? STEPS : path.map(p => p.step); // after "returned" or "cancelled" nothing comes
  return track(all.map((step, i) => ({ title: t(`st_${step}`), at: at[step], text: step === now ? stepText(step) : '', state: step === now ? 'now' : i < all.indexOf(now) ? 'done' : 'next' })));
}

// What the customer sends us is always Arabic.
const message = () => (changeable() ? `هلا، أريد أغيّر أو ألغي الطلب ${order.order_no}.` : `هلا، عندي سؤال عن الطلب ${order.order_no}.`);
const QUESTION = 'هلا، عندي سؤال عن طلبي.';

function draw() {
  document.title = `${t('your_order')} | QStore`;
  if (state === 'order') {
    const no = `<bdi class="num">${esc(order.order_no)}</bdi>`;
    main.innerHTML = `<div class="wrap receipt"><div><h1 class="title">${order.name ? t('op_title', { name: esc(order.name), no }) : t('op_title_gift', { no })}</h1>
        <p class="note">${dateWords(order.created_at.slice(0, 10))}</p></div>
      ${order.steps ? `<div class="box">${steps()}</div>` : ''}
      <div><h2>${t('step_products')}</h2>${savedLines(order, catalog?.all, catalog?.categories)}</div>
      <div class="box">${savedSums(order)}</div>
      ${whatsappPill('secondary', t(changeable() ? 'op_change' : 'op_ask'), message())}</div>`;
  } else if (state === 'loading') main.innerHTML = `<div class="wrap receipt"><div role="status">${emptyState(t('op_loading'))}</div></div>`;
  else {
    main.innerHTML = `<div class="wrap receipt"><div role="status">${emptyState(t(`op_${state}`), (state === 'busy' ? pill(t('retry'), { attrs: 'data-retry' }) : '') + (state === 'saving' ? '' : whatsappPill('secondary', undefined, QUESTION)))}</div></div>`;
  }
}

/** Asks our own server, which asks Google. An order that is already on the screen stays there when that fails. */
async function load() {
  clearTimeout(timer);
  askedAt = Date.now();
  const first = !order;
  let next;
  try {
    const answer = await getJson(`/api/o/${token}`, 20);
    if (answer.ended) next = 'ended';
    else if (JSON.stringify(answer.order) !== JSON.stringify(order)) { order = answer.order; next = 'order'; }
  } catch (err) { if (first) next = err.status === 404 ? 'saving' : 'busy'; }
  if (next === 'saving' && tries >= TRY_AGAIN.length) next = 'none';
  await shop;
  if (next) {
    state = next;
    if (first && order) suggestLang(order.lang);
    draw();
  }
  if (['saving', 'busy'].includes(state) && tries < TRY_AGAIN.length) timer = setTimeout(load, TRY_AGAIN[tries++] * 1000);
  if (state === 'order' && isOpen() && looks++ < 30) timer = setTimeout(load, LOOK_AGAIN * 1000);
}

mountShell();
document.addEventListener('qs:lang', draw);
draw();
/** Names in English, the WhatsApp number and the footer. The order shows without it too. */
const shop = loadCatalog({ onUpdate: fresh => { catalog = fresh; setCatalog(fresh); draw(); } }).then(data => { catalog = data; setCatalog(data); }).catch(err => console.warn(err));
main.addEventListener('click', e => { if (e.target.closest('[data-retry]')) { tries = 0; state = 'loading'; draw(); load(); } });
// Back from WhatsApp or from another tab: maybe there is a new step.
document.addEventListener('visibilitychange', () => { if (token && !document.hidden && Date.now() - askedAt > 30_000) { looks = 0; load(); } });
if (token) load(); else { state = 'none'; shop.then(draw); }
