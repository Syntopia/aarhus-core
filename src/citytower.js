// Aarhus City Tower with the hotel Comwell (Arkitema): two dark slabs of folded metal that slide past each other, bands of windows in groups, white signs, and a terrace of concrete with a broad stair to the south.
// Outlines and heights are OpenStreetMap's. Rows, groups of windows, signs and terrace are judged from two pictures the user gave; by rule: the northern face, which no picture shows, the low house behind and the terrace's exact size. One cannot walk up on the terrace.
import { workshop } from './workshop.js';
import { hex, face } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, flat, beam, rnd } from './shapes.js';
import { growth } from './hedge.js';
import { leafOf } from './trees.js';
import { text } from './art.js';
import { inside } from './levels.js';
import { TOWER } from './sydhavn-plan.js';

const SKIN = ['#383330', '#3c3734', '#35302e', '#403a37'].map(hex), DEEP = hex('#191a1b'), BAR = hex('#24282b'), CONC = hex('#a9a79f'), PAVE = hex('#b5b2aa'), STEEL = hex('#9aa1a3'), PINE = hex('#c79a5e');
// the groups of windows in a row, from the left, as shares of the broad face; and in the narrow ends, near the outer corner
const ROW = [[.012, .115], [.143, .26], [.285, .405], [.43, .55], [.575, .655], [.677, .697], [.713, .742], [.762, .842], [.866, .988]];
// the rows from the terrace up, in storeys: a tall blank band above the first, another where the large sign hangs
const ROWS = [0, 1.5, 2.5, 3.5, 4.5, ...Array.from({ length: 15 }, (_, i) => 6.5 + i)], ALL = 21.5;
// the terrace: u along the southern face from its western corner, t to the north of it
const A = [87.7, -634.06], E = [.9603, -.2789], at = (u, t) => [A[0] + E[0] * u - E[1] * t, A[1] + E[1] * u + E[0] * t], HIGH = 3.3, BASE = 7.7;

export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen, kit, B, block, decal } = shop, green = [], south = B(TOWER.south), north = B(TOWER.north), low = B(TOWER.low); if (!south || !north) return;
  // a stretch of the metal skin, its folds about .6 m wide
  const skin = (k, u0, u1, z0, z1, n) => pen.quad(k.at(u0, z0, 0), k.at(u1, z0, 0), k.at(u1, z1, 0), k.at(u0, z1, 0), k.N, [u0 * 5, z0, u1 * 5, z0, u1 * 5, z1, u0 * 5, z1], SKIN[Math.floor(rnd(n, z0) * 4)], L.metal, 0);
  const wall = (k, H, groups, seed) => {
    const fh = (H - .9 - BASE) / ALL, sill = fh * .52; let done = BASE - .5;
    for (const [i, row] of ROWS.entries()) { const z = BASE + row * fh, a = z + sill, b = z + fh - .12; for (let u = 0, n = Math.max(1, Math.round(k.L / 7)), j = 0; j < n; j++, u += k.L / n) skin(k, u, u + k.L / n, done, a, i * 9 + j + seed); done = b;
      let from = 0; for (const [p, q] of groups) { const u0 = p * k.L, u1 = q * k.L, n = Math.max(1, Math.round((u1 - u0) / 1.05)), w = (u1 - u0) / n; if (u0 > from) skin(k, from, u0, a, b, i + seed); from = u1;
        for (let j = 0; j < n; j++) { k.pane(u0 + j * w, u0 + (j + 1) * w, a, b, -.16, 1); if (j) k.rect(u0 + j * w - .035, u0 + j * w + .035, a, b, -.1, BAR, L.metal); }
        const c = [[u0, a], [u1, a], [u1, b], [u0, b]]; for (let j = 0; j < 4; j++) { const [m, l] = [c[j], c[(j + 1) % 4]]; face(pen, k.at(...m, 0), k.at(...l, 0), k.at(...l, -.17), k.at(...m, -.17), DEEP, L.smooth); } }
      if (from < k.L) skin(k, from, k.L, a, b, i + seed + 3); }
    skin(k, 0, k.L, done, H + .5, seed); k.box(0, k.L, H + .42, H + .62, -.3, .05, DEEP, L.metal);
    return fh; };
  // glass at the foot, with dark posts
  const foot = (k, z0) => { const n = Math.max(1, Math.round(k.L / 2.6)), w = k.L / n; for (let j = 0; j < n; j++) { k.pane(j * w, (j + 1) * w, z0, BASE - .5, -.45, 1); k.box(j * w - .09, j * w + .09, z0, BASE - .5, -.45, -.3, BAR, L.metal); } face(pen, k.at(0, BASE - .5, 0), k.at(0, BASE - .5, -.5), k.at(k.L, BASE - .5, -.5), k.at(k.L, BASE - .5, 0), DEEP, L.metal); };
  for (const [b, other, broad, s] of [[south, north, 0, 3], [north, south, 1, 60]]) {
    const r = b.r[0]; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], k = kit(p, q); if (k.L < .2) continue; const m = k.plan(k.L / 2, .4); if (inside(...m, other.r[0])) { if (b.H > other.H) k.rect(0, k.L, other.H - .1, b.H + .5, 0, SKIN[0], L.metal); continue; }
      const out = k.N[0] * E[0] - k.N[2] * E[1], long = k.L > 30, end = Math.abs(out) > .9 && k.L > 8, near = (out < 0) !== !!broad; // an end's windows lie by its outer corner
      const fh = wall(k, b.H, long ? ROW : end ? [near ? [.56, .95] : [.05, .44]] : [], s + i * 7); foot(k, broad ? .1 : HIGH);
      if (long && !broad) { const g = document.createElement('canvas').getContext('2d'), sign = (t, font, u, wide, z) => { g.font = font; const w = g.measureText(t).width, m = wide / w /* metres a pixel */; decal(k, text(t, '#fbfcfc', font), u + (w - 1024) / 2 * m, u + (w + 1024) / 2 * m, z - 96 * m, z + 96 * m, .22, { lamp: 1 }); }, z = n => BASE + n * fh; sign('Comwell', '500 150px Optima,"Gill Sans",Candara,sans-serif', 1, 14.2, z(6.2));
        sign('BECH-BRUUN', '600 100px "Avenir Next",Arial', 1.1, 13, z(18.72)); sign('Deloitte.', '700 100px "Avenir Next",Arial', 1.1, 6.6, z(19.72)); sign('HL', '600 100px "Avenir Next",Arial', 1.1, 2.3, z(20.72)); }
      yield; }
    flat(pen, r, b.H + .02, hex('#44464a'), L.plaster); }
  // plant on the roofs, kept from the edges
  for (const [u, t, w, d, H] of [[22, 4.8, 16, 4, south.H], [24, 16.5, 18, 4, north.H]]) pen.box(V(at(u, t), H), [E[0], -E[1]], [E[1], E[0]], w, 2.6, d, DEEP, L.metal, 0, 1);
  // the low house behind: glass and dark metal under a paved roof
  if (low) { const r = low.r[0]; r.forEach((p, i) => { const k = kit(p, r[(i + 1) % r.length]), m = k.plan(k.L / 2, -.4); if (k.L < .5 || inside(...m, north.r[0])) return; const n = Math.max(1, Math.round(k.L / 3.2)), w = k.L / n; for (let j = 0; j < n; j++) { k.pane(j * w, (j + 1) * w, .3, low.H - .9, -.2, 1); k.box(j * w - .12, j * w + .12, 0, low.H - .9, -.25, .02, BAR, L.metal); } k.rect(0, k.L, 0, .3, -.1, CONC, L.plaster); k.box(0, k.L, low.H - .9, low.H + .5, -.3, .08, SKIN[1], L.metal); }); flat(pen, r, low.H, PAVE, L.slab); }
  yield;

  // ---------- the terrace to the south ----------
  const slab = (a, b, c, d, z0, z1, col, lay = L.plaster) => pen.box(V(at((a + b) / 2, (c + d) / 2), z0), [E[0], -E[1]], [E[1], E[0]], b - a, z1 - z0, d - c, col, lay, 0, 1), W = -7, X = 45, T = -8.4;
  slab(W, X, T, .6, 0, HIGH, CONC); flat(pen, [at(W, T), at(X, T), at(X, .4), at(W, .4)], HIGH + .01, PAVE, L.slab); slab(W, X, T - 2.6, T, 0, 1.5, CONC); slab(W, X, T - 2.6, T - 2.35, 1.5, 1.72, CONC); flat(pen, [at(W, T - 2.35), at(X, T - 2.35), at(X, T), at(W, T)], 1.52, hex('#5d5644'), L.grass);
  for (let u = W + .8, i = 0; u < X - .5; u += 1.15 + .9 * rnd(i, 4), i++) green.push([...[at(u, T - 1.2 - .5 * rnd(i, 2))].map(([x, y]) => [x, 1.4, y])[0], .34 + .22 * rnd(i, 1), rnd(i, 3)]);
  // the stair at its western end, all of its width, with a wall on either side
  const N = 20; for (let i = 0; i < N; i++) slab(W - 7 + i * .35, W - 7 + (i + 1) * .35 + .02, T + .4, .1, 0, HIGH * (i + 1) / N - .006 * (i === N - 1), PAVE, L.slab); for (const t of [T, .1]) for (let i = 0; i < 5; i++) slab(W - 7 + i * 1.4, W - 7 + (i + 1) * 1.4, t, t + .4, 0, HIGH * (i + 1) / 5 + .25, CONC);
  // a thin railing, and seats of light timber
  const rail = (a, b, z0, z1 = z0) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)), p = i => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, z0 + (z1 - z0) * i / n], up = (q, h) => [q[0], q[1], q[2] + h]; for (let i = 0; i <= n; i++) beam(pen, p(i), up(p(i), 1.1), .05, .05, STEEL, L.metal); for (const h of [.4, .75, 1.1]) beam(pen, up(p(0), h), up(p(n), h), h > 1 ? .06 : .025, .04, STEEL, L.metal); };
  rail(at(W + .1, T + .15), at(X - .15, T + .15), HIGH); rail(at(X - .15, T + .15), at(X - .15, .2), HIGH); for (const t of [T + .2, .3]) rail(at(W - 7, t), at(W, t), .3, HIGH + .2);
  for (const u of [-3, -.8, 5, 13, 15.4, 27, 29.4, 36, 38.2]) { slab(u, u + 1.5, T + 1.6, T + 2.4, HIGH + .02, HIGH + .42, PINE, L.wood); slab(u, u + 1.5, T + 2.4, T + 2.55, HIGH + .02, HIGH + .95, PINE, L.wood); }
  // nobody passes through it
  const fence = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .9); for (let i = 0; i <= n; i++) block.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, .7]); };
  fence(at(W - 6.4, T - .1), at(W, T - .1)); fence(at(W + .6, T - 2), at(X - .6, T - 2)); fence(at(X - .6, T - 2), at(X - .6, -.4)); fence(at(W - 6.4, T), at(W - 6.4, .1)); fence(at(W - 6.4, .1), at(.4, .1));
  shop.group.add(...growth(green, leafOf()));
  yield { ...shop.finish(mat, 64), lamps: [] };
}
