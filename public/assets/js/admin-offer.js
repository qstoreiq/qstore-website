// The Offers page of the admin. One offer at a time, and every part of it is the owner's choice: nothing reaches customers before "switch it on" or "save".
// While the owner types, the page shows what a customer would see and pay. Both come from the shop's own code, offer.js and quote(), so the preview can't differ from the real thing.
import { t, pick, formatPrice, percentText } from './i18n.js';
import { searchProducts, newestFirst, lowPrice, available, westernDigits, esc } from './data.js';
import { icon, toast, frame, tileStyle, stepper, offerName, offerTitle } from './ui.js';
import { NOT_A_PIECE, pairs, list, quote, lineOf, chosen, isReduced, offerWorks, offerSteps, offerWaits, offerEnded } from './pricing.js';
import { offerBox, offerProducts, placeOffer } from './offer.js';
import { piecesText, offerWords, dayWords, baghdadDay } from './content.js';
import { field, input, area, toggle, backTo, bind, live, showErrors, saving, ordersText } from './admin-form.js';

const SCRIPT = 5; // the script that knows the newer choices: first day, products left out, biggest discount, home page, free delivery
const KINDS = ['pieces', 'money', 'third', 'percent'], TYPE = { pieces: 'tiers', money: 'tiers', third: 'third_free', percent: 'percent' };
const FIRST = { pieces: [[2, 5], [3, 10], [4, 15]], money: [[50000, 5], [100000, 10]] }; // a suggestion, until the owner writes their own
const NEWER = ['offer_starts', 'offer_max', 'offer_skip_reduced', 'offer_off_home', 'free_delivery_stays'], WORDS = ['promo_title_ar', 'promo_title_en', 'promo_text_ar', 'promo_text_en'];
const MINE = ['offer_type', 'offer_value', 'offer_categories', 'offer_skip', 'offer_ends', 'promo_on', ...NEWER, ...WORDS];
const NONE = '-'; // no department at all: the owner is about to choose one or two
const LATE = 10_000; // our server may answer with a copy up to 5 seconds old: right after a save, this phone knows better
const MUCH = .4; // from this part of the price up, the page warns
const digits = v => westernDigits(v).replace(/\D/g, ''), number = v => Number(digits(v)), nice = v => (digits(v) ? number(v).toLocaleString('en-US') : '');

/** off, waits, on or over */
export const offerState = s => (!offerWorks(s) ? 'off' : offerEnded(s) ? 'over' : offerWaits(s) ? 'waits' : 'on');

/** What stands in Settings → what the page works with. When the offer is off, its kind is read from its numbers. */
function read(s) {
  const value = String(s.offer_value || ''), steps = [...pairs(value)].map(([from, off]) => [number(from), number(off)]).filter(x => x[0] && x[1]).sort((a, b) => a[0] - b[0]);
  const stepKind = steps[0]?.[0] >= 1000 ? 'money' : 'pieces';
  const kind = s.offer_type === 'third_free' ? 'third' : s.offer_type === 'percent' ? 'percent' : steps.length || s.offer_type || !value ? stepKind : number(value) > 4 ? 'percent' : 'third';
  const rows = k => (steps.length && stepKind === k ? steps : FIRST[k]).map(([from, off]) => ({ from: nice(from), off: nice(off) }));
  return {
    kind, unit: steps.some(x => x[1] >= 100) ? 'dinar' : 'percent', pieces: rows('pieces'), money: rows('money'),
    flat: kind === 'percent' ? digits(value) : '10', free: kind === 'third' ? digits(value) : '',
    only: list(s.offer_categories), skip: list(s.offer_skip), offer_ends: s.offer_ends || '', promo_on: s.promo_on === true,
    ...Object.fromEntries([...NEWER, ...WORDS].map(k => [k, s[k] ?? ''])), offer_max: nice(s.offer_max),
  };
}

/** db = everything the admin loaded, api = the way to the script, ask = a yes or no question (its answer may take a while), onChange = after a save, latest = the settings as the shop has them now. */
export function offersView(el, { db, api, ask = text => confirm(text), onChange = () => {}, latest = async () => null }) {
  let draft = read(db.settings), dirty = false, busy = false, savedAt = 0, tries = 2, price = '', query = '', move = null;
  const $ = q => el.querySelector(q), newer = () => (db.script || 0) >= SCRIPT, stepped = () => ['pieces', 'money'].includes(draft.kind);

  /* ---------- What the shop would sell with these numbers ---------- */
  const shown = () => db.categories.filter(c => c.visible && db.products.some(p => p.category === c.slug && p.status === 'active'));
  const onSale = () => { const open = shown().map(c => c.slug); return db.products.filter(p => p.status === 'active' && available(p) && lowPrice(p) > 0 && open.includes(p.category)); };
  /** Is this department in? Nothing chosen = all of them, without the extras. */
  const isIn = slug => (draft.only.length ? draft.only.includes(slug) : slug !== NOT_A_PIECE);

  function settings() {
    const steps = stepped() ? draft[draft.kind].map(x => [digits(x.from), digits(x.off)]).filter(x => x[0] || x[1]).sort((a, b) => a[0] - b[0]) : [];
    return {
      offer_type: TYPE[draft.kind], offer_value: stepped() ? steps.map(x => x.join('=')).join('; ') : digits(draft.kind === 'percent' ? draft.flat : draft.free),
      offer_categories: draft.only.filter(x => x === NONE || db.categories.some(c => c.slug === x)).join(', '), offer_ends: draft.offer_ends, promo_on: draft.promo_on, ...Object.fromEntries(WORDS.map(k => [k, draft[k].trim()])),
      ...(newer() && { ...Object.fromEntries(NEWER.map(k => [k, draft[k]])), offer_max: digits(draft.offer_max), offer_skip: draft.skip.join(', ') }),
    };
  }
  /** The shop as if the offer ran today. */
  function shop() {
    const s = { ...db.settings, ...settings(), offer_starts: '' };
    if (offerEnded(s)) s.offer_ends = '';
    return { settings: s, categories: shown(), products: onSale() };
  }

  /* ---------- Drawing ---------- */
  function stateCard() {
    const s = db.settings, state = offerState(s), days = { off: 'a_of_off_sub', waits: 'a_of_starts_on', over: 'a_of_ended_on', on: s.offer_ends ? 'a_of_ends_on' : 'a_of_open_end' }[state];
    const day = state === 'waits' ? s.offer_starts : s.offer_ends, week = Date.now() - 7 * 864e5, orders = db.orders || [];
    const given = orders.filter(o => o.discount > 0 && !['returned', 'cancelled'].includes(o.status) && Date.parse(o.created_at) > week);
    const whole = !(db.older > 0) || Date.parse(orders.at(-1)?.created_at) < week; // only when all of these days are on this phone
    return `<section class="offer-state is-${state}"><p><i></i><b>${t(`a_of_state_${state}`)}</b></p>${state === 'off' ? '' : `<p>${wordsOf({ ...s, offer_starts: '', offer_ends: '' })}</p>`}
      <p class="note">${t(days, { day: day ? dayWords(String(day).slice(0, 10)) : '' })}${given.length && whole ? `<br>${t('a_of_cost', { amount: formatPrice(given.reduce((n, o) => n + Number(o.discount), 0)), n: ordersText(given.length) })}` : ''}</p></section>`;
  }
  const wordsOf = s => `${s.offer_type === 'percent' ? t('offer_flat', { off: offerWords(s) }) : offerWords(s)}${s.offer_max ? ` · ${t('offer_most', { amount: formatPrice(s.offer_max) })}` : ''}`;

  const withUnit = (value, unit, attrs) => `<span class="unit-box"><input inputmode="numeric" autocomplete="off" value="${esc(value)}" ${attrs}><span>${unit}</span></span>`;
  function numbers() {
    if (draft.kind === 'percent') return field('offer_value', t('a_of_flat'), withUnit(draft.flat, '%', 'id="of-flat" data-f="flat"'), 'of-flat');
    if (draft.kind === 'third') return field('offer_value', t('a_of_free'), withUnit(draft.free, t('a_of_piece'), 'id="of-free" data-f="free"'), 'of-free', t('a_of_free_hint'));
    const money = draft.kind === 'money', off = draft.unit === 'percent' ? '%' : t('a_of_iqd'), names = [t(money ? 'a_of_from_money' : 'a_of_from_pieces'), t('a_of_less')];
    return `<div class="wrap-chips">${['percent', 'dinar'].map(u => `<button type="button" class="chip" data-unit="${u}" aria-pressed="${u === draft.unit}">${t(`a_of_unit_${u}`)}</button>`).join('')}</div>
      <div class="offer-rows"><p class="option-row" aria-hidden="true"><span>${names[0]}</span><span>${names[1]}</span></p>${draft[draft.kind].map((x, i) => `<div class="option-row">
        ${withUnit(x.from, t(money ? 'a_of_iqd' : 'a_of_piece'), `aria-label="${names[0]}" data-step="from" data-i="${i}"`)}${withUnit(x.off, off, `aria-label="${names[1]}" data-step="off" data-i="${i}"`)}
        <button type="button" class="icon-btn" data-less="${i}" aria-label="${t('a_of_remove')}">${icon('close')}</button></div>`).join('')}</div>
      <button type="button" class="text-link" data-more-steps>${icon('plus')}${t('a_of_add')}</button><p class="field-error" data-error="offer_value" hidden></p>`;
  }

  /** The customer's side: the box with a pretended cart, what they pay, and a warning when nearly everything is given away. */
  function drawResult() {
    const box = $('.offer-demo'), data = shop(), pool = offerProducts(data);
    move = null;
    if (!pool.length) { box.innerHTML = `<p class="note">${t(offerWorks(data.settings) ? 'a_of_e_none' : 'a_of_e_empty')}</p>`; return; }
    const pieces = () => Array.from({ length: tries }, (_, i) => pool[i % pool.length]);
    const cart = { quote: () => quote({ lines: pieces().map(p => lineOf(p, lowPrice(p), 1)) }, data.settings), pieces: () => pieces().map(p => ({ ...lineOf(p), photo: p.photos?.[0], name_ar: p.name_ar, name_en: p.name_en })) };
    const s = data.settings, html = offerBox(data, { cart, more: false, level: 3, shop: false }), text = offerTitle(s) ? pick(s, 'promo_text') : t('offer_flat_sub');
    box.innerHTML = `<h2>${t('a_of_see')}</h2>${html ? `<div class="offer-try"><span>${t('a_of_try')}</span><span data-tries>${stepper(tries)}</span></div>${html}` : `<div class="offer"><h3 class="title">${esc(offerName(s))}</h3>${text ? `<p>${esc(text)}</p>` : ''}</div>`}
      <h2>${t('a_of_pays')}</h2><div data-pays></div><p class="note">${t('a_of_no_delivery')}</p>`;
    if (html) move = placeOffer(box, data, cart, false);
    drawPays(data, pool);
  }
  function drawPays(data = shop(), pool = offerProducts(data)) {
    const s = data.settings, money = draft.kind === 'money', steps = offerSteps(s), prices = pool.map(lowPrice).sort((a, b) => a - b), one = number(price) || prices[prices.length >> 1];
    const pay = (from, each) => quote({ lines: [{ ...lineOf(pool[0]), price: money ? from : each, qty: money ? 1 : from }] }, s), part = q => percentText(Math.floor(q.discount * 100 / q.products)); // down: the rounding to 250 makes 10% a little more
    const last = steps.at(-1)?.from, tidy = n => Math.round(n / 1000) * 1000;
    const rows = money ? [tidy(steps[0].from / 2), ...steps.map(x => x.from), tidy(last * 1.5)] : draft.kind === 'third' ? [2, 3, 4, 6] : draft.kind === 'percent' ? [1, 2, 3] : last <= 5 ? Array.from({ length: last + 1 }, (_, i) => i + 1) : [1, ...steps.map(x => x.from), last + 1];
    const typing = $('[data-price]') === document.activeElement, plain = n => n.toLocaleString('en-US'); // without د.ع three amounts fit beside each other on the smallest phone
    const table = `<table class="numbers"><thead><tr>${['pieces', 'off', 'pays'].map(x => `<th scope="col">${t(`a_of_c_${x === 'pieces' && money ? 'money' : x}`)}</th>`).join('')}</tr></thead><tbody>${[...new Set(rows)].filter(Boolean).map(n => {
      const q = pay(n, one);
      return `<tr><th scope="row">${plain(n)}</th><td>${q.discount ? `<b>${plain(q.discount)}</b> <small>${part(q)}</small>` : '—'}</td><td><b>${plain(q.products - q.discount)}</b></td></tr>`;
    }).join('')}</tbody></table>`;
    // The worst case: the cheapest products, at the step that gives most of their price away.
    const worst = (draft.kind === 'third' ? [3] : draft.kind === 'percent' ? [1] : steps.map(x => x.from)).map(n => [n, pay(n, prices[0])]).sort((a, b) => b[1].discount / b[1].products - a[1].discount / a[1].products)[0];
    const warning = worst[1].discount / worst[1].products >= MUCH ? t('a_of_big', { what: money ? t('a_of_big_order') : t('a_of_big_pieces', { pieces: piecesText(worst[0]) }), price: formatPrice(worst[1].products), off: formatPrice(worst[1].discount), part: part(worst[1]) }) : '';
    if (!typing) $('[data-pays]').innerHTML = `${money ? '' : `<label class="offer-price"><span>${t('a_of_price')}</span>${withUnit(nice(one), t('a_of_iqd'), 'data-price')}</label>`}<div data-table></div>`;
    $('[data-table]').innerHTML = `${table}${warning ? `<p class="notice" role="status">${warning}</p>` : ''}`;
    return warning;
  }

  function drawDepartments() {
    const all = shown(), mine = draft.only.length > 0, some = onSale(), s = shop().settings;
    $('.offer-deps').innerHTML = `<div class="wrap-chips"><button type="button" class="chip" data-all aria-pressed="${!mine}">${t('a_of_all')}</button>${all.map(c => `<button type="button" class="chip" data-dep="${esc(c.slug)}" aria-pressed="${isIn(c.slug)}">${isIn(c.slug) ? icon('check') : ''}${esc(pick(c, 'name'))}</button>`).join('')}</div>
      <p class="field-error" data-error="offer_categories" hidden></p><p class="note">${t(!mine ? 'a_of_deps_hint' : isIn(NONE) ? 'a_of_deps_none' : 'a_of_deps_some')} <b>${t('a_of_count', { n: some.filter(p => chosen(p, s)).length, all: some.length })}</b></p>`;
  }
  function drawSkip() {
    if (!newer()) return;
    $('.offer-skip').innerHTML = draft.skip.map(code => {
      const p = db.products.find(x => x.code === code);
      return `<div class="copy-row"><p><b>${esc(p ? pick(p, 'name') : code)}</b> <bdi>${esc(code)}</bdi></p><button type="button" class="link-btn" data-back-in="${esc(code)}">${t('a_of_back_in')}</button></div>`;
    }).join('');
    const hits = query.trim() ? searchProducts(newestFirst(onSale()), query).filter(p => !draft.skip.includes(p.code)).slice(0, 6) : [];
    $('.chat-hits').innerHTML = hits.map(p => `<div class="suggest" style="${tileStyle(db.categories.find(c => c.slug === p.category)?.color)}">${frame(p.photos?.[0], p.category, { sizes: '56px', widths: [200] })}<div><p>${esc(pick(p, 'name'))}</p>
      <p class="card-meta"><bdi>${esc(p.code)}</bdi> · ${formatPrice(lowPrice(p))}</p><button type="button" class="chip" data-leave="${esc(p.code)}">${icon('close')}${t('a_of_leave')}</button></div></div>`).join('') || (query.trim() ? `<p class="note">${t('a_none')}</p>` : '');
  }
  /** Free delivery follows the days of the offer. The owner should know, and can let it stay. */
  function drawDelivery() {
    const s = db.settings, on = (s.free_delivery_pieces || s.free_delivery_from) && (draft.offer_ends || draft.offer_starts);
    $('.offer-delivery').innerHTML = on ? `<p class="note">${t('a_of_delivery')}</p>${newer() ? toggle('free_delivery_stays', t('a_of_delivery_stays'), draft.free_delivery_stays === true) : ''}` : '';
  }

  function bar() {
    const off = offerState(db.settings) === 'off';
    return `<div class="save-bar offer-bar"><p class="save-error" role="alert"></p><button type="button" class="pill pill-primary" data-save data-do="${off ? 'start' : 'save'}"><span>${t(off ? 'a_of_start' : 'a_of_save')}</span></button>
        <button type="button" class="link-btn${off ? '' : ' danger'}" data-do="${off ? 'draft' : 'stop'}">${t(off ? 'a_of_draft' : 'a_of_stop')}</button></div>`;
  }
  function draw() {
    const reduced = onSale().filter(isReduced).length, open = $('details')?.open;
    el.innerHTML = `${backTo('more')}<h1 class="title">${t('a_offers')}</h1>${stateCard()}
      <h2>${t('a_of_kind')}</h2><div class="offer-kinds">${KINDS.map(k => `<button type="button" data-kind="${k}" aria-pressed="${k === draft.kind}"><b>${t(`a_k_${k}`)}</b><small>${t(`a_kh_${k}`)}</small></button>`).join('')}</div>
      <h2>${t('a_of_steps')}</h2><div class="offer-numbers"></div>
      <section class="offer-demo"></section>
      <h2>${t('a_of_what')}</h2><div class="offer-deps"></div>
      ${newer() ? `<h3>${t('a_of_skip')}</h3><div class="offer-skip"></div><p class="field-error" data-error="offer_skip" hidden></p><label class="field chat-find"><span class="sr-only">${t('a_of_skip')}</span><input type="search" data-find autocomplete="off" placeholder="${t('a_of_skip_ph')}" value="${esc(query)}"></label><div class="chat-hits"></div>
      ${toggle('offer_skip_reduced', `${t('a_of_skip_reduced')} <small>${t('a_of_reduced_now', { n: reduced })}</small>`, draft.offer_skip_reduced === true)}` : ''}
      <h2>${t('a_of_when')}</h2><div class="two">${newer() ? input('offer_starts', t('a_of_starts'), draft.offer_starts, 'type="date"', 'of-starts', t('a_of_starts_hint')) : ''}${input('offer_ends', t('a_of_ends'), draft.offer_ends, 'type="date"', 'of-ends', t('a_of_ends_hint'))}</div><div class="offer-delivery"></div>
      ${newer() ? `<h2>${t('a_of_limit')}</h2>${field('offer_max', t('a_of_most'), withUnit(draft.offer_max, t('a_of_iqd'), 'id="of-max" data-f="offer_max"'), 'of-max', t('a_of_most_hint'))}` : ''}
      <details class="more-fields"${open || draft.promo_on ? ' open' : ''}><summary>${t('a_of_words')}</summary>${toggle('promo_on', t('a_of_own'), draft.promo_on)}<p class="note">${t('a_of_own_hint')}</p>
        ${['title', 'text'].map(x => ['ar', 'en'].map(l => (x === 'title' ? input : (n, label, v) => area(n, label, v))(`promo_${x}_${l}`, `${t(`a_of_${x}`)} · ${t(`a_lang_${l}`)}`, draft[`promo_${x}_${l}`], 'maxlength="60" dir="auto"')).join('')).join('')}
        ${newer() ? toggle('offer_off_home', t('a_of_off_home'), draft.offer_off_home === true) : ''}</details>
      ${newer() ? '' : `<p class="notice">${t('a_of_old')}</p>`}
      ${bar()}`;
    $('.offer-numbers').innerHTML = numbers();
    drawDepartments();
    drawSkip();
    drawDelivery();
    drawResult();
  }

  /** Another phone may have changed the offer since the admin was opened here. What someone is typing right now stays. */
  async function load() {
    const asked = Date.now(), now = await latest().catch(() => null);
    if (asked < savedAt + LATE) return;
    const moved = now && !busy ? MINE.filter(k => String(now[k] || '') !== String(db.settings[k] || '')) : [];
    if (!moved.length) return;
    moved.forEach(k => { db.settings[k] = now[k] ?? ''; });
    if (dirty) { $('.offer-state').outerHTML = stateCard(); $('.offer-bar').outerHTML = bar(); } else { draft = read(db.settings); draw(); }
    onChange();
  }

  /* ---------- Checking and saving ---------- */
  /** on = customers will see it: then its last day can't be over. */
  function wrong(on) {
    const e = {}, bad = (name, text) => { e[name] ||= t(text); }, whole = n => n >= 250 && n % 250 === 0;
    if (stepped()) {
      const rows = draft[draft.kind].map(x => ({ from: number(x.from), off: number(x.off) })).sort((a, b) => a.from - b.from), money = draft.kind === 'money';
      if (!rows.length || rows.some(x => !x.from || !x.off)) bad('offer_value', 'a_of_e_empty');
      if (rows.some(x => (money ? x.from < 1000 : x.from > 99))) bad('offer_value', money ? 'a_of_e_money' : 'a_of_e_pieces');
      if (rows.some(x => (draft.unit === 'percent' ? x.off > 90 : !whole(x.off)))) bad('offer_value', draft.unit === 'percent' ? 'a_of_e_percent' : 'a_of_e_dinar');
      if (rows.some((x, i) => i && x.from === rows[i - 1].from)) bad('offer_value', 'a_of_e_twice');
      if (rows.some((x, i) => i && x.off <= rows[i - 1].off)) bad('offer_value', 'a_of_e_grow');
    } else if (draft.kind === 'percent' ? !(number(draft.flat) >= 1 && number(draft.flat) <= 90) : number(draft.free) > 99) bad('offer_value', draft.kind === 'percent' ? 'a_of_e_percent' : 'a_of_e_pieces');
    if (!offerProducts(shop()).length && !e.offer_value) bad('offer_categories', 'a_of_e_none');
    if (draft.offer_starts && draft.offer_ends && draft.offer_ends < draft.offer_starts) bad('offer_ends', 'a_of_e_days');
    if (on && draft.offer_ends && draft.offer_ends < baghdadDay()) bad('offer_ends', 'a_of_e_past');
    if (digits(draft.offer_max) && !whole(number(draft.offer_max))) bad('offer_max', 'a_of_e_dinar');
    if (draft.promo_on && !draft.promo_title_ar.trim()) bad('promo_title_ar', 'a_of_e_title');
    return e;
  }

  /** start = switch it on, save = change the running one, draft = keep the numbers and stay off, stop = off, and nothing else. */
  async function act(what) {
    if (busy) return;
    busy = true;
    try { await go(what); } finally { busy = false; }
  }
  async function go(what) {
    if (what !== 'stop' && !showErrors(el, wrong(what !== 'draft'))) return;
    const next = what === 'stop' ? { offer_type: '' } : { ...settings(), ...(what === 'draft' && { offer_type: '' }) }, warning = what === 'stop' ? '' : drawPays();
    const days = [draft.offer_starts > baghdadDay() && t('a_of_starts_on', { day: dayWords(draft.offer_starts) }), draft.offer_ends ? t('a_of_ends_on', { day: dayWords(draft.offer_ends) }) : t('a_of_open_end')].filter(Boolean).join('\n');
    if (what === 'stop' && !await ask(t('a_of_ask_stop'))) return;
    if (what === 'start' && !await ask([t('a_of_ask_start'), '', wordsOf(shop().settings), days, warning].filter((x, i) => x || i === 1).join('\n'))) return;
    if (what === 'save' && warning && !await ask(`${warning}\n\n${t('a_of_ask_sure')}`)) return;
    await saving(el, async () => {
      // The whole offer is sent, not only what changed: another phone may have changed it since, and what stands on this screen is what gets saved.
      const answer = await api('saveSettings', { settings: next });
      Object.assign(db, { settings: answer.settings, private_settings: answer.private_settings });
      savedAt = Date.now();
      if (what !== 'stop') { draft = read({ ...db.settings, offer_type: next.offer_type || TYPE[draft.kind] }); dirty = false; }
      draw();
      scrollTo(0, 0);
      const state = offerState(db.settings);
      toast(t(what === 'draft' ? 'a_saved' : state === 'off' ? 'a_of_off_now' : state === 'waits' ? 'a_of_waits_now' : 'a_of_on_now'));
      onChange();
    });
  }

  /* ---------- Typing and tapping ---------- */
  bind(el, live(() => draft), name => {
    dirty = true;
    if (['offer_ends', 'offer_starts'].includes(name)) drawDelivery();
    if (name === 'offer_skip_reduced') drawDepartments();
    drawResult();
  });
  el.addEventListener('input', e => {
    const { step, i } = e.target.dataset;
    if (step) {
      draft[draft.kind][i][step] = e.target.value;
      dirty = true;
      $('[data-error="offer_value"]').hidden = true;
      drawResult();
    } else if ('price' in e.target.dataset) { price = e.target.value; drawPays(); } else if ('find' in e.target.dataset) { query = e.target.value; drawSkip(); }
  });
  // Leaving a box: 50000 becomes 50,000.
  el.addEventListener('focusout', e => { if (e.target.closest('.unit-box')) e.target.value = nice(e.target.value); });
  /** Percent ↔ dinars: the same discount in the other unit, counted with a usual price. */
  function turn(unit) {
    const prices = offerProducts(shop()).map(lowPrice).sort((a, b) => a - b), usual = prices[prices.length >> 1] || 15000;
    for (const kind of ['pieces', 'money']) {
      draft[kind].forEach(x => {
        const sum = number(x.from) * (kind === 'pieces' ? usual : 1), off = number(x.off);
        if (sum && off) x.off = nice(unit === 'dinar' ? Math.max(250, Math.round(sum * off / 100 / 500) * 500) : Math.min(90, Math.max(1, Math.round(off / sum * 100))));
      });
    }
    draft.unit = unit;
  }
  el.addEventListener('click', e => {
    const hit = q => e.target.closest(q), kind = hit('[data-kind]'), unit = hit('[data-unit]'), less = hit('[data-less]'), dep = hit('[data-dep]'), qty = hit('[data-qty]'), leave = hit('[data-leave]'), back = hit('[data-back-in]'), what = hit('[data-do]');
    if (what) return void act(what.dataset.do);
    if (qty) {
      tries = Math.min(12, Math.max(1, tries + Number(qty.dataset.qty)));
      $('[data-tries]').innerHTML = stepper(tries);
      $(`[data-tries] [data-qty="${qty.dataset.qty}"]`).focus();
      return void move?.();
    }
    if (kind) draft.kind = kind.dataset.kind;
    else if (unit && unit.dataset.unit !== draft.unit) turn(unit.dataset.unit);
    else if (less) draft[draft.kind].splice(Number(less.dataset.less), 1);
    else if (hit('[data-more-steps]')) draft[draft.kind].push({ from: '', off: '' });
    else if (dep) {
      const all = shown().map(c => c.slug), now = all.filter(isIn), slug = dep.dataset.dep, next = now.includes(slug) ? now.filter(x => x !== slug) : [...now, slug];
      const only = all.filter(x => next.includes(x));
      draft.only = !only.length ? [NONE] : only.join() === all.filter(x => x !== NOT_A_PIECE).join() ? [] : only; // all of them: then a new department joins by itself
    } else if (hit('[data-all]')) draft.only = draft.only.length ? [] : [NONE];
    else if (leave) { draft.skip.push(leave.dataset.leave); query = ''; $('[data-find]').value = ''; } else if (back) draft.skip = draft.skip.filter(x => x !== back.dataset.backIn);
    else return;
    dirty = true;
    if (kind) el.querySelectorAll('[data-kind]').forEach(b => b.setAttribute('aria-pressed', b === kind));
    if (kind || unit || less || hit('[data-more-steps]')) $('.offer-numbers').innerHTML = numbers();
    if (hit('[data-more-steps]')) el.querySelectorAll('[data-step="from"]')[draft[draft.kind].length - 1].focus();
    if (dep || leave || back || hit('[data-all]')) { drawDepartments(); drawSkip(); }
    drawResult();
  });

  draw();
  return { draw, load, isDirty: () => dirty };
}
