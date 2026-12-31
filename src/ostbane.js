// Østbanegården, the old east station (1877): red brick under slate, a middle block with a gable and three arched windows, low wings, two square towers with round windows, and a canopy on iron brackets along the platform.
// The outline is OpenStreetMap's, the towers' feet and the doors after a floor plan from the user. Heights and windows are judged from five pictures from the user and four on Wikimedia Commons. By rule: the brackets' curls. The tenant's name is left out.
import { workshop } from './workshop.js';
import { arch, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { frame, rect, tools } from './marks/kit.js';
import { arches, rose } from './masonry.js';

const BRICK = hex('#8d4a35'), PALE = hex('#a9654a'), WHITE = '#efece2', SLATE = '#5c5a55', IRON = '#2f3331', BASE = hex('#6f6961');
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), f = frame([550.49, 781.39], 1.1208), K = (a, b, c, d) => t.kit(f(a, b), f(c, d)), LEN = 43.1, D = 11.3, E = 4.7, R = 7.7;
  const win = (k, u, w = 1.35, y = .95, h = 2.25) => k.win(u, w, y, y + h, { cols: 2, rows: 4, frame: WHITE, deep: .22, bar: .06, sill: '#7a4a3a' });
  const wall = (k, h) => { k.wall([0, k.L, 0, h], BRICK, L.brick); k.box(0, k.L, 0, .5, 0, .08, BASE, L.granite); };
  const eave = (k, h) => { k.box(0, k.L, h - .5, h - .32, 0, .1, PALE, L.brick); for (let u = .3; u < k.L; u += .6) k.box(u, u + .16, h - .32, h - .06, 0, .34, hex('#4c3a30'), L.wood); };
  // ---------- the wings ----------
  for (const [a, b] of [[4.2, 11.4], [31.8, 38.9]]) { const k = K(b, D, a, D); for (const s of [-1.75, 1.75]) win(k, k.L / 2 + s); wall(k, E); eave(k, E); }
  for (const [a, b] of [[11.4, 15.6], [27.6, 31.8]]) { const k = K(b, 14.4, a, 14.4); win(k, k.L / 2); wall(k, E); k.box(0, k.L, E - .3, E + .25, 0, .22, PALE, L.brick); }
  for (const [a, b, c, d] of [[11.4, 14.4, 11.4, D], [31.8, D, 31.8, 14.4], [15.6, 17.6, 15.6, 14.4], [27.6, 14.4, 27.6, 17.6]]) { const k = K(a, b, c, d); wall(k, E); k.box(0, k.L, E - .3, E + .25, 0, .22, PALE, L.brick); }
  t.top([f(11.4, D - .5), f(31.8, D - .5), f(31.8, 14.4), f(11.4, 14.4)], E + .1, { col: SLATE, edge: 0 });
  // the platform side: windows and doors as on the plan
  { const k = K(0, 0, LEN, 0); for (const u of [2, 4.9, 7.3, 10.2, 17.4, 26.6, 29.6, 36.2, 38.5, 41.2]) win(k, u); for (const u of [13.4, 21.8, 33.7]) { k.win(u, u === 21.8 ? 2 : 1.3, .05, 3.3, { cols: 2, rows: 4, frame: WHITE, deep: .24, bar: .09 }); } win(k, 24.2); win(k, 19.6); wall(k, E); }
  // gables at the ends, each with a round window
  const slope = (R - E) / (D / 2); for (const [k, s] of [[K(0, D, 0, 0), 0], [K(LEN, 0, LEN, D), 1]]) { const m = D / 2, u = s ? 2.6 : D - 2.6; win(k, u); win(k, s ? 5 : D - 5); rose(k, m, 5.2, .62, { frame: '#3a332c', trim: '#a9654a', spokes: 4, rings: [.5] }); k.wall([[0, 0], [D, 0], [D, E], [m, R], [0, E]], BRICK, L.brick); k.box(0, D, 0, .5, 0, .08, BASE, L.granite); }
  const roof = { col: SLATE, lay: L.slate, over: .55, bare: [1, 1], trim: '#4c3a30', verge: .35 }; t.pitch(rect(f, 0, LEN, 0, D), E, R, roof);
  yield;
  // ---------- the middle block: from the street right through to the platform ----------
  const H = 8.5, T = 11.9, u0 = 15.6, u1 = 27.6, W = u1 - u0, m = W / 2;
  { const k = K(u1, 17.6, u0, 17.6); for (const u of [1.7, W - 1.7]) win(k, u, 1.5); for (const u of [4.8, W - 4.8]) k.win(u, 1.55, .05, 3.35, { cols: 2, rows: 4, frame: WHITE, deep: .25, bar: .09 });
    k.win(m, 2.3, 5.55, 7.05, { cols: 4, rows: 2, frame: WHITE, deep: .45, bar: .06 }); k.win(m, 2.3, 7.3, 7.32, { kind: 'round', cols: 4, rows: 2, frame: WHITE, deep: .45, bar: .06 }); for (const s of [-1, 1]) k.win(m + s * 3.35, 1.6, 5.5, 6.55, { kind: 'round', cols: 3, rows: 3, frame: WHITE, deep: .4, bar: .06 });
    k.wall([[0, 0], [W, 0], [W, H], [m, T], [0, H]], BRICK, L.brick); k.box(0, W, 0, .5, 0, .08, BASE, L.granite); const ring = (u, w, y0, ys, th) => k.ring(arch(u, w, y0, ys, 'round'), arch(u, w + th * 2, y0, ys, 'round'), 0, .13, PALE, L.brick); ring(m, 3.3, 5.3, 7.3, .3); for (const s of [-1, 1]) ring(m + s * 3.35, 2.3, 5.3, 6.55, .28);
    const sl = (T - H) / m; arches(k, .1, m, u => H - .15 + sl * u, PALE, { step: .62, out: .12, high: .55 }); arches(k, m, W - .1, u => H - .15 + sl * (W - u), PALE, { step: .62, out: .12, high: .55 });
    // the canopy over the doors carries a parapet of brick
    k.box(-2.2, W + 2.2, 4.05, 4.22, 0, 2.6, hex('#55544e'), L.metal); k.box(-2.3, W + 2.3, 3.92, 4.05, 2.45, 2.66, hex(IRON), L.metal); for (let u = .4; u < W; u += 2.24) k.slab([[u - .05, 3], [u + .05, 3], [u + .05, 4.05], [u - .05, 4.05]], 0, 1.5, hex(IRON), L.metal); k.box(-.9, W + .9, 4.22, 5.15, .5, .75, BRICK, L.brick); k.box(-.95, W + .95, 5.15, 5.28, .42, .83, PALE, L.brick); for (let u = -.4; u < W + .8; u += .8) k.box(u, u + .45, 4.4, 5, .75, .79, PALE, L.brick); }
  { const k = K(u0, 1.6, u1, 1.6); for (let i = 0; i < 4; i++) win(k, m + (i - 1.5) * 2.1, 1.35, 6, 1.9); for (const s of [-.95, 0, .95]) k.win(m + s, .6, 9.4, 10.3, { cols: 1, rows: 2, frame: WHITE, deep: .2 }); k.wall([[0, E], [W, E], [W, H], [m, T], [0, H]], BRICK, L.brick); }
  for (const [a, b, c, d] of [[u0, 17.6, u0, 1.6], [u1, 1.6, u1, 17.6]]) { const k = K(a, b, c, d); k.wall([0, k.L, E - .3, H], BRICK, L.brick); eave(k, H); }
  t.pitch([f(u0, 17.6), f(u0, 1.6), f(u1, 1.6), f(u1, 17.6)], H, T, { ...roof, over: .7, verge: .7 });
  // ---------- the two towers ----------
  for (const a of [-1.2, 38.9]) { const r = rect(f, a, a + 5.4, 6.6, 12), h = 9; t.round(r, (k, i) => { const c = k.L / 2; if (i === 2) { win(k, c, 1.5); rose(k, c, 6.1, .8, { frame: '#3a332c', trim: '#a9654a', tw: .3, spokes: 4, rings: [.55] }); } else if ((i === 3 && a < 0) || (i === 1 && a > 0)) { win(k, c, 1.2, 6.2, 1.5); } wall(k, h); for (const u of [0, k.L - .7]) k.box(u, u + .7, .5, h - .5, 0, .1, BRICK, L.brick); k.box(0, k.L, h - .75, h - .55, 0, .14, PALE, L.brick); eave(k, h); });
    const c = t.tent(r, h, 11.1, { col: SLATE, lay: L.slate, over: .8 }); t.post(c, 11, 12, .05, IRON); t.ball(c, 11.5, .16, IRON); t.round(r, k => k.box(-.8, k.L + .8, h - .02, h + .1, .72, .86, hex('#8d928f'), L.metal)); }
  // ---------- the canopy over the platform ----------
  { const k = K(0, 0, LEN, 0), P = 3.9, y0 = 4.35, y1 = 3.75; k.pen.quad(k.at(-.4, y1, P), k.at(LEN + .4, y1, P), k.at(LEN + .4, y0, 0), k.at(-.4, y0, 0), [k.N[0] * .15, .98, k.N[2] * .15], [0, 0, LEN, 0, LEN, P, 0, P], hex('#6f726d'), L.metal, 0); k.pen.quad(k.at(-.4, y0 - .12, 0), k.at(LEN + .4, y0 - .12, 0), k.at(LEN + .4, y1 - .12, P), k.at(-.4, y1 - .12, P), [0, -1, 0], [0, 0, LEN, 0, LEN, P, 0, P], hex('#cfc8b6'), L.wood, 0); k.box(-.4, LEN + .4, y1 - .3, y1 + .06, P - .08, P + .05, hex(IRON), L.metal);
    for (let i = 0; i < 9; i++) { const u = 1.4 + i * (LEN - 2.8) / 8, p = f(u, -2.9), q = o => [...f(u, -o), 0]; t.post(p, 0, 3.75, .09, IRON); t.post(p, 0, .5, .16, IRON); for (const [o, y] of [[1.7, 3.85], [3.75, 3.6]]) t.rod([p[0], p[1], 2.75], [q(o)[0], q(o)[1], y], .035, IRON, 5); t.bar([...f(u, 0), 4.1], [...f(u, -P), 3.62], .08, .14, IRON); t.stop(...p, .16); t.rod([...f(u - .9, -2.9), 3.66], [p[0], p[1], 2.8], .03, IRON, 5); t.rod([...f(u + .9, -2.9), 3.66], [p[0], p[1], 2.8], .03, IRON, 5); } }
  for (const [u, v] of [[8, 8.2], [35, 8.2], [19, 9]]) t.stack(f(u, v), u === 19 ? 9.5 : 5.8, u === 19 ? 12.6 : 8.6, { a: f.a, w: .8, d: .6, col: '#8d4a35', lay: L.brick });
  yield { ...shop.finish(mat, 64), lamps: [] };
}
