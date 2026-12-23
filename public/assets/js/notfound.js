// 404 page: the message shows even when the catalog can't load.
import { t } from './i18n.js';
import { startPage, emptyState, pill, whatsappPill } from './ui.js';
import './cart.js';

const main = document.getElementById('main');
const draw = () => {
  document.title = `${t('nf_title')} | QStore`;
  main.innerHTML = `<div class="wrap section"><h1 class="title" style="text-align:center">${t('nf_title')}</h1>${emptyState(t('nf_text'), pill(t('back_home'), { href: '/' }) + whatsappPill(), true)}</div>`;
};
await startPage(draw);
draw();
