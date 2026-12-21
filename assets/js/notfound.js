// 404 page: the message shows even when the catalog can't load.
import { t } from './i18n.js';
import { startPage, emptyState, pill, whatsappPill } from './ui.js';
import './cart.js';

const main = document.getElementById('main');
const draw = () => {
  document.title = `${t('nf_title')} | QStore`;
  main.innerHTML = `<div class="wrap section nf"><h1 class="title">${t('nf_title')}</h1>${emptyState(t('nf_text'), pill(t('back_home'), { href: 'index.html' }) + whatsappPill())}</div>`;
};
// <base> would send the "skip to content" link to the home page.
document.addEventListener('click', e => { if (e.target.closest('.skip')) { e.preventDefault(); main.focus(); } });
await startPage(draw);
draw();
