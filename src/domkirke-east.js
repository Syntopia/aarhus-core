// Aarhus Domkirke east of its tower, from outside: one ridge from the tower to the eastern gable, the transept across it, four small cross roofs on either side of the choir, each with a stepped gable, two round stair turrets and the low chapels.
// Outlines are from OpenStreetMap, whose many parts give every bay a roof of its own; the shapes are after three photos from the user (27 December 2026). By rule: the exact number of steps, the white blind windows, the far northern side.
import { arch, face, hex } from './kit.js';
import { V, column } from './shapes.js';
import { LAYER as L } from './textures.js';

const M = [160.935, 107.955], E = [.9659, -.259], P = (u, w) => [M[0] + E[0] * u - E[1] * w, M[1] + E[1] * u + E[0] * w]; // u from the tower's eastern side to the east, w to the north
const BRICK = hex('#744231'), DARK = hex('#4f2f26'), COPPER = hex('#7fae9c'), PALE = hex('#8fbfaa'), BROWN = hex('#5d4a42'), TILE = hex('#8a4a34'), LIME = hex('#cfc7b8'), GRAN = hex('#8d8d8c'), GOLD = hex('#c9a545');
export const PARTS = [51264503, 254028052, 254028053, 254028054, 254028055, 254028056, 254028057, 254028058, 254028059, 254028060, 254028061, 254028062, 254028063, 254028064, 254028066, 254028068, 254028070], NAVE = 254028051;
const RIDGE = 30.2, HALF = 6.6, EAVE = 20, FALL = (RIDGE - EAVE) / HALF, X0 = 35.15, X1 = 49, XM = (X0 + X1) / 2, END = 80.3, AISLE = 75.7;

export function eastEnd({ B, own, pen, kit }) {
  own(PARTS, () => true); for (const id of [...PARTS, NAVE]) { const b = B(id); if (b) b.noRoof = true; }
  const at = (u, w, z) => V(P(u, w), z), wall = (u0, w0, u1, w1) => kit(P(u0, w0), P(u1, w1));
  // a sloping piece of roof; its corners may run either way round, up decides
  const roof = (pts, col = COPPER) => { const p = pts.map(q => at(...q)), [a, b, c] = p, ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (ny < 0) p.reverse(); face(pen, p[0], p[1], p[2], p[3] ?? p[2], col, L.metal); };
  const glass = (k, u, w, y0, ys, cols = 2) => { const deep = .5; k.win(u, w, y0, ys, { kind: 'point', cols, rows: Math.max(3, Math.round((ys - y0) / .9)), frame: '#4c4641', trim: '#4f2f26', tw: .2, tlay: L.brick, deep, bar: .05, lit: null }); k.poly(arch(u, w, y0, ys, 'point'), [], -deep - .01, hex('#39434a'), L.smooth); };
  const disc = (k, u, z, r) => k.poly(Array.from({ length: 14 }, (_, i) => [u + r * Math.cos(i * Math.PI / 7), z + r * Math.sin(i * Math.PI / 7)]), [], .012, LIME, L.plaster);
  const niche = (k, u, w, z0, z1) => { k.poly(arch(u, w, z0, z1 - w / 2), [], .012, LIME, L.plaster); k.ring(arch(u, w, z0, z1 - w / 2), arch(u, w + .24, z0 - .1, z1 - w / 2), 0, .07, DARK, L.brick); };
  // a gable in steps between a and b, with the roof's eaves at z and its ridge at top; more: extra points of the wall to the right of it
  const gable = (k, a, b, z, top, n, { more = [], base = 0 } = {}) => {
    const c = (a + b) / 2, h = (b - a) / 2, d = h / (n + .45), l = [], H = i => z + (top - z) * (i + 1) / (n + .45) + .55; for (let i = 0; i <= n; i++) l.push([a + d * i, i ? H(i - 1) : z], [a + d * i, H(i)]); const r = l.slice(1).map(([u, v]) => [2 * c - u, v]).reverse(), steps = [...l.slice(1), ...r];
    k.wall([...(more.length ? [] : [[b, base]]), ...more, ...[...steps].reverse(), [a, base]].reverse(), BRICK, L.brick);
    k.sides([[a, z - .3], ...steps, [b, z - .3]].reverse(), -.7, 0, BRICK, L.brick); const back = kit(k.plan(b), k.plan(a)); back.poly([[0, z - .3], ...steps.map(([u, v]) => [b - u, v]).reverse(), [b - a, z - .3]].reverse(), [], .7, BRICK, L.brick);
    for (let i = 0; i <= n; i++) { const u0 = a + d * i, u1 = i === n ? 2 * c - u0 : u0 + d; k.box(u0 - .08, u1 + (i === n ? .08 : 0), H(i), H(i) + .12, -.78, .08, DARK, L.brick); if (i < n) k.box(2 * c - u1, 2 * c - u0 + .08, H(i), H(i) + .12, -.78, .08, DARK, L.brick); }
    return c;
  };
  const buttress = (k, u, h, out = 1.3, w = 1.1, cap = TILE) => { k.box(u - w / 2, u + w / 2, 0, h * .55, -.1, out, BRICK, L.brick); k.box(u - w / 2, u + w / 2, h * .55, h, -.1, out * .62, BRICK, L.brick); for (const [z, o, i] of [[h * .55, out, out * .6], [h, out * .62, -.05]]) face(pen, k.at(u - w / 2 - .06, z, o + .1), k.at(u + w / 2 + .06, z, o + .1), k.at(u + w / 2 + .06, z + (o - i) * 1.5, i), k.at(u - w / 2 - .06, z + (o - i) * 1.5, i), cap, L.metal); };
  const foot = (k, a = 0, b = k.L) => k.box(a, b, 0, 1, 0, .16, GRAN, L.granite), cornice = (k, z, a = 0, b = k.L) => k.box(a, b, z - .45, z - .05, -.1, .2, DARK, L.brick);
  const turret = (u, w, r, h, tip, n = 18, col = PALE) => { const p = P(u, w); column(pen, p, 0, h, r, BRICK, L.brick, r, n); column(pen, p, 0, 1, r + .14, GRAN, L.granite, r + .14, n); for (const z of [h * .82, h - .5]) column(pen, p, z, z + .4, r + .1, DARK, L.brick, r + .16, n); column(pen, p, h - .1, h + (tip - h) * .13, r * 1.34, col, L.metal, r * .98, n); column(pen, p, h + (tip - h) * .13, tip, r * .98, col, L.metal, .06, n);
    column(pen, p, tip - .1, tip + .35, .12, GOLD, L.metal, .2, 8); column(pen, p, tip + .35, tip + 1.7, .045, DARK, L.metal, .035, 6); const q = at(u, w, tip + 1.2); pen.box(q, [E[0], -E[1]], [E[1], E[0]], .05, .07, .7, DARK, L.metal, 0); };

  // ---------- the roofs over nave, crossing and choir ----------
  const up = w => RIDGE - FALL * Math.abs(w), over = HALF + .4, C1 = 28.4, bay = (AISLE - 1.3 - X1) / 4, BH = bay / 2, CE = 22.6, G = [-13.35, 13.6], cf = (C1 - CE) / BH, inner = z => (RIDGE - z) / FALL;
  for (const s of [-1, 1]) {
    roof([[-.2, s * over, up(over)], [X0 - .3, s * over, up(over)], [XM, 0, RIDGE], [-.2, 0, RIDGE]]);
    roof([[XM, 0, RIDGE], [X1, s * HALF, EAVE], [X1, s * 5.1, up(5.1)], [END - .6, s * 5.1, up(5.1)]].slice(0, 3)); roof([[XM, 0, RIDGE], [X1, s * 5.1, up(5.1)], [END - .3, s * 5.1, up(5.1)], [END - .3, 0, RIDGE]]);
    // transept: brown sheets by the gable, green ones inwards
    const g = s < 0 ? -26.7 : 26.8, i = g - s * .3, m = g - s * 4.2, f = (RIDGE - EAVE) / (XM - X0), low = .35;
    for (const d of [-1, 1]) { const e = d < 0 ? X0 - low : X1 + low, z = EAVE - f * low; roof([[e, i, z], [e, m, z], [XM, m, RIDGE], [XM, i, RIDGE]], BROWN); roof([[e, m, z], [e, s * (HALF - .2), z], [XM, 0, RIDGE], [XM, m, RIDGE]]); }
    // the small roofs across the choir
    const w1 = G[s < 0 ? 0 : 1] - s * .3; for (let j = 0; j < 4; j++) { const u = X1 + bay * (j + .5); for (const d of [-1, 1]) { const last = j === 3 && d > 0, e = last ? AISLE + .3 : u + d * BH, z = C1 - cf * Math.abs(e - u); roof([[e, w1, z], [e, s * inner(z), z], [u, s * inner(C1), C1], [u, w1, C1]], j % 2 === 0 && d < 0 ? PALE : COPPER); } }
  }
  pen.box(at((END - .5) / 2, 0, RIDGE + .04), [E[0], -E[1]], [E[1], E[0]], END - .5, .14, .3, PALE, L.metal, 0); pen.box(at(XM, .05, RIDGE + .04), [E[0], -E[1]], [E[1], E[0]], .3, .13, 52.6, PALE, L.metal, 0);

  // ---------- transept ----------
  for (const s of [-1, 1]) {
    const g = s < 0 ? -26.7 : 26.8, k = s < 0 ? wall(X0, g, X1, g) : wall(X1, g, X0, g), c = k.L / 2; glass(k, c, 2.1, 7.2, 15.6, 3); k.ring(arch(c, 2.3, 7.1, 15.6, 'point'), arch(c, 3.1, 7.1, 15.6, 'point'), 0, .12, DARK, L.brick);
    const door = s < 0 ? 2.9 : k.L - 2.9; k.holes.push([arch(door, 1.5, .12, 2.1, 'point'), .5]); k.rect(door - .85, door + .85, .1, 3.8, -.48, hex('#4d3524'), L.wood); k.ring(arch(door, 1.6, .1, 2.1, 'point'), arch(door, 2.5, .1, 2.1, 'point'), 0, .3, BRICK, L.brick); for (const d of [-1, 1]) { const a = [door + d * 1.5, 3.4], b = [door, 4.9]; d < 0 ? k.strip(a, b, .16, 0, .5, PALE, L.metal) : k.strip(b, a, .16, 0, .5, PALE, L.metal); }
    gable(k, 0, k.L, EAVE, RIDGE, 9); for (const d of [-1, 1]) { buttress(k, c + d * (k.L / 2 - .7), 17.5, 1.1, 1.2, PALE); k.box(c + d * 2.9 - .35, c + d * 2.9 + .35, 0, 17.6, 0, .35, BRICK, L.brick); }
    for (const o of [-1.5, -.5, .5, 1.5]) niche(k, c + o, .62, 19.4, 21.6); for (const o of [-3.4, 3.4]) niche(k, c + o, .8, 20.2, 22.6); for (const [o, z, r] of [[-5, 20.3, .42], [5, 20.3, .42], [-2, 23.4, .45], [2, 23.4, .45], [0, 23.6, .5], [-1.1, 25.6, .38], [1.1, 25.6, .38]]) disc(k, c + o, z, r); niche(k, c, .7, 26.4, 28.2); foot(k, 0, door - 1.3); foot(k, door + 1.3, k.L);
    for (const e of [0, 1]) { const u = e ? X1 : X0, a = s * HALF, q = (e ? 1 : -1) * s > 0 ? wall(u, a, u, g) : wall(u, g, u, a), near = v => (e ? 1 : -1) * s > 0 ? v : q.L - v; for (const v of [9.7, 14.7]) glass(q, near(v), 1.7, 14.4, 16.9, 2); if (!e) glass(q, near(15), 1.5, 4.5, 8.6, 2); q.wall([0, q.L, 0, EAVE], BRICK, L.brick); cornice(q, EAVE); foot(q); }
  }
  turret(47.6, 27.2, 1.65, 21.5, 27.6, 8);

  // ---------- choir ----------
  for (const s of [-1, 1]) {
    const w = G[s < 0 ? 0 : 1]; for (let j = 0; j < 4; j++) { const a = X1 + bay * j, b = a + bay, e = j === 3 ? AISLE : b, k = s < 0 ? wall(a, w, e, w) : wall(e, w, a, w), u0 = s < 0 ? 0 : e - b, c = u0 + BH; glass(k, c, 1.75, j < 2 ? 13.6 : 5.6, 18.2, 3);
      if (j < 3) gable(k, u0, u0 + bay, CE, C1, 6); else { const z = C1 - cf * (AISLE - (a + BH)); // the last bay is wider than its gable
        gable(k, u0, u0 + bay, CE, C1, 6); const x = s < 0 ? [bay, k.L] : [0, u0], y = [CE, z], p = s < 0 ? [[x[0], 0], [x[1], 0], [x[1], y[1]], [x[0], y[0]]] : [[x[0], 0], [x[1], 0], [x[1], y[0]], [x[0], y[1]]]; k.poly(p, [], 0, BRICK, L.brick); }
      niche(k, c, .5, 24.6, 26.4); for (const o of [-1.5, 1.5]) disc(k, c + o, 22.9, .34); for (const o of [-.95, .95]) disc(k, c + o, 24.5, .28); foot(k); if (j === 0 && s < 0) buttress(k, .5, 20.2); buttress(k, s < 0 ? u0 + bay : u0, 20.6); }
    { const z = C1 - cf * (AISLE - (X1 + bay * 3.5)), a = s < 0 ? w : 4.8, b = s < 0 ? -4.7 : w, k = wall(AISLE, a, AISLE, b), c = s < 0 ? 3.1 : k.L - 3; glass(k, c, 1.5, 5.6, 16.4, 2); k.wall([0, k.L, 0, z], BRICK, L.brick); cornice(k, z); foot(k); buttress(k, s < 0 ? .6 : k.L - .6, 18.4, 1.3, 1.1, PALE); }
    { const v = s < 0 ? -4.7 : 4.8, k = s < 0 ? wall(X1 + bay * 4 - .5, v, END, v) : wall(END, v, X1 + bay * 4 - .5, v); k.wall([0, k.L, 0, 22.9], BRICK, L.brick); cornice(k, 22.9); foot(k); }
    turret(76.3, s < 0 ? -6 : 6.2, 1.72, 33, 44.5);
  }
  { const k = wall(END, -4.7, END, 4.8), c = k.L / 2; glass(k, c, 3, 5.8, 15.8, 5); k.ring(arch(c, 3.3, 5.7, 15.8, 'point'), arch(c, 4.2, 5.7, 15.8, 'point'), 0, .14, DARK, L.brick); gable(k, 0, k.L, 22.9, RIDGE, 7); niche(k, c, 1, 24.4, 26.4); for (const o of [-2.9, -1.7, 1.7, 2.9]) niche(k, c + o, .55, 22, 23.7); for (const o of [-1.2, 1.2]) disc(k, c + o, 27, .3); foot(k); for (const u of [.6, k.L - .6]) buttress(k, u, 18.6, 1.4, 1.1, PALE); }

  // ---------- the chapels between choir and transept ----------
  for (const s of [-1, 1]) {
    const e = 55.6, low = s < 0 ? [-26.9, -20.6] : [19.95, 26.2], high = s < 0 ? [-20.7, -13] : [13.6, 20], h = 8.2;
    for (const [[a, b], top, big] of [[low, 13.2, 0], [high, 14.2, 1]]) { const m = (a + b) / 2, hw = (b - a) / 2, f = (top - h) / hw, x = big ? e + .1 : e, k = wall(x, a, x, b); if (!big) glass(k, hw, 1, 2.6, 4.6, 1); k.wall([[0, 0], [k.L, 0], [k.L, h], [hw, top + .35], [0, h]], BRICK, L.brick); if (!big) { niche(k, hw, .8, 8.6, 10.6); foot(k); } k.strip([-.35, h - .1], [hw, top + .3], .2, -.55, .16, PALE, L.metal); k.strip([hw, top + .3], [k.L + .35, h - .1], .2, -.55, .16, PALE, L.metal);
      for (const d of [-1, 1]) { const y = d < 0 ? a - .3 : b + .3, z = h - f * .3, outer = d === s; roof([[X1, y, z], [x - .3, y, z], [x - .3, m, top], [X1, m, top]], !big && outer ? TILE : COPPER); }
      if (!big) { const q = s < 0 ? wall(X1, a, e, a) : wall(e, b, X1, b); glass(q, q.L / 2, .8, 2.6, 4.4, 1); q.wall([0, q.L, 0, h], BRICK, L.brick); cornice(q, h); foot(q); const r = s < 0 ? wall(e, b, X1, b) : wall(X1, a, e, a); r.wall([0, r.L, h - 1.5, h], BRICK, L.brick); }
      else { const q = s < 0 ? wall(X1, a, e, a) : wall(e, b, X1, b); q.wall([0, q.L, 0, h], BRICK, L.brick);
        // the round end with its half cone
        const cx = 58.1, r = hw - .15, n = 9, ring = i => { const t = -Math.PI / 2 + i * Math.PI / n; return [cx + r * Math.cos(t), m + r * Math.sin(t)]; }, z1 = 7.8, tip = [x, m, 12.9], out = ([u, v]) => [cx + (u - cx) * 1.09, m + (v - m) * 1.09, z1 - .1], pts = [[x, m - r], ...Array.from({ length: n + 1 }, (_, i) => ring(i)), [x, m + r]];
        for (let i = 0; i + 1 < pts.length; i++) { const k2 = wall(...pts[i], ...pts[i + 1]); if (i % 3 === 2) glass(k2, k2.L / 2, .62, 3.2, 4.7, 1); k2.wall([0, k2.L, 0, z1], BRICK, L.brick); cornice(k2, z1); foot(k2); const o0 = i ? out(pts[i]) : [x, m - r * 1.09, z1 - .1], o1 = i + 2 < pts.length ? out(pts[i + 1]) : [x, m + r * 1.09, z1 - .1]; roof([o0, o1, tip], PALE); } }
    }
  }
}
