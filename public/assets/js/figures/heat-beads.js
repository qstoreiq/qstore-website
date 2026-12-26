// A glass of tea: place the beads, cover them with paper, iron them, lift the picture off its base.
import { W, H, C, INK, Grid, tween, wait, easeOut, spring, clamp, mix, roundBox, face } from './draw.js';

const MAP = [
  '.........3...3.........',
  '..........3...3........',
  '.........3...3.........',
  '......66666666666......',
  '......17777777771......',
  '......17777777571......',
  '.......177777751.......',
  '.......177777571.......',
  '........1777751........',
  '........1777771......1.',
  '.......177777571....1..',
  '.......177777571...1...',
  '.......177777771..1....',
  '........1111111........',
  '...33333333333333333...',
  '....343434343434343....',
  '......33333333333......',
  '.......................',
];
const ring = (g, y, R, hole) => { g.beginPath(); g.arc(0, y, R, 0, 7); g.arc(0, 0, hole, 7, 0, true); g.fill('evenodd'); };
/** A bead seen from above. */
const bead = (g, s, color) => {
  const R = s * .47, hole = s * .17;
  g.fillStyle = mix(color, INK, .3); ring(g, s * .03, R, hole);
  g.fillStyle = color; ring(g, -s * .02, R * .95, hole * 1.15);
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = s * .07; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, R * .72, 3.5, 4.7); g.stroke();
};
/** The same bead after the iron: wide, flat, stuck to its neighbors. */
const melted = (g, s, color) => {
  const a = s * .505;
  g.fillStyle = color; roundBox(g, -a, -a, 2 * a, 2 * a, s * .2); g.fill();
  g.fillStyle = mix(color, INK, .22); g.beginPath(); g.arc(0, 0, s * .075, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = s * .06; g.lineCap = 'round'; g.beginPath(); g.moveTo(-a * .5, -a * .66); g.lineTo(a * .2, -a * .66); g.stroke();
};

export default {
  label: ['استكان چاي بالخرز الحراري، نصه مصفوف', 'A glass of tea in heat beads, half of it placed'],
  hint: ['صفّ الخرز، وبعدين اكويه', 'Place the beads, then iron them'],
  done: ['الچاي جاهز. بس هذا للتعليق، مو للشرب.', 'Tea is ready. This one is for the wall.'],
  see: ['شوف عدد الخرز الحراري', 'See heat bead kits'],
  mount(stage, ui) {
    let paper = 0, iron = null, lift = 0;
    const fig = new Grid(stage, {
      map: MAP, dur: 300,
      board(g) {
        g.fillStyle = mix('#F4EDFA', '#FBE6C0', lift); g.fillRect(0, 0, W, H);
        if (lift === 1) return;
        g.globalAlpha = 1 - lift; g.fillStyle = '#fff'; roundBox(g, 8, 6, W - 16, H - 12, 18); g.fill(); g.strokeStyle = '#CFC5D8'; g.lineWidth = 1.5; g.stroke();
        for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) { // the pegs of the base
          const [x, y] = this.at({ r, c });
          if (x < 20 || x > W - 20) continue;
          g.fillStyle = '#E9E1EE'; g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); g.fillStyle = '#F4EDFA'; g.beginPath(); g.arc(x - .8, y - .9, 1.7, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
      },
      blank(g, cell) { const [x, y] = this.at(cell); g.strokeStyle = mix(C[cell.k], INK, .12); g.lineWidth = 1.6; g.setLineDash([2.4, 2.6]); g.beginPath(); g.arc(x, y, this.s * .4, 0, 7); g.stroke(); g.setLineDash([]); },
      /** Where a bead is while the finished picture is lifted and turned a little. */
      raised(cell) {
        const [x, y] = this.at(cell), a = -.05 * lift, dx = x - W / 2, dy = y - H / 2;
        return [W / 2 + dx * Math.cos(a) - dy * Math.sin(a), H / 2 + dx * Math.sin(a) + dy * Math.cos(a) - lift * 7];
      },
      shadow(g, cell) { // under all beads
        if (!lift) return;
        const [x, y] = this.raised(cell);
        g.fillStyle = `rgba(42,36,56,${.16 * lift})`; g.fillRect(x - this.s / 2 + 5 * lift, y - this.s / 2 + 11 * lift, this.s, this.s);
      },
      piece(g, cell) {
        const [x, y] = this.raised(cell), t = cell.t, turn = -.05 * lift;
        if (cell.f < 1) this.put(g, this.sprite('bead', cell.k, bead), x, y - (1 - easeOut(t)) * 34, 1 + (1 - spring(t)) * .3, clamp(t * 3), turn);
        if (cell.f > 0) this.put(g, this.sprite('melted', cell.k, melted), x, y, .92 + .08 * cell.f, cell.f, turn);
      },
    });
    fig.over.push(g => {
      if (paper <= 0) return;
      const y = -H * (1 - easeOut(paper));
      g.fillStyle = 'rgba(255,253,246,.66)'; g.fillRect(3, y + 3, W - 6, H - 6); g.strokeStyle = 'rgba(180,166,150,.55)'; g.lineWidth = 1; g.strokeRect(3, y + 3, W - 6, H - 6);
      if (!iron) return;
      g.save(); g.translate(iron[0], iron[1]); g.rotate(iron[2]);
      g.fillStyle = 'rgba(42,36,56,.16)'; g.beginPath(); g.ellipse(6, 12, 78, 40, 0, 0, 7); g.fill();
      g.fillStyle = '#B9B2C6'; g.beginPath(); g.moveTo(-84, 0); g.quadraticCurveTo(-40, -44, 40, -42); g.lineTo(70, -40); g.quadraticCurveTo(80, 0, 70, 40); g.lineTo(40, 42); g.quadraticCurveTo(-40, 44, -84, 0); g.fill();
      g.fillStyle = C[2]; g.beginPath(); g.moveTo(-66, 0); g.quadraticCurveTo(-30, -34, 38, -33); g.lineTo(62, -31); g.quadraticCurveTo(70, 0, 62, 31); g.lineTo(38, 33); g.quadraticCurveTo(-30, 34, -66, 0); g.fill();
      g.fillStyle = '#433A70'; roundBox(g, -22, -12, 88, 24, 12); g.fill(); g.fillStyle = C[4]; g.beginPath(); g.arc(-34, 0, 7, 0, 7); g.fill();
      g.restore();
    });
    ui.tools([...[7, 5, 1, 6, 3, 4].map(k => ({ id: k, name: k, face: face(4.2, g => bead(g, 20, C[k])) })),
      { id: 'iron', name: ['اكوي', 'Iron'], last: true, svg: `<svg viewBox="0 0 44 44"><path d="M5 30h33V18c0-3-2-5-5-5H18v5h14v5H19C11 23 6 26 5 30z" fill="${C[2]}"/><path d="M5 32h33v3H5z" fill="#B9B2C6"/></svg>` }]);
    fig.paint();
    return {
      toolAt: (x, y) => fig.toolAt(x, y),
      async use(id) {
        if (id !== 'iron') { ui.step(0); return fig.place(id); }
        ui.step(1);
        await tween(420, t => { paper = t; fig.paint(); });
        await tween(2100, t => {
          const p = t < .5 ? t * 2 : 2 - t * 2, x = 430 - 360 * (.5 - .5 * Math.cos(p * Math.PI)), y = (t < .5 ? 140 : 270) + 12 * Math.sin(t * 26);
          iron = [x, y, .04 * Math.sin(t * 20)];
          fig.cells.forEach(cell => { const [cx, cy] = fig.at(cell); if (cx > x - 70 && (t < .5 ? cy < 215 : cy >= 190)) cell.f = Math.min(1, cell.f + .09); });
          fig.paint();
        });
        iron = null; fig.cells.forEach(cell => { cell.f = 1; });
        ui.step(2);
        await tween(380, t => { paper = 1 - t; fig.paint(); }); paper = 0;
        await wait(260);
      },
      async finish() { await tween(620, t => { lift = easeOut(t); fig.paint(); }); },
    };
  },
};
