// Drawing tools the figures share: the store's colors, small animations, and the board for gems, beads and pom poms.

export const W = 500, H = 400; // every figure is drawn on 500×400
/** The seven colors of the minaret on the home page, with the same numbers. 8 is the page itself. */
export const C = { 1: '#303B51', 2: '#564B8F', 3: '#9F569F', 4: '#FD84AD', 5: '#FFC2A0', 6: '#FFE2A6', 7: '#D9875C', 8: '#FFFBF5' };
export const INK = '#2A2438';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = t => Math.max(0, Math.min(1, t));
export const easeOut = t => 1 - (1 - t) ** 3;
export const spring = t => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
export const wait = ms => new Promise(done => setTimeout(done, calm() ? 0 : ms));
/** Runs draw(0…1) for ms milliseconds. With reduced motion it goes straight to the end. */
export const tween = (ms, draw) => new Promise(done => {
  if (calm()) { draw(1); return done(); }
  const start = performance.now();
  const step = now => { const t = clamp((now - start) / ms); draw(t); if (t < 1) requestAnimationFrame(step); else done(); };
  requestAnimationFrame(step);
});

const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const mix = (hex, to, t) => { const a = channels(hex), b = channels(to); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`; };
export const isLight = hex => { const [r, g, b] = channels(hex); return .2126 * r + .7152 * g + .0722 * b > 115; };
/** roundRect(), with square corners on a phone that doesn't know it yet. */
export const roundBox = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };

let count = 0;
/** A new beginning for the ids inside one drawing. */
export const newId = () => `fig${++count}`;
export const svgStage = (stage, inner) => { stage.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${inner}</svg>`; return stage.firstElementChild; };
/** A round pot of color for the tools row. */
export const paintPot = k => ({ id: k, name: k, svg: `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="17.500" fill="${C[k]}" stroke="${mix(C[k], '#ffffff', .55)}" stroke-width="3"/></svg>` });
/** A tool drawn on a small canvas. */
export const face = (scale, draw) => canvas => { canvas.width = canvas.height = 88; const g = canvas.getContext('2d'); g.translate(44, 44); g.scale(scale, scale); draw(g); };

/** A board made of cells: map = one text per row, a digit for each color. The right half is already placed. */
export class Grid {
  constructor(stage, spec) {
    Object.assign(this, spec);
    this.cols = this.map[0].length; this.rows = this.map.length;
    this.s = Math.min(W / this.cols, H / this.rows);
    this.ox = (W - this.cols * this.s) / 2; this.oy = (H - this.rows * this.s) / 2;
    this.cells = [];
    this.map.forEach((row, r) => [...row].forEach((k, c) => { if (k !== '.') this.cells.push({ k, r, c, t: c >= this.edge(r) ? 1 : 0, f: 0 }); }));
    this.canvas = document.createElement('canvas');
    stage.replaceChildren(this.canvas);
    this.g = this.canvas.getContext('2d');
    this.sprites = new Map();
    this.over = []; // drawn above the cells: the pen, the film, the iron
    new ResizeObserver(() => this.fit()).observe(stage);
    this.fit();
  }
  edge(r) { return Math.round(this.cols / 2 + 1.4 * Math.sin(r * .75 + .6)); } // the finished half ends in a soft wave
  fit() {
    const w = this.canvas.parentElement?.clientWidth;
    if (!w) return;
    const z = Math.min(3, devicePixelRatio || 1) * w / W;
    if (Math.abs(z - (this.z || 0)) < .01) return;
    this.z = z; this.canvas.width = Math.round(W * z); this.canvas.height = Math.round(H * z);
    this.sprites.clear(); this.paint();
  }
  /** Each color is drawn once and then copied, so a phone keeps up. */
  sprite(name, k, draw) {
    const key = name + k;
    if (!this.sprites.has(key)) {
      const pad = 1.7, c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = c.height = Math.ceil(this.s * pad * this.z);
      g.scale(this.z, this.z); g.translate(this.s * pad / 2, this.s * pad / 2);
      draw(g, this.s, C[k], k);
      this.sprites.set(key, c);
    }
    return this.sprites.get(key);
  }
  put(g, sprite, x, y, scale = 1, alpha = 1, turn = 0) {
    const w = sprite.width / this.z * scale;
    g.save(); g.globalAlpha = alpha; g.translate(x, y); if (turn) g.rotate(turn); g.drawImage(sprite, -w / 2, -w / 2, w, w); g.restore();
  }
  at({ r, c }) { return [this.ox + (c + .5 + (this.brick ? (r % 2 ? .25 : -.25) : 0)) * this.s, this.oy + (r + .5) * this.s]; }
  /** The whole picture as it rests now: the board, what is still empty, what is placed. */
  layers(g) {
    g.setTransform(this.z, 0, 0, this.z, 0, 0);
    this.board(g);
    for (const cell of this.cells) if (cell.t < 1) this.blank(g, cell);
    for (const cell of this.cells) if (cell.t) this.shadow?.(g, cell);
    for (const cell of this.cells) if (cell.t) this.piece(g, cell);
  }
  paint() {
    if (!this.z) return; // not on the page yet
    const g = this.g;
    if (this.moving) {
      if (this.rest?.width !== this.canvas.width) this.hold(this.moving); // the phone was turned
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.rest, 0, 0); g.setTransform(this.z, 0, 0, this.z, 0, 0);
      this.moving = this.moving.filter(cell => { if (cell.t) this.piece(g, cell); if (cell.t < 1) return true; this.piece(this.rest.getContext('2d'), cell); return false; });
    } else this.layers(g);
    this.over.forEach(draw => draw(g));
  }
  /** While only some cells move, everything else is one ready picture. Slow phones need it. hold(null) ends it. */
  hold(moving) {
    this.moving = moving; this.rest = null;
    if (!moving || !this.z) return;
    this.rest = document.createElement('canvas'); this.rest.width = this.canvas.width; this.rest.height = this.canvas.height;
    const now = moving.map(cell => cell.t);
    moving.forEach(cell => { cell.t = 0; });
    this.layers(this.rest.getContext('2d'));
    moving.forEach((cell, i) => { cell.t = now[i]; });
  }
  /** The color of the empty cell under a tap. */
  toolAt(x, y) {
    const near = this.cells.filter(cell => cell.t === 0).map(cell => { const [cx, cy] = this.at(cell); return [Math.hypot(cx - x, cy - y), cell.k]; }).sort((a, b) => a[0] - b[0])[0];
    return near && near[0] < this.s ? near[1] : '';
  }
  /** Puts all missing cells of one color in their place, row by row like a hand does it. */
  async place(k) {
    const list = this.cells.filter(x => x.k === k && x.t === 0).sort((a, b) => a.r - b.r || (a.r % 2 ? b.c - a.c : a.c - b.c));
    const gap = Math.min(16, 900 / Math.max(1, list.length)), dur = this.dur, total = gap * list.length + dur;
    this.hold(list);
    await tween(total, t => {
      const now = t * total;
      list.forEach((cell, i) => { cell.t = t === 1 ? 1 : clamp((now - i * gap) / dur); });
      this.hand = list[Math.min(list.length - 1, Math.floor(now / gap))];
      this.paint();
    });
    this.hand = null;
    this.hold(null);
    this.paint();
  }
}
