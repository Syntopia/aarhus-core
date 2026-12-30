// Ballehage Søbad below the Marselisborg woods: a long low row of dark timber with changing rooms, a jetty with rails of steel, and two flags on the beach.
// Outlines, jetty and flagpoles are OpenStreetMap's. Heights, doors and rails are judged from four pictures on Wikimedia Commons and three on Mapillary (RhinoMind and others, CC BY-SA).
import { L, frame, rect, tools, C, V, face, rise, len } from './kit.js';

const DARK = '#3d3f3f', LIGHT = '#62676a', ROOF = '#4b4f50', RAIL = '#aeb4b6', WOOD = '#6f675c';
export default function* (w) {
  const f = frame([1085.9, -3901.3], -.6364), W = C(DARK), low = -1.6;
  // each row by itself, since the ground falls along it; the roof climbs towards the sea
  for (const [a, b, c, d, h, n] of [[0, 18, 0, 2.8, 2.5, 7], [18.1, 30.6, .1, 5.4, 3.2, 4], [30.7, 48.7, .1, 2.9, 2.5, 7]]) {
    const r = rect(f, a, b, c, d), z = Math.max(...r.map(p => rise(...p))) + .12, t = tools(w, z), back = h - .5, top = (k, i) => i === 0 ? [back, back] : i === 1 ? [back, h] : i === 2 ? [h, h] : [h, back];
    t.round(r, (k, i) => { const [y0, y1] = top(k, i); if (i === 2) for (let j = 0; j < n; j++) { const u = k.L * (j + .5) / n; if (n === 4 && j === 2) k.win(u, 2.2, .95, 2.05, { cols: 3, rows: 1, frame: '#d8d8d2', deep: .1 }); else { k.box(u - .45, u + .45, .04, 2.05, 0, .05, C(j % 3 === 1 ? LIGHT : '#4a4e50'), L.wood); k.box(u + .28, u + .36, 1, 1.08, .05, .1, C(RAIL), L.metal); } } k.wall([[0, low], [k.L, low], [k.L, y1], [0, y0]], W, L.wood); for (let y = .2; y < Math.min(y0, y1) - .1; y += .2) k.box(0, k.L, y, y + .025, 0, .012, C('#2c2e2e'), L.wood); if (i === 2) k.box(-.2, k.L + .2, h - .06, h + .14, -.05, .45, C(ROOF), L.metal); });
    const g = [f(a - .15, c - .2), f(b + .15, c - .2), f(b + .15, d + .35), f(a - .15, d + .35)]; const p = g.map((q, i) => V(q, z + (i < 2 ? back + .05 : h + .12))); face(w.pen, ...p, C(ROOF), L.metal); face(w.pen, ...[p[3], p[2], p[1], p[0]].map(q => [q[0], q[1] - .1, q[2]]), C('#2f3132'), L.wood);
    if (n === 4) { const k = t.kit(r[2], r[3]); t.text(k, 'BALLEHAGE SØBAD', k.L / 2, 2.55, .34, { ink: '#e6e6e0', o: .06 }); t.slabOf(rect(f, a - 3, b + 3, d, d + 2.6), low, .04, WOOD, L.wood); }
  }
  yield;
  // ---------- the jetty: planks, posts in the water, rails of steel with a wooden top ----------
  { const A = [1116.8, -3916.2], B = [1162.4, -3857.4], t = tools(w, 0), g = frame(A, Math.atan2(B[1] - A[1], B[0] - A[0])), l = len(A, B), y0 = Math.max(.35, rise(...A) + .1), y1 = .35, y = u => y0 + (y1 - y0) * Math.min(1, u / 26), W2 = 1.3, n = Math.round(l / 2.2);
    for (const s of [-1, 1]) for (let i = 1; i <= n; i++) { const u = l * i / n, v = l * (i - 1) / n, p = g(u, s * W2), q = g(v, s * W2); if (u > l - 4) break; t.post(p, y(u) - .1, y(u) + 1.05, .03, RAIL); if (i > 1) { t.bar([...q, y(v) + 1.08], [...p, y(u) + 1.08], .12, .05, '#8b8378', L.wood); for (const h of [.35, .7]) t.bar([...q, y(v) + h], [...p, y(u) + h], .03, .03, RAIL); t.fence(q, p, .08); } if (!(i % 2) && u > 28) t.post(g(u, s * 1.1), -4, .2, .12, '#3a342d', L.wood); }
    for (const v of [-.35, .35]) t.post(g(l + .12, v), -2.6, 1.1, .03, RAIL); for (let h = -1.8; h < .9; h += .32) t.bar([...g(l + .12, -.35), h], [...g(l + .12, .35), h], .04, .04, RAIL); }
  for (const p of [[1123.3, -3890.9], [1125.8, -3893]]) { const z = rise(...p); tools(w, z).flag(p, 8, { size: 1.5 }); }
}
