// The courtyard of an old Mosul house, built room by room. The lantern comes last and turns the light on.
import { W, H, C, tween, easeOut, clamp, mix, newId, svgStage } from './draw.js';

export default {
  label: ['حوش بيت موصلي قديم مصغّر، نصه مركّب', 'The courtyard of a tiny old Mosul house, half of it built'],
  hint: ['اضغط القطعة وكمّل الحوش', 'Tap a piece to finish the courtyard'],
  done: ['ضوّى الحوش.', 'And the courtyard lights up.'],
  see: ['شوف بيوت الدمى', 'See doll houses'],
  mount(stage, ui) {
    const n = newId(), id = s => `${n}-${s}`;
    // x runs down to the right, y down to the left, z up; the house is 10 by 10 and 9 high
    const at = (x, y, z = 0) => [250 + (x - y) * 18, 200 + (x + y) * 9 - z * 18], P = (...p) => at(...p).map(v => +v.toFixed(1)).join(' ');
    const face = (pts, fill, more = '') => `<path d="M${pts.map(p => P(...p)).join('L')}Z" fill="${fill}" ${more}/>`;
    const box = (x0, y0, z0, x1, y1, z1, k) => face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], mix(C[k], '#ffffff', .22)) + face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], C[k]) + face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], mix(C[k], C[1], .28));
    const RIGHT = 'matrix(1 .5 0 1 250 200)', LEFT = 'matrix(-1 .5 0 1 250 200)', FLOOR = 'matrix(1 .5 -1 .5 250 200)';
    const bricks = Array.from({ length: 2 }, (_, r) => Array.from({ length: 9 }, (_, i) => `<rect x="${i * 21 + (r ? 0 : -10)}" y="${-17 + r * 9}" width="19" height="7" fill="${(i * 3 + r) % 4 ? C[7] : mix(C[7], '#ffffff', .3)}"/>`).join('')).join('');
    const cornice = `<rect y="-162" width="180" height="17" fill="${C[3]}"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 18} -145L${i * 18 + 9} -160L${i * 18 + 18} -145Z" fill="${C[6]}"/>`).join('')}`;
    const wall = (k, inner) => `<rect y="-162" width="180" height="162" fill="${C[k]}"/><svg x="0" y="-18" width="180" height="18" viewBox="0 -18 180 18" overflow="hidden">${bricks}</svg>${cornice}${inner}`;
    const thick = left => left ? face([[0, 0, 9], [0, 10, 9], [-.6, 10, 9], [-.6, -.6, 9]], mix(C[6], '#ffffff', .5)) + face([[0, 10, 0], [0, 10, 9], [-.6, 10, 9], [-.6, 10, 0]], mix(C[6], C[7], .5))
      : face([[0, 0, 9], [10, 0, 9], [10, -.6, 9], [-.6, -.6, 9]], mix(C[5], '#ffffff', .5)) + face([[10, 0, 0], [10, 0, 9], [10, -.6, 9], [10, -.6, 0]], mix(C[7], C[1], .2));
    const arch = 'M58 0V-90Q60-118 97-134Q134-118 136-90V0Z', tiles = Array.from({ length: 36 }, (_, i) => { const x = i % 6, y = i / 6 | 0; return (x + y) % 2 ? `<rect x="${x * 30}" y="${y * 30}" width="30" height="30" fill="#D9D3F0"/>` : ''; }).join('');
    const cup = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-4-9Q-2-5-4 0H4Q2-5 4-9Z" fill="${C[7]}"/><path d="M-4-9H4" stroke="#fff" stroke-width="1.500"/><ellipse cy="1" rx="6" ry="2.200" fill="#fff"/></g>`;
    const flower = (x, y, r = 4.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C[4]}"/><circle cx="${x}" cy="${y}" r="${r * .38}" fill="${C[6]}"/>`;
    const part = {
      base: `${face([[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]], C[8])}<g transform="${FLOOR}">${tiles}</g>${face([[0, 10, 0], [10, 10, 0], [10, 10, -.6], [0, 10, -.6]], C[7])}${face([[10, 0, 0], [10, 10, 0], [10, 10, -.6], [10, 0, -.6]], mix(C[7], C[1], .3))}`,
      left: `${thick(true)}<g transform="${LEFT}">${wall(6, `<path d="M106-56V-104Q107-122 130-131Q153-122 154-104V-56Z" fill="${C[7]}"/><path data-glass d="M112-61V-103Q113-117 130-124Q147-117 148-103V-61Z" fill="#DDE3EE"/><path d="M130-124V-61M112-82H148M112-103H148" stroke="${C[1]}" stroke-width="2.200" fill="none"/><path d="M101-58H159V-51H101Z" fill="#fff"/>`)}</g>`,
      iwan: `${thick(false)}<g transform="${RIGHT}">${wall(5, `<path d="M42 0V-92Q46-130 97-149Q148-130 152-92V0Z" fill="${C[8]}"/><path d="M50 0V-91Q53-124 97-141.500Q141-124 144-91V0" fill="none" stroke="${C[7]}" stroke-width="12" stroke-dasharray="12.500 12.500"/><clipPath id="${id('in')}"><path d="${arch}"/></clipPath><g clip-path="url(#${id('in')})"><path d="${arch}" fill="${C[1]}"/><path d="${arch}" transform="translate(23 -23)" fill="${C[2]}"/><path d="M58 0H136L159-23H81Z" fill="#D9D3F0"/><g data-glass fill="${C[3]}"><path d="M108-62V-80Q110-88 119-92Q128-88 130-80V-62Z"/></g><path d="M119-92V-62M108-76H130" stroke="${C[1]}" stroke-width="1.800"/></g>`)}</g>`,
      door: `<g transform="${LEFT}"><path d="M26 0V-74Q27-97 53-107Q79-97 80-74V0Z" fill="${C[8]}"/><path d="M32 0V-73Q34-92 53-100Q72-92 74-73V0Z" fill="${C[2]}"/><path d="M53-100V0M32-62H74M32-30H74" stroke="${C[1]}" stroke-width="2" fill="none"/>${[40, 47, 59, 66].map(x => `<circle cx="${x}" cy="-54" r="1.700" fill="${C[6]}"/><circle cx="${x}" cy="-22" r="1.700" fill="${C[6]}"/>`).join('')}<circle cx="49" cy="-42" r="2.800" fill="${C[6]}"/><circle cx="57" cy="-42" r="2.800" fill="${C[6]}"/></g>`,
      rug: `<g transform="${FLOOR}"><path d="M66 82H150V166H66Z" fill="${C[3]}"/><path d="M72 88H144V160H72Z" fill="none" stroke="${C[6]}" stroke-width="3"/>${[0, 1, 2].map(i => `<path d="M108 ${92 + i * 22}L124 ${103 + i * 22}L108 ${114 + i * 22}L92 ${103 + i * 22}Z" fill="${C[[4, 6, 4][i]]}"/><path d="M108 ${97 + i * 22}L116 ${103 + i * 22}L108 ${109 + i * 22}L100 ${103 + i * 22}Z" fill="${C[2]}"/>`).join('')}<path d="${Array.from({ length: 11 }, (_, i) => `M${68 + i * 8} 166v6M${68 + i * 8} 82v-6`).join('')}" stroke="${C[6]}" stroke-width="2.400"/></g>`,
      takht: `${box(3.6, 1.1, 0, 8.4, 3.1, .5, 7)}${box(3.6, 1.1, .5, 8.4, 3.1, 1.3, 7)}${box(3.7, 1.2, 1.3, 8.3, 3, 1.7, 4)}${[4.7, 5.8, 6.9].map(x => face([[x, 3, 1.3], [x + .35, 3, 1.3], [x + .35, 3, 1.7], [x, 3, 1.7]], C[8]) + face([[x, 1.2, 1.7], [x + .35, 1.2, 1.7], [x + .35, 3, 1.7], [x, 3, 1.7]], '#FFFFFF')).join('')}${[[3.8, 2], [5.3, 6], [6.8, 2]].map(([x, k]) => box(x, 1.2, 1.7, x + 1.3, 1.6, 2.9, k)).join('')}`,
      plant: (() => { const [x, y] = at(1.5, 8.3); return `<g transform="translate(${x} ${y})"><ellipse cx="2" cy="2" rx="19" ry="6" fill="#2A2438" opacity=".18"/><path d="M0-22Q-3-52 0-72M0-30Q-14-44-20-58M0-34Q14-46 21-56" stroke="${C[7]}" stroke-width="2.600" fill="none"/>${[[-20, -60, -30], [-10, -70, -12], [2, -78, 6], [14, -68, 28], [23, -56, 44], [-24, -46, -64], [-6, -54, -30], [10, -50, 30], [20, -40, 70], [-14, -38, -60]].map(([a, b, r]) => `<ellipse cx="${a}" cy="${b}" rx="5.500" ry="11" transform="rotate(${r} ${a} ${b})" fill="${(a + b) % 4 ? C[2] : C[3]}"/>`).join('')}${flower(-15, -66) + flower(5, -84) + flower(24, -64) + flower(-3, -58, 4) + flower(14, -46, 4) + flower(-22, -42, 4)}<path d="M-13-26H13L17-4Q10 4 0 4T-17-4Z" fill="${C[7]}"/><path d="M-15-29H15V-22H-15Z" fill="${mix(C[7], '#ffffff', .25)}"/><path d="M-14-14Q0-8 14-14" stroke="${C[6]}" stroke-width="2.400" fill="none"/></g>`; })(),
      tea: (() => { const [x, y] = at(6, 6.9); return `<g transform="translate(${x} ${y})"><ellipse cx="1" cy="4" rx="29" ry="12" fill="#2A2438" opacity=".18"/><path d="M-28-12V-6Q-20 6 0 6T28-6V-12Z" fill="${mix(C[6], C[7], .5)}"/><ellipse cy="-12" rx="28" ry="12.500" fill="${C[6]}"/><ellipse cy="-12" rx="22" ry="9.300" fill="none" stroke="${C[7]}" stroke-width="1.300"/><path d="M-14-20Q-18-36-8-40H4Q14-36 10-20Q-2-14-14-20Z" fill="${C[1]}"/><path d="M9-34Q19-34 20-42" fill="none" stroke="${C[1]}" stroke-width="3.600"/><path d="M-15-36Q-26-32-16-23" fill="none" stroke="${C[1]}" stroke-width="3"/><path d="M-8-40H4L1-45H-5Z" fill="${C[4]}"/><circle cx="-2" cy="-47" r="2.200" fill="${C[6]}"/>${cup(-15, -4)}${cup(14, -9)}</g>`; })(),
    };
    const bulbs = [[143, 137], [178, 149], [214, 157], [286, 157], [322, 149], [357, 137]];
    const lantern = `<path d="M-5-4H5V2H-5Z" fill="${C[7]}"/><path d="M-17 14L0 0L17 14Z" fill="${C[7]}"/><path data-lit d="M-14 14H14L10 42H-10Z" fill="#DDE3EE"/><path d="M-14 14H14L10 42H-10ZM0 14V42M-12 28H12" fill="none" stroke="${C[1]}" stroke-width="2.200" stroke-linejoin="round"/><path d="M-13 42H13V48H-13Z" fill="${C[7]}"/>`;
    const wire = `<path d="M${P(0, 7.6, 8.7)}Q250 208 ${P(7.6, 0, 8.7)}" fill="none" stroke="${C[1]}" stroke-width="2"/>${bulbs.map(([x, y]) => `<circle data-lit cx="${x}" cy="${y}" r="5" fill="#DDE3EE" stroke="${C[1]}" stroke-width="1.500"/>`).join('')}`;
    const guide = [`M${P(0, 0, 0)}L${P(10, 0, 0)}L${P(10, 0, 9)}L${P(0, 0, 9)}Z`, `M${P(3.6, 3.1, 0)}L${P(8.4, 3.1, 0)}L${P(8.4, 1.1, 0)}L${P(8.4, 1.1, 1.7)}L${P(3.6, 1.1, 1.7)}L${P(3.6, 3.1, 1.7)}ZM${P(3.6, 3.1, 1.7)}L${P(8.4, 3.1, 1.7)}L${P(8.4, 3.1, 0)}`, `M${P(66 / 18, 82 / 18)}L${P(150 / 18, 82 / 18)}L${P(150 / 18, 166 / 18)}L${P(66 / 18, 166 / 18)}Z`];
    const svg = svgStage(stage, `<defs>${Object.entries(part).map(([k, v]) => `<g id="${id(k)}">${v}</g>`).join('')}<g id="${id('lantern')}">${lantern}</g><radialGradient id="${id('glow')}"><stop offset="0" stop-color="${C[6]}" stop-opacity=".95"/><stop offset=".34" stop-color="${C[6]}" stop-opacity=".42"/><stop offset="1" stop-color="${C[6]}" stop-opacity="0"/></radialGradient></defs>
      <rect data-sky width="${W}" height="${H}" fill="#F4EDFA"/><g data-stars opacity="0" fill="${C[6]}">${[[52, 48, 2.4], [104, 26, 1.7], [168, 40, 2], [352, 30, 2.2], [410, 62, 1.7], [456, 34, 2.4], [30, 118, 1.7], [474, 122, 2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
      <path d="M${P(0, 10.6, -.6)}L${P(10.4, 10.9, -.6)}L${P(10.9, 0, -.6)}Z" fill="#2A2438" opacity=".12"/>
      <use href="#${id('base')}"/><g data-guide fill="none" stroke="#8D849B" stroke-width="1.500" stroke-dasharray="5 5">${guide.map(d => `<path d="${d}"/>`).join('')}</g><use href="#${id('left')}"/>
      ${['iwan', 'door', 'rug', 'takht', 'plant', 'tea'].map(k => `<g data-p="${k}" style="display:none"><use href="#${id(k)}"/></g>`).join('')}
      <path data-night d="M${P(-.6, 10, 9)}L${P(-.6, -.6, 9)}L${P(10, -.6, 9)}L${P(10, -.6, 0)}L${P(10, 0, -.6)}L${P(10, 10, -.6)}L${P(0, 10, -.6)}L${P(-.6, 10, 0)}Z" fill="${C[1]}" opacity="0"/><circle data-glow cx="250" cy="184" r="150" fill="url(#${id('glow')})" opacity="0"/>
      <g data-p="lamp" style="display:none">${wire}<use href="#${id('lantern')}" x="250" y="160"/></g>`);
    const q = s => svg.querySelector(s), one = k => q(`[data-p="${k}"]`), icon = (k, box) => `<svg viewBox="${box}"><use href="#${id(k)}"/></svg>`;
    ui.tools([{ id: 'iwan', name: ['الإيوان', 'The arched hall'], next: true, svg: icon('iwan', '240 32 202 262') }, { id: 'door', name: ['الباب', 'The door'], svg: icon('door', '156 96 82 146') }, { id: 'takht', name: ['التخت', 'The bench'], svg: icon('takht', '248 184 130 114') },
      { id: 'rug', name: ['السجادة', 'The rug'], svg: icon('rug', '144 266 176 92') }, { id: 'plant', name: ['السندانة', 'The plant'], svg: icon('plant', '92 194 72 100') }, { id: 'tea', name: ['صينية الچاي', 'The tea tray'], svg: icon('tea', '200 262 68 62') },
      { id: 'lamp', name: ['الفانوس', 'The lantern'], last: true, svg: icon('lantern', '-28 -8 56 60') }]);
    const from = { iwan: [90, -46], door: [-60, -30], lamp: [0, -70] };
    return {
      async use(k) {
        ui.step(k === 'iwan' || k === 'door' ? 1 : 2);
        const g = one(k), [dx, dy] = from[k] || [0, -64];
        g.style.display = ''; g.setAttribute('opacity', 0);
        await tween(480, t => { const p = easeOut(t); g.setAttribute('opacity', clamp(t * 3)); g.setAttribute('transform', `translate(${dx * (1 - p)} ${dy * (1 - p)})`); });
        await tween(180, t => g.setAttribute('transform', `translate(0 ${-5 * Math.sin(t * Math.PI)})`));
        g.removeAttribute('transform'); g.setAttribute('opacity', 1);
      },
      async finish() {
        q('[data-guide]').remove();
        const lit = svg.querySelectorAll('[data-lit]'), glass = svg.querySelectorAll('[data-glass]');
        await tween(1100, t => {
          const e = easeOut(clamp(t * 1.15)), on = easeOut(clamp(t * 2 - .7));
          q('[data-sky]').setAttribute('fill', mix('#F4EDFA', C[1], e)); q('[data-night]').setAttribute('opacity', .16 * e); q('[data-stars]').setAttribute('opacity', e);
          q('[data-glow]').setAttribute('opacity', on); lit.forEach(x => x.setAttribute('fill', mix('#DDE3EE', C[6], on))); glass.forEach(x => x.setAttribute('fill', mix('#DDE3EE', C[6], on)));
        });
      },
    };
  },
};
