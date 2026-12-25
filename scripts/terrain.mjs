// The hills north of the old town, from the feet of the walls in the 2006 city model (CC0, Aarhus Kommune). The old town and the harbour stay level.
// Returns heights in metres above the old town's streets on a 20 m grid; src/levels.js smooths between them.
import fs from 'node:fs';
export const WESTERN = [311378332, 16005360, 96290188], LAKES = [[311378332, 4], [16005360, 6.4], [96290188, 10], [380402, 31.6], [177617, 28], [37937163, 24.2], [1121725097, 23], [37937165, 21.6], [1307223904, 18.6]]; // the lakes in the university park and the height of their water: judged from the houses around, not measured
// the bottom of the valley through the university park. The model has no houses there, so these heights are judged from the slopes on both sides
// the brook through the Botanical Garden, judged in the same way from its ponds and the slopes beside it
const BROOK = [[-1150, 655, 14], [-1120, 632, 12.6], [-1095, 600, 11], [-1050, 545, 9], [-1042, 520, 7.6], [-985, 520, 13], [-990, 580, 17], [-1010, 640, 21], [-925, 555, 21.5]];
const VALLEY = [[-390, 1580, 39], [-330, 1530, 36.4], [-285, 1480, 33.6], [-186, 1225, 27], [-168, 1180, 26.2], [-162, 1130, 25.4], [-60, 1062, 23.8], [70, 920, 17.5]];
// Den Gamle By lies further south than the first grid reached. The larger grid is worked out on its own and only used in the west, so nothing moves in the parts that were there before
// Riis Skov has hardly a house to measure, and beyond it the slope ran on out over the water: worked out once more with the sea at zero, and only used there
export function terrain(away, lakes, atSea) {
  const a = grid(away, lakes.filter(l => !WESTERN.includes(l.id)), 200), b = a && grid(away, lakes, 0), n = (b.h - a.h) * a.w; if (!a) return null;
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const q = j * b.w + i, t = Math.max(0, Math.min(1, (-700 - (b.x + i * b.c)) / 60)), old = q >= n ? a.v[q - n] : 0; b.v[q] = Math.round((old + (b.v[q] - old) * t) * 100) / 100; }
  const c = grid(away, lakes, 0, atSea), soft = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const q = j * b.w + i, x = b.x + i * b.c, y = b.y + j * b.c, t = soft((x - 640) / 80) * soft((y - 1260) / 80); if (t) b.v[q] = Math.round((b.v[q] + (c.v[q] - b.v[q]) * t) * 100) / 100; }
  return b;
}
function grid(oldDist, lakes, Y, atSea) {
  const file = 'data/model2006/feet.f32'; if (!fs.existsSync(file)) return null;
  const b = fs.readFileSync(file), F = new Float32Array(b.buffer, b.byteOffset, b.length / 4), C = 20, X = -1500, W = 135, H = 115 + (200 - Y) / 20, ZERO = 3.6;
  const cells = Array.from({ length: W * H }, () => []); for (let q = 0; q < F.length; q += 3) { const i = Math.round((F[q] - X) / C), j = Math.round((F[q + 1] - Y) / C); if (i >= 0 && j >= 0 && i < W && j < H) cells[j * W + i].push(F[q + 2] - ZERO); }
  const h = new Float32Array(W * H), z = new Float32Array(W * H), w = new Float32Array(W * H), near = new Float32Array(W * H);
  const pin = (x, y, v, k) => { const i = Math.round((x - X) / C), j = Math.round((y - Y) / C), n = j * W + i; z[n] = v; w[n] = k; near[n] = 1; };
  cells.forEach((l, i) => { if (l.length < 3) return; l.sort((a, b) => a - b); z[i] = l[l.length * .3 | 0]; w[i] = Math.min(1.2, l.length / 12); near[i] = 1; });
  for (const [x, y, v] of Y ? VALLEY : [...VALLEY, ...BROOK]) pin(x, y, v, 4);
  for (const { r, v, inside } of lakes) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X + i * C, y = Y + j * C; if (inside(x, y) || r.some(p => Math.hypot(p[0] - x, p[1] - y) < 19)) pin(x, y, v + .12, 60); }
  if (atSea) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X + i * C, y = Y + j * C; if (y > 1200 && (atSea(x, y) || atSea(x + 14, y - 8))) pin(x, y, 0, 60); }
  let s = 0, n = 0; for (let i = 0; i < h.length; i++) if (w[i]) { s += z[i]; n++; } h.fill(s / n);
  const at = (i, j) => h[Math.max(0, Math.min(H - 1, j)) * W + Math.max(0, Math.min(W - 1, i))];
  for (let k = 0; k < 2500; k++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = j * W + i, m = (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1)) / 4; h[q] = (w[q] * z[q] + 1.6 * m) / (w[q] + 1.6); }
  const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, v = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) v.push(Math.round(Math.max(0, h[j * W + i]) * smooth((oldDist(X + i * C, Y + j * C) - 44) / 100) * 100) / 100);
  return { x: X, y: Y, c: C, w: W, h: H, v };
}
