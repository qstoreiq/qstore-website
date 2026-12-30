// The picture that explains a craft: the visitor taps the tools and finishes it.
// One file per craft in figures/. craftOf() in data.js says which craft a product is, nearly always its department. A page loads only the one it shows.
// The home page keeps its own minaret in index.html, so it never waits for a script.
import { t, getLang } from './i18n.js';
import { esc, items, craftOf } from './data.js';
import { icon, sizeText } from './ui.js';

const READY = ['paint-by-numbers', 'diamond-painting', 'wooden-puzzles', 'doll-houses', 'coloring-books', 'pom-pom', 'heat-beads', 'mould-paint', 'water-beads', 'pixel-stickers', 'embroidery',
  'giiker', 'giiker-super-slide', 'giiker-super-blocks', 'giiker-tic-tac-toe'];
export const hasFigure = slug => READY.includes(slug);
/** A department without a figure of its own shows the one of its products. */
export const figureFor = (slug, products) => (hasFigure(slug) ? slug : products.map(craftOf).find(hasFigure) || slug);
/** The three steps under it: the department's own from the Sheet, or the ones that belong to the craft. */
const STEPS = { 'pixel-stickers': 'steps_pixel' };
export const stepsOf = (craft, own) => items(own || (STEPS[craft] ? t(STEPS[craft]) : ''));

const load = slug => Promise.all([import(`./figures/${slug}.js`), import('./figures/draw.js')]).then(([file]) => file.default);
/** For a page that knows its department from the address: the figure loads together with the catalog. */
export const prepareFigure = slug => { if (hasFigure(slug)) load(slug).catch(() => { /* placeFigure() deals with it */ }); };

/** The figure's place, already as high as the figure, so nothing jumps. under = the three steps. Without a figure only they remain. */
export const figureSlot = (slug, under = '') => (hasFigure(slug)
  ? `<div class="figure" data-figure="${slug}"><div class="art"><div class="art-frame"></div><div class="pots"></div><div class="play" tabindex="-1" aria-live="polite"></div></div>${under}</div>` : under);

let kept = null;
/** Fills the place. see = where the link at the end goes. late = wait until it is near the screen. */
export function placeFigure(main, { see = '', late = false } = {}) {
  const slot = main.querySelector('[data-figure]');
  if (!slot) return;
  const slug = slot.dataset.figure, key = `${slug} ${getLang()} ${slot.textContent}`;
  if (kept?.key === key) { slot.replaceWith(kept.slot); return; } // the page was drawn again: a half-finished picture stays as it is
  kept = { key, slot };
  const start = () => load(slug).then(figure => play(slot, figure, see)).catch(err => { console.error(err); slot.querySelector('.art').remove(); });
  if (!late) { start(); return; }
  new IntersectionObserver(([entry], io) => { if (entry.isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '400px' }).observe(slot);
}

const say = words => words[getLang() === 'en' ? 1 : 0];

function play(slot, figure, see) {
  const frame = slot.querySelector('.art-frame'), row = slot.querySelector('.pots'), line = slot.querySelector('.play'), steps = [...slot.querySelectorAll('.steps3 li')];
  const next = () => row.querySelector('button:not(:disabled)'), tool = id => row.querySelector(`[data-tool="${id}"]`);
  let queue = Promise.resolve(), left = 0;

  // What a figure can ask for.
  const ui = {
    /** Lights the step that is happening now, 0 to 2. The steps come from the Sheet: with more or fewer of them, none lights. */
    step(i) { if (steps.length === 3) steps.forEach((li, n) => li.classList.toggle('is-now', n === i)); },
    say(words) { line.innerHTML = `<p>${esc(say(words))}</p>`; },
    /** Wakes tools that had to wait for their turn. */
    ready(ids) {
      ids.forEach((id, i) => { tool(id).disabled = false; tool(id).classList.toggle('is-next', !i); });
      if (document.activeElement === line) tool(ids[0]).focus();
    },
    pick(id) { row.querySelectorAll('.pot').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === String(id))); },
    /** list: [{id, name: a color's number or [ar, en], svg or face(canvas) or number: true, next, wait, last, keep}] */
    tools(list) {
      row.replaceChildren(...list.map(x => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = x.number ? 'pot' : 'pot tool'; b.dataset.tool = x.id;
        b.setAttribute('aria-label', Array.isArray(x.name) ? say(x.name) : t('pot_n', { n: x.name }));
        if (x.number) { b.dataset.pot = x.id; b.innerHTML = `<span aria-hidden="true">${x.id}</span>`; }
        else if (x.svg) b.innerHTML = x.svg;
        else { const canvas = document.createElement('canvas'); x.face(canvas); b.append(canvas); }
        b.disabled = Boolean(x.wait || x.last);
        b.classList.toggle('is-next', Boolean(x.next));
        if (x.last) b.dataset.last = '';
        if (x.keep) b.dataset.keep = '';
        return b;
      }));
      left = list.length;
    },
    async finish() {
      await api.finish?.();
      ui.step(-1);
      line.innerHTML = `<p>${sizeText(say(figure.done))}</p>`;
      // The tools have done their work: the way on takes their place, under the line, and nothing below moves.
      slot.classList.add('is-over');
      row.innerHTML = `${see ? `<a class="text-link" href="${see}">${esc(say(figure.see))}${icon('down')}</a>` : ''}<button type="button" class="link-btn" data-again>${t('quiz_again')}</button>`;
      if (document.activeElement === line) row.firstElementChild.focus();
    },
  };

  slot.classList.remove('is-over');
  ui.say(figure.hint);
  const api = figure.mount(frame, ui), picture = frame.firstElementChild;
  picture.setAttribute('role', 'img');
  picture.setAttribute('aria-label', say(figure.label));
  ui.step(0);

  function press(b, byKey) {
    if (!b || b.disabled) return;
    b.classList.remove('is-next');
    if (!('keep' in b.dataset)) {
      b.disabled = true;
      if (byKey) (next() || line).focus();
    }
    queue = queue.then(async () => { // quick taps wait for their turn
      await api.use(b.dataset.tool);
      if (api.free) return; // the coloring book says itself when it is full
      left -= 1;
      const last = row.querySelector('[data-last]');
      if (left === 1 && last) ui.ready([last.dataset.tool]);
      if (!left) await ui.finish();
    });
  }
  // "onclick", not a listener: starting over replaces it.
  row.onclick = e => {
    if (!e.target.closest('[data-again]')) { if (left) press(e.target.closest('button'), !e.detail); return; }
    play(slot, figure, see);
    if (!e.detail) next().focus();
  };
  // Many people tap the picture itself. It takes the tool that belongs there, or the next one.
  frame.onclick = e => {
    if (api.free || !left) return;
    const box = frame.getBoundingClientRect(), id = api.toolAt?.((e.clientX - box.left) / box.width * 500, (e.clientY - box.top) / box.height * 400, e.target), b = id && tool(id);
    press(b && !b.disabled ? b : next(), false);
  };
}
