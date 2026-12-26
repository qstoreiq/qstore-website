// A palm from a mould: pour the plaster, let it dry, take it out, paint it. Its finished twin stands beside it.
import { W, H, C, tween, easeOut, mix, newId, svgStage, paintPot } from './draw.js';

export default {
  label: ['قالب على شكل نخلة، ويمّه نخلة جاهزة وملوّنة', 'A mould shaped like a palm, beside a finished and painted one'],
  hint: ['صبّ الجبس بالقالب', 'Pour the plaster into the mould'],
  done: ['نخلة ما تحتاج سگي.', 'A palm that needs no watering.'],
  see: ['شوف تلوين المجسمات', 'See mould & paint kits'],
  mount(stage, ui) {
    const n = newId(), id = s => `${n}-${s}`;
    // one palm, centred on 0,0 (the crown); 230 high
    const frond = (deg, len, drop, w) => { const a = deg * Math.PI / 180, tx = Math.cos(a) * len, ty = Math.sin(a) * len + drop, mx = Math.cos(a) * len * .55, my = Math.sin(a) * len * .72 - 12; return `M0 0Q${(mx - w * .25).toFixed(1)} ${(my - w).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}Q${(mx + w * .1).toFixed(1)} ${(my + w * .62).toFixed(1)} 0 0Z`; };
    const fronds = [[180, 84, 26, 22], [208, 86, 6, 21], [238, 76, -2, 19], [270, 70, -6, 17], [302, 76, -2, 19], [332, 86, 6, 21], [0, 84, 26, 22]].map(f => frond(...f)).join('');
    const trunk = 'M-9 4Q-5 70-15 142H15Q5 70 9 4Z', dates = 'M-30 16a11 13 0 1022 0a11 13 0 10-22 0ZM8 16a11 13 0 1022 0a11 13 0 10-22 0Z', base = 'M-56 142Q-52 128-30 130Q0 122 30 130Q52 128 56 142V152Q56 160 48 160H-48Q-56 160-56 152Z';
    const parts = { 2: fronds, 7: trunk, 4: dates, 6: base };
    const marks = `<path d="M-8 30Q0 36 8 30M-9 52Q0 58 8 52M-10 74Q0 80 9 74M-12 96Q0 102 11 96M-13 118Q0 124 13 118" fill="none" stroke="#2A2438" stroke-opacity=".28" stroke-width="2.200" stroke-linecap="round"/>`;
    const shine = `<path d="M-40 138Q-30 134-14 134M-4 12Q-2 40-6 66" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>`;
    const figure = (cls, fill) => ['7', '6', '4', '2'].map(k => `<path class="${cls}" data-k="${k}" d="${parts[k]}" fill="${fill(k)}" stroke="#2A2438" stroke-opacity=".16" stroke-width="1.300"/>`).join('') + marks + shine;
    const svg = svgStage(stage, `<defs><clipPath id="${id('hole')}">${Object.values(parts).map(d => `<path d="${d}"/>`).join('')}</clipPath>${Object.keys(parts).map(k => `<clipPath id="${id('b' + k)}"><rect data-b="${k}" x="-110" y="-110" width="0" height="290"/></clipPath>`).join('')}</defs>
      <rect width="${W}" height="${H}" fill="#F4EDFA"/><path d="M0 322H${W}V${H}H0Z" fill="#FBE6C0"/>
      <g transform="translate(386 158) scale(1.06)"><ellipse cx="6" cy="160" rx="66" ry="9" fill="#2A2438" opacity=".13"/>${figure('twin', k => C[k])}</g>
      <g data-mould transform="translate(152 168)"><rect x="-118" y="-122" width="236" height="304" rx="26" fill="#2A2438" opacity=".14" transform="translate(6 9)"/><rect x="-118" y="-122" width="236" height="304" rx="26" fill="${C[2]}"/><rect x="-108" y="-112" width="216" height="284" rx="19" fill="#fff" opacity=".1"/>
        ${Object.values(parts).map(d => `<path d="${d}" fill="${C[1]}"/>`).join('')}<g clip-path="url(#${id('hole')})"><rect data-fill x="-120" y="172" width="240" height="0" fill="#DDE3EE"/><path data-wave d="M-120 0Q-90-7-60 0T0 0T60 0T120 0V10H-120Z" fill="#fff" opacity="0"/></g></g>
      <path data-stream d="M150 -10Q153 40 151 70" stroke="#DDE3EE" stroke-width="13" stroke-linecap="round" fill="none" opacity="0"/>
      <g data-mine transform="translate(152 158) scale(1.06)" style="display:none"><ellipse cx="6" cy="160" rx="66" ry="9" fill="#2A2438" opacity=".13"/>${figure('white', () => '#FFFFFF')}
        ${Object.keys(parts).map(k => `<path d="${parts[k]}" fill="${C[k]}" clip-path="url(#${id('b' + k)})"/>`).join('')}${marks}${shine}</g>
      <g data-brush opacity="0"><path d="M0 0Q-9-8-7-22H7Q9-8 0 0Z" fill="${C[2]}" data-tip/><path d="M-7-22H7V-34H-7Z" fill="#B9B2C6"/><path d="M-6-34H6L4-112Q0-120-4-112Z" fill="${C[7]}"/></g>`);
    const q = s => svg.querySelector(s), mould = q('[data-mould]'), fill = q('[data-fill]'), wave = q('[data-wave]'), stream = q('[data-stream]'), mine = q('[data-mine]'), brush = q('[data-brush]'), tip = q('[data-tip]');
    ui.tools([{ id: 'pour', name: ['صبّ', 'Pour'], next: true, svg: `<svg viewBox="0 0 44 44"><path d="M8 13H30L33 8L37 10L33 17V32Q33 37 28 37H13Q8 37 8 32Z" fill="${C[1]}"/><path d="M12 19H29V31Q29 33 27 33H14Q12 33 12 31Z" fill="#DDE3EE"/></svg>` },
      { id: 'out', name: ['طلّعه', 'Take it out'], wait: true, svg: `<svg viewBox="0 0 44 44"><circle cx="22" cy="23" r="9" fill="${C[5]}"/><g stroke="${C[7]}" stroke-width="3" stroke-linecap="round"><path d="M22 6V9M22 37V40M5 23H8M36 23H39M10 11L12 13M34 11L32 13M10 35L12 33M34 35L32 33"/></g></svg>` },
      ...[7, 2, 4, 6].map(k => ({ ...paintPot(k), wait: true }))]);
    return {
      async use(what) {
        if (what === 'pour') {
          ui.step(0); stream.setAttribute('opacity', 1); wave.setAttribute('opacity', .75);
          await tween(1300, t => { const h = 285 * easeOut(t); fill.setAttribute('y', 172 - h); fill.setAttribute('height', h); wave.setAttribute('transform', `translate(${14 * Math.sin(t * 16)} ${170 - h})`); if (t > .82) stream.setAttribute('opacity', (1 - t) / .18); });
          stream.setAttribute('opacity', 0); wave.setAttribute('opacity', 0);
          ui.ready(['out']); ui.say(['خلّيه ينشف وطلّعه', 'Let it dry and take it out']);
        } else if (what === 'out') {
          ui.step(1);
          await tween(800, t => fill.setAttribute('fill', mix('#DDE3EE', '#ffffff', t)));
          mine.style.display = '';
          await tween(620, t => { const p = easeOut(t); mould.setAttribute('transform', `translate(${152 - 40 * p} ${168 + 330 * p}) rotate(${-9 * p})`); mine.setAttribute('transform', `translate(152 ${158 - 26 * Math.sin(t * Math.PI)}) scale(1.06)`); });
          mould.remove(); ui.ready(['7', '2', '4', '6']); ui.say(['هسه لوّنها على كيفك', 'Now paint it your way']);
        } else {
          ui.step(2); const r = q(`[data-b="${what}"]`), ys = { 7: 230, 2: 118, 4: 176, 6: 306 }; tip.setAttribute('fill', C[what]); brush.setAttribute('opacity', 1);
          await tween(760, t => { r.setAttribute('width', 220 * t); brush.setAttribute('transform', `translate(${152 + (-96 + 200 * t)} ${ys[what] + 16 * Math.sin(t * 18)}) rotate(24)`); });
          brush.setAttribute('opacity', 0);
        }
      },
      async finish() { await tween(620, t => mine.setAttribute('transform', `translate(152 ${158 - 14 * Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t)}) scale(1.06)`)); },
    };
  },
};
