// /o/<secret>-<code>: one customer's order with its photos and its sums. Everything is shown as it was saved.
// The steps come only while the owner's switch track_on is on. Without it our server sends no status and no steps.
// The address is a secret: never import cart.js or track.js here, they bring the Meta Pixel.
// Whoever has the link can open this page, so our server never sends it the phone or the address. A phone that is logged in to the admin
// asks the script for them with its own login, so the team can copy everything from one place.
import { t, suggestLang } from './i18n.js';
import { loadCatalog, getJson, esc } from './data.js';
import { STEPS, orderPath, savedLines, savedSums, daysText, dayWords, govName, orderTexts } from './content.js';
import { mountShell, setCatalog, track, emptyState, pill, whatsappPill, copyText, icon } from './ui.js';
import { APPS_SCRIPT_URL } from './config.js';

const token = location.pathname.match(/^\/o\/([^-]+)/)?.[1], main = document.getElementById('main');
const TRY_AGAIN = [5, 15, 30], LOOK_AGAIN = 31; // seconds: while the order isn't in the Sheet yet, and while the page stays open (our server keeps an answer for 30)
let state = 'loading', order = null, person = null, asked = false, catalog = null, tries = 0, looks = 0, askedAt = 0, timer;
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

/** The copy buttons. Everyone gets what the page shows; the team also gets who it goes to. */
function copyBox() {
  const chip = (what, name) => `<button type="button" class="chip" data-copy="${what}">${name}</button>`;
  const row = (what, name, value) => (value ? `<div class="has-copy"><dt>${name}</dt><dd>${value}</dd><button type="button" class="icon-btn" data-copy="${what}" aria-label="${t('op_copy', { x: name })}">${icon('copy')}</button></div>` : '');
  return `<div class="copy-box">${pill(t('op_copy_all'), { kind: 'secondary', cls: 'pill-wide', attrs: 'data-copy="all"' })}
      <div class="wrap-chips"><span class="note">${t('op_copy_only')}</span>${chip('no', t('order_no'))}${chip('products', t('step_products'))}${chip('total', t('sum_total'))}</div>
      ${person ? `<div class="box"><h2>${t('op_team')}</h2><dl class="order-facts">${row('name', t('f_name'), esc(person.name))}${row('phone', t('f_phone'), person.phone && `<a href="tel:${esc(person.phone)}"><bdi dir="ltr">${esc(person.phone)}</bdi></a>`)}${row('gov', t('f_gov'), esc(govName(person.gov)))}${row('area', t('address'), esc(person.area))}${row('notes', t('f_notes'), esc(person.notes))}</dl>${person.gift ? `<p><b>${t('is_gift')}</b>${person.gift_note ? `<br>${esc(person.gift_note)}` : ''}</p>` : ''}<p class="note">${t('op_team_note')}</p></div>` : ''}</div>`;
}
/** What a button copies, and what it is called in the message after it. */
function copy(what) {
  const names = { no: 'order_no', products: 'step_products', total: 'sum_total', name: 'f_name', phone: 'f_phone', gov: 'f_gov', area: 'address', notes: 'f_notes' }, texts = orderTexts(order, person, catalog?.all, catalog?.categories);
  copyText(texts[what] ?? person[what], what === 'all' ? t('op_copied_all') : t('op_copied', { x: t(names[what]) }));
}
/** Only on a phone that is logged in to the admin. Without a login, or when it has ended, the page stays as customers see it. */
async function team() {
  asked = true;
  let login = '';
  try { login = localStorage.getItem('qs_admin_token'); } catch { /* private mode */ }
  if (!login || !APPS_SCRIPT_URL) return;
  try {
    const res = await fetch(APPS_SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'getOrder', token: login, order_token: token }) }), answer = await res.json();
    if (answer.ok && state === 'order') { person = answer.order; draw(); }
  } catch (err) { console.warn(err); }
}

function draw() {
  document.title = `${t('your_order')} | QStore`;
  if (state === 'order') {
    const no = `<bdi class="num">${esc(order.order_no)}</bdi>`;
    main.innerHTML = `<div class="wrap receipt"><div><h1 class="title">${order.name ? t('op_title', { name: esc(order.name), no }) : t('op_title_gift', { no })}</h1>
        <p class="note">${dayWords(order.created_at.slice(0, 10))} · <bdi dir="ltr" class="num">${esc(order.created_at.slice(11, 16))}</bdi></p></div>
      ${copyBox()}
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
    if (state === 'order' && !asked) team();
  }
  if (['saving', 'busy'].includes(state) && tries < TRY_AGAIN.length) timer = setTimeout(load, TRY_AGAIN[tries++] * 1000);
  if (state === 'order' && isOpen() && looks++ < 30) timer = setTimeout(load, LOOK_AGAIN * 1000);
}

mountShell();
document.addEventListener('qs:lang', draw);
draw();
/** Names in English, the WhatsApp number and the footer. The order shows without it too. */
const shop = loadCatalog({ onUpdate: fresh => { catalog = fresh; setCatalog(fresh); draw(); } }).then(data => { catalog = data; setCatalog(data); }).catch(err => console.warn(err));
main.addEventListener('click', e => {
  const what = e.target.closest('[data-copy]')?.dataset.copy;
  if (what) copy(what);
  else if (e.target.closest('[data-retry]')) { tries = 0; state = 'loading'; draw(); load(); }
});
// Back from WhatsApp or from another tab: maybe there is a new step.
document.addEventListener('visibilitychange', () => { if (token && !document.hidden && Date.now() - askedAt > 30_000) { looks = 0; load(); } });
if (token) load(); else { state = 'none'; shop.then(draw); }
