// A cat in a sticker book: every small square goes on its number, and the finished cat comes out of the page.
import { W, H, C, INK, Grid, tween, easeOut, spring, clamp, mix, isLight, roundBox, face } from './draw.js';

const MAP = [
  '...........................',
  '...........................',
  '...........................',
  '...........................',
  '.......11.........11.......',
  '......1741.......1471......',
  '......174711111117471......',
  '......175557575755571......',
  '......155555757555551......',
  '......155815555581551......',
  '......175115555511571......',
  '......155115848511551......',
  '......174458818854471......',
  '.......1558818188551.......',
  '........11333333311........',
  '.........155868551..11.....',
  '........17558885571.1751...',
  '........1555888555111571...',
  '........1588151885175551...',
  '.........11111111111111....',
  '...........................',
  '...........................',
];
/** The line around the cat where it comes out of the page. */
const EDGE = [[104, 81], [122, 81], [122, 63], [178, 63], [178, 81], [196, 81], [196, 99], [304, 99], [304, 81], [322, 81], [322, 63], [378, 63], [378, 81], [396, 81], [396, 263], [415, 263], [415, 281], [451, 281], [451, 355], [433, 355], [433, 374], [158, 374], [158, 355], [140, 355], [140, 265], [122, 265], [122, 246], [104, 246]];
const outline = g => {
  g.beginPath();
  EDGE.forEach(([x, y], i) => { const [nx, ny] = EDGE[(i + 1) % EDGE.length]; if (!i) { const [lx, ly] = EDGE.at(-1); g.moveTo((x + lx) / 2, (y + ly) / 2); } g.arcTo(x, y, nx, ny, 8); });
  g.closePath();
};
/** One of the ready stickers that come with the book. */
const LOVE = ['.111111111.', '18888888881', '18844844881', '18444444481', '18844444881', '18884448881', '18888488881', '.111111111.', '..181......', '..11.......'];
const pixels = (g, map, x, y, p) => map.forEach((row, r) => [...row].forEach((k, c) => { if (k !== '.') { g.fillStyle = C[k]; g.fillRect(x + c * p, y + r * p, p + .3, p + .3); } }));

/** A paper square. */
const sticker = (g, s, color) => {
  const a = s / 2 - .5;
  g.fillStyle = 'rgba(42,36,56,.18)'; g.fillRect(-a + .5, -a + 1.1, 2 * a, 2 * a);
  g.fillStyle = color; g.fillRect(-a, -a, 2 * a, 2 * a);
  g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-a, -a, 2 * a, 1.3); g.fillRect(-a, -a, 1.3, 2 * a);
};
/** A strip of the sticker sheet: squares of one color under their number. */
const strip = k => face(2.15, g => {
  const color = C[k], line = isLight(color) ? INK : '#ffffff';
  g.fillStyle = '#fff'; roundBox(g, -20, -17, 40, 34, 4); g.fill();
  g.fillStyle = color; g.fillRect(-18, -15, 36, 30);
  g.fillStyle = mix(color, line, .26); [-6, 6].forEach(x => g.fillRect(x - .4, -15, .8, 30)); [-5, 5].forEach(y => g.fillRect(-18, y - .4, 36, .8));
  g.fillStyle = color; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill();
  g.fillStyle = line; g.font = '600 15px "Readex Pro", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k, 0, 1);
});

/** The page of the book: a small game console, held by rings. */
function page(g) {
  const P = 9, frame = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x + P, y, w - 2 * P, h); g.fillRect(x, y + P, w, h - 2 * P); }; // pixel corners
  g.fillStyle = '#D9D3F0'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(42,36,56,.16)'; roundBox(g, 12, 18, W - 20, H - 20, 10); g.fill();
  g.fillStyle = mix(C[3], '#ffffff', .42); roundBox(g, 9, 13, W - 18, H - 21, 10); g.fill();
  [[24, 27, 2], [60, 18, 4], [78, 30, 8], [128, 27, 6], [176, 32, 2], [232, 29, 4], [290, 32, 5], [330, 27, 2], [383, 31, 8], [420, 28, 4], [452, 20, 6], [470, 32, 2]].forEach(([x, y, k]) => { g.fillStyle = C[k]; g.fillRect(x, y, P, P); });
  frame(22, 42, 456, 340, C[2]); frame(27, 47, 446, 330, '#fff'); frame(31, 51, 438, 322, '#EDE6F8');
  g.fillStyle = C[2]; g.fillRect(48, 246, 40, 14); g.fillRect(61, 233, 14, 40); g.fillStyle = mix(C[2], '#ffffff', .3); g.fillRect(64, 249, 8, 8); // the buttons
  [[57, 206, 4], [79, 190, 5]].forEach(([x, y, k]) => { g.fillStyle = mix(C[k], INK, .25); g.beginPath(); g.arc(x, y + 1.8, 9, 0, 7); g.fill(); g.fillStyle = C[k]; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); });
  g.fillStyle = '#fff'; roundBox(g, 39, 305, 59, 54, 6); g.fill(); pixels(g, MAP.slice(4, 20).map(row => row.slice(6, 24)), 43, 309, 2.85); // how it looks in the end
  for (let x = 38; x < W - 20; x += 38.4) {
    g.fillStyle = mix(C[2], INK, .3); roundBox(g, x - 5.5, 17, 11, 9, 2); g.fill();
    g.lineWidth = 2.6; g.lineCap = 'round';
    [[-2.6, '#B9B2C6'], [2.6, '#B9B2C6'], [-3.2, '#fff'], [2, '#fff']].forEach(([dx, color], i) => { g.strokeStyle = color; g.lineWidth = i < 2 ? 2.8 : 1.3; g.beginPath(); g.moveTo(x + dx, 22); g.lineTo(x + dx, -4); g.stroke(); });
  }
}

export default {
  label: ['بزونة بملصقات البكسل، نصها ملصوق', 'A cat made of pixel stickers, half of it in place'],
  hint: ['اختار رقم وكمّل البزونة', 'Pick a number to finish the cat'],
  done: ['بزونة ما تخرمش.', 'A cat that never scratches.'],
  see: ['شوف ملصقات البكسل', 'See pixel stickers'],
  mount(stage, ui) {
    let lift = 0, love = 0;
    const X = 268, Y = 230; // the finished cat turns around this point
    const fig = new Grid(stage, {
      map: MAP, dur: 280,
      board(g) {
        page(g);
        if (lift) { // the hole it leaves, and its shadow
          g.fillStyle = mix('#EDE6F8', C[2], .3); outline(g); g.fill();
          g.save(); g.translate(6 * lift, 13 * lift); this.turn(g); g.fillStyle = `rgba(42,36,56,${.2 * lift})`; outline(g); g.fill(); g.restore();
        }
        g.save(); this.turn(g);
        outline(g); g.fillStyle = '#fff'; g.fill();
        g.strokeStyle = lift ? 'rgba(42,36,56,.16)' : '#A79FC4'; g.lineWidth = lift ? 1 : 1.5; if (!lift) g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]);
        g.restore();
      },
      turn(g) { g.translate(X, Y - 10 * lift); g.rotate(-.055 * lift); g.scale(1 + .03 * lift, 1 + .03 * lift); g.translate(-X, -Y); },
      blank(g, cell) {
        const [x, y] = this.at(cell), a = this.s / 2;
        g.strokeStyle = '#CFC5D8'; g.lineWidth = .8; g.strokeRect(x - a, y - a, a * 2, a * 2);
        g.fillStyle = '#7C738C'; g.font = '500 10.5px "Readex Pro", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cell.k, x, y + .8);
      },
      piece(g, cell) {
        const [x, y] = this.at(cell), up = 1 - easeOut(cell.t), tilt = ((cell.r * 7 + cell.c * 5) % 7 - 3) * .009; // stuck by hand, so never quite straight
        g.save(); if (lift) this.turn(g);
        this.put(g, this.sprite('sticker', cell.k, sticker), x + up * 22, y + up * 27, 1 + up * .35, clamp(cell.t * 4), tilt + up * .5);
        g.restore();
      },
    });
    // The tweezers.
    fig.over.push(g => {
      if (!fig.hand) return;
      const [x, y] = fig.at(fig.hand), arm = (side, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(0, side); g.quadraticCurveTo(46, side * 13, 128, side * 11); g.lineTo(128, side * 4); g.quadraticCurveTo(48, side * 6, 0, side * .2); g.fill(); };
      g.save(); g.translate(x + 5, y + 6); g.rotate(.86);
      g.globalAlpha = .14; g.translate(-3, 7); arm(1, INK); arm(-1, INK); g.translate(3, -7); g.globalAlpha = 1;
      arm(1, mix(C[4], INK, .18)); arm(-1, C[4]); g.fillStyle = C[4]; roundBox(g, 118, -11, 34, 22, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.6; g.beginPath(); [66, 73, 80].forEach(d => { g.moveTo(d, -10.5); g.lineTo(d, -7); }); g.stroke();
      g.restore();
    });
    // A ready sticker beside its ear.
    fig.over.push(g => {
      if (love <= 0) return;
      g.save(); g.translate(404, 128); g.rotate(.07); g.scale(love, love); g.fillStyle = '#fff'; roundBox(g, -9, -64, 72, 68, 12); g.fill(); pixels(g, LOVE, -4, -59, 5.7); g.restore();
    });
    ui.tools([7, 5, 1, 8, 4, 3].map(k => ({ id: k, name: k, face: strip(k) })));
    fig.paint();
    return {
      toolAt: (x, y) => fig.toolAt(x, y),
      async use(id) { ui.step(1); await fig.place(id); },
      async finish() {
        ui.step(2);
        await tween(820, t => { lift = easeOut(t); fig.paint(); });
        await tween(420, t => { love = spring(t); fig.paint(); });
      },
    };
  },
};
