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
export function laidOn(k, u, w, y0, y1, frame, { cols = 2, rows = 3, o = .02 } = {}) { const F = hex(frame); k.pane(u - w / 2, u + w / 2, y0, y1, o, 1); for (let i = 0; i <= cols; i++) k.box(u - w / 2 + w * i / cols - .03, u - w / 2 + w * i / cols + .03, y0, y1, 0, o + .05, F); for (let j = 0; j <= rows; j++) k.box(u - w / 2, u + w / 2, y0 + (y1 - y0) * j / rows - .03, y0 + (y1 - y0) * j / rows + .03, 0, o + .05, F); }
