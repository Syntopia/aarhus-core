// How each type of car drives: weight, engine, grip, how far it steers, and where the camera stands. Plain numbers, so that they can be tested in node.
// Judged from what is usual for such cars, not from any one model; lengths, widths and axles come from the models in cars.js.
import { PLAIN } from './tyres.js';
// top: km/h. pull: the most the tyres and gears give, m/s². power: watts for each kilo. drag: share of an ordinary car's resistance for each kilo. grab: grip on the road, cling: how much of the extra grip in corners it gets,
// lock: how far the front wheels turn (rad), quick: how fast the steering answers, cg: height of the centre of gravity
const T = {
  small:  { name: 'small car', mass: 1000, cg: .57, top: 115, pull: 4.7, power: 76, grab: .97, quick: 1.08 },
  hatch:  { name: 'car', mass: 1350, top: 120, pull: 5.6, power: 100 },
  estate: { name: 'estate car', mass: 1500, top: 125, pull: 5.4, power: 104, quick: .96 },
  saloon: { name: 'saloon', mass: 1650, top: 135, pull: 6.6, power: 150, grab: 1.03 },
  suv:    { name: 'SUV', mass: 1750, top: 125, pull: 5.1, power: 98, grab: .95, cling: .85, quick: .9, cg: .7 },
  van:    { name: 'van', mass: 2050, top: 110, pull: 4.1, power: 74, grab: .9, cling: .7, quick: .82, cg: .82 },
  ambu:   { name: 'ambulance', mass: 3000, top: 125, pull: 4.6, power: 92, grab: .9, cling: .7, quick: .8, cg: .98, blue: true },
  poli:   { name: 'police car', mass: 1900, top: 145, pull: 6.4, power: 150, grab: 1.04, blue: true },
  bus:    { name: 'bus', mass: 11500, top: 80, pull: 2.4, power: 34, drag: .55, grab: .78, cling: .35, lock: .8, quick: .55, cg: 1.15 },
  fire:   { name: 'fire engine', mass: 14000, top: 105, pull: 3, power: 42, drag: .5, grab: .82, cling: .42, lock: .85, quick: .62, cg: 1.2, blue: true },
  ladder: { name: 'ladder truck', mass: 15500, top: 100, pull: 2.8, power: 38, drag: .5, grab: .8, cling: .4, lock: .85, quick: .58, cg: 1.25, blue: true },
};
// circles that fill a vehicle along its length [metres from its middle], and how wide they are, for all who must keep clear of it or run into it
const ALONG = { bus: [-4.8, -2.4, 0, 2.4, 4.8], fire: [-3, -1, 1, 3], ladder: [-3.5, -1.2, 1.2, 3.5] }, CAR = [-1.3, 0, 1.3];
export const along = type => ALONG[type] || CAR, large = type => type in ALONG;
export const TYPES = Object.keys(T);
// t: the measures of the model. The player's first car, an ordinary hatchback, keeps the numbers it was tuned with
export function ride(type, t) {
  const o = T[type], half = t.L / 2, wide = t.W / 2, k = t.W / 1.79, up = t.H / 1.46, cg = o.cg || .6, long = t.L > 5.2;
  const r = { ...PLAIN, ...o, type, top: o.top / 3.6, cg, half: half - .15, wide: wide - .065, track: wide - .145, L: t.L, W: t.W, H: t.H, long: !!t.big };
  if (type !== 'hatch') Object.assign(r, { front: t.f, rear: -t.b, turn: (t.L ** 2 + t.W ** 2) / 12, high: cg * .93 });
  Object.assign(r, { roll: wide - .105, spin: .36 * ((k + up) / 2) ** 2, body: PLAIN.body.map(([l, z]) => [l * k, (z + PLAIN.cg) * up - cg]) });
  // where it can touch a wall: corners, ends and flanks
  const sides = long ? Array.from({ length: Math.ceil(t.L / 2) - 1 }, (_, i, l) => (i + 1) / Math.ceil(t.L / 2) * t.L - half) : [0], u = half - .25, w = wide - .175;
  r.feelers = [[u, w], [u, -w], [-u, w], [-u, -w], ...sides.flatMap(s => [[s, wide - .055], [s, .055 - wide]]), [r.half, 0], [-r.half, 0]];
  // circles that fill it, for those who must keep clear of it
  r.rings = t.big ? along(type) : long ? [-1.8, 0, 1.8] : [0]; r.ring = t.big ? 1.35 : 1.6;
  // The camera: near and far behind it, and in front of the driver, just outside the windscreen
  r.back = [5.6 + (t.L - 4.2) + (t.H - 1.46) * .9, 9.5 + (t.L - 4.2) * 1.1 + (t.H - 1.46) * 1.2]; r.over = [1.95 + (t.H - 1.46) * 1.45, 3.6 + (t.H - 1.46) * 1.6]; r.aim = 1.05 + (t.H - 1.46) * .55; if (t.truck === 2) { r.over = r.over.map(v => v + 1); r.aim += .3; } /* above its ladder */
  const y = t.bus ? 1.95 : t.cowl + .21; r.seat = t.bus ? [half + .12, y] : [t.ws[0] + (t.ws[1] - t.ws[0]) * (y - t.cowl) / (t.H - t.cowl) + .19, y];
  return r;
}
