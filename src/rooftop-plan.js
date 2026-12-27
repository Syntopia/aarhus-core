// Salling Rooftop: where one can stand on the roof of the department store in Søndergade, and the lift up to it. Shared by the ledge (inside.js) and the shapes (rooftop.js).
// Coordinates: s along Søndergade from the north corner of the house, t in over the roof, z up. The house's outline is OpenStreetMap's; what lies where on the roof is judged from photos.
import { field } from './ledge.js';
const { hypot, abs, PI } = Math, A = [-21.48, -129.99], B = [-61.1, -202.09], len = hypot(B[0] - A[0], B[1] - A[1]), e = [(B[0] - A[0]) / len, (B[1] - A[1]) / len];
export const TURN = Math.atan2(e[1], e[0]), toTown = (s, t) => [A[0] + e[0] * s - e[1] * t, A[1] + e[1] * s + e[0] * t], toRoof = (x, y) => { const a = x - A[0], b = y - A[1]; return [a * e[0] + b * e[1], b * e[0] - a * e[1]]; };
export const ID = 107363057, ROOF = 20.18, DECK = 20.62, HIGH = 24.2, LOOK = 25.1, OUTLINE = [[0, 0], [82.3, 0], [74, 57.2], [60.6, 55.5], [.2, 46.5], [-.1, 32.4]];
// the walk over the street: from s to s, how far out, and where its floor of glass begins. Narrow, of boards on steel, with one square pane at its end (after two photos from the user; its length is judged)
export const BRIDGE = [40.5, 43.5, -7.4, -4.7];
export const LIFT = { s0: 22.4, s1: 27, t0: 19.2, t1: 23.6, door: 24.7 }, GATE = 22.6, CAFE = { s0: 27, s1: 48, t0: 19.2, t1: 29 };
// the upper deck, the terraces that rise from the plaza to the upper deck's far arm, and in them a stair; the lookout with its own stair
export const UP = { s0: 32, s1: 57.2, t1: 12, a0: 53.5, t2: 27.8, t3: 32, s2: 77 }, TIERS = 8, TIER = { t: 15, d: 1.6, h: (HIGH - DECK) / TIERS, lane: [67, 69], wood: 67 };
export const RAMP = [25.2, 32, 4, 8.5], VIEW = { s0: 3, s1: 8, s2: 20.4, t0: 29, t1: 35 }, STAGE = [57.6, 64, 2, 10];
// boxes of timber to sit on: [s0, s1, t0, t1, from, to] above the deck
export const SEATS = [[3, 15.5, 2.4, 6.2, 0, .43], [4.4, 8.6, 2.4, 3.7, .43, .88], [8.6, 10, 2.4, 4.6, .43, 1.3], [11.6, 15.5, 2.4, 3.7, .43, .88], [3, 9, 9.6, 14.6, 0, .43], [3, 9, 11.4, 14.6, .43, .86], [3, 6.4, 13.2, 14.6, .86, 1.3], [10.8, 16.4, 9.6, 14.6, 0, .43], [12.6, 16.4, 9.6, 11.2, .43, .88], [14.9, 16.4, 11.2, 14.6, .43, .88], [3, 7.4, 18.6, 23, 0, .43], [3, 5.2, 18.6, 23, .43, .86]];
// the floors: [s0, s1, t0, t1, height, height at s1 if it slopes (a stair)]. The later ones lie on top
export const FLOORS = [[1, 22, .9, 40, DECK], [20, 57.2, .9, 19.2, DECK], [57.2, 79, .9, 15.2, DECK], [21, 53, 31, 34, DECK], [49.6, 53, 17, 34, DECK], [UP.s0, UP.s1, .9, UP.t1, HIGH], [UP.a0, UP.s1, 10, UP.t3, HIGH], [UP.a0, UP.s2, UP.t2, UP.t3, HIGH], [...RAMP, DECK, HIGH], [BRIDGE[0], BRIDGE[1], BRIDGE[2] + .05, 1.2, HIGH],
  ...Array.from({ length: TIERS }, (_, i) => [UP.s1, UP.s2, TIER.t + i * TIER.d, UP.t2 + .1, DECK + (i + 1) * TIER.h]), ...Array.from({ length: TIERS }, (_, i) => [...TIER.lane, TIER.t - TIER.d / 2 + i * TIER.d, TIER.t + i * TIER.d, DECK + (i + .5) * TIER.h]),
  [...STAGE, DECK + .43], [VIEW.s1, VIEW.s2, VIEW.t0, VIEW.t1, LOOK, DECK], [VIEW.s0, VIEW.s1, VIEW.t0, VIEW.t1, LOOK], ...SEATS.map(([a, b, c, d, , h]) => [a, b, c, d, DECK + h])];
export const TABLES = [[67, 3, 1], [71, 3, 1], [75, 3, 1], [67, 6.6, 1], [71, 6.6, 1], [31.5, 15.6, 1], [37, 15.6, 1], [42.5, 15.6, 1], [17.6, 24.6, 0]];
// steel boxes with plants: [s, t, half along s, half along t, height, dark or pale]
export const BOXES = [[73.6, 10.2, 1, .9, .85, 1], [75.4, 10.6, .8, 1.2, .7, 0], [71.8, 11, .75, .75, .6, 0], [77.6, 6, .8, 1.6, .7, 1], [65.4, 11.4, .9, .7, .6, 0], [18.4, 1.9, 1.4, .7, .6, 1], [18.8, 12, .7, 1.6, .6, 0], [48.6, 15.4, .7, 1.4, .7, 1], [28.4, 17.6, .8, .6, .6, 0], [34.2, 2, 1.2, .7, .55, 1], [50.4, 2, 1.8, .7, .55, 1], [55.3, 22, .7, 2.6, .55, 1], [62, 31.2, 2.4, .5, .5, 1], [72, 31.2, 2.4, .5, .5, 1]], PINES = [[33.4, 10.7, .8], [51.6, 10.6, .95], [47.4, 10.8, .7], [19.6, 27.2, 1.05], [2.2, 26.2, .9]];
export const BENCH = Array.from({ length: 19 }, (_, i) => [35 + i * .56, 9.3 + .95 * Math.sin(i * .56 * .62)]); // the long turquoise bench
const inside = (s, t) => { let c = false; for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) { const [a, b] = OUTLINE[j], [g, f] = OUTLINE[i]; if ((b > t) !== (f > t) && s < (a - g) * (t - f) / (b - f) + g) c = !c; } return c; };
export const level = (s, t) => { let z = -1; for (const [a, b, c, d, z0, z1] of FLOORS) if (s >= a && s <= b && t >= c && t <= d) z = z1 === undefined ? z0 : z0 + (z1 - z0) * (s - a) / (b - a); return z; };
const box = (s, t, a, b, c, d) => s > a && s < b && t > c && t < d;
const shut = (s, t) => t > .9 && !inside(s, t) || box(s, t, LIFT.s0, LIFT.s1, LIFT.t0, LIFT.t1) || box(s, t, LIFT.s0, CAFE.s1, CAFE.t0 + .05, CAFE.t1) || TABLES.some(([a, b, k]) => k ? box(s, t, a - 1, a + 1, b - .85, b + .85) : box(s, t, a - .85, a + .85, b - 1, b + 1)) || BOXES.some(([a, b, w, d]) => abs(s - a) < w && abs(t - b) < d) || PINES.some(([a, b, k]) => abs(s - a) < .8 * k && abs(t - b) < .8 * k) || BENCH.some(([a, b]) => hypot(s - a, t - b) < .42) || box(s, t, STAGE[0], STAGE[1], 1.9, 2.6);

const far = field(-2, -9, 344, 202, .25, (s, t) => shut(s, t) ? -9 : level(s, t) < 0 ? -9 : level(s, t)), free = (x, y) => far(...toRoof(x, y));
const spot = (s, t, z, h, tilt = 0) => { const [x, y] = toTown(s, t); return { x, y, z, h: h + TURN, tilt, ledge: 'salling' }; };
export const SALLING = { id: 'salling', sign: 'Salling Rooftop', free, height: (x, y) => { const z = level(...toRoof(x, y)); return z < 0 ? DECK : z; },
  spots: { start: spot(LIFT.door, 17.6, DECK, -PI / 2), walk: spot(42, -3.4, HIGH, -PI / 2, -.12), view: spot(5.2, 32, LOOK, PI - .12, -.05) },
  // the lift: at the shop front in Søndergade one goes up, at its house on the roof down again
  gate: { at: toTown(GATE, 0), turn: TURN + PI / 2, half: .95, spot: 'start' },
  way: (x, y, vx, vy) => { const [s, t] = toRoof(x, y); if (abs(s - LIFT.door) > .95 || t < LIFT.t0 - 1.1 || t > LIFT.t0 || vx * -e[1] + vy * e[0] < .4) return null; const [a, b] = toTown(GATE, -1.9); return { x: a, y: b, z: .12, h: TURN - PI / 2, tilt: 0 }; } };
