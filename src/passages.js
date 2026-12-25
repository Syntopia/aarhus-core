// The inside of every plain passage through a house: painted or brick side walls, a ceiling, a lamp, and a stone frame round both mouths.
// The openings in the houses are cut in buildings.js; which ways they follow is decided in scripts/build-data.mjs.
import * as THREE from 'three';
import { LAYER as L } from './textures.js';
import { hex } from './kit.js';
import { workshop } from './workshop.js';
import { lift } from './levels.js';
const WALLS = [[hex('#c9c3b4'), L.plaster], [hex('#b9a777'), L.plaster], [hex('#d8d5cc'), L.plaster], [hex('#8d4a36'), L.brick], [hex('#b99a63'), L.brick], [hex('#a7a399'), L.plaster]], FRAME = hex('#8f8b83'), BASE = hex('#66635d');

export function passages(city, mat, night) {
  const { group, pen, kit, finish } = workshop(city, night), lamps = [], bulbs = [];
  for (const [n, p] of city.under.entries()) { if (!p.c) continue;
    const [col, lay] = WALLS[(n * 7 + 3) % WALLS.length], r = p.r, near = m => { let b = [1e9]; for (let i = 1; i < p.c.length; i++) { const a = p.c[i - 1], c = p.c[i], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy), o = Math.abs((m[0] - a[0]) * dy - (m[1] - a[1]) * dx) / l, u = ((m[0] - a[0]) * dx + (m[1] - a[1]) * dy) / l; if (u > -2 && u < l + 2 && o < b[0]) b = [o, dx / l, dy / l]; } return b; };
    const hair = n % 7 * .0015; const i0 = pen.n, up = r.reduce((s, q) => s + lift(...q), 0) / r.length; for (const q of r) pen.v(q[0], p.h - hair, -q[1], 0, -1, 0, q[0], q[1], hex('#d2cfc6'), L.plaster, 0); for (const t of THREE.ShapeUtils.triangulateShape(r.map(q => new THREE.Vector2(...q)), [])) pen.I.push(i0 + t[0], i0 + t[2], i0 + t[1]);
    r.forEach((a, i) => { const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05) return; const [o, dx, dy] = near([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), side = Math.abs((b[0] - a[0]) * dy - (b[1] - a[1]) * dx) / l < .12 && o > p.w / 2 - .12;
      if (side) { const k = kit(b, a); k.rect(0, k.L, 0, p.h, hair, col, lay); k.box(0, k.L, 0, .35, 0, .05, BASE, L.granite); return; }
      if (l < p.w * .6) return; const k = kit(a, b), t = Math.min(.2, l * .08); k.box(-t, .02, 0, p.h + t, -.12, .06, FRAME, L.granite); k.box(k.L - .02, k.L + t, 0, p.h + t, -.12, .06, FRAME, L.granite); k.box(-t, k.L + t, p.h - .02, p.h + t + .06, -.12, .08, FRAME, L.granite); });
    const m = p.c.length === 2 ? [(p.c[0][0] + p.c[1][0]) / 2, (p.c[0][1] + p.c[1][1]) / 2] : p.c[p.c.length >> 1]; lamps.push(m); bulbs.push([m[0], p.h - .05 + up, -m[1]]); if (up) for (let i = i0; i < pen.n; i++) pen.P[i * 3 + 1] += up; // where the ground rises, so does the passage
  }
  const lamp = new THREE.MeshStandardMaterial({ color: 0xf2eee2, emissive: 0xffe2b0, emissiveIntensity: .6 }), I = new THREE.InstancedMesh(new THREE.CylinderGeometry(.15, .17, .1, 14), lamp, Math.max(1, bulbs.length)), M = new THREE.Matrix4(); bulbs.forEach((q, i) => I.setMatrixAt(i, M.makeTranslation(...q))); I.computeBoundingSphere(); group.add(I);
  const done = finish(mat); return { ...done, lamps, tick() { done.tick(); lamp.emissiveIntensity = .6 + 2.4 * night.value; } };
}
