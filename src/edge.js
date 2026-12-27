// The rim of the map: a belt of trees and scrub on a strip of grass just outside it, and barriers where a street is cut off, so that nobody looks out over the empty land behind. All by rule.
import * as THREE from 'three';
import { rise } from './levels.js';
import { hash } from './textures.js';
const inside = (x, y, r) => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) k = !k; return k; };
const boxed = r => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { r, a, b, c, d }; }, hit = (o, x, y, m = 0) => x > o.a - m && x < o.c + m && y > o.b - m && y < o.d + m;
const STEP = 4, WIDE = 15;
// trees [x, y, height], scrub [x, y, scale], gates [x, y, angle, width], strip: the grass
export function rim(city) {
  const area = city.area.filter(r => r.length > 4), within = (x, y) => city.area.some(r => inside(x, y, r)), trees = [], scrub = [], gates = [], P = [], I = [];
  const lines = area.flatMap(r => r.map((a, i) => [a, r[(i + 1) % r.length]])).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 3);
  const nearRim = o => lines.some(([a, b]) => o.a < Math.max(a[0], b[0]) + 30 && o.c > Math.min(a[0], b[0]) - 30 && o.b < Math.max(a[1], b[1]) + 30 && o.d > Math.min(a[1], b[1]) - 30);
  const houses = [...city.buildings.map(b => b.r[0]), ...city.back.map(b => b[2])].filter(r => r?.length > 2).map(boxed).filter(nearRim), sea = city.sea.map(g => g.map(boxed)), river = city.river.map(boxed);
  const wet = (x, y) => sea.some(([o, ...h]) => hit(o, x, y) && inside(x, y, o.r) && !h.some(q => inside(x, y, q.r))), built = (x, y, m) => houses.some(o => hit(o, x, y, m) && [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].some(([u, v]) => inside(x + u, y + v, o.r)));
  // where a line of the map crosses the rim
  const cross = (g, a, b) => { const out = []; for (let i = 0; i + 1 < g.length; i++) { const [p, q] = [g[i], g[i + 1]], d = [b[0] - a[0], b[1] - a[1]], e = [q[0] - p[0], q[1] - p[1]], k = d[0] * e[1] - d[1] * e[0]; if (Math.abs(k) < 1e-6) continue; const u = ((p[0] - a[0]) * e[1] - (p[1] - a[1]) * e[0]) / k, t = ((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]) / k; if (u > 0 && u < 1 && t >= 0 && t <= 1) out.push([a[0] + d[0] * u, a[1] + d[1] * u]); } return out; };
  const rails = [...city.tracks, ...city.rails].flatMap(l => l.slice(1).map((q, i) => [l[i], q])).filter(([p, q]) => nearRim(boxed([p, q]))), off = (x, y, [p, q]) => { const c = q[0] - p[0], d = q[1] - p[1], k = Math.max(0, Math.min(1, ((x - p[0]) * c + (y - p[1]) * d) / (c * c + d * d || 1))); return Math.hypot(x - p[0] - c * k, y - p[1] - d * k); };
  lines.forEach(([a, b], n) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let o = [t[1], -t[0]]; const m = [a[0] + t[0] * l / 2, a[1] + t[1] * l / 2]; if (within(m[0] + o[0], m[1] + o[1])) o = [-o[0], -o[1]];
    const at = (u, v) => [a[0] + t[0] * u + o[0] * v, a[1] + t[1] * u + o[1] * v], land = u => { const p = at(u, 3), q = at(u, -2); return !wet(...p) && !wet(...q) && !river.some(r => hit(r, ...q) && inside(...q, r.r)) && !rails.some(r => off(...at(u, -3), r) < 7); };
    const cuts = []; for (const r of city.roads) if (!/footway|path|cycleway|steps|pedestrian/.test(r.k) && r.w > 3) for (const p of cross(r.g, a, b)) { const u = (p[0] - a[0]) * t[0] + (p[1] - a[1]) * t[1]; if (land(u)) cuts.push([u - r.w / 2 - 1, u + r.w / 2 + 1]); }
    cuts.sort((p, q) => p[0] - q[0]); cuts.reduce((q, c) => { if (q && c[0] < q[1] + 1) { q[1] = Math.max(q[1], c[1]); return q; } gates.push(c); return c; }, null); // two streets that end together share a barrier
    for (const c of gates) if (c.length < 3) c.splice(0, 2, ...at((c[0] + c[1]) / 2, .5), Math.atan2(t[1], t[0]), c[1] - c[0]);
    const count = Math.max(1, Math.round(l / STEP)), w = l / count;
    for (let i = 0; i < count; i++) { const u = (i + .5) * w; if (!land(u)) continue; const R = k => hash(n * 1000 + i, k, 7);
      { const k = P.length / 3; for (const v of [i * w - .05, (i + 1) * w + .05]) for (const [d, down] of [[-.02, 0], [WIDE, 0], [WIDE + 9, 1]]) { const p = at(v, d), z = rise(...p); P.push(p[0], down ? Math.min(-2.7, z - 2) : z - .03, -p[1]); } const flip = o[0] * t[1] - o[1] * t[0] < 0; for (const [e, f, g] of [[0, 1, 3], [1, 4, 3], [1, 2, 4], [2, 5, 4]]) I.push(k + e, ...flip ? [k + g, k + f] : [k + f, k + g]); }
      const plant = (list, v, d, s, m) => { const p = at(v, d); if (!within(...p) && !built(...p, m)) list.push([...p, s]); };
      // scrub in two rows, close enough that one cannot see through; the trees stand behind it
      for (const j of [0, 1]) plant(scrub, (i + .25 + .5 * j) * w + (R(j) - .5) * .7, 2.3 + R(j + 2) * .8, .85 + .3 * R(j + 4), .9); plant(scrub, u + (R(6) - .5), 5.2 + R(7), 1.1 + .4 * R(8), 1.2);
      if (i % 2) plant(trees, u + (R(9) - .5) * 2, 5.4 + 2 * R(10), 8.5 + 3.5 * R(11), 1.6); else plant(trees, u + (R(9) - .5) * 2, 10.5 + 3 * R(10), 13 + 4.5 * R(11), 2.2); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return { trees, scrub, gates, strip: g };
}
