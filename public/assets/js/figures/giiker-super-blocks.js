// Giiker Super Blocks: a shape lights up, and the pieces have to cover every light and nothing else.
import { C, INK, tween, wait, easeOut, spring, mix, face } from './draw.js';
import { table, box, dot, body, party, celebrate, RED, DARK } from './giiker-table.js';

const N = 8, S = 38, X = 142, Y = 48;
// A heart of lights. A letter for each piece; the small ones are still missing.
const MAP = [
  '........',
  '.aa..FF.',
  'aabbGGFF',
  'abbbGGHF',
  '.ddeIHH.',
  '..deIH..',
  '...eI...',
  '........',
];
const COLOR = { a: C[4], b: C[2], d: C[6], e: RED, F: C[2], G: C[6], H: C[4], I: C[3] };
const TURN = { a: -1, b: 1, d: 2, e: 1 }; // quarter turns it makes on its way
const cells = {};
MAP.forEach((row, r) => [...row].forEach((k, c) => { if (k !== '.') (cells[k] ||= []).push([c, r]); }));
const middle = k => { const xs = cells[k].map(p => p[0]), ys = cells[k].map(p => p[1]); return [(Math.min(...xs) + Math.max(...xs) + 1) / 2, (Math.min(...ys) + Math.max(...ys) + 1) / 2]; };
/** One piece around 0,0. Its holes let the light through. */
const piece = (g, k, light) => {
  const [mx, my] = middle(k), has = (c, r) => cells[k].some(p => p[0] === c && p[1] === r);
  for (const [shift, fill] of [[3, mix(COLOR[k], INK, .3)], [0, COLOR[k]]]) for (const [c, r] of cells[k]) {
    const x = (c - mx) * S, y = (r - my) * S + shift;
    box(g, x + 1.5, y + 1.5, S - 3, S - 3, 8, fill);
    if (has(c + 1, r)) box(g, x + S / 2, y + 1.5, S, S - 3, 0, fill);
    if (has(c, r + 1)) box(g, x + 1.5, y + S / 2, S - 3, S, 0, fill);
  }
  for (const [c, r] of cells[k]) { const x = (c - mx + .5) * S, y = (r - my + .5) * S; dot(g, x, y, 8, mix(COLOR[k], INK, .35)); dot(g, x, y, 6, light ? '#FFF6D8' : mix(COLOR[k], INK, .5)); }
};

export default {
  label: ['لعبة Super Blocks: قلب من الأضوية، نصه مغطى بالقطع', 'Super Blocks: a heart of lights, half covered with pieces'],
  hint: ['غطّي الأضوية بالقطع', 'Cover the lights with the pieces'],
  done: ['تغطت كلها! وهسه يطلع شكل جديد.', 'All covered! Now a new shape lights up.'],
  see: ['شوف ألعاب Giiker', 'See Giiker games'],
  mount(stage, ui) {
    const at = { F: 1, G: 1, H: 1, I: 1, a: 0, b: 0, d: 0, e: 0 };
    let fun = 0;
    const t = table(stage, g => {
      body(g, 34, 20, 432, 360, C[8]);
      // which colors are allowed now
      box(g, 54, 46, 64, 190, 16, DARK);
      [RED, C[4], C[6], C[2], C[3]].forEach((k, i) => { dot(g, 86, 72 + i * 34, 14, mix(k, DARK, .6)); dot(g, 86, 72 + i * 34, 9, k); });
      dot(g, 86, 281, 21, mix(RED, INK, .25)); dot(g, 86, 278, 21, RED); g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(86, 279, 8, -.9, 4.05); g.moveTo(86, 268); g.lineTo(86, 277); g.stroke();
      for (let i = 0; i < 6; i++) dot(g, 72 + (i % 3) * 14, 328 + Math.floor(i / 3) * 14, 3, '#D9D3E2');
      box(g, X - 10, Y - 10, N * S + 20, N * S + 20, 18, DARK);
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const k = MAP[r][c], x = X + (c + .5) * S, y = Y + (r + .5) * S;
        if (k !== '.' && at[k] < 1) { dot(g, x, y, 17, 'rgba(255,226,166,.18)'); dot(g, x, y, 13, 'rgba(255,226,166,.4)'); dot(g, x, y, 9, '#FFF1C9'); } else dot(g, x, y, 7, '#46526C');
      }
      for (const k of Object.keys(at)) {
        const p = at[k];
        if (!p) continue;
        const [mx, my] = middle(k), e = easeOut(p), up = 1 - e;
        g.save(); g.translate(X + mx * S, Y + my * S + 190 * up); g.rotate(TURN[k] ? TURN[k] * Math.PI / 2 * up : 0); g.scale(1 + (1 - spring(p)) * .25, 1 + (1 - spring(p)) * .25);
        g.globalAlpha = Math.min(1, p * 5); piece(g, k, p === 1); g.restore();
      }
      party(g, fun, X + 4 * S, Y + 4 * S);
    });
    const ids = ['b', 'e', 'a', 'd'];
    ui.tools(ids.map((k, i) => ({ id: k, next: !i, name: [`القطعة ${i + 1}`, `Piece ${i + 1}`], face: face(.62, g => { g.rotate((TURN[k] || 0) * Math.PI / 2); piece(g, k, false); }) })));
    const api = {
      toolAt(x, y) { const k = MAP[Math.floor((y - Y) / S)]?.[Math.floor((x - X) / S)]; return ids.includes(k) && !at[k] ? k : ''; },
      async use(k) { ui.step(1); await tween(620, p => { at[k] = p; t.paint(); }); at[k] = 1; t.paint(); },
      async finish() { ui.step(2); await celebrate(p => { fun = p; t.paint(); }); },
      async demo() { await wait(350); for (const k of ids) { await api.use(k); await wait(160); } await api.finish(); },
    };
    return api;
  },
  icon(g) { box(g, -20, -20, 40, 40, 9, DARK); [[0, 0, C[4]], [1, 0, C[4]], [1, 1, C[4]], [0, 1, C[6]], [0, 2, C[6]], [2, 0, C[2]], [2, 1, C[2]]].forEach(([c, r, k]) => box(g, -16 + c * 11, -16 + r * 11, 10, 10, 3, k)); [[1, 2], [2, 2]].forEach(([c, r]) => dot(g, -11 + c * 11, -11 + r * 11, 3.5, '#FFF1C9')); },
};
