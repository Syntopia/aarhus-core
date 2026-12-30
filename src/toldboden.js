// Toldboden (Hack Kampmann, 1898) at the harbour: a broad tower with a steep roof between two eight-sided corner towers, wings with rows of dormers, and the low warehouses towards Skolebakken.
// Outlines, heights and the places of the dormers are OpenStreetMap's. Windows, stonework, colours and the curve of the pointed roofs are judged from a picture on Wikimedia Commons (Stan Shebs, CC BY-SA 3.0) and four on Mapillary (beer119, tryl, CC BY-SA). By rule: the courtyard sides.
import { workshop } from './workshop.js';
import { face, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, flat } from './shapes.js';
import { tools } from './marks/kit.js';
import { laidOn, turned } from './masonry.js';

const WALL = '#7d4336', BRICK = hex(WALL), DARK = hex('#57332c'), STONE = hex('#b5ac99'), GRANITE = hex('#77736d'), SLATE = '#40444a', S = hex(SLATE), COPPER = hex('#5fa08a'), WHITE = '#e6e2d6', YELLOW = '#d8cda6';

export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen, B } = shop, t = tools(shop, 0);
  const win = (k, u, w, y, h, o = {}) => k.win(u, w, y, y + h - (o.kind === 'low' ? w * .21 : 0), { kind: 'flat', cols: 2, rows: 3, frame: WHITE, sill: '#8d8779', deep: .18, bar: .07, ...o });
  // a small gabled dormer: k the wall below, u its middle, y its foot, o how far in front of the wall
  const dormer = (k, u, y, o, w = 1.5, h = .95, up = 1.15) => { k.slab([[u - w / 2, y], [u + w / 2, y], [u + w / 2, y + h], [u, y + h + up], [u - w / 2, y + h]], o - 2.4, o, hex(WHITE), L.smooth); const e = .16, tip = y + h + up + .1; for (const s of [-1, 1]) { const a = [u + s * (w / 2 + e), y + h - e * 1.4], p = [k.at(...a, o + .14), k.at(...a, o - 2.6), k.at(u, tip, o - 2.6), k.at(u, tip, o + .14)]; s > 0 ? face(pen, ...p, S, L.slate) : face(pen, p[1], p[0], p[3], p[2], S, L.slate); } k.pane(u - w / 2 + .2, u + w / 2 - .2, y + .15, y + h - .05, o + .02, 1); k.box(u - .035, u + .035, y + .15, y + h - .05, o + .02, o + .06, hex(WHITE)); k.box(u - w / 2 + .2, u + w / 2 - .2, y + .5, y + .55, o + .02, o + .06, hex(WHITE)); };
  const base = k => { k.box(0, k.L, 0, .75, 0, .12, GRANITE, L.granite); k.box(0, k.L, 3.95, 4.15, 0, .07, STONE, L.stone); k.box(0, k.L, 6.72, 7, 0, .22, DARK, L.brick); };
  const wing = (r, side) => t.round(r, (k, i) => { if (i === 0 || i === 2) { const n = Math.round(k.L / 2.45), c = k.L / n; for (let j = 0; j < n; j++) { win(k, c * (j + .5), 1.35, 1.35, 2.2, { rows: 4 }); win(k, c * (j + .5), 1.2, 4.75, 1.55); } } else if (i === side) for (const u of [2.4, 5.6, 8.7, 11.8, 15]) { win(k, u, 1.15, 1.5, 1.7, { kind: 'low' }); win(k, u, 1.05, 4.7, 1.45, { kind: 'low' }); } k.wall([0, k.L, 0, 7], BRICK, L.brick); base(k); });
  const roof = (r, eave, ridge, o = {}) => t.pitch(r, eave, ridge, { col: SLATE, lay: L.slate, over: .45, verge: .2, wall: WALL, trim: YELLOW, ...o });

  // ---------- the two wings, their dormers where the map has them ----------
  const south = [[351.9, -75.24], [369.7, -51.36], [355.72, -40.94], [337.92, -64.82]], north = [[367.13, -20.98], [346.65, -1.55], [334.4, -14.46], [354.88, -33.89]];
  wing(south, -1); wing(north, 1); roof(south, 7, 12.6, { hips: [0, 6.5] }); roof(north, 7, 12.6, { hips: [6.5, 0] });
  for (const [r, ids] of [[south, [1013135423, 1013135434]], [north, [1013135435, 1013135447]]]) { const [a, b, c, d] = r, front = t.kit(a, b), back = t.kit(c, d); for (let id = ids[0]; id <= ids[1]; id++) { const h = B(id); if (!h) continue; for (const k of [front, back]) { const x = h.c[0] - k.a[0], y = h.c[1] - k.a[1], u = x * k.d[0] + y * k.d[1], o = x * k.N[0] - y * k.N[2]; if (o > -4.5) dormer(k, u, 7.55, Math.min(-.25, o + .95)); } } }
  { const k = t.kit(north[1], north[2]); for (const u of [5.6, 8.85, 12.1]) laidOn(k, u, 1.05, 7.7, 9.1, WHITE); laidOn(k, 8.85, .8, 10.1, 11, WHITE, { rows: 2 }); const q = t.kit(north[0], north[1]); shop.ivy(q, 13, 27.6, .3, 6.9, (u, v) => Math.min(1, (27.6 - u) * .35) * Math.min(1, (u - 12.5) * .3) * (.75 - .03 * v), 7); }
  for (const [x, y] of [[361.5, -60.2], [348.4, -13.2]]) t.stack([x, y], 9.5, 14.2, { a: .8, w: 1.7, d: .8, col: WALL, lay: L.brick });
  yield;

  // ---------- the tower ----------
  const out = [[354.08, -42.88], [368.91, -41.52], [367.93, -30.79], [353.05, -32.19]], mid = [361, -36.85], tow = out.map(p => { const x = p[0] - mid[0], y = p[1] - mid[1], l = Math.hypot(x, y); return [mid[0] + x * (1 - 1.35 / l), mid[1] + y * (1 - 1.35 / l)]; }), E = 15.1;
  t.round(tow, (k, i) => { const m = k.L / 2, low = i === 1 ? 0 : 6; if (i === 1) { for (const s of [-1, 1]) { win(k, m + s * 2.95, .85, 1.7, 1.35); win(k, m + s * 2.95, .85, 4.9, 1.35); win(k, m + s * .98, 1.35, .35, 2.9, { frame: '#4a3226', trim: '#b5ac99', tw: .28, tlay: L.stone, sill: undefined, rows: 4 }); } win(k, m, 1.9, 5.1, 2.6, { kind: 'round', cols: 4, rows: 5, trim: '#c3bba8', tw: .42, tlay: L.stone }); k.box(m - 1.9, m + 1.9, 4.2, 4.5, 0, .9, STONE, L.stone); k.box(m - 1.9, m + 1.9, 4.5, 5.2, .75, .9, STONE, L.stone); for (const s of [-1, 1]) { k.box(m + s * 1.85 - .13, m + s * 1.85 + .13, 4.5, 5.2, 0, .8, STONE, L.stone); k.box(m + s * 2.05 - .2, m + s * 2.05 + .2, 0, 4.2, 0, .35, STONE, L.stone); } }
    for (const s of [-1, 1]) for (const y of [8.4, 10.75]) win(k, m + s * 2.6, .85, y, 1.25, { cols: 2, rows: 2 }); for (let j = 0; j < 8; j++) win(k, m + (j - 3.5) * .78 + Math.sign(j - 3.5) * .15, .56, 13.25, 1.15, { cols: 1, rows: 3, sill: undefined }); k.wall([0, k.L, low, E], BRICK, L.brick); k.box(0, k.L, 12.85, 13.08, 0, .1, STONE, L.stone); k.box(0, k.L, 14.5, 14.75, 0, .12, STONE, L.stone); if (!low) k.box(0, k.L, 0, .75, 0, .1, GRANITE, L.granite); });
  { const g = (s, z) => out.map(p => V([mid[0] + (p[0] - mid[0]) * s, mid[1] + (p[1] - mid[1]) * s], z)), a = g(1.04, E - .1), b = g(.8, E + 2.6), r0 = V([359.35, -37], 26.4), r1 = V([362.65, -36.7], 26.4), ends = [[r0, r1], [r1, r1], [r1, r0], [r0, r0]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(pen, a[i], a[j], b[j], b[i], S, L.slate); face(pen, b[i], b[j], ends[i][1], ends[i][0], S, L.slate); } flat(pen, out.map(p => [mid[0] + (p[0] - mid[0]) * 1.04, mid[1] + (p[1] - mid[1]) * 1.04]), E - .12, hex(YELLOW), L.wood, { down: true });
    const k = t.kit(tow[1], tow[2]); dormer(k, k.L / 2, E + 1.7, -.1, 1.5, 1.2, 1.7); for (const p of [[359.35, -37], [362.65, -36.7]]) turned(pen, p, [[.2, 26.2], [.14, 27], [.26, 27.2], [.03, 28.2]], 8, 0, COPPER); turned(pen, [361, -36.85], [[.09, 26.2, hex('#e8e8e4')], [.04, 37]], 8, 0, hex('#e8e8e4')); }

  // ---------- the corner towers ----------
  for (const [c, r, turn] of [[[369.15, -49], 5.15, -.55], [[367.3, -23.85], 5, .35]]) { const ring = t.circle(c, r, 8, turn + Math.PI / 8); t.round(ring, k => { const m = k.L / 2; for (const s of [-.62, .62]) { win(k, m + s, .85, 1.35, 2.1, { cols: 1, rows: 4 }); win(k, m + s, .85, 4.75, 1.5, { cols: 1 }); } k.wall([0, k.L, 0, 7], BRICK, L.brick); base(k); }); turned(pen, c, [[r + .55, 6.85], [r - .75, 8.3], [r * .56, 10.6], [r * .27, 13], [.1, 15.1]], 8, turn + Math.PI / 8, S, L.slate); flat(pen, t.circle(c, r + .55, 8, turn + Math.PI / 8), 6.84, hex(YELLOW), L.wood, { down: true }); turned(pen, c, [[.34, 14.4], [.16, 15.2], [.24, 15.4], [.03, 17.2]], 8, 0, COPPER); }
  // the low part the tower stands on: its walls close the gaps to the corner towers and, behind, between the wings
  for (const [a, b, us] of [[[368.95, -45.2], tow[1], [2.9]], [tow[2], [367.05, -27.4], [1.75]], [out[3], out[0], [1.9, 4.2, 6.5, 8.8]]]) { const k = t.kit(a, b); for (const u of us) { win(k, u, .85, 1.35, 2.1, { cols: 1, rows: 4 }); win(k, u, .85, 4.75, 1.5, { cols: 1 }); } k.wall([0, k.L, 0, 7.05], BRICK, L.brick); base(k); }
  flat(pen, B(1013135461).r[0], 7.05, hex('#4a4c4e'), L.slate); flat(pen, [[363, -46.3], [369.7, -51.4], [368.95, -45.2], tow[1], tow[2], [367.05, -27.4], [367.1, -21], [361.2, -27.2]], 7.05, hex('#4a4c4e'), L.slate);
  yield;

  // ---------- the low warehouses: four roofs that meet in one point ----------
  const barns = [{ r: [[320.2, -86.2], [335.1, -87.1], [336.3, -66.95], [321.47, -66.07]], gable: 3 }, { r: [[327.09, -84.9], [338.33, -93.32], [350.34, -77.31], [339.1, -68.89]], gable: 1 }, { r: [[346.2, -82.8], [351.9, -75.24], [337.89, -64.73], [332.2, -72.3]] }, { r: [[335.47, -94.31], [341.35, -78.53], [326.4, -72.95], [320.52, -88.73]], gable: 3 }];
  for (const { r, gable } of barns) { t.round(r, (k, i) => { const wide = i === gable, n = Math.max(2, Math.round(k.L / (wide ? 3.6 : 3))); for (let j = 0; j < n; j++) win(k, k.L * (j + .5) / n, .95, 1.3, 1.75, { kind: 'low', rows: 4 }); k.wall([0, k.L, 0, 4], BRICK, L.brick); k.box(0, k.L, 0, .5, 0, .1, GRANITE, L.granite); if (wide) { for (const s of [-3.6, 0, 3.6]) laidOn(k, k.L / 2 + s, .95, 5.2, 6.7, WHITE); laidOn(k, k.L / 2, .8, 8.2, 9.3, WHITE, { rows: 2 }); } }); roof(r, 4, 11.4, { over: .5, verge: .3 }); }
  // the yard towards Skolebakken: a wall with gates under a pale eave
  { const r = B(1013135450).r[0]; t.round(r, k => { const n = Math.round(k.L / 4.6); for (let i = 0; i < n; i++) k.win(k.L * (i + .5) / n, 2, .15, 2.55, { lit: null, cols: 1, rows: 1, frame: '#4d3a2c', deep: .2 }); if (n) for (let i = 0; i < n; i++) k.rect(k.L * (i + .5) / n - 1.05, k.L * (i + .5) / n + 1.05, .1, 2.6, -.19, hex('#5b4632'), L.wood); k.wall([0, k.L, 0, 3.5], BRICK, L.brick); k.box(0, k.L, 3.3, 3.55, 0, .45, hex(YELLOW), L.wood); }); flat(pen, r, 3.56, hex('#53565a'), L.slate); }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
