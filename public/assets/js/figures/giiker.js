// The department: three games on a table. A tap on one shows how it is played. Each product page has its own game to try.
import { C, INK, face, mix } from './draw.js';
import { table, box } from './giiker-table.js';
import slide from './giiker-super-slide.js';
import blocks from './giiker-super-blocks.js';
import tic from './giiker-tic-tac-toe.js';

const GAMES = {
  slide: { game: slide, name: ['Super Slide: طلّع المربع الأحمر', 'Super Slide: get the red square out'] },
  blocks: { game: blocks, name: ['Super Blocks: غطّي كل الأضوية', 'Super Blocks: cover every light'] },
  tic: { game: tic, name: ['إكس أو: الرابعة تمسح الأولى', 'Tic-Tac-Toe Bolt: the fourth mark removes the first'] },
};
const quiet = { step() {}, say() {}, pick() {}, ready() {}, tools() {}, finish() {} };

export default {
  label: ['ثلاث ألعاب Giiker على الطاولة', 'Three Giiker games on a table'],
  hint: ['اضغط اللعبة وشوف شلون تنلعب', 'Tap a game to see how it is played'],
  done: ['ثلاث ألعاب. يا وحدة أول؟', 'Three games. Which one first?'],
  see: ['شوف ألعاب Giiker', 'See Giiker games'],
  mount(stage, ui) {
    const all = () => table(stage, g => {
      box(g, 0, 262, 500, 138, 0, '#EBC9BE'); box(g, 0, 262, 500, 6, 0, mix('#EBC9BE', INK, .12));
      [[tic, 96, 232, -.07], [slide, 250, 196, 0], [blocks, 404, 232, .07]].forEach(([game, x, y, a]) => { g.save(); g.translate(x, y); g.rotate(a); box(g, -66, -56, 140, 136, 28, 'rgba(42,36,56,.15)'); g.scale(3.5, 3.5); game.icon(g); g.restore(); });
    }).canvas;
    all();
    ui.tools(Object.entries(GAMES).map(([id, { game, name }], i) => ({ id, name, next: !i, face: face(1.9, g => game.icon(g)) })));
    const name = (el, words) => { el.setAttribute('role', 'img'); el.setAttribute('aria-label', words[document.documentElement.lang === 'en' ? 1 : 0]); };
    return {
      toolAt: x => (x < 172 ? 'tic' : x > 328 ? 'blocks' : 'slide'),
      async use(id) {
        const { game, name: words } = GAMES[id];
        ui.say(words);
        const api = game.mount(stage, quiet);
        name(stage.firstElementChild, game.label);
        await api.demo();
      },
      async finish() { name(all(), ['ثلاث ألعاب Giiker على الطاولة', 'Three Giiker games on a table']); },
    };
  },
};
