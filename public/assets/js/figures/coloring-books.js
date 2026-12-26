// The Malwiya of Samarra in a coloring book. Any pencil fits any area: tap a pencil and the page fills, or tap the area you want.
import { W, H, C, calm, wait, mix, newId, svgStage } from './draw.js';

export default {
  label: ['صفحة تلوين بيها الملوية، نصها ملوّن', 'A coloring page of the Malwiya minaret, half colored'],
  hint: ['خذ أي لون، ولوّن وين ما تحب', 'Take any color, use it anywhere'],
  done: ['ماكو لون غلط هنا.', 'No color is wrong here.'],
  see: ['شوف كتب التلوين', 'See coloring books'],
  mount(stage, ui) {
    const n = newId(), id = s => `${n}-${s}`, L = 250; // the fold of the book
    // [path, colour when it is already coloured]. The left page starts empty.
    const tier = (y0, y1, w0, w1) => [`M${L - w0} ${y0}L${L - w1} ${y1}H${L}V${y0}Z`, `M${L} ${y0}V${y1}H${L + w1}L${L + w0} ${y0}Z`];
    const T = [tier(306, 252, 116, 104), tier(246, 202, 92, 82), tier(196, 158, 71, 62), tier(152, 122, 52, 45), tier(117, 82, 32, 28)];
    const left = [['M14 14H250V96Q150 70 14 118Z'], ['M14 118Q150 70 250 96V190Q130 150 14 204Z'], ['M14 204Q130 150 250 190V306H14Z'], ['M14 306H250V342Q130 326 14 350Z'], ['M14 350Q130 326 250 342V386H14Z'], ...T.map(t => [t[0]]),
      ['M66 306Q70 262 62 226L70 224Q79 262 76 306Z'], ['M66 228Q30 214 22 244Q40 230 66 232Q36 236 34 262Q46 242 68 234Q72 246 88 262Q92 238 70 230Q96 230 112 248Q108 216 72 226Q84 200 104 204Q80 186 68 222Q56 190 34 200Q54 204 66 228Z']];
    const right = [['M250 14H486V118Q350 70 250 96Z', 2], ['M250 96Q350 70 486 118V204Q370 150 250 190Z', 3], ['M250 190Q370 150 486 204V306H250Z', 4], ['M250 306H486V350Q370 326 250 342Z', 1], ['M250 342Q370 326 486 350V386H250Z', 2], ...T.map((t, i) => [t[1], [7, 5, 7, 5, 7][i]])];
    const steps = [[306, 252, 116, 104], [246, 202, 92, 82], [196, 158, 71, 62], [152, 122, 52, 45]].map(([y0, y1, w0, w1]) => `<path d="M${L - w0} ${y0}L${L + w1} ${y1 + 9}" stroke="#2A2438" stroke-width="2" fill="none" stroke-opacity=".7"/>`).join('');
    const hatch = k => `<pattern id="${id('h' + k)}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(${-38 + k * 4})"><rect width="9" height="9" fill="${mix('#ffffff', C[k], .62)}"/><path d="M0 1.800H9M0 6.300H9" stroke="${C[k]}" stroke-width="2.900"/><path d="M0 4H9" stroke="${C[k]}" stroke-width=".9" stroke-opacity=".5"/></pattern>`;
    const svg = svgStage(stage, `<defs>${[1, 2, 3, 4, 5, 6, 7].map(hatch).join('')}<linearGradient id="${id('f')}"><stop offset="0" stop-color="#2A2438" stop-opacity="0"/><stop offset=".5" stop-color="#2A2438" stop-opacity=".16"/><stop offset="1" stop-color="#2A2438" stop-opacity="0"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="#EBC9BE"/><path d="M8 8H492V392H8Z" fill="#fff"/>
      ${right.map(([d, k]) => `<path d="${d}" fill="url(#${id('h' + k)})" stroke="#2A2438" stroke-width="2" stroke-linejoin="round"/>`).join('')}
      <circle cx="404" cy="112" r="25" fill="url(#${id('h6')})" stroke="#2A2438" stroke-width="2"/>
      ${left.map(([d], i) => `<path data-a="${i}" d="${d}" fill="#fff" stroke="#2A2438" stroke-width="2" stroke-linejoin="round"/>`).join('')}
      ${[11, 10].map(i => `<path data-near="${i}" d="${left[i][0]}" fill="transparent" stroke="transparent" stroke-width="24"/>`).join('')}
      ${steps}<path d="M236 82V70Q250 58 264 70V82" fill="none" stroke="#2A2438" stroke-width="2"/><path d="M330 74q9-10 16 0q8-10 17 0M372 56q7-8 13 0q6-8 13 0" fill="none" stroke="#2A2438" stroke-width="2.200" stroke-linecap="round"/>
      <rect x="226" y="8" width="48" height="384" fill="url(#${id('f')})" pointer-events="none"/>`);
    const areas = [...svg.querySelectorAll('[data-a]')], order = [7, 11, 2, 5, 9, 0, 6, 3, 10, 1, 8, 4];
    let now = 0, over = false; const free = () => order.map(i => areas[i]).filter(a => !a.dataset.k);
    const color = (a, k) => { a.dataset.k = k; a.setAttribute('fill', `url(#${id('h' + k)})`); if (!calm()) a.animate([{ opacity: .2 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); };
    const check = () => { if (!over && !free().length) { over = true; ui.finish(); } };
    ui.tools([2, 4, 7, 3, 5, 1, 6].map(k => ({ id: k, keep: true, name: k, svg: `<svg viewBox="0 0 44 44"><path d="M14 40V15L22 3L30 15V40Z" fill="${C[k]}"/><path d="M14 15L22 3L30 15Q26 12 22 15Q18 12 14 15Z" fill="#FBE6C0"/><path d="M19.500 7L22 3L24.500 7Z" fill="${C[k]}"/><path d="M19 16V40M25 16V40" stroke="#2A2438" stroke-opacity=".18" stroke-width="1.500"/></svg>` })));
    svg.addEventListener('click', e => {
      const a = e.target.closest('[data-a]') || areas[e.target.dataset.near]; // the palm is thin: a finger may land beside it
      if (!a) return;
      if (!now) { now = 4; ui.pick(4); }
      if (!over) ui.step(1);
      color(a, now); check();
    });
    return {
      free: true,
      async use(k) { now = Number(k); ui.pick(k); if (over) return; ui.step(1); const next = free().slice(0, 2); for (const a of next) { color(a, now); await wait(140); } check(); },
    };
  },
};
