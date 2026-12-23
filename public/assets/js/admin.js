// Owner admin: products, add/edit, bulk add, orders, numbers, alerts, categories, customers' photos, settings.
import { APPS_SCRIPT_URL, SITE_URL } from './config.js';
import { t, pick, getLang, setLang, formatPrice, GOVERNORATES } from './i18n.js';
import './admin-text.js';
import { img, imgAttrs, drawing, items, searchProducts, newestFirst, westernDigits, esc, socialUrl } from './data.js';
import { icon, toast, copyText, pill, emptyState, skeletonCards, openDrawer, closeDrawer, stepList, track, when, orderUrl, LOGO } from './ui.js';
import { byPlace, list, deliveryDays } from './pricing.js';
import { govName, daysText, dateWords, savedLines, savedSums, STEPS, rank, orderPath } from './content.js';
import { support, phoneId, deviceName, switchOn, switchOff, keepOn } from './admin-alert.js';

const main = document.getElementById('main');
const COLORS = ['coral', 'mustard', 'teal', 'sky', 'pink', 'sage', 'lilac', 'brick'];
const SUBJECTS = ['ورد', 'مناظر', 'حيوانات', 'أشخاص', 'كرتون', 'فن عالمي', 'ديكور'];
const PHOTO_TAGS = ['final', 'box', 'size', 'close'];
const STATUS = ['new', 'confirmed', 'packed', 'shipped', 'delivered', 'returned', 'cancelled'];
const TOKEN_KEY = 'qs_admin_token', LAST_CATEGORY = 'qs_admin_category', WHO_KEY = 'qs_admin_who';
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private mode */ } },
};
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const digits = v => westernDigits(v).replace(/\D/g, '');

let db = null; // {script, products, categories, settings, private_settings, reviews, orders, older, numbers}
const categoryBySlug = slug => db.categories.find(c => c.slug === slug);

/* ==================== Talking to Apps Script ==================== */

let token = store.get(TOKEN_KEY);

/** Text body, no custom headers: anything else makes the browser send a CORS preflight, which Apps Script can't answer. */
async function post(body, address = APPS_SCRIPT_URL) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 120000);
  let data;
  try {
    const res = await fetch(address, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: stop.signal,
    });
    data = await res.json();
  } catch { throw new Error(t('a_offline')); } finally { clearTimeout(timer); }
  if (!data.ok) throw Object.assign(new Error(getLang() === 'ar' && data.message_ar ? data.message_ar : ERRORS_EN[data.error] || data.message_ar), { code: data.error, field: data.field });
  return data;
}
const ERRORS_EN = {
  wrong_password: 'Wrong password', not_ready: 'Setup is not finished: run setup and add ADMIN_PASSWORD', busy: 'The Sheet is busy. Try again in a few seconds',
  bad_price: 'The price must be a whole number', bad_name: 'Enter the Arabic name', bad_category: 'Choose a category', bad_photo: 'This photo type is not supported',
  bad_whatsapp: 'The WhatsApp number must look like 9647XXXXXXXXX', bad_prefix: 'The code prefix must be 3 English letters no other category uses',
  bad_setting: 'Wrong format. Follow the example', bad_offer: 'Wrong format. Follow the example', bad_slug: 'Small English letters, numbers and dashes, not used by another category',
  server: 'Something went wrong on the server. Try again', bad_order: 'Check the name and the phone number: 11 digits, starting with 07', not_found: "We can't find this in the Sheet. Refresh and try again",
  slow_down: 'Too many tries. Try again in a minute', bad_phone: "This phone couldn't register for alerts. Close the page, open it again and try once more", full: 'The list holds 10 phones. Remove one and try again',
  no_alert: "The alert didn't arrive. Switch it off and on again", off: "Alerts aren't ready on the site yet",
};

/** Runs an action. If the session ended, asks for the password on top of the page and carries on, so nothing typed is lost. */
async function api(action, payload = {}, address = APPS_SCRIPT_URL) {
  if (!token) await askPassword();
  const run = async () => {
    const data = await post({ action, token, ...payload }, address);
    if (address === APPS_SCRIPT_URL && !QUIET.includes(action)) refreshSite();
    return data;
  };
  try { return await run(); } catch (err) {
    if (err.code !== 'auth') throw err;
    store.set(TOKEN_KEY, token = null);
    await askPassword(t('a_expired'));
    return run();
  }
}
const QUIET = ['adminList', 'uploadPhoto', 'getOrder', 'setOrderStatus', 'editOrder']; // these don't change what customers see
let siteTimer;
/** Tells our server to fetch the change now. Several quick saves become one request. */
function refreshSite() {
  clearTimeout(siteTimer);
  siteTimer = setTimeout(() => fetch('/api/catalog?fresh=1').catch(() => { /* it refreshes by itself within a minute */ }), 1200);
}

let asking = null;
function askPassword(message = '') {
  asking ||= new Promise(done => {
    const d = document.createElement('dialog');
    d.className = 'login';
    d.innerHTML = `<form><img src="${LOGO}" alt="QStore" width="285" height="360"><h1 class="title">${t('a_title')}</h1>
      <div class="field"><label for="pw">${t('a_password')}</label><input id="pw" type="password" autocomplete="current-password" required><p class="note">${t('a_login_hint')}</p><p class="field-error" role="alert">${esc(message)}</p></div>
      <button class="pill pill-primary pill-wide">${t('a_login')}</button></form>`;
    document.body.append(d);
    d.addEventListener('cancel', e => e.preventDefault());
    d.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const button = d.querySelector('button'), error = d.querySelector('.field-error');
      button.disabled = true;
      error.textContent = '';
      try {
        const data = await post({ action: 'login', password: d.querySelector('input').value });
        store.set(TOKEN_KEY, token = data.token);
        d.close();
        d.remove();
        asking = null;
        done();
      } catch (err) { error.textContent = err.message; button.disabled = false; }
    });
    d.showModal();
  });
  return asking;
}

/* ==================== Photos ==================== */

const WHOLE = { x: 0, y: 0, w: 1, h: 1 };

/** Phone photo → its cropped part, at most `max` px, WebP (or JPEG on Safari, which can't write WebP). */
async function shrink({ file, crop }, max = 1600) {
  const url = URL.createObjectURL(file), image = new Image();
  try {
    image.src = url;
    await image.decode();
    const part = crop || WHOLE, w = image.naturalWidth * part.w, h = image.naturalHeight * part.h, scale = Math.min(1, max / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff'; // JPEG has no transparency
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(image, image.naturalWidth * part.x, image.naturalHeight * part.y, w, h, 0, 0, canvas.width, canvas.height);
    const save = type => new Promise(r => canvas.toBlob(r, type, 0.82));
    let blob = await save('image/webp');
    if (blob?.type !== 'image/webp') blob = await save('image/jpeg');
    canvas.width = canvas.height = 0; // frees memory on iPhone
    return blob;
  } finally { URL.revokeObjectURL(url); }
}

/** A small picture to show before upload. Sixty full-size photos would fill an iPhone's memory. */
async function preview(p) {
  const blob = await shrink(p, 500);
  if (p.url) URL.revokeObjectURL(p.url);
  p.url = URL.createObjectURL(blob);
}
async function addFiles(files, photos, paint) {
  const fresh = [...files].map(file => ({ file }));
  photos.push(...fresh);
  paint();
  for (const p of fresh) { try { await preview(p); } catch { p.failed = true; } paint(); }
}

/** Crop screen. The original stays, so a photo can be cropped again. → true when it changed. */
function cropPhoto(p) {
  const r = { ...(p.crop || WHOLE) }, url = URL.createObjectURL(p.file), d = document.createElement('dialog');
  d.className = 'cropper';
  d.setAttribute('aria-label', t('a_crop_title'));
  d.innerHTML = `<div class="crop-stage"><div class="crop-box" dir="ltr"><img src="${url}" alt="" draggable="false"><div class="crop-rect">${['nw', 'ne', 'sw', 'se'].map(c => `<i data-corner="${c}"></i>`).join('')}</div></div></div>
    <div class="crop-tools"><p>${t('a_crop_hint')}</p>${pill(t('a_done'), { attrs: 'data-done', cls: 'pill-wide' })}<div class="row"><button type="button" class="link-btn" data-full>${t('a_crop_full')}</button><button type="button" class="link-btn" data-cancel>${t('a_cancel')}</button></div></div>`;
  const rect = d.querySelector('.crop-rect'), clamp = (v, low, high) => Math.min(high, Math.max(low, v)), LEAST = .1;
  const paint = () => { rect.style.inset = [r.y, 1 - r.x - r.w, 1 - r.y - r.h, r.x].map(v => `${v * 100}%`).join(' '); };
  rect.addEventListener('pointerdown', e => {
    e.preventDefault();
    rect.setPointerCapture(e.pointerId);
    const box = d.querySelector('img').getBoundingClientRect(), from = { ...r }, corner = e.target.dataset.corner || '', end = { x: from.x + from.w, y: from.y + from.h };
    const move = ev => {
      const dx = (ev.clientX - e.clientX) / box.width, dy = (ev.clientY - e.clientY) / box.height;
      if (!corner) { r.x = clamp(from.x + dx, 0, 1 - r.w); r.y = clamp(from.y + dy, 0, 1 - r.h); return paint(); }
      if (corner.includes('w')) { r.x = clamp(from.x + dx, 0, end.x - LEAST); r.w = end.x - r.x; } else r.w = clamp(from.w + dx, LEAST, 1 - from.x);
      if (corner.includes('n')) { r.y = clamp(from.y + dy, 0, end.y - LEAST); r.h = end.y - r.y; } else r.h = clamp(from.h + dy, LEAST, 1 - from.y);
      paint();
    };
    const stop = () => { rect.removeEventListener('pointermove', move); rect.removeEventListener('pointerup', stop); rect.removeEventListener('pointercancel', stop); };
    rect.addEventListener('pointermove', move);
    rect.addEventListener('pointerup', stop);
    rect.addEventListener('pointercancel', stop);
  });
  document.body.append(d);
  d.showModal();
  paint();
  return new Promise(done => {
    const close = changed => { d.close(); d.remove(); URL.revokeObjectURL(url); done(changed); };
    d.addEventListener('cancel', e => { e.preventDefault(); close(false); });
    d.addEventListener('click', async e => {
      if (e.target.closest('[data-full]')) { Object.assign(r, WHOLE); paint(); }
      else if (e.target.closest('[data-cancel]')) close(false);
      else if (e.target.closest('[data-done]')) {
        p.crop = r.w > .995 && r.h > .995 ? null : r;
        try { await preview(p); } catch { p.failed = true; }
        close(true);
      }
    });
  });
}

const toBase64 = blob => new Promise((done, fail) => {
  const r = new FileReader();
  r.onload = () => done(r.result.slice(r.result.indexOf(',') + 1));
  r.onerror = fail;
  r.readAsDataURL(blob);
});

async function uploadPhoto(p) {
  let blob;
  try { blob = await shrink(p); } catch { throw new Error(t('a_upload_failed')); }
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const { id } = await api('uploadPhoto', { filename: `qstore-${newId()}.${ext}`, mimeType: blob.type, base64: await toBase64(blob) });
  return id;
}

const thumb = (photo, slug) => (photo ? imgAttrs(photo, [400], '46vw')
  : `src="data:image/svg+xml,${encodeURIComponent(drawing(slug).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))}"`);

/* ==================== Small form pieces ==================== */

let ids = 0;
const uid = name => `f${++ids}-${name}`; // several forms live on this page at once
const field = (name, label, control, id = name, hint = '') => `<div class="field"><label for="${id}">${label}</label>${control}<p class="field-error" data-error="${name}" hidden></p>${hint ? `<p class="note">${hint}</p>` : ''}</div>`;
const input = (name, label, value, extra = '', id = uid(name), hint = '') => field(name, label, `<input id="${id}" data-f="${name}" value="${esc(value)}" ${extra}>`, id, hint);
const area = (name, label, value, id = uid(name)) => field(name, label, `<textarea id="${id}" data-f="${name}">${esc(value)}</textarea>`, id);
/** A list, one item per line. The Sheet keeps it as "a | b". */
const lines = (name, label, value, example = '', id = uid(name), hint = '') => field(name, `${label} <small>(${t('a_one_per_line')})</small>`,
  `<textarea id="${id}" data-f="${name}" data-lines placeholder="${esc(example)}">${esc(items(value).join('\n'))}</textarea>`, id, hint);
/** Several choices from a short list, kept as "a, b". */
const chooser = (name, label, value, options, hint = '') => `<fieldset class="choose"><legend>${label}</legend><div class="wrap-chips">${options.map(([v, text]) =>
  `<button type="button" class="chip" data-choose="${name}" value="${esc(v)}" aria-pressed="${list(value).includes(v)}">${esc(text)}</button>`).join('')}</div><p class="field-error" data-error="${name}" hidden></p>${hint ? `<p class="note">${hint}</p>` : ''}</fieldset>`;
const tagField = (value, label = t('a_tags')) => `${input('tags', label, value, 'dir="auto"')}<div class="wrap-chips subjects">${SUBJECTS.map(x =>
  `<button type="button" class="chip" data-subject="${x}" aria-pressed="${list(value).includes(x)}">${x}</button>`).join('')}</div>`;
const select = (name, label, value, options, id = uid(name)) => field(name, label,
  `<select id="${id}" data-f="${name}">${options.map(([v, text]) => `<option value="${esc(v)}"${v === (value || '') ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select>`, id);
const toggle = (name, label, on) => `<label class="switch"><input type="checkbox" role="switch" data-f="${name}"${on ? ' checked' : ''}><i></i><span>${label}</span></label>`;
const saveBar = label => `<div class="save-bar"><p class="save-error" role="alert"></p><button type="button" class="pill pill-primary pill-wide" data-save><span>${label}</span></button></div>`;
const categoryOptions = () => db.categories.map(c => [c.slug, pick(c, 'name')]);
const productLink = code => `<a class="text-link" href="/p/${encodeURIComponent(code)}?fresh=1" target="_blank" rel="noopener">${t('a_view_site')}${icon('arrow', 'flip')}</a>`;

/* ==================== Ready answers for Instagram (always Arabic) ==================== */

const arPrice = n => `${Number(n).toLocaleString('en-US')} د.ع`;
/** "5,000 د.ع (6,000 د.ع لأربيل ودهوك)" */
function deliveryText() {
  const { base, others } = byPlace(db.settings.delivery_fees);
  const rest = others.map(([fee, govs]) => `${arPrice(fee)} ل${govs.join(' و')}`).join('، ');
  return base ? arPrice(base) + (rest ? ` (${rest})` : '') : rest;
}
function productReply(p) {
  const prices = p.options.length ? p.options.map(o => o.price) : [p.price_iqd], low = Math.min(...prices), fee = deliveryText();
  return `هلا بيك. السعر ${low < Math.max(...prices) ? 'من ' : ''}${arPrice(low)}، والتوصيل ${fee || 'نأكده وياك حسب المحافظة'}. الصور والتفاصيل والطلب من هنا: ${SITE_URL}/p/${encodeURIComponent(p.code)}?utm_source=reply`;
}
const categoryReply = c => `هلا بيك. كل الأشكال والأسعار هنا: ${SITE_URL}/c/${encodeURIComponent(c.slug)}?utm_source=reply`;
const copyReply = text => copyText(text, t('a_reply_copied'));

/** Keeps `draft` equal to what is typed or tapped, so redrawing never loses text. */
function bind(root, draft, onChange = () => {}) {
  const clean = name => { const error = root.querySelector(`[data-error="${name}"]`); if (error) error.hidden = true; onChange(name); };
  root.addEventListener('input', e => {
    const name = e.target.dataset.f;
    if (!name) return;
    draft[name] = e.target.type === 'checkbox' ? e.target.checked : 'lines' in e.target.dataset ? items(e.target.value).join(' | ') : e.target.value;
    if (name === 'tags') root.querySelectorAll('[data-subject]').forEach(b => b.setAttribute('aria-pressed', list(draft.tags).includes(b.dataset.subject)));
    clean(name);
  });
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-choose], [data-subject]');
    if (!b) return;
    const name = b.dataset.choose || 'tags', value = b.value || b.dataset.subject, now = list(draft[name]), on = !now.includes(value);
    draft[name] = (on ? [...now, value] : now.filter(x => x !== value)).join(name === 'tags' ? '، ' : ', ');
    b.setAttribute('aria-pressed', on);
    if (name === 'tags') root.querySelector('[data-f="tags"]').value = draft.tags;
    clean(name);
  });
}
/** For views whose draft is replaced: bind() keeps working on the newest one. */
const live = get => new Proxy({}, { get: (_, k) => get()[k], set: (_, k, v) => { get()[k] = v; return true; } });

/** A box for one photo. draft[name] = the saved photo, fresh[name] = a new one waiting for upload. */
function photoSlot(name, label, { draft, fresh }) {
  const p = fresh[name], id = draft[name];
  return `<div class="field slot" data-slot="${name}" data-label="${esc(label)}"><span>${label}</span>
    ${p || id ? `<img src="${esc(p ? p.url : img(id, 400))}" ${p ? '' : `data-drive="${esc(id)}" data-w="400"`} alt="">` : ''}
    <div class="slot-tools"><label class="back-pill">${icon('camera')}${t(p || id ? 'a_change_photo' : 'a_add_photo')}<input type="file" accept="image/*" class="sr-only"></label>
      ${p ? `<button type="button" class="back-pill" data-slot-crop>${icon('crop')}${t('a_crop')}</button>` : ''}
      ${p || id ? `<button type="button" class="link-btn" data-slot-remove>${t('a_remove_photo')}</button>` : ''}</div><p class="field-error" data-error="${name}" hidden></p></div>`;
}
function bindSlots(root, state, onChange = () => {}) {
  const paint = slot => { slot.outerHTML = photoSlot(slot.dataset.slot, slot.dataset.label, state()); onChange(); };
  root.addEventListener('change', async e => {
    const slot = e.target.closest('[data-slot]'), p = { file: slot && e.target.files?.[0] };
    if (!p.file) return;
    try { await preview(p); } catch { toast(t('a_upload_failed'), 'close'); return; }
    state().fresh[slot.dataset.slot] = p;
    paint(slot);
  });
  root.addEventListener('click', async e => {
    const slot = e.target.closest('[data-slot]'), { draft, fresh } = state(), name = slot?.dataset.slot;
    if (e.target.closest('[data-slot-crop]')) { if (await cropPhoto(fresh[name])) paint(slot); }
    else if (e.target.closest('[data-slot-remove]')) { if (fresh[name]) delete fresh[name]; else draft[name] = ''; paint(slot); }
  });
}
async function uploadSlots({ draft, fresh }, label) {
  const names = Object.keys(fresh);
  for (const [i, name] of names.entries()) { label(t('a_uploading', { n: i + 1, total: names.length })); draft[name] = await uploadPhoto(fresh[name]); delete fresh[name]; }
  label(t('a_saving'));
}

function showErrors(root, errors) {
  root.querySelectorAll('[data-error]').forEach(p => { p.textContent = errors[p.dataset.error] || ''; p.hidden = !errors[p.dataset.error]; });
  root.querySelector('.save-error').textContent = Object.keys(errors).length ? t('a_check_fields') : '';
  const first = root.querySelector('[data-error]:not([hidden])');
  first?.closest('details')?.setAttribute('open', '');
  first?.scrollIntoView({ block: 'center' });
  return !Object.keys(errors).length;
}

/** Disables the save button while `work` runs and shows any error next to it. */
async function saving(root, work) {
  const button = root.querySelector('[data-save]'), label = button.querySelector('span'), text = label.textContent, error = root.querySelector('.save-error');
  if (button.disabled) return;
  button.disabled = true;
  error.textContent = '';
  label.textContent = t('a_saving');
  try { await work(text2 => { label.textContent = text2; }); } catch (err) {
    if (err.field && root.querySelector(`[data-error="${err.field}"]`)) showErrors(root, { [err.field]: err.message }); // next to the field it is about
    else error.textContent = err.message;
  } finally {
    button.disabled = false;
    label.textContent = text;
  }
}

/* ==================== Options editor (size + price rows) ==================== */

const optionRows = options => `<div class="options-edit">${options.map((o, i) => `<div class="option-row">
  <input aria-label="${t('a_option_label')}" placeholder="30×40" data-o="label" data-i="${i}" value="${esc(o.label)}">
  <input aria-label="${t('a_price')}" placeholder="15000" inputmode="numeric" data-o="price" data-i="${i}" value="${esc(o.price)}">
  <button type="button" class="icon-btn" data-option-remove="${i}" aria-label="${t('a_remove_option')}">${icon('close')}</button></div>`).join('')}
  <button type="button" class="text-link" data-option-add>${icon('plus')}${t('a_add_option')}</button></div><p class="field-error" data-error="options" hidden></p>`;

function bindOptions(root, draft) {
  const redraw = () => { root.querySelector('.options-edit').outerHTML = optionRows(draft.options).split('<p class')[0]; };
  root.addEventListener('input', e => { if (e.target.dataset.o) draft.options[e.target.dataset.i][e.target.dataset.o] = e.target.value; });
  root.addEventListener('click', e => {
    const remove = e.target.closest('[data-option-remove]');
    if (remove) draft.options.splice(Number(remove.dataset.optionRemove), 1);
    else if (e.target.closest('[data-option-add]')) draft.options.push({ label: '', price: '' });
    else return;
    redraw();
  });
}
const cleanOptions = options => options.map(o => ({ label: o.label.trim(), price: Number(digits(o.price)) })).filter(o => o.label || o.price);
const optionsWrong = options => cleanOptions(options).some(o => !o.label || !o.price);

/* ==================== Product form (add + edit) ==================== */

const TEXTS = ['name_en', 'old_price_iqd', 'badge', 'short_ar', 'short_en', 'desc_ar', 'desc_en', 'size', 'pieces', 'difficulty', 'age', 'time', 'contents_ar', 'contents_en'];

const blankDraft = () => ({
  name_ar: '', price_iqd: '', category: store.get(LAST_CATEGORY) || '', in_stock: true, featured: false, tags: '', options: [], photos: [],
  ...Object.fromEntries(TEXTS.map(k => [k, ''])),
});
const draftOf = p => ({ ...blankDraft(), ...p, tags: p.tags.join('، '), options: p.options.map(o => ({ ...o })), photos: p.photos.map((id, i) => ({ id, tag: p.photo_tags?.[i] || '' })) });

/** Photos before and after upload. tags = the product form, where order and photo type matter. */
const photoGrid = (photos, tags) => `<div class="photo-grid">${photos.map((p, i) => `<div class="photo${p.failed ? ' is-failed' : ''}">
    ${p.url || p.id ? `<img src="${esc(p.url || img(p.id, 400))}" ${p.id && !p.url ? `data-drive="${esc(p.id)}" data-w="400"` : ''} alt="${t('photo_n', { n: i + 1 })}">` : '<span class="photo-wait"></span>'}
    ${tags && !i ? `<b class="badge">${t('a_cover')}</b>` : ''}${p.busy ? '<span class="photo-busy"></span>' : ''}
    ${tags ? `<select data-photo-tag="${i}" aria-label="${t('a_photo_tag')}">${[['', t('a_photo_tag')], ...PHOTO_TAGS.map(x => [x, t(`a_tag_${x}`)])].map(([v, text]) => `<option value="${v}"${v === (p.tag || (i ? '' : 'final')) ? ' selected' : ''}>${text}</option>`).join('')}</select>` : ''}
    <div class="photo-tools">${tags ? `<button type="button" data-photo-move="-1" data-i="${i}" aria-label="${t('a_move_earlier')}"${i ? '' : ' disabled'}>${icon('arrow', 'flip back')}</button>
      <button type="button" data-photo-move="1" data-i="${i}" aria-label="${t('a_move_later')}"${i < photos.length - 1 ? '' : ' disabled'}>${icon('arrow', 'flip')}</button>` : ''}
      ${p.file ? `<button type="button" data-photo-crop="${i}" aria-label="${t('a_crop')}">${icon('crop')}</button>` : ''}
      <button type="button" data-photo-remove="${i}" aria-label="${t('a_remove_photo')}">${icon('close')}</button></div></div>`).join('')}</div>`;

/** Buttons under the photos. `photos` is a function: the list can be replaced. */
function bindPhotos(root, photos, paint) {
  root.addEventListener('change', e => { if (e.target.dataset.photoTag) { photos()[e.target.dataset.photoTag].tag = e.target.value; paint(false); } });
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-photo-move], [data-photo-crop], [data-photo-remove]');
    if (!b) return;
    const all = photos(), { photoMove, photoCrop, photoRemove } = b.dataset, i = Number(b.dataset.i);
    if (photoMove) { const to = i + Number(photoMove); all.forEach((p, n) => { p.tag ||= n ? '' : 'final'; }); [all[i], all[to]] = [all[to], all[i]]; }
    else if (photoCrop) { if (!await cropPhoto(all[photoCrop])) return; }
    else all.splice(Number(photoRemove), 1);
    paint();
  });
}

/** onDone(product) runs after a save; onArchived() after archiving. */
function productForm(root, product, { onDone, onArchived }) {
  let draft = product ? draftOf(product) : blankDraft();
  let requestId = newId(), dirty = false, busy = false;

  const drawPhotos = () => { root.querySelector('.photo-grid').outerHTML = photoGrid(draft.photos, true); };

  function draw() {
    const open = root.querySelector('details')?.open;
    root.innerHTML = `${product ? `<button type="button" class="back-pill" data-back>${icon('arrow', 'flip')}${t('a_back')}</button>` : ''}
      <h1 class="title">${product ? t('a_edit') : t('a_new')}</h1>${product ? `<p class="note"><bdi>${esc(product.code)}</bdi> · ${productLink(product.code)}</p>` : `<button type="button" class="text-link" data-bulk>${icon('layers')}${t('a_bulk')}</button>`}
      <label class="drop"><input type="file" accept="image/*" multiple class="sr-only">${icon('camera')}<span>${t('a_add_photos')}</span></label>
      ${photoGrid(draft.photos, true)}<p class="field-error" data-error="photos" hidden></p>
      ${input('name_ar', t('a_name_ar'), draft.name_ar, 'maxlength="120" dir="auto"')}
      ${input('price_iqd', t('a_price'), draft.price_iqd, 'inputmode="numeric"')}
      ${select('category', t('a_category'), draft.category, [['', '—'], ...categoryOptions()])}
      ${toggle('in_stock', t('a_available'), draft.in_stock)}
      <details class="more-fields"${open ? ' open' : ''}><summary>${t('a_more')}</summary>
        ${input('name_en', t('a_name_en'), draft.name_en, 'dir="auto"')}
        ${input('old_price_iqd', t('a_old_price'), draft.old_price_iqd, 'inputmode="numeric"')}
        <h2>${t('a_options')}</h2>${optionRows(draft.options)}
        ${select('badge', t('a_badge'), draft.badge, [['', t('a_badge_none')], ['new', t('badge_new')], ['best', t('badge_best')], ['offer', t('badge_offer')]])}
        ${toggle('featured', t('a_featured'), draft.featured)}
        ${input('short_ar', t('a_short_ar'), draft.short_ar, 'dir="auto"')}${input('short_en', t('a_short_en'), draft.short_en, 'dir="auto"')}
        ${area('desc_ar', t('a_desc_ar'), draft.desc_ar)}${area('desc_en', t('a_desc_en'), draft.desc_en)}
        <h2>${t('kit_card')}</h2>
        ${input('size', t('kit_size'), draft.size, 'placeholder="40×50"')}${input('pieces', t('kit_pieces'), draft.pieces)}
        ${select('difficulty', t('kit_difficulty'), draft.difficulty, [['', '—'], ['easy', t('easy')], ['medium', t('medium')], ['hard', t('hard')]])}
        ${input('age', t('kit_age'), draft.age)}${input('time', t('kit_time'), draft.time)}
        ${lines('contents_ar', t('a_contents_ar'), draft.contents_ar)}${lines('contents_en', t('a_contents_en'), draft.contents_en)}</details>
      ${tagField(draft.tags)}
      ${saveBar(t('a_save'))}
      ${product ? `<button type="button" class="link-btn danger" data-archive>${t('a_archive')}</button>` : ''}`;
  }

  async function save() {
    const errors = {};
    if (!draft.photos.length) errors.photos = t('a_need_photo');
    if (!draft.name_ar.trim()) errors.name_ar = t('a_need_name');
    if (!Number(digits(draft.price_iqd))) errors.price_iqd = t('a_need_price');
    if (!draft.category) errors.category = t('a_need_category');
    if (optionsWrong(draft.options)) { errors.options = t('a_option_bad'); root.querySelector('details').open = true; }
    if (!showErrors(root, errors)) return;

    busy = true;
    root.inert = true; // what you see is what gets saved
    await saving(root, async label => {
      // One photo at a time: gentler on a weak connection, and finished ones are never sent twice.
      const waiting = draft.photos.filter(p => !p.id);
      for (const [i, p] of waiting.entries()) {
        label(t('a_uploading', { n: i + 1, total: waiting.length }));
        p.busy = true; p.failed = false; drawPhotos();
        try { p.id = await uploadPhoto(p); } catch (err) { p.failed = true; throw new Error(`${t('a_upload_failed')}: ${err.message}`); } finally { p.busy = false; drawPhotos(); }
      }
      label(t('a_saving'));
      const { product: saved } = await api('saveProduct', {
        request_id: requestId,
        product: {
          ...(product ? { code: product.code } : {}),
          ...Object.fromEntries(['name_ar', 'category', 'in_stock', 'featured', ...TEXTS].map(k => [k, draft[k]])),
          price_iqd: Number(digits(draft.price_iqd)), old_price_iqd: digits(draft.old_price_iqd), tags: draft.tags,
          options: cleanOptions(draft.options), photos: draft.photos.map(p => p.id), photo_tags: draft.photos.map((p, i) => p.tag || (i ? '' : 'final')),
        },
      });
      store.set(LAST_CATEGORY, saved.category);
      draft.photos.forEach(p => p.url && URL.revokeObjectURL(p.url));
      dirty = false;
      upsert(saved);
      if (!product) { requestId = newId(); Object.assign(draft, blankDraft()); }
      toast(t('a_saved'));
      onDone(saved);
    });
    root.inert = false;
    busy = false;
  }

  bind(root, draft, () => { dirty = true; });
  bindOptions(root, draft);
  bindPhotos(root, () => draft.photos, (redraw = true) => { dirty = true; if (redraw) drawPhotos(); });
  root.addEventListener('change', e => {
    if (e.target.type !== 'file') return;
    dirty = true;
    root.querySelector('[data-error="photos"]').hidden = true;
    addFiles(e.target.files, draft.photos, drawPhotos);
    e.target.value = '';
  });
  root.addEventListener('click', async e => {
    if (e.target.closest('[data-save]')) save();
    else if (e.target.closest('[data-archive]') && confirm(t('a_archive_ask'))) {
      saving(root, async () => {
        await api('archiveProduct', { code: product.code });
        db.products = db.products.filter(p => p.code !== product.code);
        dirty = false;
        toast(t('a_archived'));
        onArchived();
      });
    }
  });
  draw();
  return { draw: () => { if (!busy) draw(); }, isDirty: () => dirty };
}

function upsert(p) {
  const i = db.products.findIndex(x => x.code === p.code);
  if (i < 0) db.products.unshift(p); else db.products[i] = p;
}

/* ==================== Views ==================== */

const views = {}; // name → {el, draw}. Views are hidden, not destroyed, so typed text survives changing tabs.
const TABS = [['products', 'a_products', 'grid'], ['add', 'a_add', 'plus'], ['orders', 'a_orders', 'orders'], ['numbers', 'a_numbers', 'chart'], ['more', 'a_more_tab', 'dots']];
const UNDER = { edit: 'products', bulk: 'add', alerts: 'more', categories: 'more', reviews: 'more', settings: 'more' }; // which tab stays lit
let current = 'products', editor = null;

function show(name) {
  current = name;
  for (const [key, v] of Object.entries(views)) v.el.hidden = key !== name;
  const tab = UNDER[name] || name;
  document.querySelectorAll('.tabbar button').forEach(b => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  scrollTo(0, 0);
}

function addView(name, build) {
  const el = document.createElement('section');
  el.className = 'wrap view';
  el.hidden = true;
  main.append(el);
  views[name] = { el, ...build(el) };
}
const backTo = tab => `<button type="button" class="back-pill" data-tab="${tab}">${icon('arrow', 'flip')}${t('a_back')}</button>`;

/* ---------- Products ---------- */

/** What the product still lacks. A box photo or a size can also come from its category or its options. */
function lacks(p) {
  const c = categoryBySlug(p.category), out = [];
  if (!p.photos.length) out.push('photo');
  if (p.name_ar === `${c?.name_ar} ${p.code}`) out.push('name'); // still the automatic name from "add in bulk"
  if (!p.size && !p.options.length) out.push('size');
  if (!c?.photo_box && !p.photo_tags?.includes('box')) out.push('box');
  return out.map(x => t(`a_lack_${x}`)).join('، ');
}

function productsView(el) {
  const filter = { query: '', category: '', limit: 60 }, chosen = new Set();
  let picking = false;

  const tile = p => {
    const missing = lacks(p);
    return `<article class="tile" data-code="${esc(p.code)}"><button type="button" class="tile-open" data-edit${picking ? ` aria-pressed="${chosen.has(p.code)}"` : ''}><span class="tile-photo"><img ${thumb(p.photos[0], p.category)} alt="" width="400" height="500" loading="lazy" decoding="async"></span>
      <b>${esc(pick(p, 'name'))}</b><small><bdi>${esc(p.code)}</bdi> · ${formatPrice(p.price_iqd)}</small>${missing ? `<small class="tile-lacks">${t('a_lacks', { list: missing })}</small>` : ''}</button>
      ${picking ? '' : `<div class="tile-flags"><button type="button" class="flag" data-flag="in_stock" aria-pressed="${p.in_stock}">${t('a_available')}</button>
      <button type="button" class="flag" data-flag="status" aria-pressed="${p.status === 'active'}">${t('a_visible')}</button></div>
      <button type="button" class="link-btn" data-reply>${t('a_copy_reply')}</button>`}</article>`;
  };
  const found = () => searchProducts(newestFirst(db.products), filter.query).filter(p => !filter.category || p.category === filter.category);

  function drawPicking() {
    el.querySelector('.pick-tools').innerHTML = `<p class="count num">${found().length}</p>${picking ? `<button type="button" class="link-btn" data-pick-all>${t('a_pick_all')}</button>` : ''}<button type="button" class="link-btn" data-pick>${t(picking ? 'a_pick_stop' : 'a_pick')}</button>`;
    el.querySelector('.pick-bar').innerHTML = picking ? `<div class="save-bar">${pill(t('a_pick_change', { n: chosen.size }), { cls: 'pill-wide', attrs: `data-change${chosen.size ? '' : ' disabled'}` })}</div>` : '';
  }
  function drawList() {
    const all = found();
    el.querySelector('.tiles').innerHTML = all.length
      ? `<div class="grid">${all.slice(0, filter.limit).map(tile).join('')}</div>${all.length > filter.limit ? `<p class="more">${pill(t('show_more'), { kind: 'secondary', attrs: 'data-more' })}</p>` : ''}`
      : emptyState(t('a_none'));
    drawPicking();
  }
  function draw() {
    el.innerHTML = `<div class="saved-note" hidden></div><label class="field"><span class="sr-only">${t('search')}</span><input type="search" autocomplete="off" placeholder="${t('search_ph')}" value="${esc(filter.query)}"></label>
      <div class="chips">${[['', t('all')], ...categoryOptions()].map(([slug, name]) => `<button type="button" class="chip" data-category="${esc(slug)}" aria-pressed="${slug === filter.category}">${esc(name)}</button>`).join('')}</div>
      <div class="pick-tools"></div><div class="tiles"></div><div class="pick-bar"></div>`;
    drawList();
  }

  /** Changes the button at once; puts it back if the Sheet says no. */
  async function flip(button) {
    const code = button.closest('.tile').dataset.code, p = db.products.find(x => x.code === code), key = button.dataset.flag;
    const before = p[key], after = key === 'in_stock' ? !before : before === 'active' ? 'hidden' : 'active';
    const paint = () => el.querySelector(`[data-code="${code}"] [data-flag="${key}"]`)?.setAttribute('aria-pressed', key === 'in_stock' ? p[key] : p[key] === 'active');
    p[key] = after;
    button.disabled = true;
    paint();
    try { await api('setFlags', { code, [key]: after }); } catch (err) { p[key] = before; paint(); toast(err.message, 'close'); }
    button.disabled = false;
  }

  /** One small form that adds tags, a size or "best seller" to every chosen product. */
  function changeChosen() {
    const draft = { tags: '', size: '', featured: false };
    const d = openDrawer({ title: t('a_pick_change', { n: chosen.size }), foot: saveBar(t('a_save')),
      body: `<p class="note">${t('a_pick_hint')}</p>${tagField('', t('a_add_tags'))}${input('size', t('kit_size'), '', 'placeholder="40×50"')}${toggle('featured', t('a_featured'), false)}` });
    bind(d, draft);
    d.querySelector('[data-save]').addEventListener('click', () => saving(d, async () => {
      const tags = list(draft.tags), change = { ...(tags.length ? { add_tags: tags } : {}), ...(draft.size.trim() ? { size: draft.size } : {}), ...(draft.featured ? { featured: true } : {}) };
      if (!Object.keys(change).length) throw new Error(t('a_pick_none'));
      const { products } = await api('setFlags', { codes: [...chosen], ...change });
      products.forEach(upsert);
      chosen.clear();
      picking = false;
      closeDrawer(d);
      drawList();
      toast(t('a_saved'));
    }));
  }

  el.addEventListener('input', e => { if (e.target.type === 'search') { filter.query = e.target.value; filter.limit = 60; drawList(); } });
  el.addEventListener('click', e => {
    const chip = e.target.closest('[data-category]'), flag = e.target.closest('[data-flag]'), open = e.target.closest('[data-edit]'), code = open?.closest('.tile').dataset.code;
    if (chip) {
      filter.category = chip.dataset.category;
      filter.limit = 60;
      el.querySelectorAll('.chips .chip').forEach(c => c.setAttribute('aria-pressed', c === chip));
      drawList();
    } else if (flag) flip(flag);
    else if (e.target.closest('[data-reply]')) copyReply(productReply(db.products.find(p => p.code === e.target.closest('.tile').dataset.code)));
    else if (open && picking) { if (!chosen.delete(code)) chosen.add(code); open.setAttribute('aria-pressed', chosen.has(code)); drawPicking(); }
    else if (open) openEditor(code);
    else if (e.target.closest('[data-pick-all]')) { found().forEach(p => chosen.add(p.code)); drawList(); }
    else if (e.target.closest('[data-pick]')) { picking = !picking; chosen.clear(); drawList(); }
    else if (e.target.closest('[data-change]')) changeChosen();
    else if (e.target.closest('[data-more]')) { filter.limit += 60; drawList(); }
  });
  draw();
  return { draw, drawList };
}

const savedNote = (el, p) => { const note = el.querySelector('.saved-note'); note.hidden = false; note.innerHTML = `<b>${t('a_saved')} · <bdi>${esc(p.code)}</bdi></b>${p.status === 'active' ? productLink(p.code) : ''}`; };

function openEditor(code) {
  views.edit?.el.remove();
  const scroll = scrollY;
  const back = () => { editor = null; views.products.drawList(); show('products'); scrollTo(0, scroll); };
  addView('edit', el => {
    editor = productForm(el, db.products.find(p => p.code === code), { onDone: p => { back(); savedNote(views.products.el, p); scrollTo(0, 0); }, onArchived: back });
    el.addEventListener('click', e => { if (e.target.closest('[data-back]') && (!editor.isDirty() || confirm(t('a_discard')))) back(); });
    return editor;
  });
  show('edit');
}

/* ---------- Add ---------- */
function addProductView(el) {
  const note = document.createElement('div'), form = document.createElement('div');
  note.innerHTML = '<div class="saved-note" hidden></div>';
  el.append(note, form);
  const f = productForm(form, null, { onDone: p => { f.redraw(); savedNote(note, p); views.products.drawList(); scrollTo(0, 0); } });
  // After a save the form is still marked busy, so draw on the next tick.
  f.redraw = () => setTimeout(f.draw);
  el.addEventListener('click', e => { if (e.target.closest('[data-bulk]')) show('bulk'); });
  return f;
}

/* ---------- Bulk add ---------- */
function bulkView(el) {
  let step, draft, photos, created, requestId;
  const reset = () => { step = 'choose'; draft = { category: store.get(LAST_CATEGORY) || '', price_iqd: '', options: [], tags: '', size: '', publish: false }; photos = []; created = []; requestId = newId(); };
  const drawPhotos = () => {
    if (step !== 'choose') return;
    el.querySelector('.photo-grid').outerHTML = photoGrid(photos);
    el.querySelector('.drop span').textContent = `${t('a_choose_photos')}${photos.length ? ` · ${photos.length}` : ''}`;
    el.querySelector('[data-save] span').textContent = photos.some(p => p.failed) ? t('retry') : t('a_start_upload', { n: photos.length });
  };

  function draw() {
    const head = `<button type="button" class="back-pill" data-back>${icon('arrow', 'flip')}${t('a_back')}</button><h1 class="title">${t('a_bulk')}</h1>`;
    if (step === 'rename') {
      const drafts = created.some(p => p.status !== 'active');
      el.innerHTML = `${head}<p class="note">${t('a_rename_hint')}</p><div class="rename">${created.map(p => `<div class="rename-row" data-code="${esc(p.code)}"><img ${thumb(p.photos[0], p.category)} alt="" width="64" height="80" loading="lazy">
        <div class="field"><label for="n-${esc(p.code)}"><bdi>${esc(p.code)}</bdi></label><input id="n-${esc(p.code)}" value="${esc(p.name_ar)}" maxlength="120" dir="auto"><p class="field-error" hidden></p></div></div>`).join('')}</div>
        ${drafts ? saveBar(t('a_publish_all')) : `<div class="saved-note"><b>${t('a_published')}</b></div>`}<button type="button" class="text-link" data-again>${icon('plus')}${t('a_bulk_more')}</button>`;
      return;
    }
    const failed = photos.filter(p => p.failed).length;
    el.innerHTML = `${head}<p class="note">${t('a_bulk_hint')}</p>
      <label class="drop"><input type="file" accept="image/*" multiple class="sr-only">${icon('camera')}<span>${t('a_choose_photos')}${photos.length ? ` · ${photos.length}` : ''}</span></label>
      <p class="field-error" data-error="photos" hidden></p>${photoGrid(photos)}
      ${select('category', t('a_category'), draft.category, [['', '—'], ...categoryOptions()], 'b-category')}
      ${input('price_iqd', t('a_price'), draft.price_iqd, 'inputmode="numeric"', 'b-price')}
      ${input('size', `${t('kit_size')} <small>(${t('optional')})</small>`, draft.size, 'placeholder="40×50"', 'b-size')}
      ${tagField(draft.tags)}
      <h2>${t('a_options')} <small class="note">(${t('optional')})</small></h2>${optionRows(draft.options)}
      ${toggle('publish', t('a_publish_now'), draft.publish)}
      ${failed ? `<div class="notice"><b>${t('a_some_failed', { n: failed })}</b><br><button type="button" class="text-link" data-skip>${t('a_continue_without')}</button></div>` : ''}
      ${saveBar(failed ? t('retry') : t('a_start_upload', { n: photos.length }))}`;
  }

  async function run() {
    const errors = {};
    if (!draft.category) errors.category = t('a_need_category');
    if (!Number(digits(draft.price_iqd))) errors.price_iqd = t('a_need_price');
    if (optionsWrong(draft.options)) errors.options = t('a_option_bad');
    if (!photos.length) errors.photos = t('a_need_photo');
    else if (photos.length > 60) errors.photos = t('a_max_photos');
    if (!showErrors(el, errors)) return;
    el.inert = true;
    await saving(el, async label => {
      const waiting = photos.filter(p => !p.id);
      for (const [i, p] of waiting.entries()) {
        label(t('a_uploading', { n: i + 1, total: waiting.length }));
        try { p.id = await uploadPhoto(p); p.failed = false; p.file = null; } catch { p.failed = true; }
      }
      if (photos.some(p => p.failed)) return;
      label(t('a_saving'));
      const { products } = await api('bulkCreate', { request_id: requestId, category: draft.category, price_iqd: Number(digits(draft.price_iqd)),
        options: cleanOptions(draft.options), tags: list(draft.tags), size: draft.size, publish: draft.publish, photoIds: photos.map(p => p.id) });
      store.set(LAST_CATEGORY, draft.category);
      photos.forEach(p => p.url && URL.revokeObjectURL(p.url));
      products.forEach(upsert);
      created = products;
      step = 'rename';
      toast(t('a_saved'));
      views.products.drawList();
    });
    el.inert = false;
    const error = el.querySelector('.save-error')?.textContent;
    draw();
    if (error && step === 'choose') el.querySelector('.save-error').textContent = error;
    if (step === 'rename') scrollTo(0, 0);
    else el.querySelector('.notice')?.scrollIntoView({ block: 'center' });
  }

  const renaming = new Map(); // code → running save
  function rename(row) {
    const code = row.dataset.code, p = created.find(x => x.code === code), box = row.querySelector('input'), error = row.querySelector('.field-error'), name = box.value.trim();
    if (name === p.name_ar) return;
    if (!name) { error.textContent = t('a_need_name'); error.hidden = false; return; }
    const work = (renaming.get(code) || Promise.resolve()).then(() => api('saveProduct', { product: { code, name_ar: name } }))
      .then(({ product }) => { p.name_ar = product.name_ar; upsert({ ...p }); error.hidden = true; box.classList.add('is-saved'); })
      .catch(err => { error.textContent = err.message; error.hidden = false; });
    renaming.set(code, work);
  }

  async function publish() {
    el.inert = true; // names typed while publishing would be lost
    await saving(el, async () => {
      el.querySelectorAll('.rename-row').forEach(rename);
      await Promise.all(renaming.values());
      const bad = el.querySelector('.rename .field-error:not([hidden])');
      if (bad) { bad.scrollIntoView({ block: 'center' }); throw new Error(bad.textContent); }
      await api('setFlags', { codes: created.map(p => p.code), status: 'active' });
      created.forEach(p => { p.status = 'active'; upsert(p); });
      toast(t('a_published'));
      views.products.drawList();
    });
    el.inert = false;
    if (created.every(p => p.status === 'active')) draw();
  }

  reset();
  bind(el, live(() => draft));
  bindOptions(el, live(() => draft));
  bindPhotos(el, () => photos, drawPhotos);
  el.addEventListener('change', e => {
    if (e.target.type === 'file') {
      addFiles(e.target.files, photos, drawPhotos);
      e.target.value = '';
      showErrors(el, photos.length > 60 ? { photos: t('a_max_photos') } : {});
    } else if (e.target.closest('.rename-row')) rename(e.target.closest('.rename-row'));
  });
  el.addEventListener('click', e => {
    if (e.target.closest('[data-back]')) show('add');
    else if (e.target.closest('[data-again]')) { reset(); draw(); }
    else if (e.target.closest('[data-skip]')) { photos = photos.filter(p => !p.failed); draw(); if (photos.length) run(); }
    else if (e.target.closest('[data-save]')) (step === 'rename' ? publish : run)();
  });
  draw();
  return { draw };
}

/* ---------- Orders ---------- */

let loadedAt = 0;
/** counts = every order by step. The list holds only the newest 300, so the older ones stay a number per step. */
function keepOrders({ orders, numbers, counts }) {
  const older = Object.fromEntries(Object.entries(counts || {}).map(([x, n]) => [x, n - orders.filter(o => o.status === x).length]));
  Object.assign(db, { orders, numbers, older });
  loadedAt = Date.now();
}
/** Brings new orders and numbers. Nothing typed in other tabs is touched. */
async function reloadOrders() {
  keepOrders(await api('adminList', { only: 'orders' }));
  views.orders.draw();
  views.numbers.draw();
}
async function reloadNow(button) {
  button.disabled = true;
  try { await reloadOrders(); } catch (err) { toast(err.message, 'close'); button.disabled = false; }
}

const stepName = x => (STATUS.includes(x) ? t(`a_st_${x}`) : esc(x));
const stepsOf = all => all.filter(x => x !== 'packed' || db.script >= 2); // the script of the launch doesn't know this step
// Two customers can share a number, so an order is named by its secret. The orders of an older script have none.
const orderId = o => (o.token ? { order_token: o.token } : { order_no: o.order_no, phone: o.phone });
const sameOrder = (a, b) => (a.token ? a.token === b.token : a.order_no === b.order_no && a.phone === b.phone);

/** When the order came to the step where it is. Before the steps were written down, only the last change is known. */
function since(o) {
  const last = o.history?.at(-1);
  return last?.step === o.status ? last.at : o.status === 'new' ? o.created_at : o.updated_at || o.created_at;
}
const isStuck = o => rank(o.status) < rank('delivered') && Date.now() - new Date(since(o).length > 16 ? since(o) : `${since(o).replace(' ', 'T')}:00+03:00`) > 3 * 864e5;
/** The order went on, and nobody told the customer or answered "not now". Orders from before the steps were written down stay quiet. */
const isUntold = o => o.status !== 'new' && o.history?.length > 0 && o.told !== o.status && rank(o.status) >= rank(o.told || 'new');
const orderMarks = o => [isStuck(o) && t('a_stuck', { date: dateWords(since(o).slice(0, 10)) }), isUntold(o) && t('a_not_told')].filter(Boolean);

/* The messages to a customer. The name and number on a gift order belong to the person who gets it, so they are never greeted by name. */

/** The first word, or the first two after عبد، أبو، أم، ابن، بنت. The same as firstName_() in Code.gs. */
function firstName(name) {
  const words = String(name || '').trim().split(/\s+/);
  return words.slice(0, /^(عبد|[أا]بو|[أا]م|[إا]بن|بنت)$/.test(words[0]) ? 2 : 1).join(' ');
}
const orderPage = o => (o.token ? orderUrl(o.token, o.lines?.[0]?.c || o.codes.split(/x\d+/)[0]) : '');

/** The ready text for the step where the order is, in the customer's language. The first one rescues an order whose WhatsApp message was never sent; it is always Arabic. */
function orderText(o) {
  if (o.status === 'new') return `هلا${o.gift ? '' : ` ${o.name}`}، وياك متجر QStore. وصلنا طلبك رقم ${o.order_no}. نأكده؟`;
  const { settings: s } = db, link = orderPage(o), known = o.delivery !== '', check = s.parcel_check === 'all' || s.parcel_check === (o.gov === 'نينوى' ? 'nineveh' : 'outside');
  const days = daysText(deliveryDays(s, o.gov), o.lang), words = { name: firstName(o.name), no: o.order_no, total: formatPrice(o.total, o.lang), days, link };
  const say = key => t(`a_m_${key}`, words, o.lang), follow = link && s.track_on === true && 'follow';
  const parts = {
    confirmed: ['confirmed', known ? 'sum' : 'sum_without', follow],
    packed: ['packed', follow],
    shipped: [days ? 'shipped_days' : 'shipped', known && (check ? 'check' : 'pay'), follow],
  }[o.status] || [o.status];
  return [o.gift ? 'hi_gift' : 'hi', ...parts].filter(Boolean).map(say).join(' ');
}
const orderChat = o => `https://wa.me/964${o.phone.replace(/\D/g, '').replace(/^0/, '')}?text=${encodeURIComponent(orderText(o))}`;

let nameAsked = false; // "no name" counts until this page is opened again

/** One order with everything that was saved. A change shows at once and is saved behind it. onChange() draws the list again. */
function openOrder(o, onChange) {
  const d = openDrawer({ title: o.order_no, cls: 'order-drawer' }), body = d.querySelector('.drawer-body'), foot = d.querySelector('.drawer-foot');
  let saved = { ...o }, queue = Promise.resolve(), waiting = 0, sentAny = false, naming = '';

  const row = (label, value) => (value ? `<div><dt>${label}</dt><dd>${value}</dd></div>` : '');
  function details() {
    const account = socialUrl(o.social || ''), shown = `<bdi>${esc(String(o.social || '').replace(/^https:\/\/(www\.)?/, ''))}</bdi>`;
    return `<dl class="order-facts">${row(t('f_name'), esc(o.name))}
      ${row(t('f_phone'), `<a href="tel:${esc(o.phone)}"><bdi dir="ltr">${esc(o.phone)}</bdi></a>`)}${row(t('f_gov'), esc(govName(o.gov)))}${row(t('a_s_address'), esc(o.area))}
      ${row(t('a_account'), o.social && (account ? `<a href="${esc(account)}" target="_blank" rel="noopener">${shown}</a>` : shown))}
      ${row(t('a_order_notes'), esc(o.notes))}${o.gift ? row(t('a_order_gift'), esc(o.gift_note) || t('a_yes')) : ''}</dl>`;
  }
  /** Every line of the history, going back too, with the time and the name. */
  function timeline() {
    const all = [{ step: 'new', at: o.created_at }, ...(o.history || [])];
    if (all.at(-1).step !== o.status) all.push({ step: o.status, at: '' }); // from before the steps were written down, or changed by hand in the Sheet
    return track(all.map((x, i) => ({ title: stepName(x.step), at: x.at, who: x.who, state: i < all.length - 1 ? 'done' : 'now' })));
  }
  const contact = kind => (o.gift ? pill(t('a_copy_message'), { kind, attrs: 'data-tell' }) : pill(t(kind === 'primary' ? 'a_tell_yes' : 'a_wa_customer'), { kind, href: orderChat(o), attrs: 'target="_blank" rel="noopener" data-tell' }));

  /** One question at a time: who works here, tell the customer, or the next step. */
  function footer() {
    if (naming) return `<p><b>${t('a_al_who')}</b></p><div class="wrap-chips">${items(db.private_settings.team_names).map(x => `<button type="button" class="chip" data-who="${esc(x)}">${esc(x)}</button>`).join('')}<button type="button" class="chip" data-who="">${t('a_al_nobody')}</button></div>`;
    const wait = waiting ? ' disabled' : '', back = previous(), undo = back ? `<button type="button" class="link-btn" data-undo${wait}>${t('a_undo')}</button>` : '';
    if (isUntold(o)) return `<p><b>${t('a_tell', { name: o.gift ? t('a_the_customer') : esc(firstName(o.name)) })}</b></p>${o.gift ? `<p class="note">${t('a_gift_hint')}</p>` : ''}${contact('primary')}<div class="foot-row"><button type="button" class="link-btn" data-not-now>${t('a_tell_no')}</button>${undo}</div>`;
    const path = stepsOf(STEPS), next = path[path.indexOf(o.status) + 1], onWay = STEPS.includes(o.status);
    return `${onWay && next ? pill(t('a_next', { step: t(`a_st_${next}`) }), { attrs: `data-step="${next}"${wait}` }) : ''}<div class="foot-row">${onWay ? ['returned', 'cancelled'].map(x => `<button type="button" class="chip" data-step="${x}"${wait}>${t(`a_st_${x}`)}</button>`).join('') : ''}${undo}</div>`;
  }
  /** The step before this one, or '' at the start. */
  function previous() {
    if (o.history?.length) return orderPath(o, o.history).at(-2)?.step || '';
    return o.status === 'new' ? '' : stepsOf(STEPS)[stepsOf(STEPS).indexOf(o.status) - 1] || 'new';
  }

  function draw() {
    const page = orderPage(o), marks = orderMarks(o).filter(x => x !== t('a_not_told')), inFoot = foot.contains(document.activeElement);
    body.innerHTML = `<p class="order-head"><span class="step-tag is-${esc(o.status)}">${stepName(o.status)}</span><small class="num">${when(o.created_at)}</small></p>
      ${marks.map(x => `<p class="notice">${x}</p>`).join('')}${o.team_note ? `<p class="notice"><b>${t('a_team_note')}</b><br>${esc(o.team_note)}</p>` : ''}
      ${details()}<div class="order-tools">${isUntold(o) ? '' : contact('secondary')}${page ? pill(t('a_order_page'), { kind: 'secondary', href: page, attrs: 'target="_blank" rel="noopener"' }) : ''}${db.script >= 2 ? pill(t('a_order_edit'), { kind: 'secondary', attrs: 'data-edit-order' }) : ''}</div>
      <h3>${t('step_products')}</h3>${savedLines(o, db.products, db.categories)}${savedSums(o)}<h3>${t('a_steps')}</h3>${timeline()}
      <p class="note">${t('a_source')}: ${[sourceName(o.source || 'direct'), o.campaign && `<bdi>${esc(o.campaign)}</bdi>`].filter(Boolean).join(' · ')}<br>${t('a_order_lang')}: ${t(o.lang === 'en' ? 'a_lang_en' : 'a_lang_ar')}</p>`;
    foot.innerHTML = footer();
    if (inFoot) foot.querySelector('a, button:not(:disabled)')?.focus();
  }
  const refresh = () => { draw(); onChange(o); };

  /** Changes to one order go out one after the other, so the last tap wins. When one fails, the ones behind it are not sent, and the order shows what is really saved. */
  async function send(action, more, now = {}) {
    sentAny = true;
    waiting++;
    try {
      queue = queue.then(() => api(action, { ...orderId(saved), ...more }));
      const { order } = await queue;
      Object.assign(saved, now, order);
      loadedAt = 0; // the numbers are old now
    } finally {
      if (!--waiting) { queue = Promise.resolve(); Object.assign(o, saved); refresh(); }
    }
  }
  function change(now, action, more) {
    Object.assign(o, now);
    const done = send(action, more, now).catch(err => toast(err.message, 'close'));
    refresh();
    return done;
  }
  const setTold = step => change({ told: step }, 'editOrder', { changes: { told: step } });
  function setStep(step) {
    if (!nameAsked && !who() && items(db.private_settings?.team_names).length) { naming = step; draw(); return; }
    const goesBack = rank(step) < rank(o.status), at = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 16).replace('T', ' '); // Baghdad
    change({ status: step, ...(o.history && { history: [...o.history, { at, step, who: who() }] }) }, 'setOrderStatus', { status: step, who: who() });
    if (goesBack && o.told && rank(o.told) > rank(step)) setTold(step); // so that the question comes again when the order gets there once more
  }

  /** What the team may correct. Products, governorate and money stay as the customer sent them. */
  function edit() {
    const draft = Object.fromEntries(['name', 'phone', 'area', 'notes', 'social', 'team_note'].map(k => [k, String(o[k] ?? '')])), before = { ...draft };
    const e = openDrawer({ title: t('a_order_edit'), foot: saveBar(t('a_save')), body: input('name', t('f_name'), draft.name, 'maxlength="80" dir="auto"') + input('phone', t('f_phone'), draft.phone, 'type="tel" maxlength="24" dir="ltr"')
      + input('area', t('f_area'), draft.area, 'maxlength="200" dir="auto"') + area('notes', t('a_order_notes'), draft.notes) + input('social', t('a_account'), draft.social, 'maxlength="300" dir="auto" autocapitalize="none" autocorrect="off" spellcheck="false"') + area('team_note', t('a_team_note'), draft.team_note) });
    bind(e, draft);
    e.querySelector('[data-save]').addEventListener('click', () => saving(e, async () => {
      const changes = Object.fromEntries(Object.entries(draft).filter(([k, v]) => v !== before[k]));
      if (Object.keys(changes).length) { await send('editOrder', { changes }); toast(t('a_saved')); }
      closeDrawer(e);
    }));
  }

  d.addEventListener('click', e => {
    const step = e.target.closest('[data-step]')?.dataset.step, name = e.target.closest('[data-who]')?.dataset.who;
    if (step) setStep(step);
    else if (name !== undefined) { nameAsked = true; if (name) store.set(WHO_KEY, name); const chosen = naming; naming = ''; setStep(chosen); }
    else if (e.target.closest('[data-undo]')) setStep(previous());
    else if (e.target.closest('[data-not-now]')) setTold(o.status);
    else if (e.target.closest('[data-tell]')) {
      if (o.gift) copyText(orderText(o), t('a_message_copied'));
      if (isUntold(o)) setTimeout(() => setTold(o.status)); // after WhatsApp opened: the link must still be there for this tap
    } else if (e.target.closest('[data-edit-order]')) edit();
  });
  draw();
  // The list has everything but the products, and someone else may have changed the order since.
  if (db.script >= 2) api('getOrder', orderId(o)).then(({ order }) => { if (!sentAny) { Object.assign(o, order); saved = { ...o }; refresh(); } }).catch(err => toast(err.message, 'close'));
  return d;
}

function ordersView(el) {
  const filter = { status: '', limit: 30 };
  const card = o => `<article class="order" data-no="${esc(o.order_no)}"><button type="button" class="order-open" data-order="${db.orders.indexOf(o)}">
    <span class="order-head"><b><bdi dir="ltr">${esc(o.order_no)}</bdi></b><small class="num">${when(o.created_at)}</small></span>
    <span class="order-head"><span><b>${esc(o.name)}</b> · ${esc(govName(o.gov))}</span><span class="step-tag is-${esc(o.status)}">${stepName(o.status)}</span></span>
    <span class="num">${t('kit_pieces')}: ${Number(o.pieces) || 0} · <b>${formatPrice(o.total)}</b>${o.gift ? ` · ${t('a_order_gift')}` : ''}</span>
    ${orderMarks(o).map(x => `<span class="order-mark">${x}</span>`).join('')}</button></article>`;

  function drawFilter() {
    const n = x => db.orders.filter(o => o.status === x).length + (db.older[x] || 0), shown = stepsOf(STATUS), all = db.orders.length + Object.values(db.older).reduce((a, b) => a + b, 0);
    el.querySelector('.chips').innerHTML = [['', t('all'), all], ...shown.map(x => [x, t(`a_st_${x}`), n(x)])].map(([x, name, count]) => `<button type="button" class="chip" data-filter="${x}" aria-pressed="${x === filter.status}">${name} <span class="num">${count}</span></button>`).join('');
  }
  function drawList() {
    const found = db.orders.filter(o => !filter.status || o.status === filter.status);
    el.querySelector('.orders').innerHTML = found.length
      ? found.slice(0, filter.limit).map(card).join('') + (found.length > filter.limit ? `<p class="more">${pill(t('show_more'), { kind: 'secondary', attrs: 'data-more' })}</p>` : '')
      : emptyState(t('a_no_orders'));
    drawFilter();
  }
  function draw() {
    el.innerHTML = `<div class="view-head"><h1 class="title">${t('a_orders')}</h1><button type="button" class="back-pill" data-reload>${t('a_reload')}</button></div><div class="chips"></div><div class="orders"></div>`;
    drawList();
  }
  /** The list may have been loaded again while the order is open. */
  function open(o) {
    const d = openOrder(o, changed => { const i = db.orders.findIndex(x => sameOrder(x, changed)); if (i >= 0) db.orders[i] = changed; drawList(); });
    d.addEventListener('close', () => el.querySelector(`[data-order="${db.orders.findIndex(x => sameOrder(x, o))}"]`)?.focus({ preventScroll: true })); // the button that opened it was drawn again
  }

  /** From a tapped alert: opens that order, or with no number shows every order that waits. */
  function find(no) {
    const at = db.orders.findIndex(o => o.order_no === no);
    Object.assign(filter, { status: no ? '' : 'new', limit: Math.max(30, at + 1) });
    drawList();
    if (!no) return;
    if (at < 0) { el.querySelector('.orders').insertAdjacentHTML('afterbegin', `<p class="notice" role="status">${t('a_order_late')}</p>`); return; }
    el.querySelector(`[data-order="${at}"]`).scrollIntoView({ block: 'center' });
    if (!document.querySelector(`.order-drawer[aria-label="${no}"]`)) open(db.orders[at]);
  }

  el.addEventListener('click', e => {
    const order = e.target.closest('[data-order]'), chip = e.target.closest('[data-filter]');
    if (order) open(db.orders[order.dataset.order]);
    else if (chip) { filter.status = chip.dataset.filter; filter.limit = 30; drawList(); }
    else if (e.target.closest('[data-more]')) { filter.limit += 30; drawList(); }
    else if (e.target.closest('[data-reload]')) reloadNow(e.target.closest('[data-reload]'));
  });
  draw();
  return { draw, find };
}

/** The alert that was tapped: an order number, 'wait' or 'test' (see message() in worker/push.js). It comes in the address, or as a message when this page is already open. */
let tapped = new URLSearchParams(location.search).get('alert') || '';
navigator.serviceWorker?.addEventListener('message', e => { tapped = e.data?.alert || ''; if (views.orders) openTapped(true); });

async function openTapped(reload) {
  const alert = tapped;
  tapped = '';
  if (!/^QS-|^wait$/.test(alert)) return;
  show('orders');
  if (reload) try { await reloadOrders(); } catch (err) { toast(err.message, 'close'); }
  views.orders.find(alert === 'wait' ? '' : alert);
}

/* ---------- Numbers ---------- */

const LINKS = [['bio', 'a_src_bio'], ['story', 'a_src_story'], ['ads', 'a_src_ads'], ['reply', 'a_src_reply']]; // saved with each order as its source
const sourceLink = source => `${SITE_URL}/?utm_source=${source}`;
const SOURCES = ['direct', 'bio', 'story', 'ads', 'reply', 'instagram', 'facebook', 'tiktok', 'google', 'whatsapp'];
const sourceName = x => (SOURCES.includes(x) ? t(`a_src_${x}`) : `<bdi>${esc(x)}</bdi>`);

function numbersView(el) {
  const table = (title, rows, hint = '') => `<section class="settings-group"><h2>${title}</h2>${hint ? `<p class="note">${hint}</p>` : ''}${rows.length
    ? `<table class="numbers"><thead><tr><td></td><th scope="col">${t('a_n_this')}</th><th scope="col">${t('a_n_last')}</th></tr></thead><tbody>${rows.map(([name, now, before]) => `<tr><th scope="row">${name}</th><td>${now}</td><td>${before}</td></tr>`).join('')}</tbody></table>`
    : `<p class="note">${t('a_n_empty')}</p>`}</section>`;
  /** This week's list, with last week's count beside each line. Places seen only last week come last. */
  const beside = (now, before, name) => { const old = new Map(before); return [...now, ...before.filter(([k]) => !now.some(([x]) => x === k)).map(([k]) => [k, 0])].map(([k, n]) => [name(k), n, old.get(k) || 0]); };
  const productName = code => { const p = db.products.find(x => x.code === code); return `${p ? `${esc(pick(p, 'name'))} ` : ''}<small><bdi>${esc(code)}</bdi></small>`; };

  function draw() {
    const { week, last, searches } = db.numbers, one = key => [week[key], last[key]], price = key => one(key).map(n => formatPrice(n));
    el.innerHTML = `<div class="view-head"><h1 class="title">${t('a_numbers')}</h1><button type="button" class="back-pill" data-reload>${t('a_reload')}</button></div>
      ${table(t('a_n_orders'), [[t('a_n_orders'), ...one('orders')], [t('a_n_value'), ...price('value')], [t('a_n_average'), ...price('average')], [t('a_n_delivered'), ...one('delivered')], [t('a_n_returned'), ...one('returned')]], t('a_n_hint'))}
      ${table(t('a_n_products'), beside(week.products.slice(0, 10), last.products, productName).slice(0, week.products.length ? Math.min(10, week.products.length) : 10))}
      ${table(t('a_n_govs'), beside(week.govs, last.govs, g => esc(govName(g))))}
      ${table(t('a_n_sources'), beside(week.sources, last.sources, sourceName))}
      <section class="settings-group"><h2>${t('a_n_searches')}</h2><p class="note">${t('a_n_searches_hint')}</p>${searches.length
    ? `<ol class="searches">${searches.map(([term, n]) => `<li><span>${esc(term)}</span> <b class="num">${n}</b></li>`).join('')}</ol>` : `<p class="note">${t('a_n_empty')}</p>`}</section>
      <section class="settings-group"><h2>${t('a_links')}</h2><p class="note">${t('a_links_hint')}</p>${LINKS.map(([source, label]) => `<div class="copy-row"><p><b>${t(label)}</b><br><bdi dir="ltr">${sourceLink(source)}</bdi></p>${pill(t('a_copy'), { kind: 'secondary', attrs: `data-copy="${source}"` })}</div>`).join('')}</section>`;
  }
  el.addEventListener('click', e => {
    const copy = e.target.closest('[data-copy]');
    if (copy) copyText(sourceLink(copy.dataset.copy));
    else if (e.target.closest('[data-reload]')) reloadNow(e.target.closest('[data-reload]'));
  });
  draw();
  return { draw };
}

/* ---------- More ---------- */
function moreView(el) {
  const draw = () => {
    el.innerHTML = `<h1 class="title">${t('a_more_tab')}</h1>
      <div class="more-list">${[...(views.alerts ? [['alerts', 'bell']] : []), ['categories', 'layers'], ['reviews', 'heart'], ['settings', 'gear']].map(([name, ic]) => `<button type="button" data-tab="${name}">${icon(ic)}<span>${t(`a_${name}`)}</span>${icon('arrow', 'flip')}</button>`).join('')}</div>
      <div class="settings-tools">${pill(t('a_refresh_site'), { kind: 'secondary', attrs: 'data-refresh' })}<button type="button" class="back-pill" data-lang>${t('other_lang')}</button><button type="button" class="back-pill" data-logout>${t('a_logout')}</button></div>`;
  };
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-refresh]');
    if (b) {
      b.disabled = true;
      try { await api('refresh'); toast(t('a_refreshed')); } catch (err) { toast(err.message, 'close'); }
      b.disabled = false;
    } else if (e.target.closest('[data-lang]')) setLang(getLang() === 'ar' ? 'en' : 'ar');
    else if (e.target.closest('[data-logout]')) { store.set(TOKEN_KEY, null); location.reload(); }
  });
  draw();
  return { draw };
}

/* ---------- Alerts on the team's phones ---------- */

/** The name chosen on this phone. It is a label beside each change, not a login. */
const who = () => items(db.private_settings?.team_names).find(name => name === store.get(WHO_KEY)) || '';
const phoneLabel = () => [who(), deviceName()].filter(Boolean).join(' · ');
const askPhones = (action, more) => api(action, more, '/api/push');

function alertsView(el) {
  let phones = null, trouble = ''; // null = not loaded yet, trouble = why not
  const row = p => `<div class="copy-row"><p><b>${esc(p.label || t('a_al_phone'))}</b>${p.id === phoneId() ? ` (${t('a_al_this')})` : ''}<br><bdi dir="ltr">${when(p.at)}</bdi></p><button type="button" class="link-btn" data-remove="${esc(p.id)}">${t('a_al_remove')}</button></div>`;

  function draw() {
    const state = support(), on = phoneId(), names = items(db.private_settings.team_names);
    const own = {
      ready: () => `${toggle('alert', t('a_al_switch'), on)}<p class="note" role="status">${t(on ? 'a_al_on' : 'a_al_off')}</p>${on ? pill(t('a_al_test'), { kind: 'secondary', attrs: 'data-test' }) : ''}`,
      ios: () => `<h2>${t('a_al_switch')}</h2>${stepList(t('a_al_ios').split(/\d\. /).filter(Boolean))}<p class="note">${t('a_al_ios_app')}</p>`,
      old: () => `<p class="notice">${t('a_al_old')}</p>`,
      blocked: () => `<p class="notice">${t('a_al_blocked')}</p>`,
    };
    el.innerHTML = `${backTo('more')}<h1 class="title">${t('a_alerts')}</h1><section class="settings-group phone-alert">${own[state]()}${names.length ? select('who', t('a_al_who'), who(), [['', t('a_al_nobody')], ...names.map(x => [x, x])]) : ''}</section>
      <section><h2>${t('a_al_phones')}</h2>${phones?.length ? phones.map(row).join('') : `<p class="note">${phones ? t('a_al_none') : esc(trouble) || t('a_al_loading')}</p>`}</section>`;
  }
  /** Runs one question to our server, then shows the list as it is now. */
  async function run(work) {
    el.querySelectorAll('input, button:not([data-tab])').forEach(b => { b.disabled = true; });
    trouble = '';
    try { phones = await work() || phones; } catch (err) { toast(trouble = err.message, 'close'); }
    draw();
  }
  const load = () => run(async () => await keepOn(askPhones, phoneLabel(), true) || (await askPhones('list')).phones);

  el.addEventListener('change', e => {
    if (e.target.dataset.f === 'alert') run(() => (e.target.checked ? switchOn(askPhones, phoneLabel()) : switchOff(askPhones)));
    else if (e.target.dataset.f === 'who') { store.set(WHO_KEY, e.target.value || null); load(); }
  });
  el.addEventListener('click', e => {
    const remove = e.target.closest('[data-remove]')?.dataset.remove;
    if (e.target.closest('[data-test]')) run(async () => { const list = (await askPhones('test', { id: phoneId() })).phones; toast(t('a_al_sent')); return list; });
    else if (remove && confirm(t('a_al_remove_ask'))) run(() => switchOff(askPhones, remove));
  });
  draw();
  return { draw, load };
}

/* ---------- Categories ---------- */
const NEW = '+'; // the open form is for something that does not exist yet

function categoriesView(el) {
  let open = '', state = { draft: {}, fresh: {} }, dirty = false, orderTimer, savedOrder = db.categories.map(c => c.slug);
  const mark = () => { dirty = true; };
  const slot = (name, label) => photoSlot(name, t(label), state);
  const both = (make, name, label, example) => ['ar', 'en'].map(x => make(`${name}_${x}`, t(`${label}_${x}`), state.draft[`${name}_${x}`], example)).join('');

  function form() {
    const { draft } = state;
    return `<div class="category-form">${input('name_ar', t('a_name_ar'), draft.name_ar)}${input('name_en', t('a_name_en'), draft.name_en)}
    ${open === NEW ? input('slug', t('a_slug'), draft.slug, 'dir="ltr" autocapitalize="none" placeholder="wood-toys"', undefined, t('a_slug_hint')) : ''}
    ${input('prefix', t('a_prefix'), draft.prefix, 'maxlength="3" dir="ltr" autocapitalize="characters" placeholder="WDT"')}
    ${area('blurb_ar', t('a_blurb_ar'), draft.blurb_ar)}${area('blurb_en', t('a_blurb_en'), draft.blurb_en)}
    <fieldset class="swatches"><legend>${t('a_color')}</legend>${COLORS.map(x => `<label style="background:var(--t-${x})"><input type="radio" name="color" value="${x}" data-f="color" aria-label="${x}"${x === draft.color ? ' checked' : ''}></label>`).join('')}</fieldset>
    ${slot('photo', 'a_photo')}
    <details class="more-fields"><summary>${t('a_page_info')}</summary><p class="note">${t('a_page_info_hint')}</p>
      ${chooser('who', t('a_who'), draft.who, ['me', 'gift', 'kid', 'together'].map(x => [x, t(`who_${x}`)]))}
      ${chooser('mood', t('a_mood'), draft.mood, ['calm', 'sparkle', 'build', 'thread'].map(x => [x, t(`mood_${x}`)]))}
      ${select('difficulty', t('kit_difficulty'), draft.difficulty, [['', '—'], ['easy', t('easy')], ['medium', t('medium')], ['hard', t('hard')]])}
      ${input('time', t('kit_time'), draft.time)}${input('age', t('kit_age'), draft.age)}
      ${both(lines, 'contents', 'a_contents')}${both(lines, 'not_included', 'a_not_included')}${both(lines, 'steps', 'a_steps')}
      ${both(lines, 'faq', 'a_faq', 'سؤال؟ جواب')}${both((n, l, v) => area(n, l, v), 'safety', 'a_safety')}
      ${slot('photo_box', 'a_photo_box')}${slot('photo_size', 'a_photo_size')}${slot('photo_close', 'a_photo_close')}
      ${input('video_url', t('a_video'), draft.video_url, 'dir="ltr" inputmode="url" placeholder="https://www.instagram.com/reel/…"')}
      ${input('addons', t('a_addons'), draft.addons, 'dir="ltr" autocapitalize="characters" placeholder="STD-001, SUP-002"')}</details>
    ${toggle('visible', t('a_visible'), draft.visible)}${open === NEW ? '' : `<button type="button" class="text-link" data-reply>${t('a_copy_reply')}</button>`}${saveBar(t('a_save'))}</div>`;
  }

  function draw() {
    el.innerHTML = `${backTo('more')}<h1 class="title">${t('a_categories')}</h1><div class="category-list">${db.categories.map((c, i) => `<div class="category-item" data-slug="${esc(c.slug)}"><div class="category-row">
      <i style="background:var(--t-${COLORS.includes(c.color) ? c.color : 'lilac'})"></i><button type="button" class="category-name" data-open aria-expanded="${c.slug === open}">${esc(pick(c, 'name'))}${c.visible ? '' : ` <small>(${t('a_hidden')})</small>`}</button>
      <button type="button" class="icon-btn" data-move="-1" aria-label="${t('a_move_up')}"${i ? '' : ' disabled'}>${icon('up')}</button>
      <button type="button" class="icon-btn" data-move="1" aria-label="${t('a_move_down')}"${i < db.categories.length - 1 ? '' : ' disabled'}>${icon('down')}</button></div>${c.slug === open ? form() : ''}</div>`).join('')}
      <div class="category-item" data-slug="${NEW}"><button type="button" class="text-link" data-open aria-expanded="${open === NEW}">${icon('plus')}${t('a_new_category')}</button>${open === NEW ? form() : ''}</div></div>`;
  }

  // Several quick taps are sent as one save.
  function move(slug, by) {
    const all = db.categories, i = all.findIndex(c => c.slug === slug);
    [all[i], all[i + by]] = [all[i + by], all[i]];
    draw();
    el.querySelector(`[data-slug="${slug}"] [data-move="${by}"]:not(:disabled)`)?.focus();
    clearTimeout(orderTimer);
    orderTimer = setTimeout(async () => {
      const slugs = all.map(c => c.slug);
      try { await api('reorderCategories', { slugs }); savedOrder = slugs; toast(t('a_order_saved')); } catch (err) {
        all.sort((a, b) => savedOrder.indexOf(a.slug) - savedOrder.indexOf(b.slug));
        draw();
        toast(err.message, 'close');
      }
    }, 900);
  }

  const save = () => saving(el, async label => {
    if (!state.draft.name_ar?.trim()) { showErrors(el, { name_ar: t('a_need_name') }); return; }
    await uploadSlots(state, label);
    const creating = open === NEW, { category } = await api('saveCategory', { create: creating, category: { ...state.draft } });
    if (creating) { db.categories.push(category); savedOrder.push(category.slug); } else Object.assign(categoryBySlug(category.slug), category);
    open = '';
    dirty = false;
    toast(t('a_saved'));
  }).then(() => { if (!open) { draw(); views.products.draw(); views.add.draw(); } });

  bind(el, live(() => state.draft), mark);
  bindSlots(el, () => state, mark);
  el.addEventListener('click', e => {
    const slug = e.target.closest('[data-slug]')?.dataset.slug, m = e.target.closest('[data-move]');
    if (m) move(slug, Number(m.dataset.move));
    else if (e.target.closest('[data-open]')) {
      if (dirty && !confirm(t('a_discard'))) return;
      dirty = false;
      open = open === slug ? '' : slug;
      const { sort, ...rest } = categoryBySlug(slug) || { color: 'lilac', visible: false }; // order is saved separately
      state = { draft: rest, fresh: {} };
      draw();
    } else if (e.target.closest('[data-reply]')) copyReply(categoryReply(categoryBySlug(slug)));
    else if (e.target.closest('[data-save]')) save();
  });
  draw();
  return { draw, isDirty: () => dirty };
}

/* ---------- Customers' photos ---------- */
function reviewsView(el) {
  let open = '', state = { draft: {}, fresh: {} }, dirty = false;
  const mark = () => { dirty = true; };

  function form() {
    const { draft } = state, code = `codes-${++ids}`;
    return `<div class="category-form">${photoSlot('photo', t('a_photo'), state)}
      ${input('name', t('a_r_name'), draft.name, 'dir="auto" maxlength="60"')}
      ${select('gov', t('a_r_gov'), draft.gov, [['', '—'], ...GOVERNORATES.map(([ar]) => [ar, govName(ar)])])}
      ${area('text_ar', t('a_r_text_ar'), draft.text_ar)}${area('text_en', t('a_r_text_en'), draft.text_en)}
      ${input('code', t('a_r_code'), draft.code, `dir="ltr" autocapitalize="characters" list="${code}" placeholder="PBN-014"`)}
      <datalist id="${code}">${db.products.map(p => `<option value="${esc(p.code)}">${esc(p.name_ar)}</option>`).join('')}</datalist>
      ${select('stars', t('a_r_stars'), String(draft.stars || ''), [['', '—'], ...['5', '4', '3', '2', '1'].map(x => [x, x])])}
      ${toggle('consent', t('a_consent'), draft.consent)}${toggle('visible', t('a_r_visible'), draft.visible)}
      <p class="field-error" data-error="visible" hidden></p>${saveBar(t('a_save'))}</div>`;
  }
  const note = r => t(!r.consent ? 'a_r_no_consent' : r.visible ? 'a_r_shown' : 'a_r_hidden');
  function draw() {
    el.innerHTML = `${backTo('more')}<h1 class="title">${t('a_reviews')}</h1><div class="category-list">
      <div class="category-item" data-id="${NEW}"><button type="button" class="text-link" data-open aria-expanded="${open === NEW}">${icon('plus')}${t('a_new_review')}</button>${open === NEW ? form() : ''}</div>
      ${db.reviews.map(r => `<div class="category-item" data-id="${esc(r.id)}"><button type="button" class="review-row" data-open aria-expanded="${r.id === open}">${r.photo ? `<img ${imgAttrs(r.photo, [200], '64px')} alt="" loading="lazy">` : icon('chat')}
        <span><b>${esc([r.name, govName(r.gov)].filter(Boolean).join(' · ') || r.id)}</b><small>${note(r)}</small></span></button>${r.id === open ? form() : ''}</div>`).join('')}</div>${db.reviews.length ? '' : `<p class="note">${t('a_no_reviews')}</p>`}`;
  }

  const save = () => saving(el, async label => {
    const { draft, fresh } = state, product = db.products.find(p => p.code === String(draft.code || '').trim().toUpperCase());
    const errors = {};
    if (!draft.photo && !fresh.photo && !draft.text_ar?.trim()) errors.photo = t('a_r_need');
    if (draft.code?.trim() && !product) errors.code = t('a_r_bad_code');
    if (draft.visible && !draft.consent) errors.visible = t('a_r_need_consent');
    if (!showErrors(el, errors)) return;
    await uploadSlots(state, label);
    const { review } = await api('saveReview', { review: { ...draft, code: product?.code || '', category: product?.category || '' } });
    const i = db.reviews.findIndex(r => r.id === review.id);
    if (i < 0) db.reviews.unshift(review); else db.reviews[i] = review;
    open = '';
    dirty = false;
    toast(t('a_saved'));
  }).then(() => { if (!open) draw(); });

  bind(el, live(() => state.draft), mark);
  bindSlots(el, () => state, mark);
  el.addEventListener('click', e => {
    if (e.target.closest('[data-save]')) return save();
    if (!e.target.closest('[data-open]') || (dirty && !confirm(t('a_discard')))) return;
    const id = e.target.closest('[data-id]').dataset.id;
    dirty = false;
    open = open === id ? '' : id;
    state = { draft: { consent: false, visible: false, ...db.reviews.find(r => r.id === id) }, fresh: {} };
    draw();
  });
  draw();
  return { draw, isDirty: () => dirty };
}

/* ---------- Settings ---------- */
const GROUPS = [
  ['a_g_contact', ['whatsapp_number', 'return_phone', 'instagram_url', 'facebook_url', 'tiktok_url', 'address*', 'hours*', 'licence_no']],
  ['a_g_delivery', ['delivery_fees', 'delivery_days', 'parcel_check', 'free_delivery_pieces', 'free_delivery_from', 'delivery_note*']],
  ['a_g_offers', ['offer_type', 'offer_value', 'offer_categories', 'offer_ends', 'promo_on', 'promo_title*', 'promo_text*']],
  ['a_g_gifts', ['gift_on', 'gift_wrap_price']],
  ['a_g_hero', ['announce*', 'hero_line1*', 'hero_line2*', 'hero_sub*', 'hero_photo', 'how_video_url']],
  ['a_g_trust', ['trust_1_title*', 'trust_1_text*', 'trust_2_title*', 'trust_2_text*', 'trust_3_title*', 'trust_3_text*', 'trust_4_title*', 'trust_4_text*']],
  ['a_g_story', ['story*']],
  ['a_g_shop', ['show_sold_out', 'price_bands', 'social_on', 'track_on']],
  ['a_g_marketing', ['meta_pixel_id']],
  ['a_g_alerts', ['alert_wait_minutes', 'alert_quiet', 'alert_email', 'team_names', 'order_page_days']], // private: their own tab in the Sheet
]; // * = one field per language
const NEEDS = { social_on: 2, track_on: 3 }; // hidden while the script in Google is older than this
const EXAMPLES = {
  whatsapp_number: '9647XXXXXXXXX', return_phone: '07XXXXXXXXX', instagram_url: 'https://www.instagram.com/…', facebook_url: 'https://www.facebook.com/…', tiktok_url: 'https://www.tiktok.com/@…',
  delivery_fees: 'نينوى=3000; *=5000', delivery_days: 'نينوى=1-2; *=2-4', free_delivery_pieces: '2', free_delivery_from: '50000', offer_value: '20', gift_wrap_price: '2000',
  price_bands: '15000, 25000', how_video_url: 'https://www.instagram.com/reel/…', meta_pixel_id: '123456789012345',
  alert_wait_minutes: '60', alert_quiet: '23-9', alert_email: 'name@gmail.com', team_names: 'سارة\nعلي', order_page_days: '60',
};
const HINTS = {
  delivery_fees: 'a_h_delivery_fees', delivery_days: 'a_h_delivery_days', free_delivery_pieces: 'a_h_empty_off', free_delivery_from: 'a_h_empty_off',
  offer_value: 'a_h_offer_value', offer_ends: 'a_h_offer_ends', gift_wrap_price: 'a_h_gift_wrap', meta_pixel_id: 'a_h_meta_pixel',
  alert_wait_minutes: 'a_h_alert_wait', alert_quiet: 'a_h_alert_quiet', alert_email: 'a_h_alert_email', team_names: 'a_h_team_names', order_page_days: 'a_h_order_page_days',
};
const CHOICES = {
  parcel_check: [['', 'a_pc_none'], ['all', 'a_pc_all'], ['nineveh', 'a_pc_nineveh'], ['outside', 'a_pc_outside']],
  offer_type: [['', 'a_of_none'], ['third_free', 'a_of_third_free'], ['percent', 'a_of_percent'], ['tiers', 'a_of_tiers']],
};

function settingsView(el) {
  const known = () => ({ ...db.settings, ...db.private_settings }), state = { draft: known(), fresh: {} }, { draft } = state;
  const changed = () => { const before = known(); return Object.fromEntries(Object.entries(draft).filter(([k, v]) => v !== before[k])); };
  const label = key => { const m = key.match(/^trust_(\d)_(\w+)$/); return m ? t(`a_s_trust_${m[2]}`, { n: m[1] }) : t(`a_s_${key}`); };
  function one(key, text) {
    const value = draft[key] ?? '', example = EXAMPLES[key];
    if (typeof draft[key] === 'boolean' || key === 'track_on') return toggle(key, text, value);
    if (CHOICES[key]) return select(key, text, value, CHOICES[key].map(([v, name]) => [v, t(name)]));
    if (key === 'offer_categories') return chooser(key, text, value, categoryOptions(), t('a_h_offer_categories'));
    if (key === 'hero_photo') return photoSlot(key, text, state);
    if (/^story_|_text_/.test(key)) return area(key, text, value, `s-${key}`);
    if (key === 'team_names') return lines(key, text, value, example, `s-${key}`, t(HINTS[key]));
    const type = key === 'offer_ends' ? 'type="date"' : key === 'alert_email' ? 'type="email" dir="ltr"' : /^alert_|_(url|number|phone|id)$|^price_bands|^free_|_price$|^order_page/.test(key) ? `dir="ltr" ${/_url$/.test(key) ? 'inputmode="url"' : /number|phone|id$|^free_|_price$|_minutes$|^order_page/.test(key) ? 'inputmode="numeric"' : ''}` : 'dir="auto"';
    return input(key, text, value, `${type}${example ? ` placeholder="${esc(example)}"` : ''}`, `s-${key}`, [HINTS[key] && t(HINTS[key]), example && /delivery|offer|alert|order_page/.test(key) ? t('a_example', { x: `<bdi>${esc(example)}</bdi>` }) : ''].filter(Boolean).join('<br>'));
  }
  const draw = () => {
    const opened = [...el.querySelectorAll('details[open]')].map(d => d.dataset.group);
    el.innerHTML = `${backTo('more')}<h1 class="title">${t('a_settings')}</h1>
      ${GROUPS.filter(([title]) => title !== 'a_g_alerts' || db.private_settings).map(([title, keys]) => `<details class="more-fields" data-group="${title}"${opened.includes(title) ? ' open' : ''}><summary>${t(title)}</summary>${keys.filter(k => !(NEEDS[k] > (db.script || 0))).map(k => (k.endsWith('*')
        ? one(`${k.slice(0, -1)}_ar`, `${label(k.slice(0, -1))} · ${t('a_lang_ar')}`) + one(`${k.slice(0, -1)}_en`, `${label(k.slice(0, -1))} · ${t('a_lang_en')}`) : one(k, label(k)))).join('')}</details>`).join('')}
      ${saveBar(t('a_save'))}`;
  };
  bind(el, draft);
  bindSlots(el, () => state);
  el.addEventListener('click', e => {
    if (!e.target.closest('[data-save]')) return;
    saving(el, async label2 => {
      showErrors(el, {});
      await uploadSlots(state, label2);
      // Only what changed is sent: an old value somewhere else can't block this save or be overwritten by it.
      const { settings, private_settings } = await api('saveSettings', { settings: changed() });
      Object.assign(db, { settings, private_settings });
      Object.assign(draft, known());
      draw();
      views.alerts?.draw();
      toast(t('a_saved'));
      drawAlarm();
    });
  });
  draw();
  return { draw, isDirty: () => Object.keys(changed()).length > 0 };
}

/* ==================== Start ==================== */

/** Red bar on every tab while customers can't order. */
function drawAlarm() {
  document.querySelector('.alarm')?.remove();
  if (!db.settings.whatsapp_number) main.insertAdjacentHTML('afterbegin', `<button type="button" class="alarm" data-tab="settings" role="alert">${t('a_no_whatsapp')}</button>`);
}

function drawTabs() {
  document.querySelector('.tabbar')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<nav class="tabbar" aria-label="${t('menu')}">${TABS.map(([name, label, ic]) => `<button type="button" data-tab="${name}">${icon(ic)}<span>${t(label)}</span></button>`).join('')}</nav>`);
}

async function start() {
  if (!APPS_SCRIPT_URL) { main.innerHTML = `<div class="wrap view">${emptyState(t('a_not_connected'))}</div>`; return; }
  main.innerHTML = `<div class="wrap view"><div class="grid">${skeletonCards(6)}</div></div>`;
  try { db = await api('adminList'); } catch (err) {
    main.innerHTML = `<div class="wrap view">${emptyState(err.message, pill(t('retry'), { attrs: 'data-retry' }))}</div>`;
    main.querySelector('[data-retry]').addEventListener('click', start);
    return;
  }
  // Until the new script is pasted in Google, these don't exist yet, and neither do the alerts.
  db.reviews ||= [];
  db.orders ||= [];
  db.numbers ||= { week: { orders: 0, value: 0, average: 0, delivered: 0, returned: 0, products: [], govs: [], sources: [] }, last: { orders: 0, value: 0, average: 0, delivered: 0, returned: 0, products: [], govs: [], sources: [] }, searches: [] };
  keepOrders(db);
  main.innerHTML = '';
  for (const [name, build] of Object.entries({ products: productsView, add: addProductView, bulk: bulkView, orders: ordersView, numbers: numbersView, ...(db.script >= 2 ? { alerts: alertsView } : {}), more: moreView, categories: categoriesView, reviews: reviewsView, settings: settingsView })) addView(name, build);
  drawTabs();
  drawAlarm();
  show('products');
  if (location.search) history.replaceState(null, '', '/admin'); // so that a reload doesn't open the same alert again
  openTapped();
  if (views.alerts) {
    const check = () => keepOn(askPhones, phoneLabel()).catch(err => console.warn('Alert:', err.message)); // the next visit tries again
    check();
    document.addEventListener('qs:lang', check);
  }
  document.addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]')?.dataset.tab;
    if (!tab) return;
    if (tab === 'products' && current !== 'edit' && editor) show('edit'); // go back to the unfinished edit
    else if (tab === 'products' && current === 'edit') views.edit.el.querySelector('[data-back]').click();
    else show(tab);
    if (tab === 'alerts') views.alerts.load();
    if (['orders', 'numbers'].includes(tab) && Date.now() - loadedAt > 60_000) reloadOrders().catch(() => { /* the button is there to try again */ });
  });
  document.addEventListener('qs:lang', () => { Object.values(views).forEach(v => v.draw()); drawTabs(); drawAlarm(); show(current); });
  addEventListener('beforeunload', e => { if (editor?.isDirty() || Object.values(views).some(v => v.isDirty?.())) e.preventDefault(); });
}

start();
