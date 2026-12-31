// Mengel Tower at Nørreport: a slender block of flats of red brick, folded like a screen, each fold with a top of its own height and a slot of dark glass at its edge; at the northern end the ground floor is open below.
// The outline is OpenStreetMap's. The city model is older than the house, so its height is judged from seven open pictures against the houses beside it. By rule: which fold has the rough brick, where the small windows sit, the balconies' exact shape.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat, grow, mid, rise, tools } from './marks/kit.js';
import { rail } from './masonry.js';
const RED = hex('#a3604c'), ROUGH = hex('#8a4a39'), DARK = hex('#2a2d2f'), H = 3.02;
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, rise(194.6, 700)), { pen } = shop; shop.own([716668270], () => true);
  const M = [[190.3, 708.8], [182.9, 698.5], [188, 693.9], [184.7, 691.1], [188.1, 688.4], [190.9, 692], [195.9, 693.9], [192.6, 696.1], [194.6, 699.7]], roof = 23.4;
  // one fold: a wall from a to b that may run past its corners as a fin, with a sloping top. slot: [from, to] of glass; holes: small windows along u
  const fold = (a, b, y0, y1, { from = 0, past = 0, slot, tiny, rough = false, foot = -1.5 } = {}) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], k = t.kit([a[0] - e[0] * from, a[1] - e[1] * from], [b[0] + e[0] * past, b[1] + e[1] * past]), Y = u => y0 + (y1 - y0) * u / k.L, col = rough ? ROUGH : RED;
    if (tiny) for (let j = 1; j < 7; j++) k.win(k.L * tiny + (j % 3 - 1) * .12, .22, j * H + 1, j * H + 2.05, { cols: 1, rows: 1, frame: '#26292b', deep: .3, bar: .03 });
    const cut = slot ? [[0, slot[0]], [slot[1], k.L]] : [[0, k.L]]; for (const [p, q] of cut) if (q - p > .05) { k.wall([[p, foot], [q, foot], [q, Y(q)], [p, Y(p)]], col, L.brick); const g = t.kit(k.plan(q, -.34), k.plan(p, -.34)); g.poly([[0, roof - .4], [g.L, roof - .4], [g.L, Y(p)], [0, Y(q)]], [], 0, col, L.brick); for (const [x, s] of [[p, 0], [q, 1]]) { const w = s ? t.kit(k.plan(x, 0), k.plan(x, -.34)) : t.kit(k.plan(x, -.34), k.plan(x, 0)); w.rect(0, w.L, foot, Y(x), 0, col, L.brick); } k.strip([p, Y(p) + .05], [q, Y(q) + .05], .16, -.4, .1, DARK, L.metal); if (rough) for (let y = Math.max(foot, .2), j = 0; y < Math.min(Y(p), Y(q)) - .2; y += .26, j++) for (let u = p + (j % 2) * .24 + .05; u < q - .25; u += .48) k.box(u, u + .24, y, y + .1, 0, .04, col, L.brick); }
    if (slot) { const [p, q] = slot; k.pane(p, q, .1, Math.min(Y(p), Y(q)) - .3, -.16, 1); for (let y = .1; y < Y(p) - .4; y += H) k.box(p, q, y - .05, y + .3, -.16, -.08, DARK, L.metal); k.box(p, q, Y(p) - .45, Y(p) - .1, -.3, 0, DARK, L.metal); } return k; };
  // the south-east, from left to right as one sees it from Nørreport
  fold(M[3], M[4], 24.2, 23.6, { past: .5 }); fold(M[4], M[5], 23.8, 24.6, { slot: [.35, 1.35], tiny: .75 }); fold(M[5], M[6], 25.6, 27.2, { past: .4, slot: [4.05, 4.95] }); fold(M[6], M[7], 26.4, 26, { slot: [.9, 3.5] }); fold(M[7], M[8], 26.6, 26.2, { from: .5, past: 0, slot: [1.05, 1.75], tiny: .75 });
  { const c = mid(M[8], M[0], .56); fold(M[8], c, 26.2, 25.2, { tiny: .55 }); fold(c, M[0], 27.6, 28, { foot: 3.1, rough: true, slot: [3.4, 4.1] }); const inn = [[c[0] - 2.6, c[1] + .6], [M[0][0] - 1.2, M[0][1] - 1.6]], q = t.kit(...inn); q.pane(.3, q.L - .3, .1, 2.8, .02, .8); q.rect(0, q.L, -1.5, 3.1, 0, DARK, L.metal); t.under([c, M[0], inn[1], inn[0]], 3.1, '#8f8a82', L.plaster); const w = t.kit(c, inn[0]); w.rect(0, w.L, -1.5, 3.1, 0, RED, L.brick); t.post(mid(c, M[0], .93), -1, 3.1, .16, '#8f8a82', L.plaster); }
  // the side against the row of houses, and the back with its balconies
  fold(M[0], M[1], 26.6, 25.6); fold(M[1], M[2], 25.4, 26.4, { past: 0, slot: [2.3, 5.9] }); fold(M[2], M[3], 24.8, 24.2, { slot: [.8, 3.3], past: .4 }); yield;
  for (let j = 1; j < 8; j++) { const y = j * H, p = [mid(M[1], M[2], .3), mid(M[1], M[2], .98), mid(M[2], M[3], .93), [184.4, 694.6]]; if (j % 3 === 2) p[3] = [184.9, 694]; t.slabOf(p, y - .2, y, '#c9c4ba', L.plaster); t.under(p, y - .2, '#a08670', L.wood); rail(t, [p[2], p[3], p[0]].map(q => [...q, y]), { h: 1.1, col: '#8d9294', bars: 1, step: .14 }); }
  // the roof: a flat terrace behind the walls, and a top storey of glass set back
  flat(pen, M, t.z + roof, hex('#6a6c6d'), L.slab); { const r = grow([M[0], M[1], M[2], M[7], M[8]], -1); t.round(r, k => { k.pane(.1, k.L - .1, roof + .1, roof + 2.3, .02, 1); k.rect(0, k.L, roof, roof + 2.5, 0, DARK, L.metal); }); t.top(r, roof + 2.5, { col: '#4a4d4f', edge: .15, rim: '#2a2d2f' }); }
  yield { ...shop.finish(mat, 40), lamps: [] };
}
