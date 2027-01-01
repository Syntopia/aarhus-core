// Builds a facade in its own flat frame: u metres along the wall, h up, o out towards the street.
import * as THREE from 'three';
import { LAYER as L } from './textures.js';
export const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export function arch(cx, w, y0, ys, kind = 'round') { // opening outline, counter-clockwise; ys = where the curve starts
  const r = w / 2, p = [[cx - r, y0], [cx + r, y0]], N = 10; if (kind === 'flat') return [...p, [cx + r, ys], [cx - r, ys]];
  if (kind === 'oct') return [...p, [cx + r, ys], [cx + r * .5, ys + r * .72], [cx - r * .5, ys + r * .72], [cx - r, ys]];
  if (kind === 'point') { for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 3; p.push([cx - r + w * Math.cos(a), ys + w * Math.sin(a)]); } for (let i = N - 1; i >= 0; i--) { const a = i / N * Math.PI / 3; p.push([cx + r - w * Math.cos(a), ys + w * Math.sin(a)]); } return p; }
  const k = kind === 'low' ? .42 : 1; for (let i = 0; i <= N * 2; i++) { const a = i / N / 2 * Math.PI; p.push([cx + r * Math.cos(a), ys + r * k * Math.sin(a)]); } return p;
}
export function face(pen, a, b, c, d, col, lay) { // any four corners, counter-clockwise from the front
  const s = (p, q) => p.map((v, i) => v - q[i]), x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; let n = x(s(c, a), s(d, b)); const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
  const m = Math.hypot(n[0], n[2]), up = 1 / Math.max(.2, m), U = m < .05 ? p => [p[0], -p[2]] : p => [(p[0] * n[2] - p[2] * n[0]) / m, m > .98 ? p[1] : p[1] * up]; pen.quad(a, b, c, d, n, [a, b, c, d].flatMap(U), col, lay, 0);
}
export class Kit {
  constructor(pen, a, b, glass) { this.pen = pen; this.glass = glass; this.a = a; this.L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.d = [(b[0] - a[0]) / this.L, (b[1] - a[1]) / this.L]; this.N = [this.d[1], 0, this.d[0]]; this.holes = []; this.shift = a[0] * this.d[0] + a[1] * this.d[1]; }
  at(u, h, o = 0) { const [x, y] = this.d; return [this.a[0] + x * u + y * o, h + (this.z || 0) /* the foot of a house on a hill */, -(this.a[1] + y * u - x * o)]; }
  plan(u, o = 0) { const p = this.at(u, 0, o); return [p[0], -p[2]]; }
  rect(u0, u1, v0, v1, o, col, lay) { const s = this.shift; this.pen.quad(this.at(u0, v0, o), this.at(u1, v0, o), this.at(u1, v1, o), this.at(u0, v1, o), this.N, [s + u0, v0, s + u1, v0, s + u1, v1, s + u0, v1], col, lay, 0); }
  box(u0, u1, v0, v1, o0, o1, col, lay = L.smooth) { const e = this.pen.hair(); u0 -= e; u1 += e; v0 -= e; v1 += e; this.slab([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], o0, o1 + e, col, lay); }
  poly(pts, holes, o, col, lay) { const V = r => r.map(p => new THREE.Vector2(...p)), o2 = V(pts), h2 = holes.map(h => V([...h].reverse())), all = [...o2, ...h2.flat()], tri = THREE.ShapeUtils.triangulateShape(o2, h2), i = this.pen.n; for (const p of all) this.pen.v(...this.at(p.x, p.y, o), ...this.N, this.shift + p.x, p.y, col, lay, 0); for (const t of tri) this.pen.I.push(i + t[0], i + t[1], i + t[2]); }
  sides(pts, o0, o1, col, lay, inward) { pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], du = q[0] - p[0], dv = q[1] - p[1], l = Math.hypot(du, dv); if (l < 1e-4) return; const s = inward ? -1 : 1, n = [this.d[0] * dv / l * s, -du / l * s, -this.d[1] * dv / l * s], w = o1 - o0, c = [this.at(...p, o0), this.at(...q, o0), this.at(...q, o1), this.at(...p, o1)], uv = [0, 0, l, 0, l, w, 0, w]; inward ? this.pen.quad(c[1], c[0], c[3], c[2], n, uv, col, lay, 0) : this.pen.quad(...c, n, uv, col, lay, 0); }); }
  slab(pts, o0, o1, col, lay = L.smooth) { this.poly(pts, [], o1, col, lay); this.sides(pts, o0, o1, col, lay); }
  ring(inner, outer, o0, o1, col, lay = L.smooth) { this.poly(outer, [inner], o1, col, lay); this.sides(outer, o0, o1, col, lay); this.sides(inner, o0, o1, col, lay, 1); }
  strip(p, q, th, o0, o1, col, lay) { this.slab([p, q, [q[0], q[1] + th], [p[0], p[1] + th]], o0, o1, col, lay); }
  // opening with glass, bars and an optional surround; s = { kind, cols, rows, frame, trim, deep, sill, lit }
  win(cx, w, y0, ys, s = {}) {
    const { kind = 'flat', cols = 2, rows = 3, frame = '#f2f0ea', trim, tw = .14, deep = .22, sill, lit = 1, bar = .05 } = s, h = arch(cx, w, y0, ys, kind), top = Math.max(...h.map(p => p[1])), F = hex(frame); this.holes.push([h, deep, s.reveal]);
    if (lit !== null) this.pane(cx - w / 2 - .1, cx + w / 2 + .1, y0 - .1, top + .1, -deep, lit, kind === 'flat' || kind === 'low'); const o0 = -deep, o1 = -deep + .06; for (let i = 0; cols && i <= cols; i++) { const u = cx - w / 2 + w * i / cols; this.box(u - bar / 2 - (i ? 0 : .02), u + bar / 2 + (i === cols ? .02 : 0), y0, top, o0, o1, F); } for (let j = 0; rows && j <= rows; j++) { const v = y0 + (top - y0) * j / rows; this.box(cx - w / 2, cx + w / 2, v - bar / 2, v + bar / 2, o0, o1, F); }
    if (trim) this.ring(h, arch(cx, w + tw * 2, y0 - (kind === 'flat' ? tw : 0), ys + (kind === 'flat' ? tw : 0), kind), 0, .07, hex(trim), s.tlay ?? L.smooth); if (sill) this.box(cx - w / 2 - .15, cx + w / 2 + .15, y0 - .14, y0, 0, .16, hex(sill));
  }
  pane(u0, u1, v0, v1, o, lit = 1, home = false) { if (!this.glass) return this.rect(u0, u1, v0, v1, o, [32, 40, 43], L.smooth); const r = Math.sin(this.at(u0, v0)[0] * 12.99 + v0 * 78.2 + u0 * 37.7) * 43758.5, k = lit === 0 ? 0 : r - Math.floor(r); this.glass.push([this.at(u0, v0, o), this.at(u1, v0, o), this.at(u1, v1, o), this.at(u0, v1, o), this.N, lit > 1 ? 1 : k, home && u1 - u0 < 3.4 && v1 - v0 < 3.4 ? [u1 - u0, v1 - v0] : [0, 0]]); }
  wall(pts, col, lay) { const o = Array.isArray(pts[0]) ? pts : [[pts[0], pts[2]], [pts[1], pts[2]], [pts[1], pts[3]], [pts[0], pts[3]]]; const span = (l, c) => [Math.min(...l.map(p => p[c])), Math.max(...l.map(p => p[c]))], off = h => [0, 1].some(c => { const [a, b] = span(o, c), [x, y] = span(h[0], c); return x >= b - .01 || y <= a + .01; }), wait = this.holes.filter(off) /* openings that lie in another wall wait for that one: cut out here, they would turn this one inside out */, mine = this.holes.filter(h => !off(h)); this.poly(o, mine.map(h => h[0]), 0, col, lay); for (const [h0, d, c] of mine) { const h = h0.map(([u, v]) => [u, v === 0 ? -.01 : v === .12 ? .124 : v]); /* not level with the street or the pavement */ this.sides(h, -d, 0, c ? hex(c) : col, c ? L.smooth : lay, 1); } this.holes = wait; }
}
