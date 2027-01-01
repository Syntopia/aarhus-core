// Aarhusgaarden at the corner of Frederiksgade and Åboulevarden (1935): flats in red-brown brick over a low row of shops, a square tower with the name, a round corner to the river, and a front along it that steps back time after time with a balcony in every corner.
// Outlines, the steps and the heights are OpenStreetMap's. Windows, balconies, canopy, roof terrace and lettering are judged from five pictures on Wikimedia Commons, the roofs from the aerial photo. By rule: the sides to the yard and to Busgaden, and what the shops sell. Their names are left out.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, fillet, flat, grow, len, tools } from './marks/kit.js';
import { disc, rail } from './masonry.js';

const BRICK = hex('#9d5641'), DEEP = hex('#7c4333'), CREAM = hex('#e2d9c4'), FRAME = '#3f2826', EDGE = hex('#5d5f5e'), DARK = '#26292b', FELT = '#54575a';
const LOW = 4.05, F0 = 4.25, S = 2.78, TOP = 18.1, HIGH = 25; // the shops' canopy, the lowest flats, a storey, the eaves, the tower
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), { pen } = shop, floors = [0, 1, 2, 3, 4].map(j => F0 + j * S);
  const win = (k, u, w, n, y, { h = 1.5, sill = .78 } = {}) => { k.win(u, w, y + sill, y + sill + h, { cols: n, rows: 1, frame: FRAME, deep: .16, bar: .07 }); k.box(u - w / 2 - .04, u + w / 2 + .04, y + sill - .07, y + sill, 0, .05, DEEP, L.brick); };
  const all = (k, list) => { for (const [u, w, n, o] of list) for (const y of floors) win(k, u, w, n, y, o); };
  // a balcony of brick in front of the wall from u0 to u1; bow: the end that is rounded (-1 the first, 1 the last, 0 none)
  const ledge = (k, u0, u1, out, y, bow) => { const R = out * .92, arc = (c, a, b) => Array.from({ length: 8 }, (_, i) => { const g = a + (b - a) * i / 7; return [c + R * Math.cos(g), out - R + R * Math.sin(g)]; }), l = [[u0, 0], ...(bow < 0 ? arc(u0 + R, Math.PI, Math.PI / 2) : [[u0, out]]), ...(bow > 0 ? arc(u1 - R, Math.PI / 2, 0) : [[u1, out]]), [u1, 0]], r = l.map(p => k.plan(...p)), n = grow(r, -.14);
    for (let i = 0; i + 1 < l.length; i++) { if (len(r[i], r[i + 1]) < .05) continue; const q = t.kit(r[i], r[i + 1]); q.rect(0, q.L, y - .2, y + .98, 0, BRICK, L.brick); const b = t.kit(n[i + 1], n[i]); b.rect(0, b.L, y, y + .98, 0, DEEP, L.brick); t.belt([r[i], r[i + 1], n[i + 1], n[i]], y + .98, y + 1.04, .02, EDGE, L.stone); }
    flat(pen, r, y, hex('#77736b'), L.plaster); flat(pen, r, y - .2, hex('#7a3b2b'), L.plaster, { down: true }); };
  // the shops: a low wall, large panes in dark frames, a cream band above
  let no = 0; const shops = (k, { from = .25, to = k.L - .25, blank } = {}) => { const W = to - from, n = blank ? 0 : Math.max(0, Math.round(W / 2.9)), c = W / Math.max(1, n); for (let i = 0; i < n; i++) { const u = from + c * (i + .5), w = c - .26; if (w < .7) continue; const d = no++ % 4 === 1 && w > 1.5; k.win(u, w, d ? .06 : .36, 2.95, { lit: null, cols: w > 1.9 ? 2 : 1, rows: 1, frame: DARK, deep: .34, bar: .07 }); shop.shopfront(k, u - w / 2 - .08, u + w / 2 + .08, d ? 0 : .28, 3.02, -.36, (no * .137) % 1); } k.wall([0, k.L, -.5, 3.1], hex('#3a3c3d'), L.stone); k.wall([0, k.L, 3.1, F0], CREAM, L.plaster); if (!blank) k.box(0, k.L, 3.04, 3.12, 0, .05, hex(DARK), L.metal); };
  const brick = (k, y0 = F0, y1 = TOP) => k.wall([0, k.L, y0, y1], BRICK, L.brick);

  // ---------- the block at Frederiksgade ----------
  const NE = [-55.78, 49.41], N1 = [-63.2, 50.71], T0 = [-62.95, 52.33], T1 = [-66.26, 53.03], EAST = [[-59.07, 30.28], [-57.29, 41.57], NE];
  { const k = t.kit(NE, N1); shops(k); all(k, [[.6, 1.02, 1]]); for (const y of floors) { win(k, 5.95, 2.5, 3, y); ledge(k, 4.2, k.L, 1.5, y, -1); } brick(k); k.box(0, .07, F0, TOP, -.1, .01, DEEP, L.brick); }
  { const k = t.kit(EAST[1], NE); shops(k); all(k, [[k.L - .95, 1.7, 2], [4, 1.35, 2], [1.5, .8, 1]]); brick(k); }
  { const k = t.kit(EAST[0], EAST[1]); shops(k); all(k, [[9.9, 1.35, 2], [7.2, .8, 1], [5.3, 1.35, 2]]); for (const y of floors) { win(k, 2.2, 2.2, 3, y); ledge(k, .35, 3.9, 1.15, y, 1); } brick(k); }
  yield;
  { const k = t.kit(N1, T0); shops(k, { blank: true }); brick(k); }
  { const k = t.kit(T0, T1); shops(k); all(k, [[k.L / 2 - .1, 2.35, 3]]); k.wall([0, k.L, F0, HIGH], BRICK, L.brick); for (const [s, y] of [['AARHUS', 23.35], ['GAARDEN', 22.25]]) t.text(k, s, k.L / 2 + .02, y, .86, { ink: '#e8e8e2', font: '600 120px Futura, Avenir Next, sans-serif', o: .09, day: .15 }); }
  // the tower above the roofs
  const TW = [T0, T1, [-67.75, 48.3], [-63.95, 47.4]]; TW.forEach((a, i) => { const k = t.kit(a, TW[(i + 1) % 4]); if (!i) return; k.wall([0, k.L, i === 3 ? F0 : TOP, HIGH], BRICK, L.brick); if (i === 3) { const u = 3.3; k.slab(disc(u, 20, .62, 20), 0, .03, hex('#20262a'), L.smooth); k.ring(disc(u, 20, .55, 20), disc(u, 20, .66, 20), .03, .09, hex(FRAME), L.metal); k.box(u - .025, u + .025, 19.45, 20.55, .03, .07, hex(FRAME), L.metal); } });
  t.belt(TW, HIGH - .06, HIGH + .1, .14, EDGE); flat(pen, TW, HIGH + .1, EDGE, L.metal); t.post([-65.4, 50.4], HIGH, HIGH + 6.4, .06, '#e6e5df', L.smooth, .035); t.ball([-65.4, 50.4], HIGH + 6.45, .11, '#a5343a');
  yield;

  // ---------- the round corner and the steps along the river ----------
  const E1 = [-73.32, 56.22], bow = fillet([T1, [-66.1, 57.7], E1], [0, 2.75, 0], .45), STEPS = [[-73.02, 54.96], [-83.16, 51.95], [-82.93, 50.9], [-94.97, 47.4], [-94.65, 46.2], [-102.72, 44.06], [-102.38, 42.84], [-111.63, 40.32], [-111.18, 38.92], [-121.55, 35.85]];
  for (let i = 0; i + 1 < bow.length; i++) { const k = t.kit(bow[i], bow[i + 1]), last = i + 2 === bow.length, first = !i; if (k.L < .04) continue; if (first || last) shops(k); else { k.pane(0, k.L, .36, 2.95, -.05, 1); k.rect(0, k.L, -.5, .36, 0, hex('#3a3c3d'), L.stone); k.box(-.03, .03, .3, 3, -.05, .03, hex(DARK), L.metal); k.rect(0, k.L, 2.95, F0, 0, CREAM, L.plaster); k.box(0, k.L, 3.04, 3.12, 0, .05, hex(DARK), L.metal); }
    if (first) for (const y of floors) { const u = k.L - .72; k.win(u, .95, y + .12, y + 2.3, { cols: 1, rows: 1, frame: FRAME, deep: .14, bar: .07 }); k.box(u - .46, u + .46, y + 1.72, y + 1.78, -.14, -.07, hex(FRAME), L.metal); for (let q = 0; q < 4; q++) k.box(u - .6, u + .6, y + .36 + q * .2, y + .385 + q * .2, .1, .125, hex('#4b4e50'), L.metal); for (const s of [-.6, .6]) k.box(u + s - .015, u + s + .015, y + .3, y + 1, 0, .12, hex('#4b4e50'), L.metal); }
    if (last) all(k, [[Math.min(1.75, k.L / 2), 2.45, 4]]); brick(k); }
  yield;
  { const k = t.kit(E1, STEPS[0]); shops(k, { blank: true }); brick(k); }
  for (let i = 0; i + 1 < STEPS.length; i++) { const k = t.kit(STEPS[i], STEPS[i + 1]); if (i % 2) { shops(k, { blank: true }); brick(k); continue; } shops(k); const e = k.L; all(k, [[e < 8.6 ? 4.25 : 4.75, e < 8.6 ? .95 : 1.35, e < 8.6 ? 1 : 2], [e - 1.65, 2.45, 4], ...(i && e > 9 ? [[(5.45 + e - 2.9) / 2, .5, 1]] : [])] /* one of the steps is too short for all of them */); for (const y of floors) { win(k, 1.75, 2.2, 3, y); ledge(k, 0, 3.55, 1.12, y, 0); } brick(k); if (i === 4) yield; }
  yield;
  // ---------- the yard, Busgaden and the far end ----------
  for (const [a, b, n] of [[[-121.55, 35.85], [-114.61, 26.74], 0], [[-114.61, 26.74], [-94.08, 34.02], 1], [[-94.08, 34.02], [-94.76, 36.76], 0], [[-94.76, 36.76], [-70.65, 43.36], 1], [[-70.65, 43.36], [-69.26, 42.96], 0], [[-69.26, 42.96], [-71.12, 32.75], 1], [[-71.12, 32.75], EAST[0], 0]]) { const k = t.kit(a, b); if (n) t.rows(k, { floors: 6, y0: F0 - S, h: S, sill: .78, bay: 3.1, w: 1.5, wh: 1.4, cols: 2, rows: 1, frame: FRAME, deep: .16 }); k.wall([0, k.L, -.5, TOP], BRICK, L.brick); }
  // ---------- canopy and roofs ----------
  const RIVER = [...bow, ...STEPS, [-114.61, 26.74], [-94.08, 34.02], [-94.76, 36.76], [-70.65, 43.36], [-69.26, 42.96], [-67.75, 48.3]], CITY = [...EAST, N1, [-67.75, 48.3], [-69.26, 42.96], [-71.12, 32.75]];
  const hood = (l, out, y0, y1, col) => { const n = l.length, g = l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(n - 1, i + 1)], u = i ? [(p[0] - a[0]) / len(a, p), (p[1] - a[1]) / len(a, p)] : null, v = i < n - 1 ? [(b[0] - p[0]) / len(p, b), (b[1] - p[1]) / len(p, b)] : null, s = [(u || v)[1] + (v || u)[1], -(u || v)[0] - (v || u)[0]], k = 2 / Math.max(.6, s[0] ** 2 + s[1] ** 2); return [p[0] + s[0] * k * out, p[1] + s[1] * k * out]; }); for (let i = 0; i + 1 < n; i++) { const q = [l[i], g[i], g[i + 1], l[i + 1]], e = [V(g[i], y0), V(g[i + 1], y0), V(g[i + 1], y1), V(g[i], y1)], d = [(g[i + 1][0] - g[i][0]), (g[i + 1][1] - g[i][1])], m = Math.hypot(...d); if (m < .02) continue; pen.quad(...e, [d[1] / m, 0, d[0] / m], [0, 0, m, 0, m, y1 - y0, 0, y1 - y0], col, L.metal, 0); flat(pen, q, y1, col, L.metal); flat(pen, q, y0, hex('#d9d4c8'), L.plaster, { down: true }); } };
  hood([EAST[0], EAST[1], NE, N1], 1.15, LOW - .02, LOW + .14, EDGE); hood([T0, T1], .5, LOW, LOW + .16, EDGE); hood([...bow.slice(1)], 1.05, LOW - .2, LOW - .04, EDGE);
  for (let i = 0; i < STEPS.length; i += 2) hood([STEPS[i], STEPS[i + 1]], 1.05, LOW - .2, LOW - .04, EDGE);
  hood([...bow, ...STEPS], .42, TOP, TOP + .14, EDGE); hood([EAST[0], EAST[1], NE, N1], .22, TOP, TOP + .14, EDGE);
  flat(pen, RIVER, TOP + .135, hex(FELT), L.plaster); flat(pen, CITY, TOP + .135, hex('#77756e'), L.slab);
  rail(t, [[-58.9, 30.5], [-57.15, 41.5], [-55.75, 49.3], [-63, 50.6]].map(p => [...p, TOP + .14]), { h: 1.1, step: 1.4, col: '#6a6f72', bars: 7 });
  // the flat on the roof: white, drawn back from the terrace
  const PENT = [[-69.9, 34.9], [-62.2, 33.3], [-59.6, 46.9], [-63.9, 47.7], [-67.6, 48.2], [-68.9, 42.8]]; t.round(PENT, (k, i) => { if (i < 3) t.rows(k, { floors: 1, y0: TOP + .1, h: 2.3, sill: .15, bay: 2.9, w: 2.3, wh: 1.9, cols: 2, rows: 1, frame: '#e9e8e2', deep: .12 }); k.wall([0, k.L, TOP, 20.45], hex('#d9d7cf'), L.plaster); }); t.belt(PENT, 20.4, 20.62, .55, '#c9cbc9'); flat(pen, PENT, 20.61, hex('#4c4f51'), L.plaster);
  yield { ...shop.finish(mat, 64), lamps: [] };
}
