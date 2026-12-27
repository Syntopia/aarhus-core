// Two street levels at Sankt Clemens Bro. The rest of the map is flat; here the shopping street climbs a little onto its deck,
// while Fiskergade and both quays dip beneath it. Used by the map builder and by the game. Metres, x = east, y = north.
import { LOW, over, setOver, side } from './over.js'; // the third kind: raised streets of the outer town
import * as RAIL from './rail-plan.js'; // the second place with two levels: the railway cutting and its bridges
export const DECK = 1.6, BEAM = .42, ROAD = -2.9, QUAY = -1.3;
export const deck = [[24.6, -36.1], [29.1, -28.2], [29.9, -26.7], [26.9, -21.4], [25.3, -18.6], [36.7, -3.3], [48.6, 12.5], [55.8, 4.1], [65.4, 18.1], [64.5, 19], [65, 19.7], [64.9, 20.7], [64.6, 21.6], [64, 22], [65.4, 24.3], [71.4, 18.8], [75.2, 14.6], [77.7, 11.8], [78.5, 10.8], [77.4, 9.4], [76.8, 9.7], [75.8, 9.8], [74.9, 9.6], [74.6, 9.2], [73.9, 9.9], [70.2, 4.7], [64, -4], [67.8, -7.7], [43.5, -40.2], [41.8, -39.7], [38.6, -38.7], [37.7, -39.9], [33.5, -45.8]];
export const hole = [[56.6, -13.8], [60.5, -8.4], [62.5, -9.8], [58.6, -15.2]]; // stairs down to the covered walk
export const ends = [[[33.5, -45.8], [24.6, -36.1]], [[65.4, 24.3], [71.4, 18.8], [75.2, 14.6], [77.7, 11.8]]]; // where the deck meets solid ground, deck on the right
export const rails = [[0, 1, 2, 3, 4], [6, 7, 8, 9, 10, 11, 12, 13, 14], [18, 19, 20, 21, 22, 23, 24, 25], [25, 26, 27], [28, 29, 30, 31, 32]].map(l => l.map(i => deck[i]));
// solid ground on the upper side; its edges run inside houses, or where both levels are the same height
const south = [[33.5, -45.8], [24.6, -36.1], [20, -39], [10, -46], [-14, -72], [-45, -98], [5, -98], [14, -76], [24, -59], [30, -52]];
const north = [[65.4, 24.3], [71.4, 18.8], [75.2, 14.6], [77.7, 11.8], [80, 14], [82, 21], [91, 31], [101, 41], [112, 47], [128, 60], [112, 86], [88, 70], [74, 62], [63, 71], [58, 67], [76, 47], [68, 28]];
export const high = [south, north];
export const inside = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const seg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return [Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u), u]; };
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, box = (x, y) => x > -50 && x < 130 && y > -135 && y < 100;
const line = (g, V, k) => ({ g, V, k, at: g.reduce((s, p, i) => (s.push(i ? s[i - 1] + Math.hypot(p[0] - g[i - 1][0], p[1] - g[i - 1][1]) : 0), s), []) });
const LINES = [ // street, depth, and where along it the ramps start and end
  line([[-36.7, 43.5], [-11.2, 24.5], [2.6, 8.8], [25.5, -23.4], [37.7, -39.9], [51, -58.2], [74.1, -87.9], [97, -117.5], [115, -134]], ROAD, [22, 86, 118, 182]),
  line([[7.2, 76.5], [27.3, 58.4], [39.9, 46], [69.4, 14.3], [85.3, -1.9], [102.2, -19.7], [118, -37.7]], QUAY, [30, 74, 96, 124]),
  line([[-6.6, 62.5], [14.9, 45.9], [23.9, 39.5], [48.5, 15.2], [59, .5], [67, -7.5], [85.2, -23.4], [131, -79]], QUAY, [32, 72, 105, 127]),
  line([[84.3, -30.8], [51, -58.2], [27.3, -85.9]], -2.45, [2, 42, 45, 78]),
  line([[-25.4, 124.3], [5.5, 113.9], [46.1, 83.1], [61.3, 69.6], [85.1, 47.5]], 0), line([[102.2, -19.7], [146.6, 25.2]], 0), line([[107, 62], [146, 25]], 0),
];
const low = (x, y) => { let s = 0, w = 0, near = 1e9; for (const l of LINES) { let d = 1e9, at = 0; for (let i = 1; i < l.g.length; i++) { const [e, u] = seg(x, y, l.g[i - 1], l.g[i]); if (e < d) { d = e; at = l.at[i - 1] + u * (l.at[i] - l.at[i - 1]); } } const v = l.V ? l.V * smooth((at - l.k[0]) / (l.k[1] - l.k[0])) * (1 - smooth((at - l.k[2]) / (l.k[3] - l.k[2]))) : 0, q = 1 / (d * d + 2) ** 2; s += v * q; w += q; if (l.V) near = Math.min(near, d); } return s / w * (1 - smooth((near - 22) / 18)); };
const upper = (x, y) => { if (inside(x, y, deck)) return DECK; let d = 1e9; for (const e of ends) for (let i = 1; i < e.length; i++) d = Math.min(d, seg(x, y, e[i - 1], e[i])[0]); return DECK * (1 - smooth(d / 46)); };
// The forecourt of ARoS and the Dome beside it stand on a rise above Vester Allé (measured 5 m, here a little less), joined by level ground
export const HILL = 3.2, MOUND = [-417.5, -328.7], COURT = [[-486.39, -263.63], [-470.14, -274.33], [-481.36, -279.31], [-466.09, -313.66], [-432.28, -298.62], [-447.54, -264.28], [-456.6, -268.3], [-475.18, -256.94]];
// the square in front of Musikhuset, level with the Dome, and its two pools
export const FORUM = [[-541, -372], [-506, -397.5], [-472, -410], [-451, -379.5], [-440, -377], [-440, -345], [-456, -325], [-466, -332]];
export const POOLS = [[[-462.96, -376.23], [-463.1, -372.2], [-465.39, -367.7], [-463.37, -363.76], [-464.24, -360.73], [-467.54, -357.98], [-469.37, -365.19], [-470.29, -370.23], [-471.49, -377.37]], [[-452.81, -377.69], [-471.79, -380.19], [-471.53, -393.29], [-469.89, -405.55]]];
const hill = (x, y) => { if (x < -575 || x > -370 || y < -432 || y > -240) return 0; let d = Math.min(Math.hypot(x - MOUND[0], y - MOUND[1]) - 31, seg(x, y, MOUND, [-458, -289])[0] - 13); if (d > 0) { if (inside(x, y, COURT)) d = 0; else for (let i = 0; i < 8; i++) d = Math.min(d, seg(x, y, COURT[i], COURT[(i + 1) % 8])[0]); } let f = 1e9; if (d > 0) { if (inside(x, y, FORUM)) d = 0; else { for (let i = 0; i < 8; i++) f = Math.min(f, seg(x, y, FORUM[i], FORUM[(i + 1) % 8])[0]); d = Math.min(d, f * .6); } } return d <= 0 ? HILL : HILL * (1 - smooth(d / 13)); };
// The hills north of the old town (scripts/terrain.mjs): heights on a grid, smoothed so that slopes have no kinks. Zero in the old town and by the harbour
let H = null; export const setHills = h => { H = h; setOver(h?.over); };
export const rise = (x, y) => { if (!H || y < H.y + 30) return 0; const u = (x - H.x) / H.c, v = (y - H.y) / H.c, i = Math.round(u), j = Math.round(v); if (i < 1 || j < 1 || i > H.w - 2 || j > H.h - 2) return 0; const a = u - i, b = v - j, p = [.5 * (.5 - a) ** 2, .75 - a * a, .5 * (.5 + a) ** 2], q = [.5 * (.5 - b) ** 2, .75 - b * b, .5 * (.5 + b) ** 2]; let s = 0; for (let n = 0; n < 3; n++) { const k = (j + n - 1) * H.w + i; s += q[n] * (p[0] * H.v[k - 1] + p[1] * H.v[k] + p[2] * H.v[k + 1]); } return s < .002 ? 0 : s; };
export const isHigh = (x, y) => box(x, y) && high.some(r => inside(x, y, r)) || RAIL.comingUp(x, y);
export const onDeck = (x, y) => x > 24 && x < 79 && y > -46 && y < 25 && inside(x, y, deck) || RAIL.onDeck(x, y) || over(x, y) >= LOW;
// the stretch where a thing can be on either level: the deck and the first metres of solid ground behind it
export const both = (x, y) => over(x, y) > .02 || RAIL.onBridge(x, y) || x > 18 && x < 86 && y > -52 && y < 32 && (inside(x, y, deck) || isHigh(x, y) && ends.some(e => e.some((p, i) => i && seg(x, y, e[i - 1], p)[0] < 4)));
export const level = (x, y, up) => { const e = over(x, y); return e > .02 ? e < LOW || !!up : level2(x, y, up); }, level2 = (x, y, up) => both(x, y) ? !!up || RAIL.onDeck(x, y) && !RAIL.inCut(x, y) : isHigh(x, y);
export const raw = (x, y, hi) => box(x, y) ? hi ? upper(x, y) : low(x, y) : hill(x, y) || rise(x, y);
// without a level given, one is on the railway's bridges, not below them
export const lift = (x, y, up) => { if (RAIL.inCut(x, y)) return up !== false && RAIL.onBridge(x, y) ? RAIL.deckHeight(x, y) : RAIL.floor(x, y); if (!box(x, y)) { const g = hill(x, y) || rise(x, y); if (!up) return g; /* without a level given one is on the ground here */ const e = over(x, y); return e > .02 ? g + e - .12 /* the callers add a kerb */ : g; } const v = up && both(x, y) || isHigh(x, y) ? upper(x, y) : low(x, y); return Math.abs(v) < .004 ? 0 : v; };
// distance to what stops a car up on the deck: railings, house fronts and the stair opening
const walls = []; for (let i = 0; i < deck.length; i++) { const a = deck[i], b = deck[(i + 1) % deck.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!ends.some(e => e.some((p, k) => k && seg(m[0], m[1], e[k - 1], p)[0] < .1))) walls.push([a, b]); } hole.forEach((a, i) => walls.push([a, hole[(i + 1) % 4]]));
export const deckDist = (x, y) => { if (over(x, y) > .02) return side(x, y) - .25; if (y < -600) return RAIL.deckDist(x, y); let d = 1e9; for (const [a, b] of walls) d = Math.min(d, seg(x, y, a, b)[0]); return (inside(x, y, deck) || isHigh(x, y)) && !inside(x, y, hole) ? d : -d; };
// posts under the deck, clear of the road and the two quay walks
export const piers = []; for (let u = 4; u < 74; u += 6.6) for (let v = -14; v < 17; v += 5.6) { const x = 30.5 + u * .59 + v * .807, y = -40 + u * .807 - v * .59, off = l => Math.min(...l.g.slice(1).map((b, i) => seg(x, y, l.g[i], b)[0])); if (inside(x, y, deck) && deckDist(x, y) > 1.2 && !ends.some(e => e.some((p, i) => i && seg(x, y, e[i - 1], p)[0] < 2)) && off(LINES[0]) > 5.2 && off(LINES[1]) > 3.4 && off(LINES[2]) > 2.2) piers.push([x, y]); }
