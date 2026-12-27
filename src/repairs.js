// What years of digging do to a street: asphalt patches, trenches filled in again, setts that have sunk, small potholes, skid marks.
// Each one is a real spot with a place and a depth, so the wheels feel what the eye sees: dent(x, y) is the height there.
import { LAYER as L, hash } from './textures.js';
const PATCH = 0, TRENCH = 1, SUNK = 2, SKID = 3, HOLE = 4;

export function repairs(city) {
  const [x0, y0, x1, y1] = city.frame, w = Math.ceil(x1 - x0), h = Math.ceil(y1 - y0), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, -x0, -y0);
  ['road', 'settRoad', 'sett', 'slab', 'cycle', 'fanroad', 'fan', 'lane', 'stone', 'yard'].forEach((k, i) => { g.fillStyle = `rgb(${(i + 1) * 20},0,0)`; for (const p of city.ground[k] || []) { g.beginPath(); for (const r of p) { r.forEach((q, j) => j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); } g.fill('evenodd'); } });
  g.fillStyle = '#000'; for (const b of city.buildings) { if (b.open || b.y > 2) continue; g.beginPath(); b.r[0].forEach((q, j) => j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.fill(); }
  const d = g.getImageData(0, 0, w, h).data, at = (x, y) => { const i = Math.floor(x - x0), j = Math.floor(y - y0); return i < 0 || j < 0 || i >= w || j >= h ? 0 : Math.round(d[(j * w + i) * 4] / 20); };; c.width = c.height = 0; // lets the picture go
  const list = [], fits = (x, y, a, l, w, kind) => { const c = Math.cos(a), s = Math.sin(a), n = Math.max(1, Math.ceil(l / 1.5)); for (let i = 0; i <= n; i++) for (const v of [-1, 0, 1]) { const u = (i / n - .5) * (l + .5), q = v * (w / 2 + .35); if (at(x + c * u - s * q, y + s * u + c * q) !== kind) return false; } return !list.some(f => f.t !== SKID && Math.hypot(f.x - x, f.y - y) < (f.l + l) / 2 * .8 + .3); };
  const add = (t, x, y, a, l, w, z, tone, kind) => { if (fits(x, y, a, l, w, kind)) list.push({ t, x, y, a, l, w, z, tone, kind }); };
  let n = 0; for (const r of city.roads) { if (/footway|path|cycleway|steps/.test(r.k) || r.w < 4 || r.u) continue; for (let i = 1; i < r.g.length; i++) { const [ax, ay] = r.g[i - 1], [bx, by] = r.g[i], len = Math.hypot(bx - ax, by - ay), h = Math.atan2(by - ay, bx - ax), nx = -Math.sin(h), ny = Math.cos(h);
    for (let u = 4 + 9 * hash(++n, 1); u < len - 2; u += 7 + 20 * hash(n, 2)) { n++; const R = k => hash(n, k), o = (R(3) - .5) * (r.w - 1.6), x = ax + (bx - ax) * u / len + nx * o, y = ay + (by - ay) * u / len + ny * o, k = at(x, y), q = R(4);
      if (k === 1) { if (q < .4) add(PATCH, x, y, h + (R(5) - .5) * .06, 1 + 2.6 * R(6), .7 + 1.5 * R(7), R(8) < .5 ? .012 : -.018, R(9), 1); else if (q < .58) add(TRENCH, x, y, h + (R(5) - .5) * .03, 5 + 13 * R(6), .55 + .4 * R(7), -.02 - .014 * R(8), R(9) * .5, 1); else if (q < .72) add(TRENCH, x - nx * o, y - ny * o, h + Math.PI / 2 + (R(5) - .5) * .1, r.w - .9, .6 + .3 * R(7), -.024 - .012 * R(8), R(9) * .5, 1); else if (q < .88) { const l = 3 + 4 * R(6), a = h + (R(5) - .5) * .12; for (const s of [-.74, .74]) add(SKID, x - Math.sin(a) * s, y + Math.cos(a) * s, a, l, .2, 0, .4 + .6 * R(9), 1); } else if (q < .95) add(HOLE, x, y, R(5) * 3, .5 + .35 * R(6), .4 + .3 * R(7), -.035, R(9), 1); }
      else if (k === 2 || k === 3) { if (q < .6) add(SUNK, x, y, h + R(5), 1.8 + 2.2 * R(6), 1.4 + 1.2 * R(7), -.03 - .022 * R(8), R(9), k); } } } }
  for (const [x, y, a] of city.props.stoplines) for (const v of [-2.4, -.9]) add(SKID, x - Math.cos(a) * 3.4 - Math.sin(a) * v, y - Math.sin(a) * 3.4 + Math.cos(a) * v, a, 4, .2, 0, .8, 1);
  return list;
}
// what the wheels feel
export function dents(city, list) {
  const cells = new Map(), put = f => { const m = Math.hypot(f.l, f.w) / 2 + .3; for (let i = Math.floor((f.x - m) / 6); i <= Math.floor((f.x + m) / 6); i++) for (let j = Math.floor((f.y - m) / 6); j <= Math.floor((f.y + m) / 6); j++) { const k = i * 4096 + j; cells.has(k) || cells.set(k, []); cells.get(k).push(f); } };
  list.forEach(f => f.z && put(f)); for (const [x, y, k] of city.props.covers) if (!k) put({ x, y, a: 0, l: .72, w: .72, z: -.014, iron: 1 });
  const hit = { iron: 0 }, dent = (x, y) => { hit.iron = 0; let z = 0; for (const f of cells.get(Math.floor(x / 6) * 4096 + Math.floor(y / 6)) || []) { const c = Math.cos(f.a), s = Math.sin(f.a), dx = x - f.x, dy = y - f.y, e = Math.min(f.l / 2 - Math.abs(dx * c + dy * s), f.w / 2 - Math.abs(dy * c - dx * s)); if (e < 0) continue; z += f.z * Math.min(1, e / (f.t === SUNK ? .6 : .1)); if (f.iron) hit.iron = 1; } return z; };
  return { dent, hit };
}
// painted onto the street's own surface: same stones, same colour, and the shader (mesh.js) darkens, seams or sinks them
export function drawRepairs(pen, list, tint, mine = () => true) {
  list.forEach((f, i) => { if (!mine(f.x, f.y)) return; const c = Math.cos(f.a), s = Math.sin(f.a), z = (f.kind === 3 ? .12 : 0) + .005 + i % 9 * .0006, lay = f.kind === 1 ? L.asphalt : L.sett, col = tint[f.kind], m = Math.ceil(f.l / 6), seed = -(10 + f.t * 10 + Math.min(.99, f.tone) * 9), p = (u, v) => [f.x + c * u - s * v, z, -(f.y + s * u + c * v)];
    for (let k = 0; k < m; k++) { const a = f.l * (k / m - .5), b = f.l * ((k + 1) / m - .5), q = [p(a, -f.w / 2), p(b, -f.w / 2), p(b, f.w / 2), p(a, f.w / 2)]; pen.quad(...q, [0, 1, 0], q.flatMap(e => [e[0], e[2]]), col, lay, seed); pen.loc(f.l / m, f.w); } });
}
