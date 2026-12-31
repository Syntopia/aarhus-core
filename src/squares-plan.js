// Vesterbro Torv, Mølleparken and Hipsterhøjen: what the map has wrong or leaves out on their ground, and the raised garden by Graven one can walk up on. Read by build-data, by the look (vesterbro.js, moelleparken.js, hipsterhoej.js) and by whoever walks.
// Outlines are OpenStreetMap's; the edge of the gravel, all slopes and heights are judged from open pictures and the aerial photo.
import { field } from './ledge.js';
import { inside } from './levels.js';
const { hypot, min, max, abs } = Math;
export const VESTER = { gravel: [[-569.5, 247.5], [-566, 230], [-558.5, 225], [-538, 235], [-517, 246], [-505.5, 250.5], [-497.5, 253.5], [-496.5, 257], [-505, 266], [-511, 267.5], [-540, 257.5]],
  beds: [[[-507.9, 256.1], [-510.2, 256.1], [-511.6, 257.9], [-511.7, 260.6], [-510.4, 263], [-509.1, 264.3], [-507.3, 265.3], [-505, 265.4], [-503.3, 264.5], [-502.3, 262.7], [-502.3, 260.2], [-502.8, 258.6], [-504.3, 257], [-506.3, 256.1]], [[-531.6, 256.2], [-528.6, 255.6], [-526.1, 255.8], [-522.5, 256.8], [-520.7, 257.2], [-520.3, 256.3], [-521.3, 254.6], [-523.1, 253.2], [-525.1, 252], [-527.7, 251.7], [-529.6, 252.3], [-530.8, 253.5], [-531.5, 254.4]], [[-563.2, 231.2], [-565.3, 231.7], [-566.3, 232.8], [-566.6, 234.7], [-565.1, 236.5], [-562.1, 237.5], [-558.9, 238], [-556.7, 237.4], [-555.6, 235.6], [-556, 233.6], [-558, 232.5], [-560.4, 231.3]], [[-563.7, 241.3], [-566.7, 240.8], [-568.8, 241.5], [-570.9, 243.5], [-570.9, 244.4], [-569.9, 245.5], [-566.3, 245.7], [-563.9, 244.5], [-563.1, 242.4]]] };
// the pale granite of Mølleparken with its three round lawns
const round = (x, y, r) => Array.from({ length: 28 }, (_, i) => [x + r * Math.cos(i * Math.PI / 14), y + r * Math.sin(i * Math.PI / 14)]);
export const LAWNS = [[-441.8, 31.2, 12.2], [-437.7, -1.7, 14.1], [-422.8, -28.2, 10.8]];
export const MOELLE = { stone: [[-449.2, -49], [-407.2, -40.1], [-412.2, -13.8], [-421.1, -11.5], [-423, 9], [-431.2, 15.5], [-427.8, 36.1], [-437.4, 41], [-448.6, 45.7], [-459, 45], [-456.2, 18.3], [-453.1, -11.6]], lawns: LAWNS.map(l => round(...l)) };
// ---------- Hipsterhøjen ----------
export const UP = 1, SEAT = .5, FOOTWAYS = [541617130, 1432131357, 1432131358, 1432131359, 1432131362, 1432131365, 1435832393, 1435832394], BUNKER = 16256414, VENT = 1432131370;
export const MOUND = [[177.2, 276.9], [191, 269.75], [192.9, 271.5], [191.6, 272.2], [194, 276.8], [195.1, 276.2], [195.7, 277.5], [198.5, 284], [179.6, 293.9], [176.8, 295.4], [175, 291.5], [176, 290.9], [175.2, 289.4], [174.2, 289.9], [174.6, 285.6], [177.7, 283.8], [177.2, 279.6]];
export const WALL = [[198.5, 284], [179.6, 293.9], [176.8, 295.4]], WAY = [[172.4, 291.6], [170.9, 286.4], [177.3, 282.7], [186.6, 277.7]], WIDE = .95, WEST = { a: [177.35, 281.9], b: [177.45, 279.9], n: 3, w: .95 }, EAST = { a: [193, 269.85], b: [191.25, 270.75], n: 5, w: .8 };
const seg = WAY.slice(1).map((b, i) => { const a = WAY[i], l = hypot(b[0] - a[0], b[1] - a[1]); return { a, l, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; }); let sum = 0; for (const s of seg) { s.s = sum; sum += s.l; } export const WAYLONG = sum;
const near = (x, y) => { let best = { r: 99 }; for (const s of seg) { const u = max(0, min(s.l, (x - s.a[0]) * s.d[0] + (y - s.a[1]) * s.d[1])), r = hypot(x - s.a[0] - s.d[0] * u, y - s.a[1] - s.d[1] * u); if (r < best.r) best = { r, s: s.s + u }; } return best; };
// the path climbs from Graven: gently at first, and joins the grass at its end
export const slope = s => .12 + (UP - .12) * max(0, min(1, s / WAYLONG)) ** 1.25;
const wallAway = (x, y) => { const [a, b] = WALL, l = hypot(b[0] - a[0], b[1] - a[1]); return ((x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0])) / l; };
export const grass = (x, y) => SEAT + (UP - SEAT) * max(0, min(1, (abs(wallAway(x, y)) - .5) / 3.6));
const stair = ({ a, b, n, w }, z0) => { const l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { d, l, at: (x, y) => [(x - a[0]) * d[0] + (y - a[1]) * d[1], abs((x - a[0]) * d[1] - (y - a[1]) * d[0])], z: u => z0 + (UP - z0) * min(n, max(0, Math.ceil(u / l * n))) / n, w }; };
export const STAIRS = [stair(WEST, slope(seg[0].l + seg[1].l)), stair(EAST, .12)];
export function level(x, y) { for (const s of STAIRS) { const [u, v] = s.at(x, y); if (v < s.w && u > -.02 && u < s.l) return s.z(u); } const q = near(x, y); if (q.r < WIDE) return slope(q.s); return inside(x, y, MOUND) ? grass(x, y) : -9; }
const E = STAIRS[1], foot = (x, y) => { const q = near(x, y); return q.r < WIDE && q.s < 2.2; };
export const HIP = { id: 'hipsterhoej', sign: 'Hipsterhøjen', free: field(165, 266, 146, 126, .25, level), height: (x, y) => { const z = level(x, y); return z < 0 ? .12 : z; },
  on: (x, y, z, vx, vy) => { if (x < 165 || x > 200 || y < 266 || y > 297 || abs(z - .12) > .5) return false; if (foot(x, y) && vx * seg[0].d[0] + vy * seg[0].d[1] > .2) return true; const [u, v] = E.at(x, y); return v < E.w - .1 && u > -.35 && u < .3 && vx * E.d[0] + vy * E.d[1] > .2; },
  off: (x, y, vx, vy) => { const q = near(x, y); if (q.r < WIDE + .3 && q.s < .5 && vx * seg[0].d[0] + vy * seg[0].d[1] < -.05) return true; const [u, v] = E.at(x, y); return v < E.w + .2 && u < .25 && vx * E.d[0] + vy * E.d[1] < -.05; } };
// where the town's own benches, tables and tubs make way
export const clearOfSquares = (x, y) => !inside(x, y, MOUND) && near(x, y).r > 1.2 && !(x > 176 && x < 199.5 && abs(wallAway(x, y)) < 1.3) && !(hypot(x + 441.8, y + 37.4) < 2.5);
