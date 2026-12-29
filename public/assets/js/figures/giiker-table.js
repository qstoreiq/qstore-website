// What the three Giiker games share: a drawing that follows its frame, the body of the device, and the small party at the end.
import { W, H, C, INK, mix, roundBox, tween } from './draw.js';

export const RED = '#E2574C', SKY = '#DDE3EE', DARK = '#303B51';
/** A canvas of 500×400 that calls draw(g) whenever it has to. */
export function table(stage, draw) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  let z = 0;
  const paint = () => { if (!z) return; g.setTransform(z, 0, 0, z, 0, 0); g.fillStyle = SKY; g.fillRect(0, 0, W, H); draw(g); };
  const fit = () => {
    const w = canvas.parentElement?.clientWidth;
    if (!w) return;
    const now = Math.min(3, devicePixelRatio || 1) * w / W;
    if (Math.abs(now - z) < .01) return;
    z = now; canvas.width = Math.round(W * z); canvas.height = Math.round(H * z); paint();
  };
  stage.replaceChildren(canvas);
  new ResizeObserver(fit).observe(stage);
  fit();
  return { canvas, paint, at(e) { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; } };
}
export const box = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; roundBox(g, x, y, w, h, r); g.fill(); };
export const dot = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const body = (g, x, y, w, h, color) => {
  box(g, x + 5, y + 10, w, h, 34, 'rgba(42,36,56,.16)');
  box(g, x, y + 5, w, h, 34, mix(color, INK, .22));
  box(g, x, y, w, h, 34, color);
};
/** t = 0…1: small pieces of paper fly out of the middle. */
export const party = (g, t, x = W / 2, y = H / 2) => {
  if (!t || t === 1) return;
  g.save(); g.globalAlpha = Math.min(1, (1 - t) * 2.4);
  for (let i = 0; i < 42; i++) {
    const a = i * 2.4, far = (90 + (i * 53) % 170) * (1 - (1 - t) ** 3);
    g.save(); g.translate(x + Math.cos(a) * far * 1.2, y + Math.sin(a) * far + 90 * t * t); g.rotate(a + t * 7);
    g.fillStyle = [C[4], C[6], C[3], C[2], C[5], RED][i % 6]; g.fillRect(-5, -3, 10, 6); g.restore();
  }
  g.restore();
};
export const celebrate = show => tween(1100, show);
/** The lamp that shows the next move. */
export const HINT = `<svg viewBox="0 0 44 44"><path d="M22 4a13 13 0 00-7 24v4h14v-4a13 13 0 00-7-24z" fill="${C[6]}" stroke="${INK}" stroke-width="2"/><path d="M16 36h12M18 40h8" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/></svg>`;
