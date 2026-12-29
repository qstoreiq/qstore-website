// A fish: place the beads, spray them with water, wait, lift the shape off its mold.
import { W, H, C, INK, Grid, tween, wait, easeOut, spring, clamp, mix, roundBox, face } from './draw.js';

const MAP = [
  '....................',
  '....................',
  '.........333........',
  '........33333.......',
  '.3.....445544666....',
  '.33...24455446666...',
  '.333.2244554466666..',
  '..33322445544661666.',
  '..33322445544666666.',
  '..3332244554466664..',
  '.333.2244554466666..',
  '.33...24455446666...',
  '.3.....445544666....',
  '........33333.......',
  '.........333........',
  '....................',
];
/** A round, shiny bead. wide = how much of its cell it fills. */
const ball = wide => (g, s, color) => {
  const R = s * wide;
  g.fillStyle = mix(color, INK, .28); g.beginPath(); g.arc(0, s * .03, R, 0, 7); g.fill();
  g.fillStyle = color; g.beginPath(); g.arc(0, -s * .02, R * .95, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-R * .34, -R * .42, R * .24, R * .15, -.7, 0, 7); g.fill();
};
const dry = ball(.43);
/** The same bead after the water: a little wider, joined to its neighbors. */
const stuck = (g, s, color) => { g.fillStyle = mix(color, INK, .12); roundBox(g, -s * .5, -s * .2, s, s * .4, 2); g.fill(); roundBox(g, -s * .2, -s * .5, s * .4, s, 2); g.fill(); ball(.49)(g, s, color); };
const drop = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y - r * 1.7); g.quadraticCurveTo(x + r * 1.2, y - r * .2, x + r, y + r * .3); g.arc(x, y + r * .3, r, 0, Math.PI); g.quadraticCurveTo(x - r * 1.2, y - r * .2, x, y - r * 1.7); g.fill(); };
const WATER = '#8FC9D6';
/** The spray bottle. Its nozzle is at 0,0 and points to the left. */
const bottle = g => {
  g.fillStyle = C[4]; roundBox(g, 0, -7, 12, 14, 3); g.fill();
  g.fillStyle = C[2]; roundBox(g, 10, -14, 58, 26, 9); g.fill(); roundBox(g, 34, 6, 22, 26, 3); g.fill();
  g.strokeStyle = C[4]; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, 13); g.quadraticCurveTo(24, 26, 15, 33); g.stroke();
  g.fillStyle = '#E3F1F4'; roundBox(g, 16, 30, 58, 88, 16); g.fill();
  g.fillStyle = WATER; roundBox(g, 21, 60, 48, 53, 12); g.fill();
  g.strokeStyle = mix(WATER, INK, .25); g.lineWidth = 2; roundBox(g, 16, 30, 58, 88, 16); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.7)'; roundBox(g, 26, 40, 6, 56, 3); g.fill();
};

export default {
  label: ['سمكة بالخرز المائي، نصها مصفوف', 'A fish in water beads, half of it placed'],
  hint: ['صفّ الخرز، وبعدين رشّه بالماي', 'Place the beads, then spray them'],
  done: ['لزگت! وهاي سمكة تعيش برّه الماي.', 'It holds! And this fish lives out of water.'],
  see: ['شوف الخرز المائي', 'See water bead kits'],
  mount(stage, ui) {
    let spray = null, wet = 0, clock = null, lift = 0, tool = 0;
    const fig = new Grid(stage, {
      map: MAP, dur: 320,
      board(g) {
        g.fillStyle = '#CFE6E3'; g.fillRect(0, 0, W, H);
        g.fillStyle = '#fff'; roundBox(g, 6, 6, W - 12, H - 12, 20); g.fill(); g.strokeStyle = mix('#CFE6E3', INK, .15); g.lineWidth = 1.5; g.stroke();
        for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) { // the hollows of the mold
          const [x, y] = this.at({ r, c });
          if (!r || !c || r === this.rows - 1 || c === this.cols - 1) continue;
          g.fillStyle = '#E1E9EC'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = '#F3F7F8'; g.beginPath(); g.arc(x, y + 1.3, 4.6, 0, 7); g.fill();
        }
      },
      blank(g, cell) {
        const [x, y] = this.at(cell);
        g.fillStyle = mix(C[cell.k], '#ffffff', .78); g.beginPath(); g.arc(x, y, this.s * .41, 0, 7); g.fill();
        g.strokeStyle = mix(C[cell.k], INK, .1); g.lineWidth = 1.7; g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]);
      },
      /** Where a bead is while the finished shape is lifted. */
      raised(cell) {
        const [x, y] = this.at(cell), a = -.07 * lift, dx = x - W / 2, dy = y - H / 2;
        return [W / 2 + dx * Math.cos(a) - dy * Math.sin(a), H / 2 + dx * Math.sin(a) + dy * Math.cos(a) - lift * 12];
      },
      shadow(g, cell) {
        if (!lift) return;
        const [x, y] = this.raised(cell);
        g.fillStyle = `rgba(42,36,56,${.13 * lift})`; g.beginPath(); g.arc(x + 5 * lift, y + 18 * lift, this.s * .5, 0, 7); g.fill();
      },
      piece(g, cell) {
        const [x, y] = this.raised(cell), t = cell.t, turn = -.07 * lift;
        if (cell.f < 1) this.put(g, this.sprite('dry', cell.k, dry), x, y - (1 - easeOut(t)) * 36, 1 + (1 - spring(t)) * .3, clamp(t * 3), turn);
        if (cell.f > 0) this.put(g, this.sprite('stuck', cell.k, stuck), x, y, 1, cell.f, turn);
      },
    });
    fig.over.push(g => {
      if (wet > 0) fig.cells.forEach((cell, i) => { // water left on the beads
        if (!cell.f || i % 2) return;
        const [x, y] = fig.at(cell), a = i * 2.4;
        g.globalAlpha = wet * cell.f; g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(x + 9 * Math.cos(a), y + 9 * Math.sin(a), 4.2, 0, 7); g.fill();
        g.fillStyle = WATER; g.beginPath(); g.arc(x + 9 * Math.cos(a), y + 9 * Math.sin(a), 3.1, 0, 7); g.fill(); g.globalAlpha = 1;
      });
      if (spray) {
        const { x, y, puff, seed } = spray;
        for (let i = 0; i < 34; i++) { // the mist
          const far = (i * .618 + puff * 1.6) % 1, side = Math.sin(i * 12.9 + seed) * .5;
          g.globalAlpha = (1 - far) * .95; g.fillStyle = mix(WATER, INK, .28); drop(g, x - 12 - far * 190, y + side * far * 170 + far * far * 24, 3 + (i % 3));
        }
        g.globalAlpha = 1;
        g.save(); g.translate(x, y); g.rotate(-.08); bottle(g); g.restore();
      }
      if (clock) { // half an hour and more, in a second
        g.save(); g.globalAlpha = clock.a; g.translate(W / 2, H / 2);
        g.fillStyle = 'rgba(42,36,56,.18)'; g.beginPath(); g.arc(3, 8, 58, 0, 7); g.fill();
        g.fillStyle = C[8]; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.fill(); g.strokeStyle = C[2]; g.lineWidth = 7; g.stroke();
        const end = clock.t * Math.PI * 1.5; // 45 minutes
        g.fillStyle = mix(WATER, '#ffffff', .35); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 45, -Math.PI / 2, end - Math.PI / 2); g.fill();
        g.fillStyle = INK; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillRect(-1.2, -47, 2.4, i % 3 ? 5 : 9); g.restore(); }
        g.rotate(end); g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -35); g.stroke(); g.fillStyle = C[4]; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill();
        g.restore();
      }
      if (tool > 0) { // the lifting tool, its flat end under the tail
        g.save(); g.globalAlpha = clamp(tool * 2); g.translate(-150 + 160 * easeOut(tool), 372 - 60 * easeOut(tool)); g.rotate(-.42);
        g.fillStyle = 'rgba(42,36,56,.15)'; roundBox(g, -66, -5, 154, 22, 8); g.fill();
        g.fillStyle = C[4]; roundBox(g, -70, -10, 92, 20, 10); g.fill(); g.fillStyle = '#B9B2C6'; g.beginPath(); g.moveTo(20, -7); g.lineTo(84, -15); g.quadraticCurveTo(92, 0, 84, 15); g.lineTo(20, 7); g.fill();
        g.restore();
      }
    });
    ui.tools([...[3, 2, 4, 5].map(k => ({ id: k, name: k, face: face(4.2, g => dry(g, 20, C[k])) })),
      { id: 'spray', name: ['رشّ ماي', 'Spray water'], last: true, face: face(.62, g => { g.translate(-20, -46); bottle(g); g.fillStyle = mix(WATER, INK, .1); drop(g, -14, -12, 5); drop(g, -26, 4, 5); drop(g, -13, 18, 5); }) }]);
    fig.paint();
    return {
      toolAt: (x, y) => fig.toolAt(x, y),
      async use(id) {
        if (id !== 'spray') { ui.step(0); return fig.place(id); }
        ui.step(1);
        wet = 1;
        await tween(2300, t => {
          const x = 420 - 210 * (.5 - .5 * Math.cos(t * Math.PI * 2)), y = 90 + 170 * t;
          spray = { x: x + 260 * (1 - clamp(t * 6)) + 300 * clamp(t * 7 - 6), y, puff: t * 7, seed: Math.floor(t * 9) };
          fig.cells.forEach(cell => { const [cx, cy] = fig.at(cell); if (t > .12 && cx > x - 215 && cx < x + 60 && cy < y + 90) cell.f = Math.min(1, cell.f + .07); });
          fig.paint();
        });
        spray = null; fig.cells.forEach(cell => { cell.f = 1; });
        await tween(1700, t => { clock = { t: clamp(t * 1.25), a: Math.min(1, t * 6, (1 - t) * 8) }; wet = 1 - t; fig.paint(); });
        clock = null; wet = 0; fig.paint();
        ui.step(2);
        await tween(420, t => { tool = t; fig.paint(); });
        await wait(120);
      },
      async finish() { await tween(700, t => { lift = easeOut(t); fig.paint(); }); await tween(300, t => { tool = 1 - t; fig.paint(); }); tool = 0; fig.paint(); },
    };
  },
};
