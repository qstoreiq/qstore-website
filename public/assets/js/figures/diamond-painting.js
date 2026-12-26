// A pomegranate: the film peels back, the pen picks up each gem and puts it on its symbol.
import { W, H, C, INK, Grid, tween, wait, easeOut, clamp, mix, isLight, roundBox, face } from './draw.js';

const MAP = [
  '5555555555555555511155555',
  '5555551111555551111555555',
  '5555551111152511115555555',
  '5555555512222222555555555',
  '5555555555233333555555555',
  '5555555533333333335555555',
  '5555552333333333333555555',
  '5555553333366333344355555',
  '5555523366443663334355555',
  '5555223363443443333335555',
  '5555233364434434633335555',
  '5555223363443443633335555',
  '5555223364434434333335555',
  '5555523366344346333355555',
  '5555522333644333333255555',
  '7777772233333333332777777',
  '7777771222333333221177777',
  '7777111112222222111111777',
  '7777771111111111111177777',
  '7777777777777777777777777',
];
const LINE = '#CFC5D8', dot = (g, r) => { g.beginPath(); g.arc(0, 0, r, 0, 7); };
/** The symbol printed under each color. */
const SIGNS = {
  1: (g, r) => g.fillRect(-r * .9, -r * .9, r * 1.8, r * 1.8),
  2: (g, r) => { g.beginPath(); g.moveTo(0, -r * 1.25); g.lineTo(r, 0); g.lineTo(0, r * 1.25); g.lineTo(-r, 0); g.fill(); },
  3: (g, r) => { dot(g, r); g.fill(); },
  4: (g, r) => { g.fillRect(-r * .38, -r * 1.1, r * .76, r * 2.2); g.fillRect(-r * 1.1, -r * .38, r * 2.2, r * .76); },
  5: (g, r) => { g.lineWidth = r * .5; dot(g, r * .85); g.stroke(); },
  6: (g, r) => { g.beginPath(); g.moveTo(0, -r * 1.15); g.lineTo(r * 1.1, r * .85); g.lineTo(-r * 1.1, r * .85); g.fill(); },
  7: (g, r) => { g.lineWidth = r * .55; g.beginPath(); g.moveTo(-r, -r); g.lineTo(r, r); g.moveTo(r, -r); g.lineTo(-r, r); g.stroke(); },
};
/** A square gem with its cut edges. */
const gem = (g, s, color) => {
  const a = s / 2 - .35, b = s * .27, side = (points, fill) => { g.fillStyle = fill; g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  g.fillStyle = color; g.fillRect(-a, -a, 2 * a, 2 * a);
  side([[-a, -a], [a, -a], [b, -b], [-b, -b]], mix(color, '#ffffff', .42));
  side([[-a, -a], [-b, -b], [-b, b], [-a, a]], mix(color, '#ffffff', .18));
  side([[a, -a], [a, a], [b, b], [b, -b]], mix(color, INK, .14));
  side([[-a, a], [-b, b], [b, b], [a, a]], mix(color, INK, .28));
  side([[-b, -b], [b, -b], [-b, b]], mix(color, '#ffffff', .24));
};

export default {
  label: ['رمّانة بالألماس، نصها مرصوف', 'A pomegranate made of gems, half of it placed'],
  hint: ['اضغط الحبّة وكمّل الرمّانة', 'Tap a gem to finish the pomegranate'],
  done: ['شوف شلون تلمع.', 'Look at it sparkle.'],
  see: ['شوف لوحات الألماس', 'See diamond paintings'],
  mount(stage, ui) {
    let film = 1, shine = -1;
    const fig = new Grid(stage, {
      map: MAP, dur: 240,
      board(g) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); },
      blank(g, cell) {
        const [x, y] = this.at(cell), a = this.s / 2;
        g.fillStyle = mix('#ffffff', C[cell.k], .2); g.fillRect(x - a, y - a, a * 2, a * 2);
        g.strokeStyle = LINE; g.lineWidth = .7; g.strokeRect(x - a, y - a, a * 2, a * 2);
        g.save(); g.translate(x, y); g.fillStyle = g.strokeStyle = '#645C72'; SIGNS[cell.k](g, this.s * .17); g.restore();
      },
      piece(g, cell) {
        const [x, y] = this.at(cell), up = 1 - easeOut(cell.t);
        this.put(g, this.sprite('gem', cell.k, gem), x, y - up * 16, 1 + up * .5, clamp(cell.t * 3));
        const far = Math.abs((cell.c + cell.r) / 45 - shine);
        if (shine >= 0 && far < .09) { g.fillStyle = `rgba(255,255,255,${.75 * (1 - far / .09)})`; g.fillRect(x - 9.6, y - 9.6, 19.2, 19.2); }
      },
    });
    // The protective film. It peels back by itself with the first tap.
    fig.over.push(g => {
      if (film <= 0) return;
      const edge = 246 * film, f = 30;
      g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(edge + 30, 0); g.lineTo(edge - f + 30, H); g.lineTo(0, H); g.closePath(); g.clip();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 12;
      for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 90, H); g.lineTo(i * 90 + 150, 0); g.stroke(); }
      g.restore();
      g.fillStyle = '#F4EDFA'; g.strokeStyle = LINE; g.lineWidth = 1.2; // its folded strip
      g.beginPath(); g.moveTo(edge + 30, 0); g.lineTo(edge + 18 - f * .2, 0); g.quadraticCurveTo(edge - f * .6, H * .5, edge - f * 1.5, H); g.lineTo(edge - f + 30, H); g.closePath(); g.fill(); g.stroke();
    });
    // The pen.
    fig.over.push(g => {
      if (!fig.hand) return;
      const [x, y] = fig.at(fig.hand);
      g.save(); g.translate(x + 4, y - 6); g.rotate(.62);
      g.fillStyle = C[4]; g.beginPath(); g.moveTo(-3, 0); g.lineTo(3, 0); g.lineTo(6, -22); g.lineTo(-6, -22); g.fill();
      g.fillStyle = C[2]; roundBox(g, -7, -128, 14, 108, 6); g.fill();
      g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-4, -122, 3, 96);
      g.restore();
    });
    ui.tools([3, 2, 4, 6, 1, 5, 7].map(k => ({ id: k, name: k, face: face(3.9, g => { gem(g, 20, C[k]); g.fillStyle = g.strokeStyle = isLight(C[k]) ? INK : '#fff'; SIGNS[k](g, 3.6); }) })));
    fig.paint();
    return {
      toolAt: (x, y) => fig.toolAt(x, y),
      async use(id) {
        if (film > 0) { ui.step(0); await tween(620, t => { film = 1 - easeOut(t) * 1.25; fig.paint(); }); film = 0; }
        ui.step(1); await wait(120); ui.step(2);
        await fig.place(id);
      },
      async finish() { await tween(900, t => { shine = t * 1.2 - .1; fig.paint(); }); shine = -1; fig.paint(); },
    };
  },
};
