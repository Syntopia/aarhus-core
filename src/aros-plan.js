// ARoS inside: measures, and where one can walk. Shared by the worker that builds it (aros-inside.js), the page (aros-door.js) and the outside (aros.js, for the ramps, the roof and the ring).
// Own coordinates, metres: s along the front from its left corner, t into the house from the forecourt (both from the outline in the map), z up as in the town.
// The curves of the museum street and the outline are measured; the storeys' heights are those already used for the outside; the rest is judged from photos and the published section.
const O = [-498.67, -270.96], TURN = Math.atan2(26.89, 45.04), C = Math.cos(TURN), S = Math.sin(TURN), { PI, hypot, atan2, sqrt, abs, max, min, floor } = Math, lerp = (a, b, t) => a + (b - a) * t;
export const ORIGIN = O, turn = TURN, SIDE = 52.4;
export const toHall = (x, y) => [(x - O[0]) * C + (y - O[1]) * S, (y - O[1]) * C - (x - O[0]) * S], toTown = (s, t) => [O[0] + s * C - t * S, O[1] + s * S + t * C];

export const LOW = -4.7, IN = 4.8, ROOF = 29.5, RINGZ = 33.35, FLOORS = [LOW, IN, 10.6, 16.3, 22], SLAB = .9, WALK = 3.2; // the floors one can stand on, the depth of a floor, the width of the galleries along the hall
const WEST = [[-486.39, -263.63], [-495.41, -255.26], [-498.76, -251.34], [-500.58, -247.73], [-501.77, -241.9], [-504.79, -220.73], [-504.1, -213.57]].map(p => toHall(...p)), EAST = [[-475.57, -256.75], [-486.06, -249.89], [-489.65, -246.26], [-491.46, -242.29], [-492.24, -236.9], [-493.03, -207.0]].map(p => toHall(...p));
// a smooth curve s(t) through the measured points, so that the balconies have no corners
const curve = l => { const n = l.length, d = l.slice(1).map((p, i) => (p[0] - l[i][0]) / (p[1] - l[i][1])), m = l.map((_, i) => !i ? d[0] : i === n - 1 ? d[n - 2] : (d[i - 1] + d[i]) / 2); return t => { let i = 0; while (i < n - 2 && t > l[i + 1][1]) i++; const h = l[i + 1][1] - l[i][1], x = max(0, min(1, (t - l[i][1]) / h)), a = x * x * (3 - 2 * x); return l[i][0] * (1 - a) + l[i + 1][0] * a + h * (m[i] * x * (1 - x) ** 2 - m[i + 1] * x * x * (1 - x)); }; };
export const west = curve(WEST), east = curve(EAST);
export const BRIDGES = [[4.4, 7], [44.4, 47]], T0 = .6, T1 = 51.6; // where the bridges cross, and the glass at both ends

// ---------- stairs that wind: landings at given angles, an even slope between them ----------
export const coil = (c, r0, r1, half, stops) => { // stops: [angle all told, height]
  const at = a => { let i = 0; while (i < stops.length - 2 && a > stops[i + 1][0] - half) i++; const [a0, z0] = stops[i], [a1, z1] = stops[i + 1]; return z0 + (z1 - z0) * max(0, min(1, (a - a0 - half) / (a1 - a0 - 2 * half))); }, first = stops[0][0] - half, last = stops[stops.length - 1][0] + half;
  return { c, r0, r1, half, stops, at, first, last, near(s, t, z) { const x = s - c[0], y = t - c[1], r = hypot(x, y); if (r < r0 - .3 || r > r1 + .12) return null; let best = null; for (let a = atan2(y, x) + 2 * PI * Math.ceil((first - atan2(y, x)) / (2 * PI)); a <= last; a += 2 * PI) { const q = at(a); if (best === null || abs(q - z) < abs(best - z)) best = q; } return best; } }; };
const deg = PI / 180;
export const STAIR = coil([13.1, 24.5], 2.15, 4.1, 50 * deg, [LOW, .05, ...FLOORS.slice(1)].map((z, i) => [(180 + 360 * i) * deg, z])); // round the lifts in the hall
export const TOWER = coil([33.7, 2.95], .55, 2.6, 20 * deg, [[180 * deg, 22], [810 * deg, ROOF], [1170 * deg, RINGZ]]); // the round stairhead by the front: roof and rainbow
export const LIFT = 1.9;

// ---------- the Dome ----------
export const DOME = (() => { const [s, t] = toHall(-417.5, -328.7); return { c: [s, t], R: 20, ring: 17.2, bench: 15.6, foot: -2, top: 11.2, eye: 3.05, gaps: [7, 97, 187, 277].map(a => a * deg), wide: .06 }; })();
const D = DOME.c;
export const JOIN = 97 * deg; // where the corridor from the museum meets it
export const PASSAGE = (() => { const e = [D[0] + 19.8 * Math.cos(JOIN), D[1] + 19.8 * Math.sin(JOIN)], P = [[22, 6.2], [22, -32], [e[0] - 3 - 4 * Math.cos(JOIN), e[1] + 34], e], n = 44, q = (t, k) => { const u = 1 - t; return u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]; }; return Array.from({ length: n + 1 }, (_, i) => [q(i / n, 0), q(i / n, 1)]); })();
export const HALFWAY = 1.65; // half the width of the corridor
export const FOYER = [3.5, 33, 6.2, 37]; // the lower hall: s from and to, t from and to
const domeFloor = r => r < DOME.bench ? LOW - .35 * (1 - r / DOME.bench) - (r < 2.3 ? .12 : 0) : LOW;

// the floor nearest to the height one is at
export function floorAt(s, t, z) {
  if (t < 6) { const r = hypot(s - D[0], t - D[1]); if (r < 21) return domeFloor(r); if (z < 3) return LOW; }
  let best = FLOORS[0]; for (const f of FLOORS) if (abs(f - z) < abs(best - z)) best = f; const on = STAIR.near(s, t, z) ?? (z > 21 ? TOWER.near(s, t, z) : null); if (on !== null && abs(on - z) < 1.3) return on; return abs(best - z) < 1.3 ? best : z; }
// walls: [s0, t0, s1, t1, z0, z1] each. How far to the nearest one that stands at this height
export function distance(walls, s, t, z) { let d = 9; const lo = z + .35, hi = z + 1.5; for (let i = 0; i < walls.length; i += 6) { if (walls[i + 4] > hi || walls[i + 5] < lo) continue; const x = walls[i], y = walls[i + 1], a = walls[i + 2] - x, b = walls[i + 3] - y; if (min(x, x + a) - d > s || max(x, x + a) + d < s || min(y, y + b) - d > t || max(y, y + b) + d < t) continue; const k = max(0, min(1, ((s - x) * a + (t - y) * b) / (a * a + b * b || 1))); d = min(d, hypot(s - x - a * k, t - y - b * k)); } return d; }

// ---------- outside: the two ramps, the roof and the ring, which the map does not know. In the town's metres ----------
export const RING = [-489.5, -235.2], HOLE = atan2(toTown(...TOWER.c)[1] + 235.2, toTown(...TOWER.c)[0] + 489.5); // the ring's middle, and where the stairhead comes up in it
const inPoly = (l, x, y) => { let c = false, d = 1e9; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[j], [e, f] = l[i]; if ((b > y) !== (f > y) && x < (a - e) * (y - f) / (b - f) + e) c = !c; const k = max(0, min(1, ((x - a) * (e - a) + (y - b) * (f - b)) / ((e - a) ** 2 + (f - b) ** 2))); d = min(d, hypot(x - a - k * (e - a), y - b - k * (f - b))); } return c ? d : -d; };
const slope = (id, sign, a, b, width, z0, z1, way, gate) => { // from a (foot) towards b, level after so many metres. Past the front only the way to the door is left
  const l = hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], uv = (x, y) => [(x - a[0]) * e[0] + (y - a[1]) * e[1], (y - a[1]) * e[0] - (x - a[0]) * e[1]];
  return { id, sign, house: 'aros', free: (x, y) => { const [u, v] = uv(x, y), [h, t] = toHall(x, y); return u < -.2 && u > -3 ? 3 : t > -.2 && t < 52.3 ? min(1.4 - abs(h - gate), 2.75 - min(t, 52.1 - t)) : width / 2 - abs(v); }, height: (x, y) => lerp(z0, z1, max(0, min(1, uv(x, y)[0] / way))), on: (x, y, z) => { const [u, v] = uv(x, y); return u > .05 && u < 4 && abs(v) < width / 2 && abs(z - z0) < .8; }, off: (x, y) => uv(x, y)[0] < -.05, uv, l }; };
const deck = [[-453.63, -244.07], [-480.33, -199.34], [-487.7, -203.6], [-488.6, -212.9], [-487.41, -237.02], [-487.19, -240.23], [-486.19, -242.76], [-485.03, -244.45], [-483.54, -246.04], [-478.15, -248.99], [-475.2, -256.6]], posts = [[-481.5, -217.5], [-476, -224], [-479.5, -229.5], [-473, -231.5], [-478, -237.5], [-471, -240.5]].map(p => [...p, 1.75]); { const k = toTown(...TOWER.c); posts.push([...k, 3]); posts.push([-487.54, -207.8, 3.1]); }
const out = toTown(TOWER.c[0], TOWER.c[1] + 3.7); // just outside the stairhead's door
export const LEDGES = [
  slope('south', 'ARoS', [-459.6, -274.65], [-482.1, -257.2], 7.6, 3.35, IN, 24.8, 20.67), slope('north', 'ARoS', [-496.35, -159.5], [-497, -214], 3.7, .13, IN, 48, 31.2),
  { id: 'roof', sign: 'ARoS, the roof', house: 'aros', height: () => ROOF, free: (x, y) => { let d = inPoly(deck, x, y) - .45; for (const [a, b, r] of posts) d = min(d, hypot(x - a, y - b) - r); return d; }, way: (x, y, vx, vy) => { const k = toTown(...TOWER.c), dx = k[0] - x, dy = k[1] - y, l = hypot(dx, dy), [s, t] = toHall(x, y); return l < 3.75 && t > TOWER.c[1] + 2.6 && abs(s - TOWER.c[0]) < 1.4 && (vx * dx + vy * dy) / l > .4 ? ['aros', 'stairhead'] : null; } },
  { id: 'ring', sign: 'Your rainbow panorama', house: 'aros', height: () => RINGZ, free: (x, y) => { const dx = x - RING[0], dy = y - RING[1], r = hypot(dx, dy), a = ((atan2(dy, dx) - HOLE) + 3 * PI) % (2 * PI) - PI, w = abs(a) * 23.7 - 1.75; return min(min(r - 23.05, 25.95 - r), max(w, r - 24.35)); }, way: (x, y, vx, vy) => { const dx = x - RING[0], dy = y - RING[1], r = hypot(dx, dy), a = ((atan2(dy, dx) - HOLE) + 3 * PI) % (2 * PI) - PI, ta = [-dy / r, dx / r]; return r < 24.3 && a > .06 && a < .097 && vx * ta[0] + vy * ta[1] < -.4 ? ['aros', 'ringstair'] : null; } },
];
export const OUT = { roof: { x: out[0], y: out[1], z: ROOF, h: TURN + PI / 2, tilt: 0 }, ring: { x: RING[0] + 23.75 * Math.cos(HOLE + .125), y: RING[1] + 23.75 * Math.sin(HOLE + .125), z: RINGZ, h: HOLE + PI / 2 + .1, tilt: 0 } };
// the doors: the glass gap at both ends of the street. The Dome has none of its own: the only way there is the tunnel from the lower hall
const door = (s, t, dir, o) => { const [x, y] = toTown(s, t); return { at: [x, y], turn: TURN + dir, sill: IN, half: 1.2, high: 2.5, deep: 2.85, start: 3.7, reach: 3, ...o }; };
export const DOORS = [door(20.67, 0, PI / 2), door(31.2, 52.1, -PI / 2)];
export const spot = (s, t, z, dir, tilt = 0) => { const [x, y] = toTown(s, t); return { x, y, z, h: TURN + dir, tilt }; };
