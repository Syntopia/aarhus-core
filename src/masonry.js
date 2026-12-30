// Pieces of old brickwork the named houses share: friezes of small arches, round windows, stepped gables, and turned roofs such as onions and spires.
import { face, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V } from './shapes.js';

export const disc = (u, v, r, n = 24) => Array.from({ length: n }, (_, i) => [u + r * Math.cos(i / n * 2 * Math.PI), v + r * Math.sin(i / n * 2 * Math.PI)]);
// a frieze of small round arches between u0 and u1. top: its upper edge, a height or a function of u for a slope
export function arches(k, u0, u1, top, col, { step = .85, out = .2, high = .78, lay = L.brick } = {}) {
  const y = typeof top === 'function' ? top : () => top, n = Math.max(1, Math.round((u1 - u0) / step)), w = (u1 - u0) / n, g = w * .13, r = w / 2 - g;
  for (let i = 0; i < n; i++) { const a = u0 + i * w, b = a + w, m = (a + b) / 2, lo = Math.min(y(a), y(b)) - high, s = lo + .22, arc = Array.from({ length: 7 }, (_, j) => [m - r * Math.cos(j / 6 * Math.PI), s + r * Math.sin(j / 6 * Math.PI)]); k.slab([[a, lo], [a + g, lo], ...arc, [b - g, lo], [b, lo], [b, y(b)], [a, y(a)]], 0, out, col, lay); }
}
// a round window with rings and spokes of iron; call it before k.wall
export function rose(k, u, v, r, { deep = .3, frame = '#3a2b28', trim, tw = .2, tlay = L.brick, spokes = 12, rings = [.36, .7], pale } = {}) {
  const F = hex(frame), o = -deep; k.holes.push([disc(u, v, r), deep]); if (pale) k.poly(disc(u, v, r + .05), [], o, hex(pale), L.smooth); else k.pane(u - r, u + r, v - r, v + r, o, .3);
  for (const q of rings) k.ring(disc(u, v, r * q - .025), disc(u, v, r * q + .025), o, o + .05, F); for (let i = 0; i < spokes; i++) { const a = i / spokes * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), p = (d, e) => [u + c * d - s * e, v + s * d + c * e], q = r * rings[0]; k.slab([p(q, -.022), p(r, -.022), p(r, .022), p(q, .022)], o, o + .045, F); }
  if (trim) k.ring(disc(u, v, r), disc(u, v, r + tw), 0, .07, hex(trim), tlay);
}
// A gable that climbs in steps. Gives its outline from the right corner over the top to the left one, for k.wall; draws the caps, the edges and the back, so that it can stand up over the roof
export function steps(k, u0, u1, y0, y1, n, col, cap, { lay = L.brick, th = .45, tip = .7 } = {}) {
  const W = (u1 - u0) / 2, m = (u0 + u1) / 2, s = (W - tip) / (n - 1), h = (y1 - y0) / n, R = [[W, y0]]; for (let i = 0; i < n; i++) { const x = W - i * s; R.push([x, y0 + (i + 1) * h]); if (i < n - 1) R.push([x - s, y0 + (i + 1) * h]); }
  const pts = [...R.map(([x, y]) => [m + x, y]), ...R.slice(0).reverse().map(([x, y]) => [m - x, y])]; k.sides(pts, -th, 0, col, lay);
  const i0 = k.pen.n, b = pts.map(([u, v]) => [2 * m - u, v]).reverse(), back = Object.assign(Object.create(Object.getPrototypeOf(k)), k, { a: k.plan(2 * m, -th), d: k.d.map(v => -v), N: k.N.map(v => -v), holes: [] }); if (i0 >= 0) back.poly(b, [], 0, col, lay);
  for (let i = 0; i < n; i++) for (const e of i === n - 1 ? [0] : [-1, 1]) { const x = W - i * s, a = e ? m + e * x : m - x, c = e ? m + e * (x - s) : m + x; k.box(Math.min(a, c) - .05, Math.max(a, c) + (e ? 0 : .05), y0 + (i + 1) * h, y0 + (i + 1) * h + .13, -th - .07, .09, cap, L.stone); }
  return pts;
}
// a roof or a turret turned round a point: rows of [radius, height, colour above it], n sides, the first corner at the angle a
export function turned(pen, c, rows, n, a, col, lay = L.metal) {
  const p = (i, r, z) => V([c[0] + r * Math.cos(a + i / n * 2 * Math.PI), c[1] + r * Math.sin(a + i / n * 2 * Math.PI)], z);
  for (let j = 0; j + 1 < rows.length; j++) { const [r, z, own] = rows[j], [q, y] = rows[j + 1]; if (own === null) continue; for (let i = 0; i < n; i++) face(pen, p(i, r, z), p(i + 1, r, z), p(i + 1, q, y), p(i, q, y), own || col, lay); }
}
// a window laid on a wall instead of cut into it, for gables the roof draws
export function laidOn(k, u, w, y0, y1, frame, { cols = 2, rows = 3, o = .02 } = {}) { const F = hex(frame); k.pane(u - w / 2, u + w / 2, y0, y1, o, 1); for (let i = 0; i <= cols; i++) k.box(u - w / 2 + w * i / cols - .03, u - w / 2 + w * i / cols + .03, y0, y1, Math.min(0, o), o + .05, F); for (let j = 0; j <= rows; j++) k.box(u - w / 2, u + w / 2, y0 + (y1 - y0) * j / rows - .03, y0 + (y1 - y0) * j / rows + .03, Math.min(0, o), o + .05, F); }
// a group of n narrow windows between posts of stone, one row above another, with panels between the rows. rows: [[y0, y1], ...] from below; o: what each window takes. Call it before k.wall
export function lights(k, u, n, w, gap, rows, stone, { frame = '#eceae2', cols = 2, bars = 3, out = .14, sill = .2, head = .28, lay = L.stone, deep = .3, lit = 1, panel } = {}) {
  const W = n * w + (n + 1) * gap, a = u - W / 2, y0 = rows[0][0], y1 = rows.at(-1)[1]; rows.forEach(([p, q], j) => { for (let i = 0; i < n; i++) k.win(a + gap + w / 2 + i * (w + gap), w, p, q, { cols, rows: Array.isArray(bars) ? bars[j] : bars, frame, deep, lit, bar: .045 }); if (rows[j + 1]) { k.box(a, a + W, q, rows[j + 1][0], 0, out * .5, stone, lay); panel?.(a, W, q, rows[j + 1][0], j); } });
  for (let i = 0; i <= n; i++) k.box(a + i * (w + gap), a + i * (w + gap) + gap, y0, y1, 0, out, stone, lay); k.box(a - .12, a + W + .12, y0 - sill, y0, 0, out + .1, stone, lay); k.box(a - .08, a + W + .08, y1, y1 + head, 0, out + .06, stone, lay); return W;
}
// panes that lie in a slope: k is the wall below, h the height where the slope meets it, sl how steeply it climbs; from u0 to u1 along the wall and d0 to d1 metres in from it, n fields wide and m high
export function rooflight(t, k, h, sl, u0, u1, d0, d1, { n = 4, m = 1, frame = '#8f9694', glass = '#a9bcc0', out = .12, th = .07 } = {}) {
  const P = (u, d, o = out) => [...k.plan(u, -d), h + sl * d + o], Q = (u, d, o) => { const p = P(u, d, o); return V(p, t.z + p[2]); }, F = hex(frame); face(t.pen, Q(u0, d0), Q(u1, d0), Q(u1, d1), Q(u0, d1), hex(glass), L.smooth);
  for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; t.bar(P(u, d0), P(u, d1), th, th, F, L.metal); } for (let j = 0; j <= m; j++) { const d = d0 + (d1 - d0) * j / m; t.bar(P(u0, d), P(u1, d), th, th, F, L.metal); }
  for (const [a, b, c, d] of [[u0, d0, u1, d0], [u1, d0, u1, d1], [u1, d1, u0, d1], [u0, d1, u0, d0]]) face(t.pen, Q(a, b, -.05), Q(c, d, -.05), Q(c, d), Q(a, b), F, L.metal);
}
// a rail of upright bars along points [x, y, height]
export function rail(t, pts, { h = 1.05, step = 1.5, col = '#8b9193', bars = 3 } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / step)), at = (s, o) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s + o]; for (let j = 0; j <= n; j++) t.rod(at(j / n, 0), at(j / n, h), .025, col, 4); for (let j = 1; j <= bars; j++) t.rod(at(0, h * j / bars), at(1, h * j / bars), j === bars ? .03 : .014, col, 4); }
}
// thin bands along a wall that stop at its windows: call it before k.wall. ys: their lower edges
export function bands(k, ys, h, o, col, lay = L.stone, { from = 0, to = k.L, gap = .04 } = {}) { const cut = k.holes.map(([r]) => [Math.min(...r.map(p => p[0])) - gap, Math.max(...r.map(p => p[0])) + gap, Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[1]))]); for (const y of ys) { let u = from; for (const [a, b] of [...cut.filter(c => c[2] < y + h && c[3] > y).sort((p, q) => p[0] - q[0]), [to, to]]) { if (a > u + .05) k.box(u, Math.min(a, to), y, y + h, 0, o, col, lay); u = Math.max(u, b); } } }
// a mansard: a steep skirt from the eaves up to a break, `run` metres further in, and a low hipped roof above. r: four corners, the ridge along the first side
export function mansard(t, r, eave, knee, ridge, { run = 1.5, over = .4, col, lay = L.pantile, trim = '#d9d5ca', hip = 4 } = {}) {
  const c = [0, 1].map(i => r.reduce((s, p) => s + p[i], 0) / 4), ax = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, d = ax(r[0], r[1]), n = ax(r[0], r[3]), out = m => r.map((p, i) => { const s = i === 1 || i === 2 ? 1 : -1, q = i > 1 ? 1 : -1; return [p[0] + d[0] * s * m + n[0] * q * m, p[1] + d[1] * s * m + n[1] * q * m]; }), A = out(over), B = out(-run), K = hex(col), y = t.z; void c;
  A.forEach((p, i) => { const q = A[(i + 1) % 4], a = B[i], b = B[(i + 1) % 4]; face(t.pen, V(p, y + eave), V(q, y + eave), V(b, y + knee), V(a, y + knee), K, lay); face(t.pen, V(q, y + eave - .02), V(p, y + eave - .02), V(r[i], y + eave - .02), V(r[(i + 1) % 4], y + eave - .02), hex('#b9b4a8'), L.smooth); const k = t.kit(p, q); k.box(0, k.L, eave - .18, eave + .02, -.06, .03, hex(trim), L.smooth); });
  t.pitch(B, knee, ridge, { col, lay, over: .12, hip, trim: col, thick: .1 });
}
