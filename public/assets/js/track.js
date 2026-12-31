// Where a visitor came from (kept on their phone for 7 days, saved with an order), the account in a link of ours, and the Meta Pixel for our ads.
import { local, instagramName } from './data.js';

const KEY = 'qs_source', DAYS = 7;
const link = new URLSearchParams(location.search), cut = v => String(v || '').slice(0, 60);
const known = () => { const s = local.get(KEY); return s && Date.now() - s.at < DAYS * 86400_000 ? s : null; };

/** "?ig=sara.art": the customer's own Instagram, in a link the team sent them. '' without one. */
export const linkAccount = instagramName(link.get('ig'));
if (link.has('ig')) { // out of the address at once: neither the Pixel nor a link that someone shares may carry it
  link.delete('ig');
  history.replaceState(history.state, '', location.pathname + (String(link) && `?${link}`) + location.hash);
}

function cameFrom() {
  let host = '';
  try { host = new URL(document.referrer).hostname; } catch { /* typed address or an app */ }
  return !host || host === location.hostname ? '' : (host.match(/instagram|facebook|tiktok|google|whatsapp/) || [host])[0];
}
if (link.get('utm_source')) local.set(KEY, { source: cut(link.get('utm_source')), campaign: cut(link.get('utm_campaign')), at: Date.now() });
else if (cameFrom() && !known()) local.set(KEY, { source: cut(cameFrom()), campaign: '', at: Date.now() });

/** → {source, campaign} for the order. */
export const source = () => { const s = known(); return { source: s?.source || '', campaign: s?.campaign || '' }; };

/* ---------- Meta Pixel: only when its number is in Settings, only after the page is ready ---------- */
const waiting = [];
let ready = false;
/** Product codes and amounts only. Never a name, phone or address. */
export function pixel(event, data) { if (ready) window.fbq('track', event, data); else waiting.push([event, data]); }

document.addEventListener('qs:catalog', e => {
  const id = String(e.detail.settings.meta_pixel_id || '');
  if (ready || !/^\d{5,20}$/.test(id)) return;
  const start = () => {
    if (ready) return;
    ready = true;
    const fbq = window.fbq = (...args) => (fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args));
    Object.assign(fbq, { push: fbq, loaded: true, version: '2.0', queue: [] });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.append(script);
    fbq('set', 'autoConfig', false, id); // no automatic reading of buttons or forms
    fbq('init', id);
    fbq('track', 'PageView');
    waiting.splice(0).forEach(([name, data]) => fbq('track', name, data));
  };
  if (document.readyState === 'complete') setTimeout(start, 1500); else addEventListener('load', () => setTimeout(start, 1500), { once: true });
});
