// Alerts on the team's phones (web push), with no service in between.
// RFC 8291 says how an alert is encrypted, RFC 8292 how the phone's push service knows it comes from us.
// An alert never holds a name, phone number, address, note or account.
import { SITE_URL } from '../public/assets/js/config.js';

const MOST_PHONES = 10;
/** The push services of Chrome and Samsung, iPhone, Firefox and Edge. We never send anything to another address. */
const SERVICES = /(^|\.)(googleapis\.com|google\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

/* ---------- What an alert says ---------- */

const TEXTS = {
  new: { ar: ['طلب جديد', '{order}'], en: ['New order', '{order}'] },
  late: { ar: ['طلب جديد، بس الشيت ما يجاوب', '{order}'], en: ["New order, but the Sheet isn't answering", '{order}'] },
  wait: { ar: ['طلبات تنتظر التأكيد: {n}', 'أقدمها من الساعة {time}'], en: ['Orders waiting: {n}', 'The oldest came at {time}'] },
  test: { ar: ['التنبيه شغّال', 'هذا شكله من يوصل طلب جديد.'], en: ['Alerts work', 'This is how a new order looks.'] },
};
/** The same list as in i18n.js, which only runs in a browser. An unknown place is left out: it could be anything a stranger typed. */
export const PLACES = {
  'نينوى': 'Nineveh', 'بغداد': 'Baghdad', 'البصرة': 'Basra', 'أربيل': 'Erbil', 'السليمانية': 'Sulaymaniyah', 'دهوك': 'Duhok', 'حلبجة': 'Halabja', 'كركوك': 'Kirkuk',
  'صلاح الدين': 'Salah al-Din', 'الأنبار': 'Anbar', 'ديالى': 'Diyala', 'بابل': 'Babil', 'كربلاء': 'Karbala', 'النجف': 'Najaf', 'واسط': 'Wasit', 'القادسية': 'Al-Qadisiyyah',
  'ميسان': 'Maysan', 'ذي قار': 'Dhi Qar', 'المثنى': 'Muthanna',
};

function piecesText(n, ar) {
  if (!ar) return n === 1 ? '1 piece' : `${n} pieces`;
  return n === 1 ? 'قطعة وحدة' : n === 2 ? 'قطعتين' : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? 'قطع' : 'قطعة'}`;
}

/** kind: new, late (data = the order), wait (data = {n, time, day}) or test. */
export function message(kind, data, lang) {
  const ar = lang !== 'en', whole = v => Math.round(Number(v)) || 0, words = {};
  if (kind === 'new' || kind === 'late') {
    const total = whole(data.total).toLocaleString('en-US'), place = PLACES[data.gov] && (ar ? data.gov : PLACES[data.gov]);
    words.order = [piecesText(whole(data.pieces), ar), ar ? `${total} د.ع` : `IQD ${total}`, place].filter(Boolean).join(ar ? '، ' : ', ');
  } else if (kind === 'wait') Object.assign(words, { n: whole(data.n), time: data.time + (data.day ? (ar ? ` يوم ${data.day}` : ` on ${data.day}`) : '') });
  const [title, text] = TEXTS[kind][ar ? 'ar' : 'en'].map(x => x.replace(/\{(\w+)\}/g, (_, k) => words[k]));
  // The admin opens what the tag says. The same tag also replaces the older alert, so one order never stands there twice.
  return { title, text, lang: ar ? 'ar' : 'en', tag: data.order_no || kind };
}

/* ---------- Encryption and signature ---------- */

const utf8 = text => new TextEncoder().encode(text);
const toText = data => btoa(String.fromCharCode(...new Uint8Array(data))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const toBytes = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const CURVE = { name: 'ECDH', namedCurve: 'P-256' };

function join(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
async function derive(secret, salt, jobs) {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return Promise.all(jobs.map(async ([info, size]) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, size * 8))));
}

/** Only this one phone can open it. The test passes the salt and keys of the example in RFC 8291. */
export async function seal(text, phone, salt = crypto.getRandomValues(new Uint8Array(16)), pair = null) {
  const own = pair || await crypto.subtle.generateKey(CURVE, true, ['deriveBits']);
  const theirs = toBytes(phone.p256dh), ours = new Uint8Array(await crypto.subtle.exportKey('raw', own.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, CURVE, false, []) }, own.privateKey, 256));
  const [secret] = await derive(shared, toBytes(phone.auth), [[join(utf8('WebPush: info\0'), theirs, ours), 32]]);
  const [key, nonce] = await derive(secret, salt, [[utf8('Content-Encoding: aes128gcm\0'), 16], [utf8('Content-Encoding: nonce\0'), 12]]);
  const lock = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  const closed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, lock, join(utf8(text), [2])); // 2 = the last part
  return join(salt, [0, 0, 16, 0], [ours.length], ours, new Uint8Array(closed)); // 0 0 16 0 = parts of 4096 bytes
}

/** Our public half, which every phone gets when it registers. */
export function publicKey(env) {
  const { x, y } = JSON.parse(env.VAPID_PRIVATE);
  return toText(join([4], toBytes(x), toBytes(y)));
}

/** Shows one push service who we are, for the next 12 hours. */
async function signature(env, service) {
  const { d, x, y } = JSON.parse(env.VAPID_PRIVATE), part = o => toText(utf8(JSON.stringify(o)));
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d, x, y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const text = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: service, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITE_URL })}`;
  return `vapid t=${text}.${toText(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8(text)))}, k=${publicKey(env)}`;
}

/* ---------- The list of phones ---------- */

// KV "push": {phones: [{id, endpoint, p256dh, auth, label, lang, at}], removed: [ids that a person took off]}
const book = async env => ({ phones: [], removed: [], ...await env.KV.get('push', 'json') });
const save = (env, all) => env.KV.put('push', JSON.stringify(all));

/** Rings the phones once. → how many took it. Phones that no longer exist leave the list. */
export async function ring(env, kind, data = {}, only = '') {
  try {
    const list = (await book(env)).phones.filter(p => !only || p.id === only);
    if (!list.length || !env.VAPID_PRIVATE) return 0;
    const services = [...new Set(list.map(p => new URL(p.endpoint).origin))]; // one signature each, not one for each phone
    const passes = Object.fromEntries(await Promise.all(services.map(async s => [s, await signature(env, s)])));
    const results = await Promise.all(list.map(p => knock(p, message(kind, data, p.lang), passes[new URL(p.endpoint).origin])));
    const gone = list.filter((_, i) => results[i] === 'gone').map(p => p.id);
    if (gone.length) {
      const all = await book(env);
      await save(env, { ...all, phones: all.phones.filter(p => !gone.includes(p.id)) });
    }
    return results.filter(r => r === 'ok').length;
  } catch (err) { console.error('Alert:', err.message); return 0; }
}

async function knock(phone, text, pass) {
  const service = new URL(phone.endpoint).hostname; // the rest of the address is a secret of that phone: never in the log
  try {
    const body = await seal(JSON.stringify(text), phone);
    for (let i = 0; i < 2; i++) {
      if (i) await scheduler.wait(1500);
      try {
        const res = await fetch(phone.endpoint, {
          method: 'POST', body, redirect: 'manual', signal: AbortSignal.timeout(8000),
          headers: { Authorization: pass, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' },
        });
        if (res.ok) return 'ok';
        if (res.status === 404 || res.status === 410) return 'gone';
        console.warn('Push service', service, res.status);
        if (res.status < 500 && res.status !== 429) return 'no'; // asking again would give the same answer
      } catch (err) { console.warn('Push service', service, err.message); }
    }
  } catch (err) { console.error('Alert for one phone:', err.message); }
  return 'no';
}

/** What a phone sent about itself → what we keep, or null when it isn't right. */
async function readPhone(phone, local) {
  try {
    const { endpoint, keys, label, lang } = phone, address = new URL(endpoint);
    const known = (address.protocol === 'https:' && SERVICES.test(address.hostname)) || (local && address.hostname === 'localhost');
    if (!known || endpoint.length > 1000 || toBytes(keys.auth).length !== 16) return null;
    await crypto.subtle.importKey('raw', toBytes(keys.p256dh), CURVE, false, []); // throws when it isn't a real key
    const id = toText(await crypto.subtle.digest('SHA-256', utf8(endpoint))).slice(0, 16);
    return { id, endpoint, p256dh: keys.p256dh, auth: keys.auth, label: String(label || '').replace(/\s+/g, ' ').trim().slice(0, 60), lang: lang === 'en' ? 'en' : 'ar' };
  } catch { return null; }
}

/**
 * What the admin may do with the list, after the script has checked the login. The addresses never leave the server.
 * id = the id this phone had before, or the one to test or remove. auto = the phone asks by itself, nobody tapped.
 */
export async function phones(env, local, { action, phone, id = '', auto = false }) {
  const all = await book(env), no = (error, message_ar) => ({ ok: false, error, message_ar });
  const answer = more => ({ ok: true, phones: all.phones.map(p => ({ id: p.id, label: p.label, at: p.at })), ...more });

  if (action === 'add') {
    const p = await readPhone(phone, local);
    if (!p) return no('bad_phone', 'هذا التلفون ما گدر يسجّل للتنبيه. سدّ الصفحة، افتحها من جديد وجرّب.');
    const known = all.phones.find(x => x.id === p.id), others = all.phones.filter(x => x.id !== p.id && x.id !== id);
    if (auto && all.removed.includes(id)) return answer({ state: 'removed' }); // somebody took it off, so it stays off
    if (auto && !known && p.id === id) return answer({ state: 'gone' }); // its push service dropped it: it has to register again
    if (others.length >= MOST_PHONES) return no('full', `القائمة بيها ${MOST_PHONES} تلفونات. شيل واحد منها وجرّب مرة ثانية.`);
    if (!known || known.label !== p.label || known.lang !== p.lang || others.length < all.phones.length - 1) {
      all.phones = [...others, { ...p, at: known?.at || new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 19) + '+03:00' }];
      all.removed = all.removed.filter(x => x !== p.id && x !== id);
      await save(env, all);
    }
    return answer({ id: p.id });
  }
  if (action === 'remove') {
    all.phones = all.phones.filter(p => p.id !== id);
    all.removed = [...all.removed.filter(x => x !== id), String(id).slice(0, 16)].slice(-20);
    await save(env, all);
  }
  if (action === 'test' && !await ring(env, 'test', {}, id)) return no('no_alert', 'ما وصل التنبيه. طفّيه وفعّله من جديد.');
  return answer();
}
