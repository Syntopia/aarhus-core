// The concrete house in Filmbyen by the harbour (Kaospiloterne; the map's name): six storeys of bare concrete, a terrace in front of it, and wide stairs up between two boxes of rusty steel. With the gravel car park's low fence.
// After four pictures from the user. Outlines are OpenStreetMap's. Worked out from the pictures: heights, windows of the front towards the harbour, louvres, tubs, the zigzag sides of the stairs. By rule: the windows of the other three sides, the furniture on the terrace, where the fence of the car park has its opening. Company names are left out.
import { workshop } from './workshop.js';
import { face, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, flat, rnd } from './shapes.js';
import { frame, rect, tools } from './marks/kit.js';
import { growth } from './hedge.js';
import { leafOf } from './trees.js';
import { FILM as F, climb, slope } from './filmhus-plan.js';

const CONC = hex('#b3b3ae'), JOINT = hex('#83847f'), STEP = hex('#a9a7a0'), RISER = hex('#918f88'), RUST = hex('#97603c'), SEAM = hex('#6b3f26'), ZINC = '#a3abad', DARK = '#2b3033', FELT = '#4b4d4e', ALU = '#c3c8c9';
export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen, block } = shop, t = tools(shop, 0), f = frame(F.o, F.a), K = (a, b, c, d) => t.kit(f(a, b), f(c, d));
  // ---------- the house: windows as [middle, width] in shares of the front, storey by storey, from the picture; the other sides use the same ones by turns ----------
  const N = .034, M = .071, WIN = [[[.075, N], [.172, N], [.27, N], [.346, M], [.463, N], [.565, M], [.663, .022], [.718, N], [.815, N], [.87, .022], [.911, N]], [[.075, N], [.134, N], [.176, .022], [.231, N], [.346, M], [.426, N], [.585, N], [.658, N], [.713, .022], [.757, N], [.815, N], [.894, M]], [[.075, N], [.129, .022], [.27, N], [.318, N], [.377, .022], [.463, N], [.565, M], [.663, N], [.718, N], [.87, .022], [.911, N]]];
  const S = 3.5, { W, B, H } = F, sides = [[K(W, 0, W, B), 1], [K(W, B, 0, B), 0], [K(0, B, 0, 0), 2], [K(0, 0, W, 0), 3]];
  for (const [k, w] of sides) {
    for (let j = 0; j < 6; j++) { const y = H - 3.6 - S * j; if (w === 1 && y < F.TOP) break; for (const [m, ww] of WIN[w === 1 ? j % 3 : (j + w) % 3]) k.win(k.L * (w === 3 ? 1 - m : m), k.L * ww, j === 5 ? .75 : y, y + 2.1, { cols: 1, rows: 1, frame: ALU, deep: .16, bar: .07 }); }
    k.wall([0, k.L, w === 1 ? F.TOP - .4 : -.4, H], CONC, L.plaster);
    for (let j = 0; j < 6; j++) { const y = H - 4.3 - S * j; if (w !== 1 || y > F.TOP) k.box(0, k.L, y - .015, y + .015, 0, .008, JOINT, L.plaster); } for (const m of [.02, .305, .505, .61, .78, .96]) for (let j = 0; j < 6; j++) { const y = H - 4.3 - S * j, u = k.L * m; if (w === 1 && y < F.TOP) continue; if (m > .1 && m < .9) k.box(u - .012, u + .012, y + 3.6, y + 4.2, 0, .008, JOINT, L.plaster); }
    k.box(0, k.L, H - .02, H + .12, -.35, .03, hex('#c4c5c1'), L.metal);
  }
  flat(pen, rect(f, 0, W, 0, B), H - .02, hex(FELT), L.plaster);
  { const [a, b, c, d] = F.hut, r = rect(f, a, b, c, d); t.round(r, k => { k.wall([0, k.L, H - .1, F.HUT], CONC, L.plaster); for (const m of [1 / 3, 2 / 3]) k.box(k.L * m - .015, k.L * m + .015, H, F.HUT, 0, .01, JOINT, L.plaster); k.box(0, k.L, F.HUT - .02, F.HUT + .1, -.3, .03, hex('#c4c5c1'), L.metal); }); flat(pen, r, F.HUT - .02, hex(FELT), L.plaster); t.slabOf(rect(f, 12, 13.4, 11, 12.4), F.HUT - .1, F.HUT + .6, '#6b7072', L.metal); }
  yield;
  // ---------- the base with two steps round it, its edge of rusty steel ----------
  { const [a, b, c, d] = F.base; [[.8, .2], [.4, .34], [0, F.FOOT]].forEach(([g, z], i) => { const r = rect(f, a - g, b + g, c - g, d + g); flat(pen, r, z, i === 2 ? hex('#a5a39c') : STEP, L.stone); t.round(r, k => k.rect(0, k.L, i ? z - .16 : 0, z, 0, i === 2 ? RUST : RISER, i === 2 ? L.metal : L.stone)); });
    // cars stop at it; whoever walks is on the steps before (FILMSTAIRS)
    t.round(rect(f, W + 1, b - .1, c + .1, d - .1), k => { for (let u = 0; u <= k.L; u += .9) block.push([...k.plan(u, 0), .5]); }); }
  // ---------- under the terrace: a wall set back, half concrete with tall windows, half glass ----------
  { const T = F.TOP, u1 = F.u1, y0 = F.FOOT, y1 = T - .5;
    for (const [a, b, s] of [[[W, 1.75], [u1, 1.75], 0], [[u1, 22.6], [W, 22.6], 1]]) { const k = K(...a, ...b), n = 7, g0 = s ? 0 : 7, g1 = s ? 8 : k.L; for (let i = 0; i < n; i++) k.holes.push([[[g0 + (g1 - g0) * i / n + .04, y0 + .05], [g0 + (g1 - g0) * (i + 1) / n - .04, y0 + .05], [g0 + (g1 - g0) * (i + 1) / n - .04, y1 - .15], [g0 + (g1 - g0) * i / n + .04, y1 - .15]], .12, DARK]); for (const p of [0, 1, 2]) { const e = (s ? k.L : 0) + (s ? -1 : 1) * (1.3 + p * 1.9); if (s ? e > g1 + .8 : e < g0 - .8) for (const q of [y0 + .4, y0 + 3.6]) k.win(e, .75, q, q + 2.3, { cols: 1, rows: 1, frame: ALU, deep: .16 }); }
      for (let i = 0; i < n; i++) k.pane(g0 + (g1 - g0) * i / n, g0 + (g1 - g0) * (i + 1) / n, y0, y1, -.12, 1); for (const h of [1.1, 2.75, 4.7]) k.box(g0, g1, y0 + h - .04, y0 + h + .04, -.12, -.03, hex(DARK), L.metal); k.wall([0, k.L, y0, y1], CONC, L.plaster); k.box(g0 + 2.2, g0 + 2.28, y0, y0 + 2.75, -.1, .02, hex(DARK), L.metal); }
    // the slab, ribbed below
    const top = [f(W, F.side[0]), f(u1, F.side[0]), f(u1, F.low[2]), f(F.low[0], F.low[2]), f(F.low[0], F.low[3]), f(u1, F.low[3]), f(u1, F.side[1]), f(W, F.side[1])]; flat(pen, top, T, hex('#a7a49b'), L.stone); for (const [c, d] of [[0, 1.78], [22.58, F.B]]) { t.under(rect(f, W, u1, c, d), y1, '#8f908b'); for (let u = W + 1; u < u1; u += 1.25) { const k = K(u, c + .2, u, d - .1); k.box(0, k.L, y1 - .14, y1 + .01, -.09, .09, CONC, L.plaster); } }
    for (const [a, b] of [[[W, 0], [u1, 0]], [[u1, F.B], [W, F.B]]]) K(...a, ...b).box(0, u1 - W, y1 - .16, T + .28, -.18, 0, CONC, L.plaster);
    // where the terrace ends behind the lower box and beside the stairs in the middle
    { const k = K(F.low[0], F.low[2], F.low[0], F.low[3]); k.rect(0, k.L, F.LOW - .1, T, 0, CONC, L.plaster); K(F.low[0], F.low[3], u1, F.low[3]).rect(0, F.low[0] - u1, slope(F.low[0]) - .5, T, 0, CONC, L.plaster); K(u1, F.low[2], F.low[0], F.low[2]).rect(0, F.low[0] - u1, y0, T, 0, CONC, L.plaster); } }
  yield;
  // ---------- the stairs ----------
  const du = F.run / F.n, z0 = F.FOOT, laid = (a, b, from) => { // steps between v = a and b, from u = from out to the foot
    let last = z0; for (const s of F.flights) for (let i = 0; i < F.n; i++) { const u = s - i * du, z = climb(u - du / 2); if (u <= from + .02) return; const k = K(u, a, u, b); k.rect(0, k.L, last, z, 0, RISER, L.stone); const end = i === F.n - 1 ? (s === F.flights[2] ? s - F.run : s - F.run - 1.1) : u - du; face(pen, V(f(Math.max(end, from), a), z), V(f(u, a), z), V(f(u, b), z), V(f(Math.max(end, from), b), z), STEP, L.stone); last = z; } };
  laid(F.side[0], F.low[2], F.u1); laid(F.low[3], F.high[2], F.u1); laid(F.high[2], F.high[3], F.high[1]); laid(F.high[3], F.side[1], F.u1);
  // both sides: a zigzag of concrete with bars of galvanised steel on it; the northern one hangs free
  const bend = [[F.flights[0] + .5, z0], ...F.flights.flatMap(s => [[s, slope(s)], [s - F.run, slope(s - F.run)]])];
  for (const n of [0, 1]) { const v = n ? F.B : 0, k = n ? K(F.flights[0] + .5, v, W, v) : K(W, v, F.flights[0] + .5, v), q = u => n ? F.flights[0] + .5 - u : u - W, pts = [...bend, [W, F.TOP]];
    for (let i = 0; i + 1 < pts.length; i++) { let [a, b] = [pts[i], pts[i + 1]]; if (Math.abs(a[0] - b[0]) < .01) continue; if (!n) [a, b] = [b, a]; const [p, r] = [q(a[0]), q(b[0])], lo = .62, hi = .3; if (i + 2 < pts.length) k.slab([[p, Math.max(z0, a[1] - lo)], [r, Math.max(z0, b[1] - lo)], [r, b[1] + hi], [p, a[1] + hi]], -.18, 0, CONC, L.plaster);
      if (i + 2 < pts.length) { const back = n ? F.side[1] - .02 : F.side[0] + .02, A = f(a[0], back), C = f(b[0], back); face(pen, ...(n ? [V(C, z0 > b[1] - lo ? z0 : b[1] - lo), V(A, z0 > a[1] - lo ? z0 : a[1] - lo), V(A, a[1] + hi), V(C, b[1] + hi)] : [V(C, Math.max(z0, b[1] - lo)), V(A, Math.max(z0, a[1] - lo)), V(A, a[1] + hi), V(C, b[1] + hi)]), CONC, L.plaster); }
      const Z = hex(ZINC); k.strip([p, a[1] + 1.12], [r, b[1] + 1.12], .06, -.13, -.05, Z, L.metal); const m = Math.round((r - p) / .15); for (let j = 0; j <= m; j++) { const e = p + (r - p) * j / m, z = a[1] + (b[1] - a[1]) * j / m; k.strip([e - .012, z + hi], [e + .012, z + hi], .84, -.1, -.076, Z, L.metal); } }
    // the flight seen from below
    if (n) for (let i = 0; i + 1 < bend.length; i++) { const [a, b] = [bend[i], bend[i + 1]], y = z => Math.max(z0 + .01, z - .5); if (a[0] - b[0] < .01) continue; face(pen, V(f(b[0], F.high[3]), y(b[1])), V(f(b[0], F.B), y(b[1])), V(f(a[0], F.B), y(a[1])), V(f(a[0], F.high[3]), y(a[1])), hex('#8f908b'), L.plaster); } }
  { const Z = hex(ZINC), post = pts => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], k = t.kit(f(a[0], a[1]), f(b[0], b[1])); k.box(0, k.L, F.TOP + 1.04, F.TOP + 1.1, -.03, .03, Z, L.metal); const m = Math.round(k.L / .15); for (let j = 0; j <= m; j++) k.box(k.L * j / m - .012, k.L * j / m + .012, F.TOP, F.TOP + 1.04, -.012, .012, Z, L.metal); } }; post([[F.low[0] - .08, F.low[2]], [F.low[0] - .08, F.low[3] - .08], [F.u1 + .1, F.low[3] - .08]]); }
  yield;
  // ---------- the two boxes of rusty steel ----------
  const seams = (k, y0, y1, step = .6) => { const m = Math.max(1, Math.round(k.L / step)); for (let i = 1; i < m; i++) k.box(k.L * i / m - .012, k.L * i / m + .012, y0, y1, 0, .012, SEAM, L.metal); };
  for (const [r, y0, top, mid, lou, bays, door] of [[F.low, z0, F.LOW, 3.5, 4.75, 5, 1], [F.high, F.floor, F.HIGH, 5.85, 6.8, 4, -1]]) { const [a, b, c, d] = r, high = door < 0;
    { const k = K(b, c, b, d), e = .6, w = (k.L - 2 * e) / bays; k.holes.push([[[e, y0 + (high ? .32 : .05)], [k.L - e, y0 + (high ? .32 : .05)], [k.L - e, lou], [e, lou]], .4]); k.wall([0, k.L, y0 - .1, top], RUST, L.metal); k.pane(e - .1, k.L - e + .1, y0, lou, -.4, .9); const D = hex(DARK);
      for (let i = 0; i <= bays; i++) k.box(e + w * i - .035, e + w * i + .035, y0, lou, -.4, -.32, D, L.metal); if (!high) k.box(e, k.L - e, 2.62, 2.7, -.4, -.31, D, L.metal); k.box(e, k.L - e, mid - .05, mid + .05, -.4, -.3, D, L.metal); for (let i = 0; i < 5; i++) { const y = mid + .1 + (lou - mid - .1) * i / 5; k.box(e, k.L - e, y, y + .1, -.22, -.06, RUST, L.metal); } for (let i = 1; i < bays; i++) k.box(e + w * i - .04, e + w * i + .04, mid, lou, -.24, -.2, SEAM, L.metal);
      if (door >= 0) { const u = e + w * door; for (const [p, q] of [[u + .05, u + w / 2], [u + w / 2, u + w - .05]]) k.ring([[p + .12, y0 + .16], [q - .12, y0 + .16], [q - .12, 2.5], [p + .12, 2.5]], [[p, y0 + .02], [q, y0 + .02], [q, 2.62], [p, 2.62]], -.4, -.3, D, L.metal); }
      seams(k, lou + .06, top - .05, .62); k.box(0, k.L, lou, lou + .02, 0, .02, SEAM, L.metal); }
    for (const k of [K(b, d, a, d), K(a, c, b, c)]) { const s = k.N[2] < 0; k.wall([0, k.L, high && !s ? 3.4 : z0, top], RUST, L.metal); seams(k, high ? 5.2 : z0 + .1, top - .05, .72); k.box(0, k.L, lou + .1, lou + .12, 0, .012, SEAM, L.metal); }
    { const k = K(a, d, a, c); k.wall([0, k.L, high ? F.TOP - .1 : F.LOW - .5, top], RUST, L.metal); if (high) { k.box(k.L / 2 - 1, k.L / 2 + 1, F.TOP, top - .02, 0, .02, hex(DARK), L.metal); } }
    const o = rect(f, a, b, c, d); flat(pen, o, top - .3, hex(FELT), L.plaster); t.round(o, k => { k.box(0, k.L, top - .02, top + .05, -.16, .03, RUST, L.metal); t.back(k, .1, k.L - .1, top - .3, top, -.14, RUST, L.metal); }); }
  // the wall under the wide steps, to the north
  { const k = K(F.flights[0], F.high[3], F.high[1], F.high[3]), line = [[0, z0], [k.L, z0]]; for (const u of [F.high[1], 50.8, 51.9, F.flights[0]]) line.push([F.flights[0] - u, slope(u) - .1]); k.wall(line.slice(0, -1), RUST, L.metal); }
  yield;
  // ---------- tubs with grass and small maples, the pine on the terrace, tables and benches there ----------
  const grass = [], bush = [], pine = [];
  F.tubs.forEach(([a, b, c, d, z], i) => { const r = rect(f, a, b, c, d); t.slabOf(r, z0, z, '#4a3f33', L.metal, '#97603c', L.metal); for (let j = 0; j < 26; j++) { const [x, y] = f(a + .25 + (b - a - .5) * rnd(j, i + 3), c + .25 + (d - c - .5) * rnd(j, i + 7)); grass.push([x, z - .05, y, .34 + .2 * rnd(j, i), rnd(j, i + 9), 1.25]); } const [x, y] = f((a + b) / 2, (c + d) / 2); for (let j = 0; j < 5; j++) bush.push([x + .5 * Math.cos(j * 2.4), z + .7 + .28 * j, y + .5 * Math.sin(j * 2.4), .5, rnd(j, i + 20), 1]); t.rod([x, y, z - .1], [x, y, z + 1.6], .05, '#5a4a3c'); });
  { const [x, y] = f(...F.tree), T = F.TOP; t.slabOf(rect(f, F.tree[0] - .8, F.tree[0] + .8, F.tree[1] - .8, F.tree[1] + .8), T, T + .45, '#4a3f33', L.metal, '#97603c', L.metal); t.rod([x, y, T], [x + .25, y + .1, T + 5], .13, '#6b4a36'); for (let j = 0; j < 20; j++) { const h = 1.7 + 3.9 * j / 19, a = j * 2.4, r = 1.75 * (1.15 - j / 22) * (.6 + .5 * rnd(j, 2)), p = [x + r * Math.cos(a), y + r * Math.sin(a)]; t.rod([x + .05 * h, y + .02 * h, T + h - .3], [...p, T + h], .035, '#6b4a36', 4); pine.push([...p.slice(0, 1), T + h - .2, p[1], .72 - .012 * j, rnd(j, 5), .62]); } }
  for (const [u, v, w] of [[29, 8, 0], [33.5, 7, 1], [37, 9.5, 0], [35.5, 19.5, 1], [29.5, 4, 1]]) { const g = frame(f(u, v), f.a + (w ? 1.57 : 0)); for (const [y, d, h] of [[0, .4, .74], [-.72, .15, .45], [.72, .15, .45]]) { t.slabOf(rect(g, -.95, .95, y - d, y + d), F.TOP + h - .06, F.TOP + h, '#8d7a60', L.wood); t.under(rect(g, -.95, .95, y - d, y + d), F.TOP + h - .06, '#6d5d48', L.wood); for (const x of [-.8, .8]) t.slabOf(rect(g, x - .04, x + .04, y - d + .04, y + d - .04), F.TOP, F.TOP + h - .06, '#3b3f42', L.metal); } }
  // ---------- the car park: a low fence of round poles towards the street, and old beams on the ground before it ----------
  { const line = (a, b) => { const p = f(...a), q = f(...b), l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 2.6), at = i => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]; for (let i = 0; i <= n; i++) { t.post(at(i), .08, .56, .085, '#8b7d68', L.wood); if (i < n) t.rod([...at(i), .6], [...at(i + 1), .6], .08, '#9a8b74', 7, L.wood); for (const s of [0, 1 / 3, 2 / 3]) if (i < n) block.push([...at(i + s), .2]); } };
    line([64.9, 9], [64.9, -2]); line([64.9, -8.5], [64.9, -13.4]); line([64.9, -13.6], [98, -13.6]); for (const [a, b] of [[8.6, 5.4], [5.2, 1.8], [1.4, -1.6]]) { const r = rect(f, 64.2, 64.5, b, a); t.slabOf(r, .1, .38, '#7d705d', L.wood); } }
  shop.group.add(...growth([...grass, ...bush], leafOf(), true), ...growth(pine, leafOf())); yield { ...shop.finish(mat, 64), lamps: [] };
}
