// Mejlborg (1898) between Mejlgade and Kystvejen: red brick with bands of yellow, stepped gables, stone oriels, and a tower with an onion and two lanterns.
// The outline is OpenStreetMap's. Storeys, windows, gables and the tower's height are judged from five pictures on Wikimedia Commons (RhinoMind, Gardar Rurak, Villy Fink Isaksen, CC BY-SA). By rule: the sides towards the yard and the roof windows.
import { workshop } from './workshop.js';
import { face, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, flat } from './shapes.js';
import { tools } from './marks/kit.js';
import { arches, steps, turned } from './masonry.js';

const BRICK = hex('#9c4b36'), YELLOW = '#a8956c', DARK = hex('#4b403a'), STONE = hex('#b3a88e'), LEAD = hex('#737b82'), SLATE = '#43474c', FRAME = '#4c2a26';
const A = [476.04, 628.56], E = [496.38, 688.53], W0 = [477.02, 698.62], M1 = [464.11, 678.32], G = 5.3, S = 3.75, EAVE = G + 3 * S, RIDGE = 23.4, DEEP = 10.8;

export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen } = shop, t = tools(shop, 0), b = shop.B(636008744), east = t.kit(A, E), north = t.kit(E, W0), west = t.kit(W0, M1);
  // ---------- one column of windows, and what runs along a front ----------
  const win = (k, u, w, y, h, kind = 'low', o = {}) => k.win(u, w, y, y + h - (kind === 'low' ? w * .21 : kind === 'round' ? w / 2 : 0), { kind, cols: 2, rows: 3, frame: FRAME, trim: YELLOW, tw: .2, tlay: L.brick, sill: '#5a4e45', deep: .2, bar: .07, ...o });
  const bay = (k, u, w = 1.45, from = 0) => { if (from < 1) { win(k, u, w, 1.9, 2.5, 'round', { rows: 2, trim: '#7f3b2c' }); k.win(u, w * .85, .22, .62, { kind: 'low', cols: 2, rows: 1, frame: FRAME, deep: .25 }); } for (let j = 0; j < 3; j++) win(k, u, w, G + .75 + j * S, 2.35); };
  const bands = (k, u0, u1) => { k.box(u0, u1, 0, 1.25, 0, .1, hex('#7c4335'), L.brick); k.box(u0, u1, 1.25, 1.4, 0, .16, DARK, L.stone); k.box(u0, u1, G - .32, G, 0, .2, DARK, L.stone); for (let j = 0; j < 3; j++) for (const y of [.95, 1.95]) k.box(u0, u1, G + j * S + y, G + j * S + y + .09, 0, .025, hex(YELLOW), L.brick); k.box(u0, u1, EAVE - .22, EAVE + .02, 0, .3, DARK, L.stone); arches(k, u0, u1, EAVE - .22, hex('#8a4030'), { step: .6, out: .14, high: .5 }); };
  // an oriel of stone with windows on three sides, from storey a to storey z
  const oriel = (k, u, a, z) => { const y0 = G + a * S + .2, y1 = G + z * S - .1, P = [[-1.35, 0], [-.85, .85], [.85, .85], [1.35, 0]].map(([x, o]) => k.plan(u + x, o)), low = k.plan(u, .05); for (let i = 0; i < 3; i++) { const q = t.kit(P[i], P[i + 1]), m = q.L / 2; for (let j = a; j < z; j++) { const y = G + j * S; for (const [h0, h1] of [[y + .95, y + 2.3], [y + 2.42, y + 3.05]]) q.win(m, q.L - .34, h0, h1, { cols: i === 1 ? 2 : 1, rows: 1, frame: FRAME, deep: .12, bar: .07 }); q.box(0, q.L, y + 3.2, y + 3.4, 0, .1, DARK, L.stone); } q.wall([0, q.L, y0, y1], STONE, L.stone); q.box(0, q.L, y0 - .02, y0 + .2, 0, .12, DARK, L.stone); q.box(0, q.L, y1 - .1, y1 + .12, 0, .16, DARK, L.stone); for (let j = 0, n = i === 1 ? 6 : 3; j < n; j++) { const c = q.L * (j + .5) / n; q.box(c - .06, c + .06, y1 + .12, y1 + .72, -.12, 0, STONE, L.stone); } q.box(0, q.L, y1 + .72, y1 + .86, -.16, .06, STONE, L.stone);
    face(pen, V(low, y0 - 1), V(low, y0 - 1), V(P[i + 1], y0), V(P[i], y0), STONE, L.stone); } flat(pen, P, y1 + .1, LEAD, L.metal); };
  // a stepped gable over the middle u, with its windows
  const gable = (k, u, w, top, n) => { const m = w / 2; for (const [x, y, ww, h] of [[-m * .42, EAVE + .8, 1, 1.7], [m * .42, EAVE + .8, 1, 1.7], [-.55, EAVE + 3.7, .75, 1.2], [.55, EAVE + 3.7, .75, 1.2]]) if (y + h < top - 1.2) win(k, u + x, ww, y, h, 'low', { rows: 2, sill: undefined }); k.box(u - m * .7, u + m * .7, EAVE + 2.95, EAVE + 3.05, 0, .03, hex(YELLOW), L.brick); const p = steps(k, u - m, u + m, EAVE, top, n, BRICK, DARK), c = k.plan(u, -.2); turned(pen, c, [[.16, top + .1], [.13, top + .7], [.24, top + .85], [.22, top + 1.1], [.02, top + 1.35]], 8, 0, STONE, L.stone); return p; };
  const front = (k, u0, u1, y1, extra = []) => k.wall([[u0, 0], [u1, 0], ...(extra.length ? extra : [[u1, y1], [u0, y1]])], BRICK, L.brick);

  // ---------- Kystvejen: three gables with two plain stretches between ----------
  const g = [[4.9, 8.8, 23.2, 7], [30.6, 8.8, 23.2, 7], [east.L - DEEP / 2, DEEP, 25, 8]];
  const poly = [[0, 0], [east.L, 0]]; for (const [u, w, top, n] of [...g].reverse()) poly.push(...gable(east, u, w, top, n)); poly.push([0, EAVE]);
  for (const [u, w] of g) { for (const s of [-1, 1]) bay(east, u + s * w * .33, 1.35); win(east, u, 1.6, 1.9, 2.5, 'round', { rows: 2, trim: '#7f3b2c' }); } for (const [a, z] of [[g[0][0] + 4.4, g[1][0] - 4.4], [g[1][0] + 4.4, g[2][0] - DEEP / 2]]) { const n = 5, c = (z - a) / n; for (let i = 0; i < n; i++) if (i !== 2) bay(east, a + c * (i + .5)); else { win(east, a + c * 2.5, 1.45, 1.9, 2.5, 'round', { rows: 2, trim: '#7f3b2c' }); win(east, a + c * 2.5, 1.45, G + 2 * S + .75, 2.35); } }
  east.wall(poly, BRICK, L.brick); bands(east, 0, east.L); for (const [u] of g) oriel(east, u, 0, 3); for (const [a, z] of [[g[0][0] + 4.4, g[1][0] - 4.4], [g[1][0] + 4.4, g[2][0] - DEEP / 2]]) oriel(east, (a + z) / 2, 0, 2);
  yield;

  // ---------- the front towards the north, and the one in Mejlgade ----------
  for (const u of [2.3, 5.4, 16.2, 19.4]) bay(north, u, 1.55); front(north, 0, north.L, EAVE); bands(north, 0, 7.8); bands(north, 13.8, north.L);
  { const n = 7, c = west.L / n, p = gable(west, DEEP / 2, DEEP, 25, 8); for (let i = 0; i < n; i++) bay(west, c * (i + .5), 1.4); west.wall([[0, 0], [west.L, 0], [west.L, EAVE], ...p], BRICK, L.brick); bands(west, 0, west.L); }
  // the low wall with balusters on either side of the door
  for (const [u0, u1] of [[.2, 7.6], [14.1, north.L - .2]]) { north.box(u0, u1, 0, .42, 1.35, 1.65, STONE, L.stone); north.box(u0, u1, .92, 1.06, 1.32, 1.68, STONE, L.stone); for (let u = u0 + .15; u < u1; u += .36) { const p = north.plan(u, 1.5); turned(pen, p, [[.06, .42], [.1, .6], [.05, .82], [.08, .92]], 6, 0, STONE, L.stone); } for (let u = u0 + .4; u < u1; u += .9) t.stop(...north.plan(u, 1.5), .4); }

  // ---------- the tower ----------
  const c = north.plan(10.8, -.45), out = Math.atan2(-north.N[2], north.N[0]), ap = 2.85, R = ap / Math.cos(Math.PI / 8), oct = Array.from({ length: 8 }, (_, i) => [c[0] + R * Math.cos(out + Math.PI / 8 + (i - 4) * Math.PI / 4), c[1] + R * Math.sin(out + Math.PI / 8 + (i - 4) * Math.PI / 4)]), BR = 22.4;
  t.round(oct, (k, i) => { const d = Math.abs(i - 3), near = d < 3, m = k.L / 2; if (near) for (let j = d ? 0 : 1; j < 3; j++) win(k, m, 1.05, G + .75 + j * S, 2.35, 'low', { cols: 2 }); win(k, m, 1.05, EAVE + 1.35, 2.3, 'round', { cols: 2 }); k.wall([0, k.L, near ? 0 : EAVE - 1, BR], BRICK, L.brick); if (near) { k.box(0, k.L, 0, 1.25, 0, .08, hex('#7c4335'), L.brick); k.box(0, k.L, G - .32, G, 0, .16, DARK, L.stone); for (let j = 0; j < 3; j++) k.box(0, k.L, G + j * S + .95, G + j * S + 1.04, 0, .02, hex(YELLOW), L.brick); } k.box(0, k.L, EAVE + .7, EAVE + .9, 0, .1, hex(YELLOW), L.brick); arches(k, 0, k.L, BR, hex('#8a4030'), { step: .48, out: .2, high: .7 }); });
  const turn = out + Math.PI / 8, n8 = rows => turned(pen, c, rows, 8, turn, LEAD);
  n8([[3.2, BR], [3.75, BR + .35], [3.8, BR + .6], [3.95, BR + 1.1], [3.8, BR + 1.7], [3.2, BR + 2.5], [2.2, BR + 3.2], [1.65, BR + 3.7], [1.6, BR + 4.2]]); flat(pen, oct, BR + .02, DARK, L.metal, { down: true });
  // a lantern: eight posts with openings between them, a small onion on top
  const lantern = (z0, h, r) => { for (let i = 0; i < 8; i++) { const a = turn + i * Math.PI / 4; turned(pen, [c[0] + r * .93 * Math.cos(a), c[1] + r * .93 * Math.sin(a)], [[r * .13, z0], [r * .13, z0 + h]], 5, a, LEAD); } turned(pen, c, [[r * .5, z0], [r * .5, z0 + h]], 8, turn, hex('#2a2d30')); turned(pen, c, [[r, z0 + h * .8], [r, z0 + h]], 8, turn, LEAD); };
  const Z = BR + 4.2; lantern(Z, 2.3, 1.55); n8([[1.7, Z + 2.3], [2.05, Z + 2.6], [2.1, Z + 2.95], [1.7, Z + 3.5], [1.15, Z + 4], [1, Z + 4.4]]); lantern(Z + 4.4, 1.6, .98); n8([[1.05, Z + 6], [1.35, Z + 6.3], [1.3, Z + 6.8], [.75, Z + 7.5], [.3, Z + 8.2], [.16, Z + 11], [.03, Z + 14]]); turned(pen, c, [[.03, Z + 11.4], [.3, Z + 11.65], [.03, Z + 11.95]], 8, 0, LEAD); t.bar([c[0] - .5, c[1], Z + 13.3], [c[0] + .55, c[1], Z + 13.3], .04, .4, '#5f666b');

  // ---------- the door ----------
  { const k = t.kit(north.plan(9, 2.95), north.plan(12.6, 2.95)), m = k.L / 2; k.win(m, 1.9, .55, 2.9, { kind: 'round', lit: null, cols: 1, rows: 1, frame: '#3d2418', deep: .6 }); k.rect(m - 1, m + 1, .5, 4, -.62, hex('#5a3320'), L.wood); k.pane(m - .45, m + .45, 1.5, 2.8, -.58, 1); k.pane(m - .75, m + .75, 3.05, 3.6, -.58, 1); k.box(m - .03, m + .03, .5, 1.5, -.62, -.55, hex('#2f1a10')); k.wall([0, k.L, 0, 5.1], STONE, L.stone); for (const e of [0, k.L]) t.side(k, e, 0, 10, -1.2, 0, STONE, L.stone);
    for (const s of [-1, 1]) { const o = k.plan(m + s * 1.45, .32); turned(pen, o, [[.36, 0], [.36, .75, hex('#6b6963')], [.3, .8], [.22, .95], [.2, 3.9], [.32, 4.15], [.32, 4.3]], 12, 0, STONE, L.stone); k.box(m + s * 1.45 - .3, m + s * 1.45 + .3, 4.3, 5.05, 0, .55, STONE, L.stone); } k.box(-.1, k.L + .1, 5.05, 5.35, -.3, .7, DARK, L.stone); t.text(k, 'Mejlborg.', m, 4.62, .5, { ink: '#5b5344', wide: 2.1 });
    win(k, m, 1.5, 5.9, 2.4, 'flat', { trim: '#c2b89d', tlay: L.stone }); k.wall([[0, 5.1], [k.L, 5.1], [k.L, 8.8], [m, 10.1], [0, 8.8]], BRICK, L.brick); for (const s of [-1, 1]) { k.box(m + s * 1.2 - .16, m + s * 1.2 + .16, 5.35, 8.7, 0, .12, STONE, L.stone); s < 0 ? k.strip([-.12, 8.75], [m, 10.1], .24, -1, .2, DARK, L.stone) : k.strip([m, 10.1], [k.L + .12, 8.75], .24, -1, .2, DARK, L.stone); } for (const [i, h] of [[0, .5], [1, .36], [2, .2]]) k.box(.5 - i * .12, k.L - .5 + i * .12, 0, h, -.5, .55 + i * .32, hex('#6b6a66').map(v => v + i), L.granite); }
  yield;

  // ---------- the roofs, and the sides towards the yard ----------
  const slope = (k, u0, u1, d, ridge, o0 = 0) => t.pitch([k.plan(u0, o0), k.plan(u1, o0), k.plan(u1, -d), k.plan(u0, -d)], EAVE, ridge, { col: SLATE, lay: L.slate, over: .25, verge: .03, wall: '#9c4b36', trim: '#4b403a' });
  slope(east, 0, east.L - DEEP / 2, DEEP, RIDGE - .15); slope(north, .3, north.L - .3, DEEP, RIDGE); slope(west, DEEP / 2, west.L, 8.4, RIDGE - 1.4); for (const [u, w] of g.slice(0, 2)) t.pitch([east.plan(u + w / 2 - .1, -.3), east.plan(u + w / 2 - .1, -5.3), east.plan(u - w / 2 + .1, -5.3), east.plan(u - w / 2 + .1, -.3)], EAVE, RIDGE - 1, { col: SLATE, lay: L.slate, over: 0, verge: .03 });
  // small windows and three-cornered vents on the slopes
  const lie = (k, u, up, w, h, vent) => { const sl = (RIDGE - EAVE) / (DEEP / 2), y = EAVE + up, o = -up / sl; if (vent) { k.slab([[u - .55, y], [u + .55, y], [u, y + .95]], o - .9, o + .1, hex(SLATE), L.slate); k.poly([[u - .3, y + .1], [u + .3, y + .1], [u, y + .62]], [], o + .115, hex('#6d2f25'), L.smooth); return; } k.box(u - w / 2, u + w / 2, y, y + h, o - 1.3, o + .12, hex('#5b4038'), L.metal); k.pane(u - w / 2 + .09, u + w / 2 - .09, y + .1, y + h - .1, o + .135, 1); };
  for (const u of [3.8, 17.4]) { lie(north, u, 1.2, 1.5, .85); lie(north, u + (u < 9 ? -1.6 : 2.4), 3, 1, 1, 1); lie(north, u + 1.4, 3.2, 1, 1, 1); } for (const u of [12.5, 15.5, 19, 22.5, 38, 41.5, 45, 48.5]) lie(east, u, 1.1, 1.9, .9); for (const u of [14, 21, 40, 47]) lie(east, u, 3.4, 1, 1, 1);
  const line = (k, p) => (p[0] - k.a[0]) * k.N[0] - (p[1] - k.a[1]) * k.N[2]; // how far a point lies in front of a wall
  for (const [ax, ay, bx, by, base, , party] of b.w) { const m = [(ax + bx) / 2, (ay + by) / 2]; if ([east, north, west].some(k => line(k, m) > -.9)) continue; const k = t.kit([ax, ay], [bx, by]); if (!party && k.L > 2) t.rows(k, { floors: 4, h: 3.9, y0: .6, bay: 2.9, w: 1.15, wh: 1.7, kind: 'low', cols: 2, rows: 3, frame: FRAME }); k.wall([0, k.L, party ? Math.max(0, base) : 0, EAVE], BRICK, L.brick); }
  flat(pen, b.r[0], EAVE - .04, hex('#4a4b4c'), L.plaster);
  yield { ...shop.finish(mat, 64), lamps: [] };
}
