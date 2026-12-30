// Sydhavnskvarteret: which houses src/sydhavn.js and src/mindet.js draw, and where one can walk on Kulbroen and the bridges that join it. Lines and outlines are OpenStreetMap's; heights are judged from photos.
// Along the old coal bridge: s from its western end, t to the north of its middle. toTown and toDeck convert.
import { field } from './ledge.js';
import { inside } from './levels.js';
const { hypot, abs, max, min } = Math, A = [159.8, -778.1], B = [313, -821.7], len = hypot(B[0] - A[0], B[1] - A[1]), e = [(B[0] - A[0]) / len, (B[1] - A[1]) / len];
export const TURN = Math.atan2(e[1], e[0]), toTown = (s, t) => [A[0] + e[0] * s - e[1] * t, A[1] + e[1] * s + e[0] * t], toDeck = (x, y) => { const a = x - A[0], b = y - A[1]; return [a * e[0] + b * e[1], b * e[0] - a * e[1]]; };
// the houses: TRÆ with its links and huts on the roof, Höfn, Kultårnet, the lift at Spanien, RØST, Kulhuset, Akson Tower; and Mindet
export const TRAE = { tower: 1158386299, south: 1158386300, north: 1158386301, link: 1481162357, bridge: 1481162358, huts: [1481162359, 1481162360] };
export const HOFN = { metal: 1256629996, base: 1481415249, red: 1256629994, towers: [1256629992, 1256629993, 1481415250] }, FRAME = 1482234063, LIFT = 1169810470, KULHUS = 20196620, AKSON = [1217036899, 1217036901, 1217036900];
export const ROST = { arcade: [1256630003, 1256630004, 1256630005, 1256630009], ribs: [1256630008, 1256630006, 1256630007] };
export const MINDET = { tower: 1256623314, wing: 1256623313, knee: 231555284, bridge: 349249854 };
export const TOWER = { south: 257154279, north: 257154276, low: 408282624 }, CITY = Object.values(TOWER); // Aarhus City Tower with Comwell, and the low house at its foot
export const PRISM = [1010369847, 1010369848, 1010369849, 1010369850, 1010369851, 1010369852]; // Prismet on Silkeborgvej, drawn by src/prismet.js
// De Fem Søstre (DLG): s along the quay from the south-western corner, t inland. Where the sisters, the tower and the silo begin; `tall`: its tall parts, which the map does not know, for whoever flies
export const DLG = { sisters: 231558123, behind: 250485134, e: [.9475, .3198], at: (s, t) => [541.95 + .9475 * s - .3198 * t, -540.66 + .3198 * s + .9475 * t], SISTERS: 24.6, TOWER: 80.1, SILO: 90.6, END: 135.5, high: 41.5, greyHigh: 39.5, grey: [[691.03, -492.26], [710.89, -485.27], [696.01, -445.28], [676.15, -452.27]], stacks: [[616.5, -498.4], [704.5, -468.2]] }, PIER = [DLG.sisters, DLG.behind];
DLG.tall = [[DLG.TOWER, DLG.SILO, 24, DLG.high], [DLG.SILO, DLG.END, 25, 36.5]].map(([a, b, t, H]) => ({ r: [[DLG.at(a, 0), DLG.at(b, 0), DLG.at(b, t), DLG.at(a, t)]], H })).concat({ r: [DLG.grey], H: DLG.greyHigh }).map(b => ({ ...b, y: 0, roof: { flat: 1 } }));
export const SOUTH = [TRAE.tower, TRAE.south, TRAE.north, TRAE.link, TRAE.bridge, ...TRAE.huts, ...Object.values(HOFN).flat(), FRAME, LIFT, KULHUS, ...AKSON, ...ROST.arcade, ...ROST.ribs], HARBOUR = Object.values(MINDET);

export const DECK = 6.4, L = len + .4, W = 2.9, TERRACE = 7.5;
// places to sit that jut out from the bridge, and the steps in them: [s0, s1, t0, t1, height above the deck]
export const BAYS = [[40, 54, -5.6, -W], [96, 108, -5.6, -W], [136, 150, -5.4, -W]], SEATS = BAYS.flatMap(([a, b, c]) => [[a + 1.5, b - 1.5, c + .3, c + 1.9, .42], [a + 2.6, b - 4, c + .3, c + 1.05, .84]]);
// the stair down to the square in the south; the platform beside Kultårnet, the stair in it and its upper floor
export const STAIR = { s0: 17, s1: 30, s2: 32.6, t0: -5.1 }, FRAMED = { s0: 26, s1: 39.5, t1: 5.2, u0: 28.4, u1: 36.6, u2: 37.4, w: 7.4, t2: 13.8, up: 11.4 };
// over to the terrace of Höfn
export const OVER = { s0: 66.8, s1: 69.4, t1: 11.2 };
// over Spanien: two decks from one landing, the northern one rising to the top of the lift. a: metres west, b: to the north
const C = [160.2, -778.1], D = [114.2, -776.5], wide = hypot(D[0] - C[0], D[1] - C[1]), f = [(D[0] - C[0]) / wide, (D[1] - C[1]) / wide];
export const SPAN = { len: wide, half: 2.9, gap: .15, low: 5.7, high: 9.3, at: (a, b) => [C[0] + f[0] * a + f[1] * b, C[1] + f[1] * a - f[0] * b], of: (x, y) => { const p = x - C[0], q = y - C[1]; return [p * f[0] + q * f[1], p * f[1] - q * f[0]]; }, z: (a, up) => DECK + ((up ? 9.3 : 5.7) - DECK) * max(0, min(1, (a - 1.5) / (wide - 3))) };
// the red bridge of TRÆ: from the street in the south, between the low houses and round the tower
const PATH = [[202.6, -884.2], [205.9, -868.3], [207.6, -864.3], [209.5, -861.6], [212.5, -859], [220.2, -857], [224.5, -855.4], [228, -853.3], [230.2, -850.5], [231.8, -847], [232.5, -843.8], [232.5, -841], [231.8, -838.2], [230.5, -835.7], [228.2, -832.3], [224.8, -829], [222, -826], [220, -821.7], [218.9, -817], [219.4, -812.5], [222.9, -798.6]];
const smooth = l => { const o = [l[0]]; for (let i = 0; i < l.length - 1; i++) { const [p, q] = [l[i], l[i + 1]]; o.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]); } o.push(l.at(-1)); return o; };
export const RED = { half: 1.35, g: smooth(smooth(PATH)) }; RED.cum = [0]; RED.g.forEach((p, i) => { if (i) RED.cum.push(RED.cum[i - 1] + hypot(p[0] - RED.g[i - 1][0], p[1] - RED.g[i - 1][1])); }); RED.L = RED.cum.at(-1); RED.z = s => .14 + (DECK - .14) * max(0, min(1, s / 50));
RED.near = (x, y) => { let d = 1e9, s = 0; for (let i = 1; i < RED.g.length; i++) { const [a, b] = RED.g[i - 1], [c, h] = RED.g[i], l = RED.cum[i] - RED.cum[i - 1], u = max(0, min(1, ((x - a) * (c - a) + (y - b) * (h - b)) / (l * l))), r = hypot(a + (c - a) * u - x, b + (h - b) * u - y); if (r < d) { d = r; s = RED.cum[i - 1] + l * u; } } return [d, s]; };
export const PORCH = [[219.6, -814.6], [220.4, -806.4], [223.6, -805.6], [225.9, -806.9], [223.7, -809.6], [222.4, -813.1], [222.1, -814.8]]; // before the door of the tower
export const TOP = [[214.3, -775.1], [212.6, -782.3], [228.4, -786.2], [230.5, -786.7], [236.6, -763.5], [237.7, -758.7], [235.6, -758.2], [224.5, -755.5], [225.4, -751.8], [220.3, -750.6]]; // the terrace of Höfn

const on = (v, a, b) => v >= a && v <= b;
// how high the floor lies there, or -9
export function level(x, y) {
  const [s, t] = toDeck(x, y), F = FRAMED;
  if (on(s, -.6, L) && on(t, -W, W)) return DECK;
  const [a, b] = SPAN.of(x, y); if (on(a, -1, SPAN.len) && on(abs(b), 0, SPAN.half)) return abs(b) < SPAN.gap && a > 2 ? -9 : SPAN.z(a, b > 0);
  for (const [p, q, c, d, h] of [...SEATS].reverse()) if (on(s, p, q) && on(t, c, d)) return DECK + h;
  for (const [p, q, c, d] of BAYS) if (on(s, p, q) && on(t, c, d)) return DECK;
  if (on(t, STAIR.t0, -W) && on(s, STAIR.s0, STAIR.s2)) return max(.14, DECK * min(1, (s - STAIR.s0) / (STAIR.s1 - STAIR.s0)));
  if (on(s, F.s0, F.s1) && on(t, W, F.t1)) return DECK;
  if (on(s, F.u0 - 1.2, F.u2) && on(t, F.t1, F.w)) return s < F.u0 ? DECK : DECK + (F.up - DECK) * min(1, (s - F.u0) / (F.u1 - F.u0));
  if (on(s, F.u0 - .4, F.u2) && on(t, F.w, F.t2)) return F.up;
  if (on(s, OVER.s0, OVER.s1) && on(t, W, OVER.t1)) return DECK + (TERRACE - DECK) * (t - W) / (OVER.t1 - W);
  if (inside(x, y, TOP)) return TERRACE;
  if (x > 200 && x < 235 && y < -797) { const [d, u] = RED.near(x, y); if (d < RED.half) return RED.z(u); if (inside(x, y, PORCH)) return DECK; }
  return -9;
}
const foot = { red: RED.g[0], stair: toTown(STAIR.s0, (STAIR.t0 - W) / 2) }, up = [[(RED.g[1][0] - RED.g[0][0]) / RED.cum[1], (RED.g[1][1] - RED.g[0][1]) / RED.cum[1]], e], feet = [foot.red, foot.stair];
const along = (i, x, y) => { const p = x - feet[i][0], q = y - feet[i][1]; return [p * up[i][0] + q * up[i][1], q * up[i][0] - p * up[i][1]]; };
const spot = (x, y, z, h, tilt = 0) => ({ x, y, z, h, tilt, ledge: 'kulbro' }), west = Math.atan2(f[1], f[0]);
export const KULBRO = { id: 'kulbro', sign: 'Kulbroen', free: field(100, -890, 432, 264, .5, level), height: (x, y) => { const z = level(x, y); return z < 0 ? .12 : z; },
  // one steps on at the foot of the red bridge and at that of the stair, and off again the same way
  on: (x, y, z, vx, vy) => abs(z - .12) < .6 && [0, 1].some(i => { const [a, b] = along(i, x, y); return a > -.7 && a < .9 && abs(b) < 1.2 && vx * up[i][0] + vy * up[i][1] > .3; }),
  off: (x, y, vx, vy) => [0, 1].some(i => { const [a, b] = along(i, x, y); return a > -2 && a < .75 && abs(b) < 1.5 && vx * up[i][0] + vy * up[i][1] < -.1; }),
  spots: { start: spot(...SPAN.at(SPAN.len - 2.4, -1.5), 5.75, west + Math.PI), middle: spot(...toTown(112, 0), DECK, TURN + Math.PI, -.02) },
  // the lift at Spanien: its door in the street lies under the end of the bridge
  gate: { at: SPAN.at(SPAN.len + .15, -.4), turn: west, half: 1.1, spot: 'start' },
  way: (x, y, vx, vy) => { const [a, b] = SPAN.of(x, y); if (a < SPAN.len - 1.1 || abs(b) > SPAN.half || vx * f[0] + vy * f[1] < .4) return null; const [p, q] = SPAN.at(SPAN.len - 2.2, -.4); return { x: p, y: q, z: .12, h: west + Math.PI, tilt: 0 }; } };
// Domen on Pier 2: the circle's middle in OpenStreetMap, and the way its doors look (judged from what stands behind it in the user's photos). DOMES: its number. The rings are for flying
export const DOMES = [480079517], DOME = { at: [688.4, 223.7], door: -1.85 }; DOME.tall = [[12, 3.4], [10.6, 6.4], [8, 8.6], [4.6, 9.9]].map(([r, H]) => ({ r: [Array.from({ length: 16 }, (_, i) => [DOME.at[0] + r * Math.cos(i * Math.PI / 8), DOME.at[1] + r * Math.sin(i * Math.PI / 8)])], H, y: 0, roof: { flat: 1 } }));
