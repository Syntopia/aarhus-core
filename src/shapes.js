// Shapes the large hand-made places share. Outlines are [x, y] in metres, heights are absolute. All go into a Pen (src/mesh.js).
import * as THREE from 'three';
import { LAYER as L } from './textures.js';
import { face } from './kit.js';

export const V = (p, z) => [p[0], z, -p[1]];
const v2 = l => l.map(p => new THREE.Vector2(...p));
// a level surface with holes, seen from above, or from below with down
export function flat(pen, r, z, col, lay, { holes = [], down } = {}) {
  const all = [...r, ...holes.flat()], i = pen.n, h = typeof z === 'function' ? z : () => z; for (const p of all) pen.v(...V(p, h(p)), 0, down ? -1 : 1, 0, p[0], p[1], col, lay, 0);
  for (const t of THREE.ShapeUtils.triangulateShape(v2(r), holes.map(v2))) { const [a, b, c] = t.map(j => all[j]), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; pen.I.push(i + t[0], i + t[ccw !== !!down ? 1 : 2], i + t[ccw !== !!down ? 2 : 1]); }
}
export function column(pen, [x, y], z0, z1, r, col, lay = L.plaster, r1 = r, n = 12) {
  const j = pen.n; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pen.v(x + c * r, z0, -(y + s * r), c, 0, -s, a * r, z0, col, lay, 0); pen.v(x + c * r1, z1, -(y + s * r1), c, 0, -s, a * r, z1, col, lay, 0); }
  for (let i = 0; i < n; i++) { const k = j + i * 2; pen.I.push(k, k + 2, k + 3, k, k + 3, k + 1); }
}
// a beam between two points [x, y, z], square in section
export function beam(pen, a, b, w, h, col, lay = L.smooth) {
  const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); if (l < .01) { pen.box(V(a, Math.min(a[2], b[2])), [1, 0], [0, 1], w, Math.abs(b[2] - a[2]), h, col, lay, 0, 1); return; }
  const n = [-d[1] / l * w / 2, d[0] / l * w / 2], L0 = [a[0] + n[0], a[1] + n[1]], R0 = [a[0] - n[0], a[1] - n[1]], L1 = [b[0] + n[0], b[1] + n[1]], R1 = [b[0] - n[0], b[1] - n[1]], z = h / 2;
  face(pen, V(R0, a[2] + z), V(R1, b[2] + z), V(L1, b[2] + z), V(L0, a[2] + z), col, lay); face(pen, V(R1, b[2] - z), V(R0, a[2] - z), V(L0, a[2] - z), V(L1, b[2] - z), col, lay);
  face(pen, V(R0, a[2] - z), V(R1, b[2] - z), V(R1, b[2] + z), V(R0, a[2] + z), col, lay); face(pen, V(L1, b[2] - z), V(L0, a[2] - z), V(L0, a[2] + z), V(L1, b[2] + z), col, lay);
}
// a pitched roof on a house whose front runs from k.a along k: depth inwards, a gable or a hip at either end
export function pitched(pen, k, depth, eave, ridge, col, lay, { hip0 = 0, hip1 = 0, over = .35, wall, wlay } = {}) {
  const m = -depth / 2, o = over, dz = (ridge - eave) / (depth / 2) * over, p = (u, z, q) => k.at(u, z, q), u0 = hip0 ? -o : 0, u1 = hip1 ? k.L + o : k.L, r0 = p(hip0, ridge, m), r1 = p(k.L - hip1, ridge, m), e = eave - dz;
  face(pen, p(u0, e, o), p(u1, e, o), r1, r0, col, lay); face(pen, p(u1, e, -depth - o), p(u0, e, -depth - o), r0, r1, col, lay);
  if (hip0) face(pen, p(u0, e, -depth - o), p(u0, e, o), r0, r0, col, lay); else if (wall) face(pen, p(0, eave, -depth), p(0, eave, 0), r0, r0, wall, wlay);
  if (hip1) face(pen, p(u1, e, o), p(u1, e, -depth - o), r1, r1, col, lay); else if (wall) face(pen, p(k.L, eave, 0), p(k.L, eave, -depth), r1, r1, wall, wlay);
}
export class Line { // a line measured in metres from its start
  constructor(g) { this.g = g; this.cum = [0]; for (let i = 1; i < g.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1])); this.L = this.cum.at(-1); }
  at(s, o = 0) { let i = 1; while (i < this.g.length - 1 && this.cum[i] < s) i++; const a = this.g[i - 1], b = this.g[i], l = this.cum[i] - this.cum[i - 1] || 1, t = (s - this.cum[i - 1]) / l, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return [a[0] + dx * l * t - dy * o, a[1] + dy * l * t + dx * o, dx, dy]; }
}
export const rnd = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return s - Math.floor(s); };
