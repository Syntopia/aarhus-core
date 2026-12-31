// Cloth as plain numbers: pieces that hang from a cord and are worked out point by point, as in reality. No three.js here, so it runs in node (npm test).
// A piece is N x N points held together by threads (straight, slanting and, loosely, over the next point against folding). Gravity pulls, and the wind presses on every small square by how squarely it stands to it.
// Judged: the cloth's weight and how much of the wind reaches down between the houses.
export const N = 9, POINTS = N * N, STEP = 1 / 60;
const TOP = N * 3;
const PRESS = 4.6, G = 9.81, ROUNDS = 5, MOST = 4.2; // the wind's push for the cloth's weight; at most so many m/s of wind
const lines = (() => { const l = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const i = r * N + c; if (c + 1 < N) l.push([i, i + 1, 1]); if (r + 1 < N) l.push([i, i + N, 1]); if (r + 1 < N && c + 1 < N) l.push([i, i + N + 1, .45], [i + 1, i + N, .45]); if (c + 2 < N) l.push([i, i + 2, .06]); if (r + 2 < N) l.push([i, i + 2 * N, .06]); } return l; })();
const FROM = Uint16Array.from(lines, l => l[0] * 3), TO = Uint16Array.from(lines, l => l[1] * 3), HARD = Float64Array.from(lines, ([a, b, k]) => { const ma = a < N ? 0 : 1, mb = b < N ? 0 : 1; return ma + mb ? k / (ma + mb) : 0; }), LIVE = Uint16Array.from(lines.keys()).filter(q => HARD[q] > 0); // the upper row is held by the cord
// w along the cord, h down from it, tip: how wide the lower edge is as a share of the upper. Places in `at`: x along the cord from the middle, y up, z out from it
export function cloth(w, h, tip = 1, seed = 0) {
  const at = new Float64Array(POINTS * 3), was = new Float64Array(POINTS * 3), push = new Float64Array(POINTS * 3), rest = new Float64Array(lines.length); let t = seed * 7.3, left = 0;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const i = (r * N + c) * 3, k = r / (N - 1); at[i] = (c / (N - 1) - .5) * w * (1 + (tip - 1) * k); at[i + 1] = -k * h; at[i + 2] = .02 * Math.sin(c + seed) * k; }
  lines.forEach(([a, b], i) => { rest[i] = Math.hypot(at[a * 3] - at[b * 3], at[a * 3 + 1] - at[b * 3 + 1]); }); was.set(at);
  function step(wx, wz) {
    t += STEP; push.fill(0); const v = Math.hypot(wx, wz), rough = .12 + .42 * v;
    for (let r = 0; r + 1 < N; r++) for (let c = 0; c + 1 < N; c++) {
      const a = (r * N + c) * 3, b = a + 3, d = a + N * 3, e = d + 3, ux = at[e] - at[a], uy = at[e + 1] - at[a + 1], uz = at[e + 2] - at[a + 2], vx = at[d] - at[b], vy = at[d + 1] - at[b + 1], vz = at[d + 2] - at[b + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
      // eddies that drift along the cloth make it ripple, also where the wind only brushes past
      const e1 = Math.sin(at[a] * 5.1 - t * (2.3 + 2.1 * v) + seed * 2.4) + .6 * Math.sin(at[a + 1] * 6.7 + t * (3.1 + 1.7 * v) + seed), e2 = Math.sin(t * 1.7 + seed * 3.1 + at[a + 1] * 2.2);
      const mx = (at[a] - was[a] + at[e] - was[e]) / 2 / STEP, my = (at[a + 1] - was[a + 1] + at[e + 1] - was[e + 1]) / 2 / STEP, mz = (at[a + 2] - was[a + 2] + at[e + 2] - was[e + 2]) / 2 / STEP;
      const s = (wx + rough * .35 * e2 - mx) * nx + (.18 * rough * e1 - my) * ny + (wz + rough * .55 * e1 - mz) * nz, f = PRESS * s * Math.min(6, Math.abs(s)) / 4; for (const i of [a, b, d, e]) { push[i] += f * nx; push[i + 1] += f * ny; push[i + 2] += f * nz; }
    }
    for (let p = N; p < POINTS; p++) { const r = p / N | 0, c = p % N, i = p * 3, share = 4 / ((r === N - 1 ? 1 : 2) * (c === 0 || c === N - 1 ? 1 : 2)); /* a point at the edge carries less cloth */ for (let k = 0; k < 3; k++) { const now = at[i + k], go = (now - was[i + k]) * .992 + (push[i + k] * share - (k === 1 ? G : 0)) * STEP * STEP; was[i + k] = now; at[i + k] = now + Math.max(-.12, Math.min(.12, go)); } }
    for (let n = 0; n < ROUNDS; n++) for (let j = 0; j < LIVE.length; j++) { const q = LIVE[j], a = FROM[q], b = TO[q], x = at[b] - at[a], y = at[b + 1] - at[a + 1], z = at[b + 2] - at[a + 2], l = Math.sqrt(x * x + y * y + z * z) + 1e-9, f = (l - rest[q]) / l * HARD[q]; if (a >= TOP) { at[a] += x * f; at[a + 1] += y * f; at[a + 2] += z * f; } if (b >= TOP) { at[b] -= x * f; at[b + 1] -= y * f; at[b + 2] -= z * f; } }
  }
  // wx, wz: metres a second along the cord and across it
  return { at, w, h, tick(dt, wx, wz) { const v = Math.hypot(wx, wz), k = v > MOST ? MOST / v : 1; left = Math.min(left + dt, STEP * 3); while (left >= STEP) { step(wx * k, wz * k); left -= STEP; } } };
}
