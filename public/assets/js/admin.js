// Owner admin: products, add/edit, bulk add, categories, settings.
import { APPS_SCRIPT_URL, SITE_URL } from './config.js';
import { t, pick, getLang, setLang, formatPrice } from './i18n.js';
import { img, imgAttrs, drawing, searchProducts, newestFirst, westernDigits, esc } from './data.js';
import { icon, toast, copyText, pill, emptyState, skeletonCards, LOGO } from './ui.js';
import { byPlace } from './pricing.js';

const main = document.getElementById('main');
const COLORS = ['coral', 'mustard', 'teal', 'sky', 'pink', 'sage', 'lilac', 'brick'];
const TOKEN_KEY = 'qs_admin_token', LAST_CATEGORY = 'qs_admin_category';
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private mode */ } },
};
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const digits = v => westernDigits(v).replace(/\D/g, '');

let db = null; // {products, categories, settings}
const categoryBySlug = slug => db.categories.find(c => c.slug === slug);

/* ==================== Talking to Apps Script ==================== */

let token = store.get(TOKEN_KEY);

/** Text body, no custom headers: anything else makes the browser send a CORS preflight, which Apps Script can't answer. */
async function post(body) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 120000);
  let data;
  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: stop.signal,
    });
    data = await res.json();
  } catch { throw new Error(t('a_offline')); } finally { clearTimeout(timer); }
  if (!data.ok) throw Object.assign(new Error(getLang() === 'ar' && data.message_ar ? data.message_ar : ERRORS_EN[data.error] || data.message_ar), { code: data.error });
  return data;
}
const ERRORS_EN = {
  wrong_password: 'Wrong password', not_ready: 'Setup is not finished: run setup and add ADMIN_PASSWORD', busy: 'The Sheet is busy. Try again in a few seconds',
  bad_price: 'The price must be a whole number', bad_name: 'Enter the Arabic name', bad_category: 'Choose a category', bad_photo: 'This photo type is not supported',
  bad_whatsapp: 'The WhatsApp number must look like 9647XXXXXXXXX', bad_prefix: 'The code prefix must be 3 English letters no other category uses',
  server: 'Something went wrong on the server. Try again',
};

/** Runs an action. If the session ended, asks for the password on top of the page and carries on, so nothing typed is lost. */
async function api(action, payload = {}) {
  if (!token) await askPassword();
  const run = async () => {
    const data = await post({ action, token, ...payload });
    if (!QUIET.includes(action)) refreshSite();
    return data;
  };
  try { return await run(); } catch (err) {
    if (err.code !== 'auth') throw err;
    store.set(TOKEN_KEY, token = null);
    await askPassword(t('a_expired'));
    return run();
  }
}
const QUIET = ['adminList', 'uploadPhoto', 'setOrderStatus']; // these don't change what customers see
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
      <button class="pill pill-primary pill-wide"><span>${t('a_login')}</span><span class="pill-chip">${icon('arrow', 'flip')}</span></button></form>`;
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

/** Phone photo → at most 1600px, WebP (or JPEG on Safari, which can't write WebP). */
async function shrink(file) {
  const url = URL.createObjectURL(file), image = new Image();
  try {
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff'; // JPEG has no transparency
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(image, 0, 0, canvas.width, canvas.height);
    const save = type => new Promise(r => canvas.toBlob(r, type, 0.82));
    let blob = await save('image/webp');
    if (blob?.type !== 'image/webp') blob = await save('image/jpeg');
    canvas.width = canvas.height = 0; // frees memory on iPhone
    return blob;
  } finally { URL.revokeObjectURL(url); }
}

const toBase64 = blob => new Promise((done, fail) => {
  const r = new FileReader();
  r.onload = () => done(r.result.slice(r.result.indexOf(',') + 1));
  r.onerror = fail;
  r.readAsDataURL(blob);
});

async function uploadPhoto(file) {
  let blob;
  try { blob = await shrink(file); } catch { throw new Error(t('a_upload_failed')); }
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const { id } = await api('uploadPhoto', { filename: `qstore-${newId()}.${ext}`, mimeType: blob.type, base64: await toBase64(blob) });
  return id;
}

const thumb = (photo, slug) => (photo ? imgAttrs(photo, [400], '46vw')
  : `src="data:image/svg+xml,${encodeURIComponent(drawing(slug).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))}"`);

/* ==================== Small form pieces ==================== */

let ids = 0;
const uid = name => `f${++ids}-${name}`; // several forms live on this page at once
const field = (name, label, control, id = name) => `<div class="field"><label for="${id}">${label}</label>${control}<p class="field-error" data-error="${name}" hidden></p></div>`;
const input = (name, label, value, extra = '', id = uid(name)) => field(name, label, `<input id="${id}" data-f="${name}" value="${esc(value)}" ${extra}>`, id);
const area = (name, label, value, id = uid(name)) => field(name, label, `<textarea id="${id}" data-f="${name}">${esc(value)}</textarea>`, id);
const select = (name, label, value, options, id = uid(name)) => field(name, label,
  `<select id="${id}" data-f="${name}">${options.map(([v, text]) => `<option value="${esc(v)}"${v === (value || '') ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select>`, id);
const toggle = (name, label, on) => `<label class="switch"><input type="checkbox" role="switch" data-f="${name}"${on ? ' checked' : ''}><i></i><span>${label}</span></label>`;
const saveBar = label => `<div class="save-bar"><p class="save-error" role="alert"></p><button type="button" class="pill pill-primary pill-wide" data-save><span>${label}</span><span class="pill-chip">${icon('check')}</span></button></div>`;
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

/** Keeps `draft` equal to what is typed, so redrawing never loses text. */
function bind(root, draft, onChange = () => {}) {
  root.addEventListener('input', e => {
    const name = e.target.dataset.f;
    if (!name) return;
    draft[name] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    const error = root.querySelector(`[data-error="${name}"]`);
    if (error) error.hidden = true;
    onChange(name);
  });
}

function showErrors(root, errors) {
  root.querySelectorAll('[data-error]').forEach(p => { p.textContent = errors[p.dataset.error] || ''; p.hidden = !errors[p.dataset.error]; });
  root.querySelector('.save-error').textContent = Object.keys(errors).length ? t('a_check_fields') : '';
  root.querySelector('[data-error]:not([hidden])')?.scrollIntoView({ block: 'center' });
  return !Object.keys(errors).length;
}

/** Disables the save button while `work` runs and shows any error next to it. */
async function saving(root, work) {
  const button = root.querySelector('[data-save]'), label = button.firstElementChild, text = label.textContent, error = root.querySelector('.save-error');
  if (button.disabled) return;
  button.disabled = true;
  error.textContent = '';
  label.textContent = t('a_saving');
  try { await work(text2 => { label.textContent = text2; }); } catch (err) { error.textContent = err.message; } finally {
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
const draftOf = p => ({ ...blankDraft(), ...p, tags: p.tags.join('، '), options: p.options.map(o => ({ ...o })), photos: p.photos.map(id => ({ id })) });

/** onDone(product) runs after a save; onArchived() after archiving. */
function productForm(root, product, { onDone, onArchived }) {
  let draft = product ? draftOf(product) : blankDraft();
  let requestId = newId(), dirty = false, busy = false;

  const photoGrid = () => `<div class="photo-grid">${draft.photos.map((p, i) => `<div class="photo${p.failed ? ' is-failed' : ''}">
      <img src="${esc(p.url || img(p.id, 400))}" ${p.id && !p.url ? `data-drive="${esc(p.id)}" data-w="400"` : ''} alt="${t('photo_n', { n: i + 1 })}">
      ${i === 0 ? `<b class="badge">${t('a_cover')}</b>` : ''}${p.busy ? '<span class="photo-busy"></span>' : ''}
      <div class="photo-tools"><button type="button" data-photo-move="-1" data-i="${i}" aria-label="${t('a_move_earlier')}"${i ? '' : ' disabled'}>${icon('arrow', 'flip back')}</button>
        <button type="button" data-photo-remove="${i}" aria-label="${t('a_remove_photo')}">${icon('close')}</button>
        <button type="button" data-photo-move="1" data-i="${i}" aria-label="${t('a_move_later')}"${i < draft.photos.length - 1 ? '' : ' disabled'}>${icon('arrow', 'flip')}</button></div></div>`).join('')}</div>`;

  const drawPhotos = () => { root.querySelector('.photo-grid').outerHTML = photoGrid(); };

  function draw() {
    const open = root.querySelector('details')?.open;
    root.innerHTML = `${product ? `<button type="button" class="back-pill" data-back>${icon('arrow', 'flip')}${t('a_back')}</button>` : ''}
      <h1 class="title">${product ? t('a_edit') : t('a_new')}</h1>${product ? `<p class="note"><bdi>${esc(product.code)}</bdi> · ${productLink(product.code)}</p>` : `<button type="button" class="text-link" data-bulk>${icon('layers')}${t('a_bulk')}</button>`}
      <label class="drop"><input type="file" accept="image/*" multiple class="sr-only">${icon('camera')}<span>${t('a_add_photos')}</span></label>
      ${photoGrid()}<p class="field-error" data-error="photos" hidden></p>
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
        ${input('size', t('kit_size'), draft.size)}${input('pieces', t('kit_pieces'), draft.pieces)}
        ${select('difficulty', t('kit_difficulty'), draft.difficulty, [['', '—'], ['easy', t('easy')], ['medium', t('medium')], ['hard', t('hard')]])}
        ${input('age', t('kit_age'), draft.age)}${input('time', t('kit_time'), draft.time)}
        ${area('contents_ar', t('a_contents_ar'), draft.contents_ar)}${area('contents_en', t('a_contents_en'), draft.contents_en)}
        ${input('tags', t('a_tags'), draft.tags, 'dir="auto"')}</details>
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
        try { p.id = await uploadPhoto(p.file); } catch (err) { p.failed = true; throw new Error(`${t('a_upload_failed')}: ${err.message}`); } finally { p.busy = false; drawPhotos(); }
      }
      label(t('a_saving'));
      const { product: saved } = await api('saveProduct', {
        request_id: requestId,
        product: {
          ...(product ? { code: product.code } : {}),
          ...Object.fromEntries(['name_ar', 'category', 'in_stock', 'featured', ...TEXTS].map(k => [k, draft[k]])),
          price_iqd: Number(digits(draft.price_iqd)), old_price_iqd: digits(draft.old_price_iqd), tags: draft.tags,
          options: cleanOptions(draft.options), photos: draft.photos.map(p => p.id),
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
  root.addEventListener('change', e => {
    if (e.target.type !== 'file') return;
    draft.photos.push(...[...e.target.files].map(file => ({ file, url: URL.createObjectURL(file) })));
    e.target.value = '';
    dirty = true;
    root.querySelector('[data-error="photos"]').hidden = true;
    drawPhotos();
  });
  root.addEventListener('click', async e => {
    const move = e.target.closest('[data-photo-move]'), remove = e.target.closest('[data-photo-remove]');
    if (move) {
      const i = Number(move.dataset.i), to = i + Number(move.dataset.photoMove);
      [draft.photos[i], draft.photos[to]] = [draft.photos[to], draft.photos[i]];
      dirty = true;
      drawPhotos();
    } else if (remove) { draft.photos.splice(Number(remove.dataset.photoRemove), 1); dirty = true; drawPhotos(); }
    else if (e.target.closest('[data-save]')) save();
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
const TABS = [['products', 'a_products', 'grid'], ['add', 'a_add', 'plus'], ['categories', 'a_categories', 'layers'], ['settings', 'a_settings', 'gear']];
let current = 'products', editor = null;

function show(name) {
  current = name;
  for (const [key, v] of Object.entries(views)) v.el.hidden = key !== name;
  const tab = { edit: 'products', bulk: 'add' }[name] || name;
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

/* ---------- Products ---------- */
function productsView(el) {
  const filter = { query: '', category: '', limit: 60 };

  const tile = p => `<article class="tile" data-code="${esc(p.code)}"><button type="button" class="tile-open" data-edit><span class="tile-photo"><img ${thumb(p.photos[0], p.category)} alt="" width="400" height="500" loading="lazy" decoding="async"></span>
      <b>${esc(pick(p, 'name'))}</b><small><bdi>${esc(p.code)}</bdi> · ${formatPrice(p.price_iqd)}</small></button>
    <div class="tile-flags"><button type="button" class="flag" data-flag="in_stock" aria-pressed="${p.in_stock}">${t('a_available')}</button>
      <button type="button" class="flag" data-flag="status" aria-pressed="${p.status === 'active'}">${t('a_visible')}</button></div>
      <button type="button" class="link-btn" data-reply>${t('a_copy_reply')}</button></article>`;

  function drawList() {
    const found = searchProducts(newestFirst(db.products), filter.query).filter(p => !filter.category || p.category === filter.category);
    el.querySelector('.count').textContent = found.length;
    el.querySelector('.tiles').innerHTML = found.length
      ? `<div class="grid">${found.slice(0, filter.limit).map(tile).join('')}</div>${found.length > filter.limit ? `<p class="more">${pill(t('show_more'), { kind: 'secondary', attrs: 'data-more' })}</p>` : ''}`
      : emptyState(t('a_none'));
  }
  function draw() {
    el.innerHTML = `<div class="saved-note" hidden></div><label class="field"><span class="sr-only">${t('search')}</span><input type="search" autocomplete="off" placeholder="${t('search_ph')}" value="${esc(filter.query)}"></label>
      <div class="chips">${[['', t('all')], ...categoryOptions()].map(([slug, name]) => `<button type="button" class="chip" data-category="${esc(slug)}" aria-pressed="${slug === filter.category}">${esc(name)}</button>`).join('')}</div>
      <p class="count num"></p><div class="tiles"></div>`;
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

  el.addEventListener('input', e => { if (e.target.type === 'search') { filter.query = e.target.value; filter.limit = 60; drawList(); } });
  el.addEventListener('click', e => {
    const chip = e.target.closest('[data-category]'), flag = e.target.closest('[data-flag]'), open = e.target.closest('[data-edit]');
    if (chip) {
      filter.category = chip.dataset.category;
      filter.limit = 60;
      el.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === chip));
      drawList();
    } else if (flag) flip(flag);
    else if (e.target.closest('[data-reply]')) copyReply(productReply(db.products.find(p => p.code === e.target.closest('.tile').dataset.code)));
    else if (open) openEditor(open.closest('.tile').dataset.code);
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
  const reset = () => { step = 'choose'; draft = { category: store.get(LAST_CATEGORY) || '', price_iqd: '', options: [], publish: false }; photos = []; created = []; requestId = newId(); };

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
      ${select('category', t('a_category'), draft.category, [['', '—'], ...categoryOptions()], 'b-category')}
      ${input('price_iqd', t('a_price'), draft.price_iqd, 'inputmode="numeric"', 'b-price')}
      <h2>${t('a_options')} <small class="note">(${t('optional')})</small></h2>${optionRows(draft.options)}
      ${toggle('publish', t('a_publish_now'), draft.publish)}
      <label class="drop"><input type="file" accept="image/*" multiple class="sr-only">${icon('camera')}<span>${t('a_choose_photos')}${photos.length ? ` · ${photos.length}` : ''}</span></label>
      <p class="field-error" data-error="photos" hidden></p>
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
        try { p.id = await uploadPhoto(p.file); p.failed = false; p.file = null; } catch { p.failed = true; }
      }
      if (photos.some(p => p.failed)) return;
      label(t('a_saving'));
      const { products } = await api('bulkCreate', { request_id: requestId, category: draft.category, price_iqd: Number(digits(draft.price_iqd)),
        options: cleanOptions(draft.options), publish: draft.publish, photoIds: photos.map(p => p.id) });
      store.set(LAST_CATEGORY, draft.category);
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
  // draft is replaced by reset(), so the listeners go through a proxy object.
  const live = new Proxy({}, { get: (_, k) => draft[k], set: (_, k, v) => { draft[k] = v; return true; } });
  bind(el, live);
  bindOptions(el, live);
  el.addEventListener('change', e => {
    if (e.target.type === 'file') { photos.push(...[...e.target.files].map(file => ({ file }))); draw(); if (photos.length > 60) showErrors(el, { photos: t('a_max_photos') }); }
    else if (e.target.closest('.rename-row')) rename(e.target.closest('.rename-row'));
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

/* ---------- Categories ---------- */
function categoriesView(el) {
  let open = '', draft = null, photo = null, orderTimer, savedOrder = db.categories.map(c => c.slug);

  const form = c => `<div class="category-form">${input('name_ar', t('a_name_ar'), draft.name_ar)}${input('name_en', t('a_name_en'), draft.name_en)}
    ${area('blurb_ar', t('a_blurb_ar'), draft.blurb_ar)}${area('blurb_en', t('a_blurb_en'), draft.blurb_en)}
    <fieldset class="swatches"><legend>${t('a_color')}</legend>${COLORS.map(x => `<label style="background:var(--t-${x})"><input type="radio" name="color" value="${x}" data-f="color" aria-label="${x}"${x === draft.color ? ' checked' : ''}></label>`).join('')}</fieldset>
    <label class="drop"><input type="file" accept="image/*" class="sr-only">${icon('camera')}<span>${t('a_photo')}</span></label>
    ${photo || draft.photo ? `<img class="category-photo" src="${esc(photo?.url || img(draft.photo, 400))}" ${photo ? '' : `data-drive="${esc(draft.photo)}" data-w="400"`} alt="">` : ''}
    ${input('prefix', t('a_prefix'), draft.prefix, 'maxlength="3" dir="ltr" autocapitalize="characters"')}
    ${toggle('visible', t('a_visible'), draft.visible)}<button type="button" class="text-link" data-reply>${t('a_copy_reply')}</button>${saveBar(t('a_save'))}</div>`;

  function draw() {
    el.innerHTML = `<h1 class="title">${t('a_categories')}</h1><div class="category-list">${db.categories.map((c, i) => `<div class="category-item" data-slug="${esc(c.slug)}"><div class="category-row">
      <i style="background:var(--t-${COLORS.includes(c.color) ? c.color : 'lilac'})"></i><button type="button" class="category-name" data-open aria-expanded="${c.slug === open}">${esc(pick(c, 'name'))}${c.visible ? '' : ` <small>(${t('a_hidden')})</small>`}</button>
      <button type="button" class="icon-btn" data-move="-1" aria-label="${t('a_move_up')}"${i ? '' : ' disabled'}>${icon('up')}</button>
      <button type="button" class="icon-btn" data-move="1" aria-label="${t('a_move_down')}"${i < db.categories.length - 1 ? '' : ' disabled'}>${icon('down')}</button></div>${c.slug === open ? form(c) : ''}</div>`).join('')}</div>`;
  }

  // Several quick taps are sent as one save.
  function move(slug, by) {
    const list = db.categories, i = list.findIndex(c => c.slug === slug);
    [list[i], list[i + by]] = [list[i + by], list[i]];
    draw();
    el.querySelector(`[data-slug="${slug}"] [data-move="${by}"]:not(:disabled)`)?.focus();
    clearTimeout(orderTimer);
    orderTimer = setTimeout(async () => {
      const slugs = list.map(c => c.slug);
      try { await api('reorderCategories', { slugs }); savedOrder = slugs; toast(t('a_order_saved')); } catch (err) {
        list.sort((a, b) => savedOrder.indexOf(a.slug) - savedOrder.indexOf(b.slug));
        draw();
        toast(err.message, 'close');
      }
    }, 900);
  }

  const save = () => saving(el, async label => {
    if (!draft.name_ar.trim()) { showErrors(el, { name_ar: t('a_need_name') }); return; }
    if (photo) { label(t('a_uploading', { n: 1, total: 1 })); draft.photo = await uploadPhoto(photo.file); photo = null; label(t('a_saving')); }
    const { category } = await api('saveCategory', { category: { ...draft } });
    Object.assign(categoryBySlug(category.slug), category);
    open = '';
    toast(t('a_saved'));
  }).then(() => { if (!open) { draw(); views.products.draw(); views.add.draw(); } });

  const live = new Proxy({}, { set: (_, k, v) => { draft[k] = v; return true; } });
  bind(el, live);
  el.addEventListener('change', e => { if (e.target.type === 'file' && e.target.files[0]) { photo = { file: e.target.files[0], url: URL.createObjectURL(e.target.files[0]) }; draw(); } });
  el.addEventListener('click', e => {
    const slug = e.target.closest('[data-slug]')?.dataset.slug, m = e.target.closest('[data-move]');
    if (m) move(slug, Number(m.dataset.move));
    else if (e.target.closest('[data-open]')) {
      open = open === slug ? '' : slug;
      photo = null;
      const { sort, ...rest } = categoryBySlug(slug); // order is saved separately
      draft = rest;
      draw();
    } else if (e.target.closest('[data-reply]')) copyReply(categoryReply(categoryBySlug(slug)));
    else if (e.target.closest('[data-save]')) save();
  });
  draw();
  return { draw };
}

/* ---------- Settings ---------- */
const GROUPS = [
  ['a_g_contact', ['whatsapp_number', 'instagram_url', 'facebook_url', 'tiktok_url', 'address*', 'hours*']],
  ['a_g_hero', ['hero_line1*', 'hero_line2*', 'hero_sub*']],
  ['a_g_promo', ['promo_on', 'promo_title*', 'promo_text*']],
  ['a_g_shop', ['show_sold_out', 'delivery_note*']],
  ['a_g_trust', ['trust_1_title*', 'trust_1_text*', 'trust_2_title*', 'trust_2_text*', 'trust_3_title*', 'trust_3_text*']],
]; // * = one field per language

function settingsView(el) {
  const draft = { ...db.settings };
  const label = key => { const m = key.match(/^trust_(\d)_(\w+)$/); return m ? t(`a_s_trust_${m[2]}`, { n: m[1] }) : t(`a_s_${key}`); };
  const one = (key, text) => (typeof draft[key] === 'boolean' ? toggle(key, text, draft[key])
    : input(key, text, draft[key] ?? '', /_(url|number)$/.test(key) ? 'dir="ltr"' : 'dir="auto"', `s-${key}`));
  const draw = () => {
    el.innerHTML = `<h1 class="title">${t('a_settings')}</h1>
      ${GROUPS.map(([title, keys]) => `<section class="settings-group"><h2>${t(title)}</h2>${keys.map(k => (k.endsWith('*')
        ? one(`${k.slice(0, -1)}_ar`, `${label(k.slice(0, -1))} · ${t('a_lang_ar')}`) + one(`${k.slice(0, -1)}_en`, `${label(k.slice(0, -1))} · ${t('a_lang_en')}`) : one(k, label(k)))).join('')}</section>`).join('')}
      ${saveBar(t('a_save'))}
      <div class="settings-tools">${pill(t('a_refresh_site'), { kind: 'secondary', attrs: 'data-refresh' })}<button type="button" class="back-pill" data-lang>${t('other_lang')}</button><button type="button" class="back-pill" data-logout>${t('a_logout')}</button></div>`;
  };
  bind(el, draft);
  el.addEventListener('click', async e => {
    if (e.target.closest('[data-save]')) saving(el, async () => { Object.assign(draft, db.settings = (await api('saveSettings', { settings: draft })).settings); toast(t('a_saved')); drawAlarm(); });
    else if (e.target.closest('[data-refresh]')) {
      const b = e.target.closest('[data-refresh]');
      b.disabled = true;
      try { await api('refresh'); toast(t('a_refreshed')); } catch (err) { toast(err.message, 'close'); }
      b.disabled = false;
    } else if (e.target.closest('[data-lang]')) setLang(getLang() === 'ar' ? 'en' : 'ar');
    else if (e.target.closest('[data-logout]')) { store.set(TOKEN_KEY, null); location.reload(); }
  });
  draw();
  return { draw };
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
  main.innerHTML = '';
  addView('products', productsView);
  addView('add', addProductView);
  addView('bulk', bulkView);
  addView('categories', categoriesView);
  addView('settings', settingsView);
  drawTabs();
  drawAlarm();
  show('products');
  document.addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]')?.dataset.tab;
    if (!tab) return;
    if (tab === 'products' && current !== 'edit' && editor) show('edit'); // go back to the unfinished edit
    else if (tab === 'products' && current === 'edit') views.edit.el.querySelector('[data-back]').click();
    else show(tab);
  });
  document.addEventListener('qs:lang', () => { Object.values(views).forEach(v => v.draw()); drawTabs(); drawAlarm(); show(current); });
  addEventListener('beforeunload', e => { if (views.add.isDirty() || editor?.isDirty()) e.preventDefault(); });
}

start();
