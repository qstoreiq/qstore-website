// The minaret from the home page (index.html), with the three steps under it.
import { wait, newId, svgStage } from './draw.js';

export default {
  label: ['لوحة رسم بالأرقام: منارة الحدباء وقت الغروب، نصها ملوّن', 'A paint by numbers picture of Al-Hadba minaret at sunset, half painted'],
  hint: ['اضغط اللون وكمّل اللوحة', 'Tap a color to finish the picture'],
  done: ['حلوة! هسه تخيّلها 40×50 على حايطك.', 'Lovely! Now picture it 40×50 on your wall.'],
  see: ['شوف لوحات الرسم بالأرقام', 'See paint by numbers'],
  mount(stage, ui) {
    const id = newId(), svg = svgStage(stage, `<clipPath id="${id}"><path d="M0 0H500V268H0Z"/></clipPath>
<g clip-path="url(#${id})">
<g data-n="1" class="on"><path d="M737 307A560 560 0 0 0 178 -292L178 -24A292 292 0 0 1 469 288Z"/></g>
<g data-n="1"><path d="M178 -292A560 560 0 0 0 -381 307L-113 288A292 292 0 0 1 178 -24Z"/><text x="14" y="24">1</text></g>
<g data-n="2" class="on"><path d="M469 288A292 292 0 0 0 358 38L309 101A212 212 0 0 1 389 283Z"/></g>
<g data-n="2" class="on"><path d="M358 38A292 292 0 0 0 137 -21L148 58A212 212 0 0 1 309 101Z"/></g>
<g data-n="2"><path d="M137 -21A292 292 0 0 0 -113 288L-33 283A212 212 0 0 1 148 58Z"/><text x="62" y="62">2</text></g>
<g data-n="3" class="on"><path d="M389 283A212 212 0 0 0 284 84L251 142A146 146 0 0 1 324 278Z"/></g>
<g data-n="3" class="on"><path d="M284 84A212 212 0 0 0 99 71L123 133A146 146 0 0 1 251 142Z"/></g>
<g data-n="3"><path d="M99 71A212 212 0 0 0 -9 168L49 199A146 146 0 0 1 123 133Z"/><text x="54" y="144">3</text></g>
<g data-n="3"><path d="M-9 168A212 212 0 0 0 -33 283L32 278A146 146 0 0 1 49 199Z"/><text x="11" y="198">3</text></g>
<g data-n="4" class="on"><path d="M324 278A146 146 0 0 0 218 128L203 180A92 92 0 0 1 270 274Z"/></g>
<g data-n="4" class="on"><path d="M218 128A146 146 0 0 0 88 153L121 196A92 92 0 0 1 203 180Z"/></g>
<g data-n="4"><path d="M88 153A146 146 0 0 0 32 278L86 274A92 92 0 0 1 121 196Z"/><text x="74" y="216">4</text></g>
<g data-n="5" class="on"><path d="M270 274A92 92 0 0 0 168 177L173 222A46 46 0 0 1 224 271Z"/></g>
<g data-n="5"><path d="M168 177A92 92 0 0 0 86 274L132 271A46 46 0 0 1 173 222Z"/><text x="124" y="226">5</text></g>
<g data-n="6"><path d="M132 268A46 46 0 0 1 224 268Z"/><text x="178" y="252">6</text></g>
</g>
<g data-n="7"><path d="M0 268V226H26V214H58V232H84V268Z"/><text x="40" y="253">7</text></g>
<g data-n="5"><path d="M58 268V240L77 224L96 240V268Z"/><text x="77" y="260">5</text></g>
<g data-n="7" class="on"><path d="M286 268V222H330V268Z"/></g>
<g data-n="6" class="on"><path d="M322 268V206A25 25 0 0 1 372 206V268Z"/></g>
<g data-n="2" class="on"><path d="M322 206A25 25 0 0 1 372 206Z"/></g>
<g data-n="7" class="on"><path d="M446 268V210H500V268Z"/></g>
<g data-n="5" class="on"><path d="M424 268V232H460V268Z"/></g>
<g data-n="7" class="on"><path d="M372 268L383 118H421L418 268Z"/></g>
<g data-n="5" class="on"><path d="M377 200L379 176H420L419.5 200Z"/></g>
<g data-n="5" class="on"><path d="M381 148L382 130H421L420.7 148Z"/></g>
<g data-n="1" class="on"><path d="M377 118L378 108H428L427 118Z"/></g>
<g data-n="7" class="on"><path d="M388 108L391 82H419L416.5 108Z"/></g>
<g data-n="2" class="on"><path d="M390 82A15 17 0 0 1 420.5 82Z"/></g>
<g data-n="2" class="on"><path d="M0 268H500V306Q440 296 380 306T260 306T140 306T20 306L0 304Z"/></g>
<g data-n="2"><path d="M0 268H232Q226 290 236 303Q190 298 140 306T20 306L0 304Z"/><text x="40" y="292">2</text></g>
<g data-n="6"><path d="M126 268H230Q222 286 206 296Q178 304 150 296Q134 286 126 268Z"/><text x="178" y="289">6</text></g>
<g data-n="3" class="on"><path d="M0 304L20 306Q80 316 140 306T260 306T380 306T500 306V346Q440 336 380 346T260 346T140 346T20 346L0 344Z"/></g>
<g data-n="3"><path d="M0 304L20 306Q80 316 140 306T236 303Q214 326 240 345Q200 336 140 346T20 346L0 344Z"/><text x="64" y="331">3</text></g>
<g data-n="4" class="on"><path d="M0 344L20 346Q80 356 140 346T260 346T380 346T500 346V400H0Z"/></g>
<g data-n="4"><path d="M0 344L20 346Q80 356 140 346T240 345Q206 372 232 400H0Z"/><text x="100" y="378">4</text></g>
<g class="win"><path d="M302 268V252A7 7 0 0 1 316 252V268ZM338 268V244A9 9 0 0 1 356 244V268ZM466 240V230A6 6 0 0 1 478 230V240ZM394 226V216A4.5 4.5 0 0 1 403 216V226Z"/></g>`);
    svg.classList.add('pbn');
    ui.tools([1, 2, 3, 4, 5, 6, 7].map(k => ({ id: k, name: k, number: true })));
    return { toolAt: (x, y, target) => target.closest('[data-n]:not(.on)')?.dataset.n, async use(k) { ui.step(0); await wait(120); ui.step(1); for (const cell of svg.querySelectorAll(`[data-n="${k}"]:not(.on)`)) { cell.classList.add('on'); await wait(90); } await wait(260); } };
  },
};
