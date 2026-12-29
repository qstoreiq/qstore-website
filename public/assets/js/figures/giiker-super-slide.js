// Giiker Super Slide: copy the layout on the screen, then slide the pieces until the red square is in the exit.
import { W, C, INK, tween, wait, easeOut, mix } from './draw.js';
import { table, box, body, party, celebrate, RED, DARK, HINT } from './giiker-table.js';

const COLS = 4, ROWS = 5, S = 64, X = 186, Y = 40, GOAL = [1, 3];
// [column, row, width, height]. The red square is the first one.
const START = [[0, 1, 2, 2], [2, 0, 2, 1], [0, 0, 2, 1], [2, 1, 1, 2], [3, 3, 1, 2], [0, 3, 1, 2], [1, 3, 1, 2]]; // 7 moves
const LATER = [2, 5, 6]; // still missing at the beginning
const color = i => (i ? [C[6], C[3], C[2], C[6], C[2], C[6]][i - 1] : RED);

const won = s => s[0][0] === GOAL[0] && s[0][1] === GOAL[1];
function moves(s) {
  const taken = new Array(COLS * ROWS).fill(-1), out = [];
  s.forEach(([c, r, w, h], i) => { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) taken[y * COLS + x] = i; });
  s.forEach(([c, r, w, h], i) => [[0, 1], [1, 0], [-1, 0], [0, -1]].forEach(([dx, dy]) => {
    for (let y = r + dy; y < r + dy + h; y++) for (let x = c + dx; x < c + dx + w; x++) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
      const at = taken[y * COLS + x];
      if (at !== -1 && at !== i) return;
    }
    out.push([i, dx, dy]);
  }));
  return out;
}
const after = (s, [i, dx, dy]) => s.map((p, n) => (n === i ? [p[0] + dx, p[1] + dy, p[2], p[3]] : p));
const key = s => s.map(p => `${p[2]}${p[3]}${p[0]}${p[1]}`).sort().join('');
/** The shortest way out: a list of moves. */
export function solve(from) {
  if (won(from)) return [];
  const seen = new Set([key(from)]);
  let edge = [{ s: from }];
  while (edge.length) {
    const next = [];
    for (const node of edge) for (const m of moves(node.s)) {
      const s = after(node.s, m), k = key(s);
      if (seen.has(k)) continue;
      seen.add(k);
      const step = { s, m, back: node };
      if (won(s)) { const way = []; for (let n = step; n.m; n = n.back) way.unshift(n.m); return way; }
      next.push(step);
    }
    edge = next;
  }
  return [];
}

export default {
  label: ['لعبة Super Slide: قطع تتزحلگ حتى يطلع المربع الأحمر', 'Super Slide: pieces slide until the red square gets out'],
  hint: ['رتّب القطع مثل الشاشة', 'Copy the layout on the screen'],
  done: ['طلع الأحمر! والبقية أصعب شوية.', 'The red one is out! The next ones are a bit harder.'],
  see: ['شوف ألعاب Giiker', 'See Giiker games'],
  mount(stage, ui) {
    let state = START, set = 0, slip = null, shake = null, fun = 0, busy = false, over = false, alone = false; // alone = it plays by itself, taps wait
    const tile = (g, [c, r, w, h], i, dx = 0, dy = 0, up = 0) => {
      const x = X + c * S + 3 + dx, y = Y + r * S + 3 + dy, a = w * S - 6, b = h * S - 6, k = color(i);
      box(g, x + 1, y + 4 + up, a, b, 11, 'rgba(0,0,0,.3)');
      box(g, x, y, a, b, 11, mix(k, INK, .25)); box(g, x, y - 2, a, b - 2, 11, k);
      box(g, x + 8, y + 5, a - 16, 5, 2.5, 'rgba(255,255,255,.35)');
      if (!i) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + a / 2 - 15, y + b / 2 - 6); g.lineTo(x + a / 2 + 15, y + b / 2 - 6); g.lineTo(x + a / 2, y + b / 2 + 15); g.fill(); }
    };
    const t = table(stage, g => {
      body(g, 34, 20, 432, 360, C[8]);
      // the screen with the layout to copy
      box(g, 52, 46, 116, 146, 14, DARK);
      START.forEach(([c, r, w, h], i) => box(g, 64 + c * 23 + 1.5, 61 + r * 23 + 1.5, w * 23 - 3, h * 23 - 3, 4, i ? '#7F8AA3' : RED));
      [[80, 236], [140, 236]].forEach(([x, y], i) => { box(g, x - 22, y - 13, 44, 30, 15, mix(C[4 - i * 2], INK, .2)); box(g, x - 22, y - 16, 44, 30, 15, C[4 - i * 2]); });
      for (let i = 0; i < 9; i++) box(g, 92 + (i % 3) * 14, 296 + Math.floor(i / 3) * 14, 6, 6, 3, '#D9D3E2');
      // the board and its exit
      box(g, X - 9, Y - 9, COLS * S + 18, ROWS * S + 18, 18, DARK);
      box(g, X + S + 3, Y + 3 * S + 3, 2 * S - 6, 2 * S - 6, 11, mix(DARK, RED, .32));
      g.strokeStyle = RED; g.lineWidth = 2.5; g.setLineDash([7, 6]); g.strokeRect(X + S + 9, Y + 3 * S + 9, 2 * S - 18, 2 * S - 18); g.setLineDash([]);
      START.forEach((p, i) => {
        if (LATER.includes(i) && set < 1) { // its place, still empty
          g.strokeStyle = mix(color(i), '#ffffff', .35); g.lineWidth = 2; g.setLineDash([5, 5]); g.strokeRect(X + p[0] * S + 7, Y + p[1] * S + 7, p[2] * S - 14, p[3] * S - 14); g.setLineDash([]);
          const n = LATER.indexOf(i), own = easeOut(Math.max(0, Math.min(1, set * 2.2 - n * .4)));
          if (own) tile(g, p, i, -210 * (1 - own), -30 * Math.sin(own * Math.PI), 8 * (1 - own));
          return;
        }
        const s = state[i], moving = slip?.i === i;
        tile(g, s, i, moving ? slip.dx * S * slip.t : shake?.i === i ? shake.x : 0, moving ? slip.dy * S * slip.t : 0);
      });
      party(g, fun, X + 2 * S, Y + 4 * S);
    });
    const tool = (n, on) => { const b = stage.parentElement?.querySelector(`[data-tool="${n}"]`); if (b) { b.disabled = !on; b.classList.toggle('is-next', on); } };
    async function arrange() {
      if (set || busy) return;
      busy = true; ui.step(0);
      await tween(1000, p => { set = p; t.paint(); });
      set = 1; busy = false; t.paint(); ui.step(1); tool('set', false); tool('hint', true); ui.say(['اضغط أي قطعة حتى تتزحلگ', 'Tap a piece to slide it']);
    }
    async function go(m) {
      busy = true;
      slip = { i: m[0], dx: m[1], dy: m[2], t: 0 };
      await tween(190, p => { slip.t = easeOut(p); t.paint(); });
      state = after(state, m); slip = null; t.paint();
      if (won(state)) { over = true; ui.step(2); await celebrate(p => { fun = p; t.paint(); }); await ui.finish(); }
      busy = false;
    }
    async function press(e) {
      if (busy || over || alone) return;
      if (!set) { arrange(); return; }
      const [x, y] = t.at(e), c = Math.floor((x - X) / S), r = Math.floor((y - Y) / S);
      const i = state.findIndex(p => c >= p[0] && c < p[0] + p[2] && r >= p[1] && r < p[1] + p[3]);
      if (i < 0) return;
      const can = moves(state).filter(m => m[0] === i);
      if (!can.length) { busy = true; await tween(260, p => { shake = { i, x: 5 * Math.sin(p * 18) * (1 - p) }; t.paint(); }); shake = null; busy = false; t.paint(); return; }
      // More than one way: the one nearer to the exit.
      go(can.length === 1 ? can[0] : can.map(m => [solve(after(state, m)).length, m]).sort((a, b) => a[0] - b[0])[0][1]);
    }
    t.canvas.addEventListener('click', press);
    ui.tools([{ id: 'set', keep: true, next: true, name: ['رتّب القطع', 'Place the pieces'], svg: `<svg viewBox="0 0 44 44"><rect x="3" y="3" width="38" height="38" rx="8" fill="${DARK}"/><rect x="8" y="8" width="13" height="28" rx="3" fill="${C[2]}"/><rect x="23" y="8" width="13" height="13" rx="3" fill="${RED}"/><rect x="23" y="23" width="13" height="13" rx="3" fill="${C[6]}"/></svg>` },
      { id: 'hint', keep: true, wait: true, name: ['الحركة الجاية', 'Next move'], svg: HINT }]);
    return {
      free: true,
      async use(id) { if (busy || over) return; if (id === 'set') await arrange(); else await go(solve(state)[0]); },
      async demo() { alone = true; await arrange(); await wait(200); while (!won(state)) { await go(solve(state)[0]); await wait(90); } },
    };
  },
  icon(g) { box(g, -20, -20, 40, 40, 9, DARK); box(g, -15, -15, 9, 19, 3, C[2]); box(g, -4, -15, 19, 19, 4, RED); box(g, -15, 6, 19, 9, 3, C[3]); box(g, 6, 6, 9, 9, 3, C[6]); },
};
