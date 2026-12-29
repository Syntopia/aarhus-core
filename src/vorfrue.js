// Vor Frue Kirke in Ryesgade, the Catholic church: tower front, spire, chapels, flying buttresses, nave, transept and choir.
// Outlines are from OpenStreetMap. The front and its heights were read from one photo the user gave; the sides and the choir, which it does not show, are by rule.
import { arch, face, hex } from './kit.js';
import { V, column } from './shapes.js';
import { LAYER as L } from './textures.js';
import { workshop } from './workshop.js';
import { W as SKY } from './weather.js';

const PARTS = [257139963, 257146918, 257146920, 257146921, 257146924, 1012919203, 1012919204, 1012919205, 1012919206, 1012919207, 1012919208, 1012919209, 1012919210, 1012919211, 1012919212, 1012919213, 1012919214, 1012919215, 1012919216, 1012919217];
const BRICK = hex('#a0604a'), DARK = hex('#7c4838'), STONE = hex('#a69d83'), PALE = '#cfcab2', CAP = hex('#565459'), LEAD = hex('#74787a'), GREEN = hex('#5c9f86'), ROOF = hex('#92948f'), WOOD = hex('#b57b42'), GOLD = hex('#d3a640');
// f metres towards the street from the middle of the tower, s metres to the north
const T = [-177.32, -499.8], E = [.991, -.1339], P = (f, s) => [T[0] + E[0] * f - E[1] * s, T[1] + E[1] * f + E[0] * s];
const X = 3.47, S = 3.62; // half the tower, along and across

export function vorFrue(city, mat, night) {
  const shop = workshop(city, night), { pen, kit, own, B } = shop; if (!B(257146924)) return shop.finish(mat);
  // the floodlights in the pavement and what they light (floodAt in weather.js): the user says the church is lit from below. Where exactly the lamps stand is judged
  { const [x, y] = P(-15.55, .3); SKY.wFlood2.value.set(x, -y, 21.4, 9.3); SKY.wFloodB.value.set(E[0], -E[1]); for (const s of [-6.2, -3, 3, 6.2]) city.props.floods.push([...P(7.7, s), Math.atan2(-E[1], -E[0])]); }
  own(PARTS, () => true); for (const id of PARTS) { const b = B(id); if (b) b.noRoof = true; }
  const wall = (f0, s0, f1, s1) => kit(P(f0, s0), P(f1, s1)), tri = (a, b, c, col, lay) => face(pen, a, b, c, c, col, lay), at = (f, s, z) => V(P(f, s), z);
  const hoop = (cx, cy, r, w) => [r, r + w].map(q => Array.from({ length: 20 }, (_, i) => [cx + q * Math.cos(i * Math.PI / 10), cy + q * Math.sin(i * Math.PI / 10)]));
  const disc = (k, cx, cy, r, w, o, col) => { const [a, b] = hoop(cx, cy, r, w); k.ring(a, b, o - .1, o, col); };
  const lancet = (k, u, w, y0, ys, o = {}) => k.win(u, w, y0, ys, { kind: 'point', cols: w > .8 ? 2 : 1, rows: Math.max(2, Math.round((ys - y0) / .8)), frame: '#5b5a55', trim: '#8a5240', tw: .16, tlay: L.brick, sill: '#6f5a50', deep: .3, bar: .04, ...o, lit: null }) ?? leaded(k, u, w, y0, ys, o.deep ?? .3);
  // leaded glass instead of the rooms behind ordinary windows: small dark panes, a few of them coloured
  const leaded = (k, u, w, y0, ys, deep) => { const h = arch(u, w, y0, ys, 'point'), top = Math.max(...h.map(p => p[1])); k.poly(h, [], -deep - .01, hex('#1d242b'), L.smooth); const c = ['#27343f', '#31414a', '#3a2f38', '#2b3a33', '#4a4030'], n = Math.max(2, Math.round(w / .3)), d = w / n, r = w * .5; for (let i = 0; i < n; i++) for (let v = y0, j = 0; v < top; v += .42, j++) { const a = u - w / 2 + i * d, m = Math.abs(a + d / 2 - u) + d / 2, lim = ys + (top - ys) * Math.sqrt(Math.max(0, 1 - m / r)) * .95; if (v + .4 < lim) k.rect(a + .02, a + d - .02, v + .02, v + .4, -deep + .004, hex(c[(i * 7 + j * 5 + (i * j) % 3) % 5]), L.smooth); } };
  // a row of small arches under a cornice, and the cornice itself
  const frieze = (k, z, u0 = 0, u1 = k.L, out = .3) => { const n = Math.max(1, Math.round((u1 - u0) / .62)), w = (u1 - u0) / n; k.box(u0 - out * .5, u1 + out * .5, z, z + .28, 0, out, DARK, L.brick); for (let i = 0; i <= n; i++) { const u = u0 + i * w; k.box(Math.max(u0, u - .1), Math.min(u1, u + .1), z - .42, z, 0, out * .7, DARK, L.brick); } };
  // a stepped buttress seen from the side: stages [top, how far out], with sloping caps
  const buttress = (f, s, df, ds, w, stages) => {
    const a = P(f, s), b = P(f + df * 3, s + ds * 3), k = kit(a, b), r = kit(b, a), pts = [[0, 0]]; let last = 0;
    stages.forEach(([z, o], i) => { const next = stages[i + 1]?.[1] ?? 0; pts.push([o, i ? last + (stages[i - 1][1] - o) * 1.3 : 0], [o, z]); last = z; if (next === 0) pts.push([0, z + o * 1.3]);
      const e = P(f + df * (o + .06), s + ds * (o + .06)), g = P(f + df * next, s + ds * next), x = [-ds * (w / 2 + .06), df * (w / 2 + .06)], q = (p, m, h) => V([p[0] + (E[0] * x[0] - E[1] * x[1]) * m, p[1] + (E[1] * x[0] + E[0] * x[1]) * m], h), z1 = z + (o - next) * 1.3 + .06; face(pen, q(e, -1, z), q(e, 1, z), q(g, 1, z1), q(g, -1, z1), CAP, L.smooth); });
    k.slab(pts, -w / 2, w / 2, BRICK, L.brick); r.poly(pts.map(([u, z]) => [r.L - u, z]).reverse(), [], w / 2, BRICK, L.brick);
  };

  // ---------- the tower ----------
  const M = S, Z1 = 24.9, Z2 = 30.8, front = wall(X, -S, X, S);
  front.win(M, 3.4, 8, 13.3, { kind: 'point', cols: 4, rows: 7, frame: PALE, trim: '#8a5240', tw: .34, tlay: L.brick, deep: .5, bar: .07, lit: null }); leaded(front, M, 3.4, 8, 13.3, .5); const o = -.38;
  for (const u of [-.82, .82]) { disc(front, M + u, 12.55, .66, .12, o, hex(PALE)); front.ring(arch(M + u, 1.36, 8, 12.5, 'point'), arch(M + u, 1.6, 8, 12.5, 'point'), o - .1, o + .02, hex(PALE)); } disc(front, M, 14.35, .82, .13, o + .02, hex(PALE)); for (let i = 0; i < 6; i++) disc(front, M + .48 * Math.cos(i * Math.PI / 3), 14.35 + .48 * Math.sin(i * Math.PI / 3), .22, .06, o + .03, hex(PALE));
  for (const [u, w, y] of [[-.42, .52, 20], [.42, .52, 20], [-1.75, .6, 19.2], [1.75, .6, 19.2]]) lancet(front, M + u, w, 18, y);
  front.win(M, 1.35, 23.5, 27.4, { kind: 'point', cols: 1, rows: 1, frame: '#54392f', trim: '#7c4838', tw: .2, tlay: L.brick, deep: .5, lit: null });
  front.wall([[0, 0], [2 * S, 0], [2 * S, Z1], [S + 1.44, Z1], [S + 1.44, Z2], [S - 1.44, Z2], [S - 1.44, Z1], [0, Z1]], BRICK, L.brick);
  disc(front, M, 21.35, .5, .16, .06, DARK); front.poly(hoop(M, 21.35, .5, 0)[0], [], .02, hex('#8a4a36'), L.brick); front.ring(arch(M, 2.3, 20.7, 21.1, 'point'), arch(M, 2.75, 20.5, 21.1, 'point'), 0, .16, DARK, L.brick);
  front.strip([M - 1.9, 20.6], [M, 23.05], .22, 0, .2, CAP); front.strip([M, 23.05], [M + 1.9, 20.6], .22, 0, .2, CAP); front.box(.1, 2 * S - .1, 17.35, 17.6, 0, .2, DARK, L.brick); frieze(front, 17.05, .75, 2 * S - .75, .22);
  for (const [u0, u1] of [[0, S - 1.46], [S + 1.46, 2 * S]]) frieze(front, Z1 - .2, u0, u1, .24); for (const s of [-1, 1]) for (const z of [9.6, 12.4, 15.4]) front.box(M + s * 2.35 - .22, M + s * 2.35 + .22, z, z + .95, 0, .07, CAP, L.smooth); // the dark slates beside the window
  // the other three sides, the same but plainer
  for (const k of [wall(X, S, -X, S), wall(-X, S, -X, -S), wall(-X, -S, X, -S)]) { const m = k.L / 2; for (const u of [-1.1, 1.1]) lancet(k, m + u, .6, 18.2, 20.1); k.win(m, 1.35, 23.5, 27.4, { kind: 'point', cols: 1, rows: 1, frame: '#54392f', trim: '#7c4838', tw: .2, tlay: L.brick, deep: .5, lit: null }); k.wall([[0, 0], [k.L, 0], [k.L, Z1], [m + 1.44, Z1], [m + 1.44, Z2], [m - 1.44, Z2], [m - 1.44, Z1], [0, Z1]], BRICK, L.brick); for (const [a, b] of [[0, m - 1.46], [m + 1.46, k.L]]) frieze(k, Z1 - .2, a, b, .24); k.box(.1, k.L - .1, 17.35, 17.6, 0, .2, DARK, L.brick); }
  // sound boards in the belfry
  for (const k of [front, wall(X, S, -X, S), wall(-X, S, -X, -S), wall(-X, -S, X, -S)]) { const m = k.L / 2; k.rect(m - .75, m + .75, 23.4, 28.7, -.5, [16, 14, 13], L.smooth); for (let z = 23.7; z < 28.3; z += .52) { const w = z < 27.4 ? .67 : Math.max(.1, .67 - (z - 27.4) * .62); k.strip([m - w, z], [m + w, z], .13, -.42, -.1, LEAD); } }
  // where the square becomes an octagon: four slanting sides behind small pyramids
  const eight = (r, z) => { const t = r * .4142; return [[r, -t], [r, t], [t, r], [-t, r], [-r, t], [-r, -t], [-t, -r], [t, -r]].map(([f, s]) => at(f, s * 1.04, z)); };
  for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const p = [a * X, b * 1.44], q = [a * 1.44, b * S], [c, d] = a * b > 0 ? [p, q] : [q, p], k = wall(...c, ...d); k.wall([0, k.L, Z1 - .3, Z2], BRICK, L.brick); const m = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2], top = at(...m, 28.6), e = .22, cn = at(a * (X + e), b * (S + e), Z1 + .1), c2 = at(c === p ? c[0] + a * e : c[0], c === q ? c[1] + b * e : c[1], Z1 + .1), d2 = at(d === p ? d[0] + a * e : d[0], d === q ? d[1] + b * e : d[1], Z1 + .1); tri(c2, cn, top, LEAD, L.metal); tri(cn, d2, top, LEAD, L.metal); }
  { const g = eight(X, 0).map(p => [p[0], -p[2]]); g.forEach((p, i) => { const k = kit(p, g[(i + 1) % 8]); frieze(k, Z2 - .42, 0, k.L, .34); }); }
  // the spire: dark lead towards the street, green on the sides that the weather has turned
  const rings = [[3.98, Z2 - .1], [3.5, 31.7], [3, 33.5], [2.5, 35.7], [.09, 47.2]].map(([r, z]) => eight(r, z)); for (let i = 0; i < 8; i++) for (let j = 0; j + 1 < rings.length; j++) { const n = (i + 1) % 8, col = i === 7 || i === 0 ? LEAD : i === 6 ? hex('#6f7f7a') : GREEN; face(pen, rings[j][i], rings[j][n], rings[j + 1][n], rings[j + 1][i], col, L.metal); }
  // dormers on the spire
  for (const [f, s] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (const [z, r, w, h] of [[34.2, 2.84, .95, 1.25], [40.4, 1.52, .4, .5]]) { const c = [f * (r + .34), s * (r + .34)], k = wall(c[0] + s * w / 2, c[1] - f * w / 2, c[0] - s * w / 2, c[1] + f * w / 2); k.slab([[0, z], [w, z], [w, z + h], [w / 2, z + h + w * .95], [0, z + h]], -1.1, 0, f > 0 ? LEAD : GREEN, L.metal); if (w > .6) { k.rect(.2, w - .2, z + .15, z + h, .012, hex('#d8d5c9'), L.smooth); k.rect(w / 2 - .05, w / 2 + .05, z + .45, z + .95, .025, [30, 30, 30], L.smooth); k.rect(w / 2 - .22, w / 2 + .22, z + .68, z + .78, .03, [30, 30, 30], L.smooth); } }
  { const c = P(0, 0); column(pen, c, 47, 48.1, .1, GREEN, L.metal); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 6, b = a + Math.PI / 6; column(pen, c, 48.35 + .32 * Math.sin(a), 48.35 + .32 * Math.sin(b), .32 * Math.cos(a) + .01, GOLD, L.metal, .32 * Math.cos(b) + .01, 14); } column(pen, c, 48.6, 50.3, .035, GOLD, L.metal, .02, 6);
    for (const k of [wall(0, -.6, 0, .6), wall(0, .6, 0, -.6)]) { const g = k.d[0] * -E[1] + k.d[1] * E[0] > 0, m = l => g ? l : l.map(([u, z]) => [1.2 - u, z]).reverse(); k.poly(m([[.1, 49.9], [.45, 49.65], [.8, 49.7], [1.05, 50.1], [1.2, 50.15], [1.02, 50.35], [.85, 50.15], [.5, 50], [.3, 50.4], [0, 50.45]]), [], .012, GREEN, L.metal); } }

  // ---------- the door ----------
  const D = 1.5, porch = wall(X + D, -2.05, X + D, 2.05), c = 2.05, gable = [[0, 0], [4.1, 0], [4.1, 4.3], [c, 8.2], [0, 4.3]], step = i => arch(c, 3 - i * .26, 0, 3.7 + i * .02, 'point');
  porch.ring(step(0), gable, -D, 0, BRICK, L.brick); for (let i = 1; i < 5; i++) porch.ring(step(i), step(i - 1), -.26 * i - .2, -.26 * i, i % 2 ? STONE : hex('#8b8069'), L.plaster);
  porch.rect(.9, 3.2, 3.25, 6, -1.22, STONE, L.plaster); porch.box(.9, 3.2, 3.15, 3.4, -1.3, -1.05, STONE, L.plaster); porch.rect(.9, 3.2, 0, 3.2, -1.25, WOOD, L.smooth); for (let u = .95; u < 3.2; u += .23) porch.box(u - .012, u + .012, .12, 3.15, -1.25, -1.225, hex('#7d5228')); porch.box(c - .025, c + .025, .12, 3.15, -1.25, -1.2, hex('#4d3118')); for (const z of [.7, 2.5]) for (const s of [-1, 1]) porch.box(c + s * .55 - .42, c + s * .55 + .42, z, z + .07, -1.25, -1.2, hex('#2c2c2c'));
  for (let i = 0; i < 5; i++) { const u = c + (i - 2) * .42, h = i === 2 ? 1.5 : 1; porch.ring(arch(u, .3, 3.5, 3.5 + h * .72, 'point'), arch(u, .4, 3.45, 3.5 + h * .72, 'point'), -1.2, -1.08, hex('#b7ae95'), L.plaster); const p = porch.plan(u, -1.14); column(pen, p, 3.5, 3.5 + h * .62, .1, hex('#8f866f'), L.plaster, .07, 8); column(pen, p, 3.5 + h * .62, 3.5 + h * .62 + .17, .06, hex('#8f866f'), L.plaster, .05, 8); }
  for (const s of [-1, 1]) { const u = q => c + s * q; const l = [[u(2.2), 4.15], [c, 8.35]]; s < 0 ? porch.strip(l[0], l[1], .24, -D, .14, CAP) : porch.strip(l[1], l[0], .24, -D, .14, CAP); for (let i = 1; i < 4; i++) porch.box(u(2.05 - i * .5) - .1, u(2.05 - i * .5) + .1, 4.3 + i * .97 + .2, 4.3 + i * .97 + .5, -.1, .12, CAP); } disc(porch, c, 6.95, .3, .12, .08, STONE); { const p = porch.plan(c, -.1); column(pen, p, 8.5, 9.6, .09, CAP, L.metal, .07, 8); column(pen, p, 9.6, 9.85, .1, CAP, L.metal, .38, 8); column(pen, p, 9.85, 10.3, .3, CAP, L.metal, .02, 8); } porch.box(.55, 3.55, 0, .16, 0, .5, hex('#8c8a84'), L.granite);

  // ---------- buttresses, stair turrets, chapels ----------
  for (const s of [-1, 1]) {
    buttress(X, s * 3.3, 1, 0, .75, [[9.4, 1.75], [14.4, 1.2], [19.2, .65]]); buttress(3.05, s * S, 0, s, .75, [[9.4, 1.45], [14.4, 1], [19.2, .55]]);
    const p = P(-2.1, s * 4.25); column(pen, p, 0, 18.6, 1.32, BRICK, L.brick, 1.32, 8); column(pen, p, 18.35, 18.75, 1.36, DARK, L.brick, 1.55, 8); column(pen, p, 18.75, 23, 1.6, GREEN, L.metal, .04, 8); column(pen, p, 23, 23.5, .04, GREEN, L.metal, .03, 6); for (const z of [6, 11, 16]) column(pen, p, z, z + .22, 1.4, DARK, L.brick, 1.4, 8);
    const a = s * 4.2, b = s * 8.9, f0 = -5.4, f1 = .9, q = s > 0 ? [[f1, a, f1, b], [f1, b, f0, b], [f0, b, f0, a]] : [[f1, b, f1, a], [f0, b, f1, b], [f0, a, f0, b]]; q.forEach(l => { const k = wall(...l); lancet(k, k.L / 2 + (l[0] === l[2] ? s * .5 * (l[0] > 0 ? 1 : -1) : 0), .95, 1.7, 3.1, { tw: .22 }); k.wall([0, k.L, 0, 5], BRICK, L.brick); k.box(0, k.L, 0, .5, 0, .12, DARK, L.brick); frieze(k, 4.75, 0, k.L, .24); });
    const m = at((f0 + f1) / 2, (a + b) / 2, 8.7), e = .3, r = [at(f1 + e, Math.min(a, b) - (s < 0 ? e : 0), 5), at(f1 + e, Math.max(a, b) + (s > 0 ? e : 0), 5), at(f0 - e, Math.max(a, b) + (s > 0 ? e : 0), 5), at(f0 - e, Math.min(a, b) - (s < 0 ? e : 0), 5)]; r.forEach((v, i) => tri(v, r[(i + 1) % 4], m, LEAD, L.metal));
    // flying buttress: a rising band over a quarter arch, down to a pier outside the chapel
    const N = 8, shape = [[0, 10.9], ...Array.from({ length: N - 1 }, (_, i) => { const u = (i + 1) / N * 4.6; return [u, 6.4 + 4.5 * Math.sqrt(1 - (u / 4.7) ** 2)]; }), [4.6, 6.4], [5.2, 6.4], [5.2, 8.6], [0, 13]];
    const at0 = P(-.9, s * 4.1), at1 = P(-.9, s * 9.3), k = kit(at0, at1), r2 = kit(at1, at0); k.slab(shape, -.3, .3, BRICK, L.brick); r2.poly(shape.map(([u, z]) => [r2.L - u, z]).reverse(), [], .3, BRICK, L.brick); k.strip([0, 13], [5.3, 8.52], .16, -.4, .4, CAP, L.smooth); k.box(4.55, 5.35, 0, 8.4, -.45, .45, BRICK, L.brick); r2.box(r2.L - 5.35, r2.L - 4.55, 0, 8.4, -.45, .45, BRICK, L.brick);
  }

  // ---------- nave, aisles, transept, choir ----------
  const N0 = -X, N1 = -21.5, N2 = -27.2, N3 = -32.9, W = 4.22, A = 8.85, EAVE = 18, RIDGE = 24.4, LOW = 6.6, UP = 9.4, bays = 4;
  for (const s of [-1, 1]) {
    const go = (f0, f1, y) => s > 0 ? wall(f0, y, f1, y) : wall(f1, -y, f0, -y);
    { const k = go(N0, N1, W), b = k.L / bays; for (let i = 0; i < bays; i++) for (const d of [-.62, .62]) lancet(k, b * (i + .5) + d, .72, 10.6, 14.6); k.wall([0, k.L, 0, EAVE], BRICK, L.brick); frieze(k, EAVE - .3); for (let i = 1; i < bays; i++) k.box(b * i - .3, b * i + .3, UP, EAVE - .9, 0, .4, BRICK, L.brick); }
    { const k = go(-5.4, N1, A), b = k.L / bays; for (let i = 0; i < bays; i++) lancet(k, b * (i + .5), 1.15, 2, 4.2, { tw: .2 }); k.wall([0, k.L, 0, LOW], BRICK, L.brick); k.box(0, k.L, 0, .5, 0, .12, DARK, L.brick); frieze(k, LOW - .3, 0, k.L, .24); for (let i = 1; i < bays; i++) { const f = -5.4 - b * i; buttress(f, s * A, 0, s, .6, [[3.4, .9], [5.4, .5]]); // each bay's roof lies between two walls that carry the thrust of the vault
        const c = kit(P(f, s * (W - .05)), P(f, s * (A + .1))), d = kit(P(f, s * (A + .1)), P(f, s * (W - .05))), q = [[0, UP - .3], [c.L, LOW - .3], [c.L, LOW + .7], [0, UP + 2.4]]; c.slab(q, -.27, .27, BRICK, L.brick); d.poly(q.map(([u, z]) => [d.L - u, z]).reverse(), [], .27, BRICK, L.brick); c.strip([0, UP + 2.4], [c.L + .1, LOW + .64], .12, -.34, .34, CAP); }
      for (let i = 0; i < 3; i++) { const f = N0 - 4 - i * 7.6, w = .9, z = 19.75, q = s * 2.95, l = s > 0 ? wall(f + w / 2, q, f - w / 2, q) : wall(f - w / 2, q, f + w / 2, q); l.slab([[0, z], [w, z], [w, z + .7], [w / 2, z + 1.35], [0, z + .7]], -1.3, 0, ROOF, L.metal); l.rect(.18, w - .18, z + .12, z + .66, .012, [34, 34, 34], L.smooth); } // small dormers
      const e = .3, z = LOW - (UP - LOW) / (A - W) * e, a = at(-5.4, s * (A + e), z), c2 = at(N1, s * (A + e), z), d = at(N1, s * W, UP), g = at(-5.4, s * W, UP); s > 0 ? face(pen, a, c2, d, g, ROOF, L.metal) : face(pen, c2, a, g, d, ROOF, L.metal); const p = s > 0 ? wall(-5.4, W, -5.4, A) : wall(-5.4, -A, -5.4, -W); p.poly(s > 0 ? [[0, 4], [p.L, 4], [p.L, LOW], [0, UP]] : [[0, 4], [p.L, 4], [p.L, UP], [0, LOW]], [], 0, BRICK, L.brick); }
    // transept: a gable towards the yard with one tall window
    const y = s > 0 ? wall(N1, A, N2, A) : wall(N2, -A, N1, -A), m = y.L / 2, te = 13.4, tr = 18.6; y.win(m, 2.3, 4, 9, { kind: 'point', cols: 3, rows: 6, frame: PALE, trim: '#8a5240', tw: .26, tlay: L.brick, deep: .4, lit: null }); leaded(y, m, 2.3, 4, 9, .4); y.wall([[0, 0], [y.L, 0], [y.L, te], [m, tr], [0, te]], BRICK, L.brick); y.strip([0, te], [m, tr], .3, -.3, .16, CAP); y.strip([m, tr], [y.L, te], .3, -.3, .16, CAP); disc(y, m, 13.6, .55, .18, .08, DARK);
    for (const [f, l] of [[N1, s > 0 ? [N1, W, N1, A] : [N1, -A, N1, -W]], [N2, s > 0 ? [N2, A, N2, W] : [N2, -W, N2, -A]]]) { const k = wall(...l); k.wall([0, k.L, 0, te], BRICK, L.brick); const e = f === N1 ? .25 : -.25, z = te - .25 * (tr - te) / m, q = [at(f + e, s * W, z), at(f + e, s * A, z), at((N1 + N2) / 2, s * A, tr), at((N1 + N2) / 2, s * W, tr)]; (f === N1) === (s > 0) ? face(pen, ...q, ROOF, L.metal) : face(pen, q[1], q[0], q[3], q[2], ROOF, L.metal); }
    { const k = go(N1, N2, W); k.rect(0, k.L, 12, EAVE, 0, BRICK, L.brick); frieze(k, EAVE - .3); } { const k = go(N2, N3, W); lancet(k, k.L / 2, 1.5, 4.5, 12.6, { frame: PALE, tw: .24 }); k.wall([0, k.L, 0, EAVE], BRICK, L.brick); frieze(k, EAVE - .3); }
    { const o = .4, z = EAVE - .4 * (RIDGE - EAVE) / W, a = at(N0, s * (W + o), z), b = at(N3, s * (W + o), z), d = at(N3, 0, RIDGE), g = at(N0, 0, RIDGE); s > 0 ? face(pen, a, b, d, g, ROOF, L.metal) : face(pen, b, a, g, d, ROOF, L.metal); }
  }
  const ap = [[N3, W], [-36.35, 1.95], [-36.35, -1.95], [N3, -W]], top = at(N3, 0, RIDGE); for (let i = 0; i < 3; i++) { const k = wall(...ap[i], ...ap[i + 1]); lancet(k, k.L / 2, 1.4, 4.5, 12.6, { frame: PALE, tw: .24 }); k.wall([0, k.L, 0, EAVE], BRICK, L.brick); k.box(0, k.L, 0, .6, 0, .14, DARK, L.brick); frieze(k, EAVE - .3); const g = p => [N3 + (p[0] - N3) * 1.11, p[1] * 1.09]; tri(at(...g(ap[i]), EAVE - .55), at(...g(ap[i + 1]), EAVE - .55), top, ROOF, L.metal); }
  for (const s of [-1, 1]) { buttress(-36.2, s * 1.95, -.9, s * .43, .6, [[7, 1.1], [13, .7]]); buttress(N3, s * W, -.38, s * .92, .6, [[7, 1.1], [13, .7]]); }
  return shop.finish(mat);
}
