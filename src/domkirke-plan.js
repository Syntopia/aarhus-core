// The plan of the cathedral: its measures, from the plan of 1873, and where one can walk. Used by what builds it (domkirke.js, in a worker) and by the walker (church.js).
// Own coordinates: u metres from the west front towards the altar, w to the north (left, looking at the altar), z up.
export const F = .12; // the floor
export const NAVE = 4.55, AISLE = 7.3, OUT = 12, CROSS = [51.75, 59.15], ARM = 24.2, CHOIR = 4.9, CAISLE = 7.1, COUT = 11.2, EAST = 87, APSE = 91.3, SPRING = 10.5, RISE = 6.1;
export const PIERS = [13.2, 17.9, 24.4, 30.9, 37.3, 43.7, 50], BAYS = PIERS.slice(1).map((p, i) => [PIERS[i] + (i ? 1.3 : 0), p - (i === 5 ? 1.75 : 1.3)]); // the arches of the nave
export const CPIERS = [60.9, 67.2, 73.9, 80.3, 87], CBAYS = CPIERS.slice(1).map((p, i) => [CPIERS[i] + 1.2, p - 1.2]);

// ---------- where one can walk ----------
const ROOMS = [[-4, 4.6, -1.08, 1.08], [3.5, 14.3, -4.3, 4.3], [13.3, 51.4, -OUT, OUT], [50.6, 59.7, -ARM, ARM], [58.9, EAST, -COUT, COUT], [86, 90.9, -3.4, 3.4]], solid = [];
{ const box = (...b) => solid.push(b); for (const s of [-1, 1]) { const both = (u0, u1, a, b) => box(u0, u1, Math.min(s * a, s * b), Math.max(s * a, s * b));
    both(12, 13.2, NAVE - .2, OUT); for (const p of PIERS.slice(1, 6)) both(p - 1.3, p + 1.3, NAVE - .4, AISLE); both(48.25, 51.75, NAVE - .1, AISLE + .2); both(59.15, 62.1, NAVE - .1, AISLE + .2); for (const p of CPIERS.slice(1, 4)) both(p - 1.2, p + 1.2, CHOIR, CAISLE);
    both(15.9, 48.1, 1.12, 4.5); /* pews */ both(62, 80.3, CHOIR - .7, CHOIR + .5); /* stalls and screens round the choir */ both(59.3, 59.9, 1.9, CHOIR + .6); both(12, 12.5, 2.5, 3); }
  box(52.6, 58, 13.9, 17.4); /* chairs in the northern arm */ box(75.4, 82.6, -CHOIR, CHOIR); /* the altar behind its rail */ box(51.1, 52.3, 1.7, 2.9); /* the font */ box(48.2, 49.2, -4.6, -3.4); }
export function free(u, w) { let d = -9; for (const [a, b, c, e] of ROOMS) d = Math.max(d, Math.min(u - a, b - u, w - c, e - w)); for (const [a, b, c, e] of solid) { const x = Math.max(a - u, u - b), y = Math.max(c - w, w - e); d = Math.min(d, x > 0 && y > 0 ? Math.hypot(x, y) : Math.max(x, y)); } return d; }
export const floorAt = (u, w) => F + (Math.abs(w) < CHOIR - .5 && u > 59.9 && u < 75.5 ? .45 : Math.abs(w) < 1.9 && u > 58.9 && u <= 59.9 ? .15 * Math.ceil((u - 58.9) * 3) : 0);
