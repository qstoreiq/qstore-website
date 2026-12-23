// The alert for new orders, as far as this one phone goes: can it, is it on, switch it on or off.
// The list of phones is on our server (/api/push). ask(action, more) puts a question to it, with the login.
import { t, getLang } from './i18n.js';

const KEPT = 'qs_admin_alert', DAY = 86_400_000, ua = navigator.userAgent;
const isApple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); // an iPad calls itself a Mac
// {id, endpoint, label, lang, at}: this phone, as our server knows it. Nothing kept = the switch is off.
const kept = () => { try { return JSON.parse(localStorage.getItem(KEPT)); } catch { return null; } };
const keep = v => { try { if (v) localStorage.setItem(KEPT, JSON.stringify(v)); else localStorage.removeItem(KEPT); } catch { /* private mode */ } };

export const deviceName = () => (isApple ? (/iPhone/.test(ua) ? 'iPhone' : 'iPad') : ['Android', 'Windows', 'Mac'].find(x => ua.includes(x)) || '');

/** 'ready', or why not: 'ios' = it has to be on the home screen first, 'old' = this phone never can, 'blocked' = in the phone's own settings. */
export function support() {
  if (isApple && !matchMedia('(display-mode: standalone)').matches && navigator.standalone !== true) {
    const [major, minor] = (ua.match(/OS (\d+)_(\d+)/) || ua.match(/Version\/(\d+)\.(\d+)/) || [0, 99, 0]).slice(1).map(Number);
    return major > 16 || (major === 16 && minor >= 4) ? 'ios' : 'old';
  }
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return 'old';
  return Notification.permission === 'denied' ? 'blocked' : 'ready';
}
/** This phone's id on the list, or '' while its alert is off. */
export const phoneId = () => (support() === 'ready' && Notification.permission === 'granted' && kept()?.id) || '';

const toBytes = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const same = (buffer, bytes) => buffer?.byteLength === bytes.length && new Uint8Array(buffer).every((b, i) => b === bytes[i]);

/** fresh = with a new address. auto = nobody tapped, so a phone that somebody took off the list stays off. → the list of phones */
async function register(ask, label, { fresh = false, auto = false } = {}) {
  const site = await fetch('/api/push').then(r => r.json()).catch(() => { throw new Error(t('a_offline')); });
  if (!site.ok) throw new Error(t('a_al_not_ready'));
  let sub;
  try {
    await navigator.serviceWorker.register('/admin-sw.js', { scope: '/admin' });
    const { pushManager } = await navigator.serviceWorker.ready, key = toBytes(site.key);
    sub = await pushManager.getSubscription();
    if (sub && (fresh || !same(sub.options.applicationServerKey, key))) { await sub.unsubscribe(); sub = null; }
    sub ||= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  } catch (err) { console.warn('Alert:', err.message); throw new Error(t('a_al_failed')); }
  const { endpoint, keys } = sub.toJSON(), lang = getLang();
  const answer = await ask('add', { auto, id: kept()?.id || '', phone: { endpoint, keys, label, lang } });
  if (answer.state === 'gone' && !fresh) return register(ask, label, { fresh: true, auto });
  if (answer.id) keep({ id: answer.id, endpoint, label, lang, at: Date.now() });
  else { keep(null); await sub.unsubscribe(); }
  return answer.phones;
}

/** Runs inside the tap: only then does an iPhone show its question. → the list of phones */
export async function switchOn(ask, label) {
  if (await Notification.requestPermission() !== 'granted') throw new Error(t('a_al_refused'));
  return register(ask, label, { fresh: true });
}

/** Without an id: this phone. → the list of phones */
export async function switchOff(ask, id = kept()?.id) {
  const { phones } = await ask('remove', { id });
  if (id === kept()?.id) {
    keep(null);
    await (await (await navigator.serviceWorker.getRegistration('/admin'))?.pushManager.getSubscription())?.unsubscribe();
  }
  return phones;
}

/**
 * The switch was on, but the phone may have lost its registration since, or changed its language or name.
 * Asks our server only then, once a day, or when `now` is true. → the list of phones, or null when nothing was asked
 */
export async function keepOn(ask, label, now = false) {
  const mine = kept();
  if (!phoneId()) return null;
  const sub = await (await navigator.serviceWorker.getRegistration('/admin'))?.pushManager.getSubscription();
  const fits = sub?.endpoint === mine.endpoint && mine.label === label && mine.lang === getLang();
  return fits && !now && Date.now() - mine.at < DAY ? null : register(ask, label, { auto: true });
}
