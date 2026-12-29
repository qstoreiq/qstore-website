// Giiker Tic-Tac-Toe Bolt: each player keeps three marks. The fourth one takes the oldest away.
import { C, INK, tween, wait, easeOut, mix } from './draw.js';
import { table, box, dot, body, party, celebrate, DARK, HINT } from './giiker-table.js';

const S = 98, X = 148, Y = 53;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const INKS = { x: C[4], o: '#8FC9D6' };
const line = marks => LINES.find(l => l.every(i => marks.includes(i)));

export default {
  label: ['لعبة إكس أو: كل لاعب عنده ثلاث علامات بس', 'Tic-tac-toe where each player keeps only three marks'],
  hint: ['دورك! اضغط مربع فارغ وحط X', 'Your turn! Tap an empty square'],
  done: ['ثلاثة بصف. فزت!', 'Three in a row. You win!'],
  see: ['شوف ألعاب Giiker', 'See Giiker games'],
  mount(stage, ui) {
    const marks = { x: [1, 6], o: [0, 8] }; // the oldest first
    let grow = {}, gone = null, win = null, beat = 0, fun = 0, turns = 0, busy = false, over = false;
    const center = i => [X + (i % 3 + .5) * S, Y + (Math.floor(i / 3) + .5) * S];
    const mark = (g, who, i, size = 1, alpha = 1) => {
      const [x, y] = center(i), r = 25 * size;
      const shape = () => { g.beginPath(); if (who === 'x') { g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); } else g.arc(x, y, r * 1.08, 0, 7); g.stroke(); };
      g.save(); g.lineCap = 'round'; g.strokeStyle = INKS[who];
      g.globalAlpha = alpha * .22; g.lineWidth = 24; shape(); g.globalAlpha = alpha; g.lineWidth = 12; shape(); g.restore();
    };
    const t = table(stage, g => {
      body(g, 34, 20, 432, 360, C[2]);
      // whose turn, and how many marks each one has
      ['x', 'o'].forEach((who, n) => {
        const y = 62 + n * 150, on = !over && (n ? busy && !win : !busy);
        box(g, 54, y, 68, 122, 18, on ? mix(C[2], '#ffffff', .22) : mix(C[2], INK, .25));
        g.strokeStyle = INKS[who]; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); if (n) g.arc(88, y + 32, 13, 0, 7); else { g.moveTo(76, y + 20); g.lineTo(100, y + 44); g.moveTo(100, y + 20); g.lineTo(76, y + 44); } g.stroke();
        for (let i = 0; i < 3; i++) dot(g, 88, y + 66 + i * 19, 6, i < marks[who].length ? INKS[who] : mix(C[2], INK, .55));
      });
      box(g, X - 12, Y - 12, 3 * S + 24, 3 * S + 24, 24, DARK);
      for (let i = 0; i < 9; i++) { const [x, y] = center(i), lit = win?.includes(i); box(g, x - S / 2 + 5, y - S / 2 + 5, S - 10, S - 10, 16, lit ? mix('#46526C', INKS.x, .45) : '#46526C'); }
      for (const who of ['x', 'o']) marks[who].forEach((i, n) => {
        const last = marks[who].length === 3 && !n && !win; // the next one to go
        mark(g, who, i, grow[i] ?? 1, last ? .32 + .2 * beat : 1);
      });
      if (gone) mark(g, gone.who, gone.i, 1 + gone.t * .5, .4 * (1 - gone.t));
      party(g, fun, X + 1.5 * S, Y + 1.5 * S);
    });
    async function put(who, i) {
      const old = marks[who].length === 3 ? marks[who].shift() : null;
      marks[who].push(i);
      await tween(300, p => { grow = { [i]: .3 + .7 * easeOut(p) }; gone = old === null ? null : { who, i: old, t: p }; t.paint(); });
      grow = {}; gone = null; t.paint();
    }
    const empty = () => [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(i => !marks.x.includes(i) && !marks.o.includes(i));
    const next = (who, i) => [...(marks[who].length === 3 ? marks[who].slice(1) : marks[who]), i];
    /** The other player is friendly: it never wins, and after a few turns it stops standing in the way. */
    function answer() {
      const free = empty(), calmly = free.filter(i => !line(next('o', i))), wins = free.filter(i => line(next('x', i)));
      if (turns === 1 && marks.x.includes(4) && free.includes(7)) return 7; // blocks the line that was about to break anyway
      const list = turns < 4 && wins.length === 1 && calmly.includes(wins[0]) && turns % 2 ? wins : calmly.filter(i => !wins.includes(i));
      return (list.length ? list : calmly.length ? calmly : free)[0];
    }
    async function play(i) {
      if (busy || over || !empty().includes(i)) return;
      busy = true; turns += 1;
      const fourth = marks.x.length === 3;
      ui.step(fourth ? 1 : 0);
      await put('x', i);
      win = line(marks.x);
      if (win) { over = true; ui.step(2); t.paint(); await wait(250); await celebrate(p => { fun = p; t.paint(); }); await ui.finish(); return; }
      await wait(420);
      await put('o', answer());
      busy = false;
      if (marks.x.length === 3) { ui.step(1); ui.say(['الباهتة تختفي من تحط الرابعة', 'The pale one goes when you place a fourth']); }
      await tween(700, p => { beat = Math.sin(p * Math.PI * 3) ** 2; if (!busy) t.paint(); });
    }
    function best() {
      const free = empty(), now = free.find(i => line(next('x', i)));
      if (now !== undefined) return now;
      // A square that makes a real threat: a line with the marks that stay.
      const threat = i => { const stay = next('x', i), after = stay.length === 3 ? stay.slice(1) : stay; return LINES.some(l => l.filter(n => after.includes(n)).length === 2 && l.some(n => free.includes(n) && n !== i && !after.includes(n))); };
      return turns ? free.find(threat) ?? free[0] : 4;
    }
    t.canvas.addEventListener('click', e => { const [x, y] = t.at(e), c = Math.floor((x - X) / S), r = Math.floor((y - Y) / S); if (c >= 0 && c < 3 && r >= 0 && r < 3) play(r * 3 + c); });
    ui.tools([{ id: 'hint', keep: true, name: ['الحركة الجاية', 'Next move'], svg: HINT }]);
    return { free: true, use: () => play(best()), async demo() { await wait(400); while (!over) { await play(best()); if (!over) await wait(300); } } };
  },
  icon(g) { box(g, -20, -20, 40, 40, 9, C[2]); box(g, -16, -16, 32, 32, 6, DARK); g.lineWidth = 3.5; g.lineCap = 'round'; g.strokeStyle = INKS.x; g.beginPath(); g.moveTo(-12, -12); g.lineTo(-3, -3); g.moveTo(-3, -12); g.lineTo(-12, -3); g.moveTo(3, 3); g.lineTo(12, 12); g.moveTo(12, 3); g.lineTo(3, 12); g.stroke(); g.strokeStyle = INKS.o; g.beginPath(); g.arc(7.5, -7.5, 5, 0, 7); g.stroke(); g.beginPath(); g.arc(-7.5, 7.5, 5, 0, 7); g.stroke(); },
};
