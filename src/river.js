// The river at Magasin, after a photo: terraces down to a low quay, and Frederiks Bro as a thin concrete deck.
import { LAYER as L } from './textures.js';
import { Pen } from './mesh.js';
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const near = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) < .15; };
export function railing(pen, a, b, y, off = .2) { // off = metres to the right of a -> b
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, col = hex('#2f3a3a'), m = [(a[0] + b[0]) / 2 + dy * off, (a[1] + b[1]) / 2 - dx * off];
  for (const h of [.35, .68, 1]) pen.box([m[0], y + h, -m[1]], [dx, -dy], [dy, dx], l, h === 1 ? .05 : .025, h === 1 ? .06 : .025, col, L.smooth, 0, 1);
  for (let u = Math.min(1, l / 2); u < l; u += 2) pen.box([a[0] + dx * u + dy * off, y, -(a[1] + dy * u - dx * off)], [dx, -dy], [dy, dx], .05, 1.02, .05, col, L.smooth, 0);
}
export const custom = city => (a, b) => { // quay edges that this file draws itself
  const m = mix(a, b, .5), s = city.steps, q = city.bridge; if (q && (near(m, q[0], q[1]) || near(m, q[3], q[2]))) return true;
  if (!s) return false; const { front: f, back: k } = s; return near(m, f[0], k[0]) || near(m, f.at(-1), k.at(-1)) || k.some((p, i) => i && near(m, k[i - 1], p));
};
export function riverside(city, KERB) {
  const pen = new Pen(), at = (p, y) => [p[0], y, -p[1]];
  const face = (a, b, c, d, col, lay) => { // corners counter-clockwise from the front; normal and metre-sized uv worked out here
    const u = [0, 1, 2].map(i => b[i] - a[i]), w = [0, 1, 2].map(i => d[i] - a[i]), v = [0, 1, 2].map(i => c[i] - a[i]); let n = [0, 1, 2].map(i => { const j = (i + 1) % 3, k = (i + 2) % 3; return u[j] * v[k] - u[k] * v[j] || v[j] * w[k] - v[k] * w[j]; }); const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
    const U = Math.abs(n[1]) > .7 ? p => [p[0], -p[2]] : (() => { const m = Math.hypot(n[0], n[2]); return p => [(p[0] * n[2] - p[2] * n[0]) / m, p[1]]; })(); pen.quad(a, b, c, d, n, [a, b, c, d].flatMap(U), col, lay, 0);
  };
  if (city.steps) {
    const { front, back, depth } = city.steps, S = [0]; for (let i = 1; i < front.length; i++) S.push(S[i - 1] + Math.hypot(front[i][0] - front[i - 1][0], front[i][1] - front[i - 1][1])); const len = S.at(-1);
    const P = (s, d) => { let i = 1; while (i < S.length - 1 && s > S[i]) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1]); return mix(mix(front[i - 1], front[i], t), mix(back[i - 1], back[i], t), d / depth); };
    const dir = s => { let i = 1; while (i < S.length - 1 && s > S[i]) i++; const a = front[i - 1], b = front[i], l = S[i] - S[i - 1]; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const LOW = -1.6, RISE = (KERB - LOW) / 4, edges = [1.7, 2.85, 4, depth], level = k => LOW + RISE * k; // tread k lies in front of riser k
    const stone = hex('#d0cabd'), paving = hex('#bdb5a9'), quay = hex('#b9ae93'), block = hex('#4a4b4a'), bays = [...S].sort((a, b) => a - b), each = (cuts, f) => { const c = [...new Set([...bays, ...cuts])].filter(v => v >= 0 && v <= len).sort((a, b) => a - b); for (let i = 1; i < c.length; i++) f(c[i - 1], c[i]); };
    const tread = (s0, s1, d0, d1, y, col, lay) => face(at(P(s0, d0), y), at(P(s1, d0), y), at(P(s1, d1), y), at(P(s0, d1), y), col, lay);
    each([], (a, b) => { tread(a, b, .42, edges[0], LOW, paving, L.sett); edges.forEach((d, k) => { face(at(P(a, d), level(k)), at(P(b, d), level(k)), at(P(b, d), level(k + 1)), at(P(a, d), level(k + 1)), stone, L.granite); if (k < 3) { tread(a, b, d, d + .32, level(k + 1), stone, L.granite); tread(a, b, d + .32, edges[k + 1], level(k + 1), paving, L.sett); } }); });
    // the quay wall slopes down from the bridge to just above the water
    const marks = [[0, KERB + .14], [1, KERB + .14], [5.5, -.95], [13, -.95], [15.5, -1.3], [len, -1.3]], top = s => { let i = 1; while (i < marks.length - 1 && s > marks[i][0]) i++; const [a, b] = [marks[i - 1], marks[i]]; return a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0]); };
    each(marks.map(m => m[0]), (a, b) => { const A = top(a), B = top(b); face(at(P(a, 0), -3), at(P(b, 0), -3), at(P(b, 0), B - .16), at(P(a, 0), A - .16), quay, L.stone); face(at(P(a, -.04), A - .16), at(P(b, -.04), B - .16), at(P(b, -.04), B), at(P(a, -.04), A), stone, L.granite); face(at(P(a, -.04), A), at(P(b, -.04), B), at(P(b, .42), B), at(P(a, .42), A), stone, L.granite); face(at(P(b, .42), LOW), at(P(a, .42), LOW), at(P(a, .42), A), at(P(b, .42), B), quay, L.stone); });
    // side walls of the cut
    const [a, b, c, d] = [P(0, 0), P(0, depth), P(len, 0), P(len, depth)]; face(at(a, -3), at(b, -3), at(b, KERB), at(a, KERB), quay, L.stone); face(at(d, -3), at(c, -3), at(c, KERB), at(d, KERB), quay, L.stone);
    for (const [s, o] of [[0, -.16], [len, .16]]) { const e = dir(s), m = P(s, depth / 2); pen.box([m[0] + e[0] * o, KERB, -(m[1] + e[1] * o)], [-e[1], -e[0]], [e[0], -e[1]], depth, .14, .32, stone, L.granite, 0); }
    // dark seat blocks along the step edges, and two flights of half-height steps
    const stairs = [7.6, 19.2], put = (s, d0, y, w, h, dp, col, lay) => { const e = dir(s), m = P(s, d0); pen.box([m[0] - e[1] * dp / 2, y, -(m[1] + e[0] * dp / 2)], [e[0], -e[1]], [-e[1], -e[0]], w, h, dp, col, lay, 0); }, clear = (s, w) => stairs.every(q => Math.abs(q - s) > w), taken = [];
    edges.forEach((e, k) => { for (const s of stairs) put(s, e - .36, level(k), 1.9, RISE / 2, .36, stone, L.granite); for (let s = 2 + (k % 2) * 1.6; s < len - .8; s += 3.2) if (clear(s, 1.5) && S.every(q => Math.abs(q - s) > .5)) { put(s, e + .05, level(k + 1), .85, .4, .45, block, L.granite); taken.push([k, s]); } });
    city.seats ||= []; edges.forEach((e, k) => { for (let s = 1.2 + k * .5; s < len - .6; s += .85) { const r = Math.sin(s * 91.7 + k * 37.1) * 43758.5; if (r - Math.floor(r) > .55 || !clear(s, 1.3) || taken.some(([j, q]) => (j === k || j === k - 1) && Math.abs(q - s) < .75)) continue; const p = P(s, e + .14), v = dir(s); city.seats.push([...p, Math.atan2(-v[0], v[1]), level(k)]); } });
  }
  if (city.bridge) {
    const [A, B, C, D] = city.bridge, len = Math.hypot(B[0] - A[0], B[1] - A[1]), P = (u, v, y) => at(mix(mix(A, B, u / len), mix(D, C, u / len), v), y), pale = hex('#e8e5da'), UNDER = -.38, TOP = KERB + .3, w = .35 / Math.hypot(D[0] - A[0], D[1] - A[1]);
    const prism = pts => { // profile (u, y) counter-clockwise seen from the east, pushed through the full width
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; face(P(p[0], 1, p[1]), P(p[0], 0, p[1]), P(q[0], 0, q[1]), P(q[0], 1, q[1]), pale, L.plaster); }
      for (let i = 1; i < pts.length - 1; i++) for (const v of [1, 0]) { const [p, q, r] = [pts[0], pts[i], pts[i + 1]].map(t => P(t[0], v, t[1])); v ? face(p, q, r, r, pale, L.plaster) : face(p, r, q, q, pale, L.plaster); }
    };
    prism([[len, -3], [len, UNDER], [len - 4, UNDER], [len - 2.5, -1.05], [len - 2.5, -3]]); prism([[0, -3], [1, -3], [1, -.8], [1.9, UNDER], [0, UNDER]]);
    face(P(0, 1, UNDER), P(0, 0, UNDER), P(len, 0, UNDER), P(len, 1, UNDER), pale, L.plaster);
    for (const [o, i] of [[0, w], [1, 1 - w]]) { const q = (v, y0, y1, flip) => flip ? face(P(0, v, y0), P(len, v, y0), P(len, v, y1), P(0, v, y1), pale, L.plaster) : face(P(len, v, y0), P(0, v, y0), P(0, v, y1), P(len, v, y1), pale, L.plaster); q(o, UNDER, TOP, o === 1); q(i, KERB - .05, TOP, o === 0); const [e, f] = o ? [i, o] : [o, i]; face(P(0, e, TOP), P(0, f, TOP), P(len, f, TOP), P(len, e, TOP), pale, L.plaster); for (const u of [0, len]) { const a = [P(u, e, KERB), P(u, f, KERB), P(u, f, TOP), P(u, e, TOP)]; u ? face(a[1], a[0], a[3], a[2], pale, L.plaster) : face(...a, pale, L.plaster); } }
    railing(pen, A, B, TOP, .17); railing(pen, C, D, TOP, .17);
  }
  return pen;
}
