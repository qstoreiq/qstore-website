// Chamomile made with a punch needle: the hoop is tightened, the needle walks along the drawing and leaves loops of wool, and the hoop goes on the wall.
import { W, H, C, INK, tween, wait, easeOut, spring, clamp, mix, roundBox, face } from './draw.js';

const X = 250, Y = 215, R = 152; // the cloth inside the hoop
const CLOTH = '#DAD3EE', WOOD = '#E3B184', GOLD = '#C9A24B', HANDLE = '#AFC6E9';
const STEP = 7.4; // from one loop to the next
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); };
/** The shadow of a fold in the cloth, thin at both ends. */
const fold = (g, x, y, x2, y2, bend) => { const d = Math.hypot(x2 - x, y2 - y), nx = (y - y2) / d * bend, ny = (x2 - x) / d * bend, mx = (x + x2) / 2, my = (y + y2) / 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx + nx * 2.6, my + ny * 2.6, x2, y2); g.quadraticCurveTo(mx + nx, my + ny, x, y); g.fill(); };

/* ---------- the drawing: every loop of wool, in the order in which the needle makes them ---------- */

/** Loops at equal steps along a line. at(0…1) → [x, y] */
function along(at) {
  const out = [], n = 60; let [x, y] = at(0), left = STEP / 2;
  for (let i = 1; i <= n; i++) {
    const [nx, ny] = at(i / n), d = Math.hypot(nx - x, ny - y), a = Math.atan2(ny - y, nx - x);
    for (; left <= d; left += STEP) out.push({ x: x + (nx - x) * left / d, y: y + (ny - y) * left / d, a });
    left -= d; [x, y] = [nx, ny];
  }
  return out;
}
/** Rows side by side, up one and down the next. at(t, side) → [x, y], side from -1 to 1 */
const rows = (n, at) => Array.from({ length: n }, (_, i) => along(t => at(i % 2 ? 1 - t : t, n > 1 ? i / (n - 1) * 2 - 1 : 0))).flat();
const curve = (a, b, c) => t => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]];

function plan() {
  const loops = [], print = [], add = (k, list, done) => list.forEach(p => loops.push({ ...p, k, t: done ?? (p.x > X + 9 * Math.sin(p.y * .045) ? 1 : 0) })); // the right half is finished
  const shape = (k, d) => print.push([k, new Path2D(d)]);
  const stem = (a, b, c, done) => { add(2, rows(2, (t, s) => { const [x, y] = curve(a, b, c)(t); return [x + s * 3.3, y]; }), done); shape(2, `M${a}Q${b} ${c}`); };
  const leaf = (x, y, deg, len, w) => {
    const r = deg * Math.PI / 180, put = (u, v) => [x + Math.cos(r) * u - Math.sin(r) * v, y + Math.sin(r) * u + Math.cos(r) * v];
    add(3, rows(3, (t, s) => put(len * (.04 + .92 * t * (1 - .12 * Math.abs(s))), s * w * Math.sin(Math.PI * (.08 + .86 * t)))));
    shape(3, `M${put(0, 0)}Q${put(len * .45, -w * 2.3)} ${put(len, 0)}Q${put(len * .45, w * 2.3)} ${put(0, 0)}Z`);
  };
  const flower = (x, y, size, n, wide, turn) => {
    const heart = size * .33;
    for (let i = 0; i < n; i++) {
      const a = turn + i * 2 * Math.PI / n, w = Math.PI * size * .68 / n - 4.4, put = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v];
      add(8, rows(wide, (t, s) => put(heart + 4 + (size - heart - 7) * t * (1 - .1 * s * s), s * w * (.62 + .5 * Math.sin(Math.PI * (.1 + .72 * t))))));
      const e = put((heart + size) / 2 + 1, 0); print.push([8, ellipse(e[0], e[1], (size - heart) / 2 + 1, w + 4.6, a)]);
    }
    const inner = heart - 3.2, turns = inner / 6.4;
    add(6, along(t => { const r = inner * (1 - t * .96), b = turn + t * turns * 2 * Math.PI; return [x + Math.cos(b) * r, y + Math.sin(b) * r]; }));
    print.push([6, ellipse(x, y, heart, heart, 0)]);
  };
  const ellipse = (x, y, rx, ry, a) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, 7); return p; };
  const bud = (x, y) => { add(4, [...along(t => [x + 5.6 * Math.cos(t * 6.28 - 2), y + 5.6 * Math.sin(t * 6.28 - 2)])]); print.push([4, ellipse(x, y, 10, 10, 0)]); };

  stem([157, 262], [180, 322], [246, 344], 0); stem([250, 214], [250, 280], [250, 346], 0); stem([343, 262], [320, 322], [254, 344], 1);
  leaf(238, 318, 214, 60, 8); leaf(262, 318, -34, 60, 8);
  leaf(243, 268, 216, 44, 7.6); leaf(257, 268, -36, 44, 7.6);
  flower(250, 150, 63, 11, 3, -Math.PI / 2);
  flower(148, 222, 44, 9, 2, .2); flower(352, 222, 44, 9, 2, Math.PI - .2);
  bud(166, 142); bud(334, 142); bud(196, 262); bud(304, 262); bud(128, 170); bud(372, 170);
  return { loops, print };
}

/* ---------- wool, needle, hoop ---------- */

/** One loop of wool, seen from above. */
function loop(g, { x, y, a, k }, scale = 1) {
  const color = C[k];
  g.save(); g.translate(x, y); g.rotate(a); g.scale(scale, scale);
  g.fillStyle = mix(color, INK, k === 8 || k === 6 ? .3 : .42); g.beginPath(); g.ellipse(.5, .9, 6, 5, 0, 0, 7); g.fill();
  g.fillStyle = color; g.beginPath(); g.ellipse(0, 0, 5.7, 4.6, 0, 0, 7); g.fill();
  g.strokeStyle = mix(color, INK, k === 8 || k === 6 ? .17 : .26); g.lineWidth = .9; g.lineCap = 'round'; // the threads twisted together
  g.beginPath(); [-2.7, .4, 3.4].forEach(d => { g.moveTo(d - 1.3, 3.1); g.quadraticCurveTo(d + 1.2, .6, d + .7, -3.2); }); g.stroke();
  g.restore();
}
/** A ball of wool for the tools row. */
const ball = k => face(2.2, g => {
  const color = C[k], dark = mix(color, INK, k === 8 || k === 6 ? .2 : .3);
  g.strokeStyle = dark; g.lineWidth = 3.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(4, 14); g.quadraticCurveTo(14, 18, 18, 13); g.stroke(); g.strokeStyle = color; g.lineWidth = 2.4; g.stroke();
  g.fillStyle = dark; circle(g, 0, .6, 16); g.fill(); g.fillStyle = color; circle(g, 0, 0, 15.4); g.fill();
  g.save(); circle(g, 0, 0, 15.4); g.clip(); g.strokeStyle = dark; g.lineWidth = 1.3;
  [[-13, -15, 15], [-13, -15, 19.5], [-13, -15, 24], [17, -6, 15], [17, -6, 19.5], [4, 20, 14], [4, 20, 18.5]].forEach(([x, y, r]) => { circle(g, x, y, r); g.stroke(); });
  g.restore();
});
/** The punch needle: its point is at 0,0. The wool runs through the handle. */
function punch(g, k) {
  g.strokeStyle = mix(C[k], INK, .25); g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -196); g.bezierCurveTo(4, -250, 60, -240, 96, -330); g.stroke(); g.strokeStyle = C[k]; g.lineWidth = 4.2; g.stroke();
  g.fillStyle = GOLD; g.beginPath(); g.moveTo(-.6, 0); g.lineTo(3.6, -9); g.lineTo(3.6, -52); g.lineTo(-3.6, -52); g.lineTo(-3.6, -14); g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-2, -50, 1.7, 34); g.fillStyle = mix(GOLD, INK, .5); g.beginPath(); g.ellipse(.6, -11, 1.3, 3.2, .3, 0, 7); g.fill();
  g.fillStyle = HANDLE; g.beginPath(); g.moveTo(-5, -48); g.quadraticCurveTo(-6, -74, -11, -88); g.lineTo(-11, -178); g.quadraticCurveTo(-11, -184, -5, -184); g.lineTo(5, -184); g.quadraticCurveTo(11, -184, 11, -178); g.lineTo(11, -88); g.quadraticCurveTo(6, -74, 5, -48); g.fill();
  g.fillStyle = mix(HANDLE, INK, .18); roundBox(g, -8, -198, 16, 17, 4); g.fill();
  g.fillStyle = 'rgba(255,255,255,.5)'; roundBox(g, -7.5, -174, 3.4, 82, 1.7); g.fill();
  g.strokeStyle = mix(HANDLE, INK, .38); g.lineWidth = 1.6; g.beginPath(); [-160, -140, -120].forEach(y => { g.moveTo(1, y); g.lineTo(7, y); g.lineTo(7, y + 9); }); g.stroke(); // the lengths of the loop: A, B, C
}
/** The hoop with its screw on top. open = 1 before it is tightened. */
function hoop(g, open) {
  const r = R + 9 + open * 3.5;
  g.lineWidth = 17; g.strokeStyle = 'rgba(42,36,56,.2)'; circle(g, X, Y + 3, r); g.stroke();
  g.strokeStyle = WOOD; circle(g, X, Y, r); g.stroke();
  g.lineWidth = 1.1; g.strokeStyle = mix(WOOD, INK, .24); [-5.6, -1.2, 2.6].forEach((d, i) => { g.beginPath(); g.arc(X, Y, r + d, i * 2.1, i * 2.1 + 4.4); g.stroke(); });
  g.lineWidth = 1.5; g.strokeStyle = mix(WOOD, '#ffffff', .55); circle(g, X, Y, r + 7.4); g.stroke(); g.strokeStyle = mix(WOOD, INK, .36); circle(g, X, Y, r - 8.6); g.stroke();
  const top = Y - r - 6, gap = 5 + open * 5; // the two ends, and the screw that pulls them together
  g.fillStyle = CLOTH; g.fillRect(X - gap / 2, top - 6, gap, 20);
  g.fillStyle = GOLD; roundBox(g, X - gap / 2 - 9, top - 9, 9, 24, 2.5); g.fill(); roundBox(g, X + gap / 2, top - 9, 9, 24, 2.5); g.fill();
  g.fillStyle = mix(GOLD, '#ffffff', .4); g.fillRect(X - gap / 2 - 13, top - 3, gap + 34, 5);
  g.save(); g.translate(X + gap / 2 + 21, top - .5); const turn = Math.cos(open * 9); g.fillStyle = GOLD; roundBox(g, 0, -9, 9, 18, 3); g.fill(); g.fillStyle = mix(GOLD, INK, .35); g.fillRect(1.5, -1 + turn * 5, 6, 2); g.restore();
}

export default {
  label: ['ورد بيبون بإبرة النفاش، نصه مشغول', 'Chamomile made with a punch needle, half of it done'],
  hint: ['اختار لون الصوف وكمّل الورد', 'Pick a wool to finish the flowers'],
  done: ['بيبون ما يذبل.', 'Chamomile that never wilts.'],
  see: ['شوف التطريز', 'See embroidery'],
  mount(stage, ui) {
    const { loops, print } = plan(), canvas = document.createElement('canvas'), g = canvas.getContext('2d'), work = document.createElement('canvas');
    let z = 0, open = 1, moving = [], hand = null, up = 0, swing = 0;
    stage.replaceChildren(canvas);

    /** The cloth with its drawing and every loop that is finished. It is drawn once, then only copied. */
    function weave() {
      work.width = canvas.width; work.height = canvas.height;
      const w = work.getContext('2d');
      w.setTransform(z, 0, 0, z, 0, 0);
      circle(w, X, Y, R + 6); w.fillStyle = CLOTH; w.fill(); w.save(); w.clip();
      w.lineWidth = .7; w.strokeStyle = 'rgba(86,75,143,.13)'; w.beginPath();
      for (let d = -R - 6; d < R + 6; d += 4.6) { w.moveTo(X + d, Y - R - 6); w.lineTo(X + d, Y + R + 6); w.moveTo(X - R - 6, Y + d); w.lineTo(X + R + 6, Y + d); }
      w.stroke(); w.restore();
      print.forEach(([k, path]) => { // what is printed on the cloth
        w.lineWidth = k === 2 ? 8 : 1.3; w.lineCap = 'round';
        if (k === 2) { w.strokeStyle = mix(CLOTH, C[2], .2); w.stroke(path); return; }
        w.fillStyle = mix(CLOTH, C[k], k === 8 ? .5 : .32); w.fill(path); w.strokeStyle = mix(CLOTH, C[2], .5); w.stroke(path);
      });
      loops.forEach(p => { if (p.t === 1) loop(w, p); });
    }
    function paint() {
      if (!z) return; // not on the page yet
      g.setTransform(z, 0, 0, z, 0, 0);
      const wall = easeOut(clamp(up * 2.2));
      g.fillStyle = mix('#EBC9BE', '#FBE6C0', wall); g.fillRect(0, 0, W, H);
      if (wall < 1) { // the rest of the cloth lies around the hoop until it is cut off
        g.save(); g.globalAlpha = 1 - wall; g.translate(X, Y); g.scale(1 - .12 * wall, 1 - .12 * wall); g.translate(-X, -Y);
        g.fillStyle = 'rgba(42,36,56,.12)'; roundBox(g, 25, 20, 460, 384, 16); g.fill();
        g.fillStyle = mix(CLOTH, '#ffffff', .22); g.beginPath(); g.moveTo(18, 24); g.quadraticCurveTo(130, 8, 250, 16); g.quadraticCurveTo(380, 24, 482, 10); g.quadraticCurveTo(474, 120, 484, 210); g.quadraticCurveTo(476, 320, 486, 396); g.quadraticCurveTo(360, 388, 250, 396); g.quadraticCurveTo(110, 404, 16, 392); g.quadraticCurveTo(26, 300, 16, 200); g.quadraticCurveTo(26, 100, 18, 24); g.fill();
        g.fillStyle = 'rgba(86,75,143,.17)'; [[30, 40, 100, 108, 9], [470, 34, 402, 104, -9], [34, 380, 108, 318, -9], [472, 378, 396, 320, 9], [24, 150, 84, 176, 6], [478, 262, 420, 250, 6]].forEach(f => fold(g, ...f));
        g.restore();
      }
      g.save();
      const nail = 13, hang = clamp(up * 2.4 - .9);
      g.translate(X, nail); g.rotate(swing); g.translate(-X, -nail);
      if (wall) { g.fillStyle = `rgba(42,36,56,${.16 * wall})`; circle(g, X + 7 * wall, Y + 13 * wall, R + 17); g.fill(); }
      if (hang) { // the ribbon
        g.strokeStyle = C[4]; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; const top = Y - R - 20; g.beginPath(); g.moveTo(X - 7, top); g.lineTo(X, top + (nail - top) * hang); g.lineTo(X + 7, top); g.stroke();
      }
      g.save(); g.beginPath(); g.arc(X, Y, R + 4, 0, 7); g.clip(); g.drawImage(work, 0, 0, W, H);
      if (open) { g.fillStyle = `rgba(86,75,143,${.24 * open})`; [[104, 170, 176, 262, 12], [180, 82, 214, 176, 10], [140, 316, 232, 262, -12], [356, 320, 290, 270, 10], [392, 150, 330, 196, 9]].forEach(f => fold(g, ...f)); } // loose cloth has folds
      moving.forEach(p => { if (p.t) loop(g, p, .35 + .65 * spring(p.t)); });
      g.restore();
      hoop(g, open);
      g.restore();
      if (hang) { g.fillStyle = 'rgba(42,36,56,.2)'; circle(g, X + 2, nail + 4, 6); g.fill(); g.fillStyle = C[1]; circle(g, X, nail, 6); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; circle(g, X - 1.8, nail - 1.8, 1.8); g.fill(); }
      if (hand) { g.save(); g.translate(hand.x, hand.y); g.rotate(.62); g.translate(0, -hand.up); punch(g, hand.k); g.restore(); }
    }
    const fit = () => {
      const w = stage.clientWidth, next = Math.min(3, devicePixelRatio || 1) * w / W;
      if (!w || Math.abs(next - z) < .01) return;
      z = next; canvas.width = Math.round(W * z); canvas.height = Math.round(H * z);
      weave(); paint();
    };
    new ResizeObserver(fit).observe(stage);
    fit();

    ui.tools([[8, 'صوف أبيض', 'White wool'], [6, 'صوف أصفر', 'Yellow wool'], [2, 'صوف بنفسجي غامق', 'Dark purple wool'], [3, 'صوف بنفسجي', 'Purple wool'], [4, 'صوف وردي', 'Pink wool']].map(([k, ar, en]) => ({ id: k, name: [ar, en], face: ball(k) }))
      .concat({ id: 'hang', name: ['علّقها', 'Hang it'], last: true, svg: `<svg viewBox="0 0 44 44"><path d="M17 16L22 6L27 16" fill="none" stroke="${C[4]}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><circle cx="22" cy="5.500" r="2.600" fill="${C[1]}"/><circle cx="22" cy="27" r="12.500" fill="${CLOTH}" stroke="${WOOD}" stroke-width="4"/><g fill="#fff"><circle cx="22" cy="21.800" r="3.200"/><circle cx="26.900" cy="25.400" r="3.200"/><circle cx="25" cy="31.200" r="3.200"/><circle cx="19" cy="31.200" r="3.200"/><circle cx="17.100" cy="25.400" r="3.200"/></g><circle cx="22" cy="27" r="3" fill="${C[6]}"/></svg>` }));
    return {
      toolAt(x, y) {
        const near = loops.filter(p => !p.t).map(p => [Math.hypot(p.x - x, p.y - y), p.k]).sort((a, b) => a[0] - b[0])[0];
        return near && near[0] < 22 ? near[1] : '';
      },
      async use(id) {
        if (id === 'hang') { ui.step(2); await tween(1000, t => { up = t; paint(); }); return; }
        if (open) { ui.step(0); await tween(620, t => { open = 1 - easeOut(t); paint(); }); open = 0; await wait(160); }
        ui.step(1);
        const list = loops.filter(p => p.k === Number(id) && !p.t), gap = Math.min(26, 1500 / list.length), dur = 200, total = gap * list.length + dur;
        moving = list;
        await tween(total, t => {
          const now = t * total, i = Math.min(list.length - 1, Math.floor(now / gap));
          list.forEach((p, n) => { p.t = t === 1 ? 1 : clamp((now - n * gap) / dur); });
          hand = { ...list[i], k: Number(id), up: 9 * Math.abs(Math.sin(now / 46)) + 60 * clamp((t - .93) * 14) };
          paint();
        });
        hand = null; moving = [];
        const w = work.getContext('2d'); w.setTransform(z, 0, 0, z, 0, 0); list.forEach(p => loop(w, p));
        paint();
      },
      async finish() { await tween(1500, t => { swing = .085 * Math.sin(t * 15) * (1 - t) ** 2; paint(); }); swing = 0; paint(); },
    };
  },
};
