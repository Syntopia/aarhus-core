// Havnebadet (BIG, 2018): the promenade that climbs from the quay round the bath and down again, and the curved stair from it to the deck. Shared by the look (havnebad.js) and by whoever walks up.
// The line, the pools and the outline are OpenStreetMap's. Height, slope and the stair are judged from open pictures and the aerial photo.
import { field } from './ledge.js';
const { hypot, min, max, abs, atan2, PI, ceil } = Math;
export const BASE = .15, TOP = 3.05, LINE = [[1088.4, 887], [1059, 851.3], [1057.3, 845.9], [1058, 841.6], [1061.1, 837.4], [1064.5, 835.9], [1069.3, 835.3], [1151.5, 833.1]], OUT = 1.45, IN = 2.75;
export const ROUND = [1069.3, 847.1, 7.7], STAIR = { r0: 7.95, r1: 9.35, a0: -1.92, a1: -.7, n: 18 };
const seg = LINE.slice(1).map((b, i) => { const a = LINE[i], l = hypot(b[0] - a[0], b[1] - a[1]); return { a, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], l }; }); let sum = 0; for (const s of seg) { s.s = sum; sum += s.l; } export const LONG = sum;
// how far along the promenade and how far to its left, which is towards the pools
export const near = (x, y) => { let best = null; seg.forEach((s, i) => { const u0 = (x - s.a[0]) * s.d[0] + (y - s.a[1]) * s.d[1], u = max(i ? 0 : -9, min(i < seg.length - 1 ? s.l : s.l + 9, u0)), dx = x - s.a[0] - s.d[0] * u, dy = y - s.a[1] - s.d[1] * u, r = hypot(dx, dy); if (!best || r < best.r) best = { r, s: s.s + u, v: (s.d[0] * dy - s.d[1] * dx < 0 ? -1 : 1) * r, d: s.d }; }); return best; };
export const climb = s => BASE + (TOP - BASE) * max(0, min(1, s / 45, (LONG - s) / 66));
export const step = a => { const { a0, a1, n } = STAIR, k = (a - a0) / (a1 - a0); return k < 0 || k > 1 ? -9 : TOP - (TOP - BASE) * min(n, ceil(k * n + 1e-6)) / n; };
const polar = (x, y) => [hypot(x - ROUND[0], y - ROUND[1]), atan2(y - ROUND[1], x - ROUND[0])];
export function level(x, y) { const [r, a] = polar(x, y); if (r > STAIR.r0 && r < STAIR.r1) { const z = step(a); if (z > 0) return z; } const q = near(x, y); return q.v > -OUT && q.v < IN && q.s > 0 && q.s < LONG ? climb(q.s) : -9; }
const free = field(1050, 828, 415, 245, .25, level), foot = (x, y) => { const [r, a] = polar(x, y); return r > STAIR.r0 && r < STAIR.r1 && a > STAIR.a1 - .06 && a < STAIR.a1 + .1; };
export const BATH = { id: 'havnebad', sign: 'Havnebadet', free, height: (x, y) => { const z = level(x, y); return z < 0 ? .12 : z; },
  on: (x, y, z, vx, vy) => { if (x < 1050 || x > 1155 || y < 828 || y > 890 || abs(z - .12) > .5) return false; const q = near(x, y), w = vx * q.d[0] + vy * q.d[1]; if (q.v > -OUT + .2 && q.v < IN - .2 && (q.s > .5 && q.s < 3 && w > .25 || q.s < LONG - .5 && q.s > LONG - 3 && w < -.25)) return true; const a = polar(x, y)[1]; return foot(x, y) && vx * Math.sin(a) - vy * Math.cos(a) > .2; },
  off: (x, y, vx, vy) => { const q = near(x, y), w = vx * q.d[0] + vy * q.d[1]; if (abs(q.v) < 3 && (q.s < .8 && w < -.05 || q.s > LONG - .8 && w > .05)) return true; const [r, a] = polar(x, y); return r < STAIR.r1 + .1 && a > STAIR.a1 - .05 && a < STAIR.a1 + .3 && -vx * Math.sin(a) + vy * Math.cos(a) > .05; } };
