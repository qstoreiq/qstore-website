// The small form pieces of the admin: fields, choices, the save button, and errors beside the field they are about.
import { t, getLang } from './i18n.js';
import { items, esc } from './data.js';
import { icon } from './ui.js';
import { list } from './pricing.js';

let ids = 0;
export const uid = name => `f${++ids}-${name}`; // several forms live on this page at once
export const field = (name, label, control, id = name, hint = '') => `<div class="field"><label for="${id}">${label}</label>${control}<p class="field-error" data-error="${name}" hidden></p>${hint ? `<p class="note">${hint}</p>` : ''}</div>`;
export const input = (name, label, value, extra = '', id = uid(name), hint = '') => field(name, label, `<input id="${id}" data-f="${name}" value="${esc(value)}" ${extra}>`, id, hint);
export const area = (name, label, value, id = uid(name), extra = '', hint = '') => field(name, label, `<textarea id="${id}" data-f="${name}" ${extra}>${esc(value)}</textarea>`, id, hint);
/** A list, one item per line. The Sheet keeps it as "a | b". */
export const lines = (name, label, value, example = '', id = uid(name), hint = '') => field(name, `${label} <small>(${t('a_one_per_line')})</small>`,
  `<textarea id="${id}" data-f="${name}" data-lines placeholder="${esc(example)}">${esc(items(value).join('\n'))}</textarea>`, id, hint);
/** Several choices from a short list, kept as "a, b". */
export const chooser = (name, label, value, options, hint = '') => `<fieldset class="choose"><legend>${label}</legend><div class="wrap-chips">${options.map(([v, text]) =>
  `<button type="button" class="chip" data-choose="${name}" value="${esc(v)}" aria-pressed="${list(value).includes(v)}">${esc(text)}</button>`).join('')}</div><p class="field-error" data-error="${name}" hidden></p>${hint ? `<p class="note">${hint}</p>` : ''}</fieldset>`;
export const select = (name, label, value, options, id = uid(name)) => field(name, label,
  `<select id="${id}" data-f="${name}">${options.map(([v, text]) => `<option value="${esc(v)}"${v === (value || '') ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select>`, id);
export const toggle = (name, label, on) => `<label class="switch"><input type="checkbox" role="switch" data-f="${name}"${on ? ' checked' : ''}><i></i><span>${label}</span></label>`;
export const saveBar = label => `<div class="save-bar"><p class="save-error" role="alert"></p><button type="button" class="pill pill-primary pill-wide" data-save><span>${label}</span></button></div>`;
export const backTo = tab => `<button type="button" class="back-pill" data-tab="${tab}">${icon('arrow', 'flip')}${t('a_back')}</button>`;

/** 1 → "طلب واحد", 5 → "5 طلبات" */
export const ordersText = n => (getLang() === 'en' ? `${n} order${n === 1 ? '' : 's'}` : n === 1 ? 'طلب واحد' : n === 2 ? 'طلبين' : `${n} ${n <= 10 ? 'طلبات' : 'طلب'}`);

/** Keeps `draft` equal to what is typed or tapped, so redrawing never loses text. */
export function bind(root, draft, onChange = () => {}) {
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
export const live = get => new Proxy({}, { get: (_, k) => get()[k], set: (_, k, v) => { get()[k] = v; return true; } });

export function showErrors(root, errors) {
  root.querySelectorAll('[data-error]').forEach(p => { p.textContent = errors[p.dataset.error] || ''; p.hidden = !errors[p.dataset.error]; });
  root.querySelector('.save-error').textContent = Object.keys(errors).length ? t('a_check_fields') : '';
  const first = root.querySelector('[data-error]:not([hidden])');
  first?.closest('details')?.setAttribute('open', '');
  first?.scrollIntoView({ block: 'center' });
  return !Object.keys(errors).length;
}

/** Disables the save button while `work` runs and shows any error next to it. */
export async function saving(root, work) {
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
