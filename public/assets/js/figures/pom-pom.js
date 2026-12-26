// A sheep that gets its wool, one ball at a time.
import { W, H, C, INK, Grid, wait, easeOut, spring, clamp, mix, face } from './draw.js';

const MAP = [
  '2222222223333333333333333',
  '2222222233333333444444433',
  '2222222333333444444444444',
  '2222223333334444444444444',
  '2222233333444444444444444',
  '2222333334488844855555544',
  '2222388884888888885555555',
  '2223388888888888888555555',
  '2221111111188888888855555',
  '2221181181188888888886555',
  '2233111111888888888886655',
  '2233411114888888888886665',
  '2233314418888888888886665',
  '2233321188888888888866666',
  '2222222228888888888222222',
  '2222222228888888882224222',
  '2262222222112222112222222',
  '2222222262112222112222622',
  '2222224222112262112222222',
  '2224222222222222222622222',
];
/** A wool ball: three rings of short threads around a soft middle. */
const ball = (g, s, color) => {
  const R = s * .56; let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.lineCap = 'round';
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 26; i++) {
    const a = (i + random()) * Math.PI / 13, r1 = R * (.35 + ring * .12), r2 = R * (1.04 - ring * .17 + random() * .1), light = .5 - .5 * Math.cos(a - 3.9);
    g.strokeStyle = mix(color, light > .55 ? '#ffffff' : INK, Math.abs(light - .55) * (ring ? .5 : .42) + (ring === 2 ? .04 : 0)); g.lineWidth = s * .085;
    g.beginPath(); g.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); g.stroke();
  }
  const light = g.createRadialGradient(-R * .3, -R * .35, 0, 0, 0, R * .8); light.addColorStop(0, mix(color, '#ffffff', .35)); light.addColorStop(1, color);
  g.fillStyle = light; g.beginPath(); g.arc(0, 0, R * .62, 0, 7); g.fill();
};

export default {
  label: ['خروف بكرات البوم بوم، نصه معبّى', 'A sheep made of pom poms, half of it filled'],
  hint: ['اختار الكرة وعبّي الخروف', 'Pick a ball and fill the sheep'],
  done: ['هسه صار عنده صوف.', 'Now it has its wool.'],
  see: ['شوف لوحات البوم بوم', 'See pom pom kits'],
  mount(stage, ui) {
    let blink = 0;
    const fig = new Grid(stage, {
      map: MAP, brick: true, dur: 340,
      board(g) { g.fillStyle = C[8]; g.fillRect(0, 0, W, H); },
      blank(g, cell) {
        const [x, y] = this.at(cell);
        g.fillStyle = mix('#ffffff', C[cell.k], cell.k === '8' ? 1 : .26); g.beginPath(); g.arc(x, y, this.s * .5, 0, 7); g.fill();
        g.strokeStyle = mix('#CFC5D8', C[cell.k], .35); g.lineWidth = .9; g.stroke();
      },
      piece(g, cell) {
        const [x, y] = this.at(cell), t = cell.t, wool = this.sprite('ball', blink && cell.eye ? '1' : cell.k, ball);
        if (t < 1) this.put(g, wool, x, y - (1 - easeOut(t)) * 40, 1.35 - .35 * spring(t), clamp(t * 4)); else this.put(g, wool, x, y);
      },
    });
    fig.cells.forEach(cell => { cell.eye = cell.r === 9 && (cell.c === 5 || cell.c === 8); });
    ui.tools([8, 1, 4, 3, 5, 6, 2].map(k => ({ id: k, name: k, face: face(3.6, g => ball(g, 20, C[k])) })));
    fig.paint();
    return {
      toolAt: (x, y) => fig.toolAt(x, y),
      async use(id) { ui.step(0); await wait(120); ui.step(1); await fig.place(id); },
      async finish() { ui.step(2); for (const shut of [1, 0, 1, 0]) { blink = shut; fig.paint(); await wait(shut ? 130 : 220); } },
    };
  },
};
