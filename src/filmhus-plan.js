// The concrete house in Filmbyen (Kaospiloterne) with its stairs: measures shared by the look (filmhus.js), by build-data and by whoever walks up. u from the western end towards the harbour, v to the north from the southern corner.
// Outlines are OpenStreetMap's; heights and how the stairs are parted are worked out from a picture the user gave, scaled by those outlines.
import { field } from './ledge.js';
const { max, min, abs } = Math, O = [326.3, -622.8], A = -.4049, C = Math.cos(A), D = Math.sin(A);
export const FILM = { o: O, a: A, W: 25.6, B: 24.3, H: 22.1, hut: [9.3, 24.5, 7.2, 18.8], HUT: 26.1, FOOT: .48, TOP: 7.7, u1: 40.7,
  low: [44.7, 54.7, 1.6, 11.2], LOW: 6.9, high: [40.7, 49.6, 14, 22.6], HIGH: 8.95, floor: 3.55, base: [25.2, 59, -1.6, 25.9],
  flights: [56.4, 50.8, 45.2], run: 4.5, n: 15, side: [.1, 24.2],
  tubs: [[51.95, 53.9, 14.5, 17.4, 2.45], [54.2, 56.9, 20.4, 22.5, 1.75]], tree: [31.6, 16.6] };
export const toFilm = (x, y) => [(x - O[0]) * C + (y - O[1]) * D, (y - O[1]) * C - (x - O[0]) * D], fromFilm = (u, v) => [O[0] + u * C - v * D, O[1] + u * D + v * C];
const F = FILM, RISE = (F.TOP - F.FOOT) / 3, within = (u, v, [a, b, c, d]) => u > a && u < b && v > c && v < d;
// how high the stairs are at u: three flights of fifteen steps with a landing between them
export const climb = u => { let z = F.FOOT; for (const s of F.flights) z += RISE * max(0, min(F.n, Math.ceil((s - u) / (F.run / F.n) - 1e-6))) / F.n; return z; };
// the same as a slope, for railings
export const slope = u => { let z = F.FOOT; for (const s of F.flights) z += RISE * max(0, min(1, (s - u) / F.run)); return z; };
const rim = (u, v) => { const [a, b, c, d] = F.base; return min(u - a, b - u, v - c, d - v); }; // how far in from the edge of the base; two steps lie outside it
export function level(u, v) {
  if (u > 0 && u < F.W + .1 && v > -.1 && v < F.B + .1 || within(u, v, F.low) || within(u, v, F.high) || F.tubs.some(t => within(u, v, t)) || Math.hypot(u - F.tree[0], v - F.tree[1]) < .9) return -9;
  if (u <= F.low[0] && v > F.side[0] && v < F.side[1] && (u <= F.u1 || v > F.low[2] && v < F.low[3])) return F.TOP;
  if (u < F.flights[0] && v > F.side[0] && v < F.side[1]) return u < F.u1 ? F.TOP : climb(u);
  const r = rim(u, v); return r > 0 ? F.FOOT : r > -.4 ? .32 : r > -.8 ? .2 : -9;
}
const free = field(24, -3, 182, 151, .2, level), out = (u, v) => { const [a, b, c, d] = F.base, l = [[u - a, 1, 0], [b - u, -1, 0], [v - c, 0, 1], [d - v, 0, -1]].reduce((p, q) => q[0] < p[0] ? q : p); return [l[0] + .8, l[1], l[2]]; };
const turned = (vx, vy) => [vx * C + vy * D, vy * C - vx * D];
export const FILMSTAIRS = { id: 'filmbyen', sign: 'Filmbyen', free: (x, y) => free(...toFilm(x, y)), height: (x, y) => { const z = level(...toFilm(x, y)); return z < 0 ? .12 : z; },
  on: (x, y, z, vx, vy) => { if (abs(x - 350) > 50 || abs(y + 635) > 50 || abs(z - .12) > .5) return false; const [u, v] = toFilm(x, y); if (u < F.W) return false; const [g, a, b] = out(u, v), [p, q] = turned(vx, vy); return g > -.75 && g < 1.2 && p * a + q * b > .25; },
  off: (x, y, vx, vy) => { const [u, v] = toFilm(x, y), [g, a, b] = out(u, v), [p, q] = turned(vx, vy); return g < .65 && p * a + q * b < -.05; } };
// the gravel car park towards the harbour, as the aerial photo has it: what is left of it south of the round car park. Its cars stand where they did on the photo
export const GRAVEL = [[64.5, -14.2], [113.5, -13.7], [118, 14], [95, 20], [74, 45], [64.5, 42]].map(p => fromFilm(...p));
export const FILMCARS = [[71.4, 6], [73.9, 5.7], [76.8, 5.4], [79.8, 4.8], [69.7, .6], [75.8, -8.6], [78.6, -8.8], [81.2, -8.8], [84, -8.9], [89.2, 2.1], [94.5, 2.6], [99.6, 2.4], [106.2, 1.9]].map(([u, v], i) => [...fromFilm(u, v), A + Math.PI / 2 * (i % 5 === 2 ? -1 : 1) + .03 * (i % 3 - 1), (i * 3 + 1) % 7]);
export const clearOfFilm = (x, y) => { const [u, v] = toFilm(x, y); return !(u > 24 && u < 61 && v > -4 && v < 28); };
