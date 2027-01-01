// How the player's car holds the road. Two axles, each with only so much grip: braking, pulling and cornering share it. Whoever asks for more than that slides.
// The car has no anti-lock brakes, so a hard press that goes on for long locks the wheels: locked front wheels no longer steer, locked rear wheels let the tail come round.
// Everything per kilo, so forces are accelerations (m/s²).
// The measures of an ordinary car, not of any one model; rides.js has those of the other types, and a car that is driven carries its own as `ride`.
// front, rear: from the centre of gravity to the axles; high: that centre above the road, in the sum for braking; turn: resistance to turning, m²; roll: half the width at the wheels; spin: resistance to rolling over; body: its corners seen from the centre
export const PLAIN = { mass: 1350, front: 1.2, rear: 1.35, high: .56, turn: 1.7, grab: 1, cling: 1, lock: .62, quick: 1, pull: 5.6, power: 100, top: 120 / 3.6, drag: 1, cg: .6, roll: .79, spin: .36, half: 1.95, wide: .83, body: [[.79, 0], [.9, .4], [.88, .95], [.7, 1.42], [-.7, 1.42], [-.88, .95], [-.9, .4], [-.79, 0]].map(([l, z]) => [l, z - .6]) };
const G = 9.81, LOCKED = .8 /* a sliding tyre holds less than a rolling one */, FORE = .66 /* share of the brakes at the front */;
// what the engine gives (m/s²): grip decides at first, then its power, and at its top speed it is held back
export const thrust = (v, c = PLAIN) => Math.min(c.pull, c.power / Math.max(1, v)) * Math.max(0, Math.min(1, (c.top + .5 - v) / .5));
// backwards, three times as quick as a real car, because the user found reversing too slow. The tyres carry the first part; the rest (`boost`) comes on top, or a wet road would swallow it and the steering with it. Levels off near 8 m/s
export const reverse = (v, c = PLAIN) => { const k = Math.max(0, 1 + v / 8); return { pull: -3.6 * k, boost: -7.2 * k * Math.min(1, c.pull / PLAIN.pull) }; };
export const PEDAL = 10.5; // brakes at full pressure
// In a corner the tyres hold this much more than real ones: with a real car's grip the game felt sluggish to steer. It fades as the brakes go on, so hard braking still slides.
const corner = mu => .85 / mu + .85 /* wet roads tell less in a corner than under the brakes */, more1 = (mu, c) => 1 + (corner(mu) - 1) * c.cling, cling = (mu, brake, hand, keep, c) => hand ? 1 : 1 + (more1(mu, c) - 1) * (1 - Math.min(1, brake / 6) * (1 - keep));
// The first moments of a hard press the driver holds the wheels just short of locking (keep = 1), so that one can brake and steer; who keeps standing on the pedal locks them (held: seconds with the pedal down)
// Along the wheel the tyres then hold as a modern car's do (`bite`, from 50 km/h about 11 m on dry asphalt, 14 on wet), but only FEEL of it counts against what is left for steering
const FEEL = .72, bite = (mu, c) => 1 + (Math.max(1, Math.min(1.08, .97 / mu)) - 1) * c.cling; export const footing = held => Math.max(0, Math.min(1, (1.9 - held) / .5));
// Speed across the tread at the more heavily slipping axle, in m/s.
export function slipSpeed(m) {
  const turn = m.w || 0, steer = m.steer || 0, { front: FRONT, rear: REAR } = m.ride || PLAIN;
  const front = (m.side + turn * FRONT) * Math.cos(steer) - m.v * Math.sin(steer);
  return Math.max(Math.abs(front), Math.abs(m.side - turn * REAR));
}
// by paving (sound.js: asphalt, slabs, setts, cobbles, grass, loose ground): dry, wet
const HOLD = [[.95, .62], [.88, .55], [.78, .46], [.72, .42], [.5, .34], [.55, .45]];
export const hold = (surface, wet) => { const [d, w] = HOLD[surface] || HOLD[0]; return d + (w - d) * Math.min(1, Math.max(0, wet)); };
// how far the wheels may turn: at speed little more than the road can hold, so that a key held down does not throw the car off by itself; and they follow a slide, as a real wheel does in loose hands
export function steering(m, want, mu) { const c = m.ride || PLAIN, v = Math.abs(m.v), most = Math.min(c.lock / (1 + v * .06), Math.atan((c.front + c.rear) * mu * more1(mu, c) * G / Math.max(1, v * v)) + .07), slip = m.v > 3 ? Math.atan2(m.side + (m.w || 0) * c.front, m.v) : 0; return Math.max(-c.lock, Math.min(c.lock, want * most + (Math.abs(slip) > .06 ? slip * .75 : 0))); }
const side = (vy, v, most, firm) => -most * Math.sin(1.45 * Math.atan(firm * Math.atan2(vy, Math.max(.6, Math.abs(v))))); // the tyre pushes back against being dragged sideways, up to a peak and then a little less
// one axle: load on it, what the engine and the brakes want along it, how it moves over the ground. Returns the force along and across the wheel, and whether it is locked
function axle(load, mu, pull, brake, vx, vy, firm, more, keep = 0, hard = 1) { const most = mu * load, v = Math.hypot(vx, vy); const held = most * hard; if (keep) brake = Math.min(brake, held * (.97 + (1 - keep) * 2)); if (brake > held * .98 && v > .8) { const f = held * LOCKED / v; return [-vx * f, -vy * f, 1]; } let x = pull - Math.sign(vx) * Math.min(brake, Math.abs(vx) * 40); const top = brake ? held * .98 : most * .92; x = Math.max(-top, Math.min(top, x)); const used = brake ? x / hard * (keep ? FEEL : 1) : x; return [x, side(vy, vx, more * Math.sqrt(Math.max(0, most * most - used * used)), firm), 0]; }
// m: v along, side to the left, w turning (rad/s), h, steer. q: { pull, brake (m/s²), hand (handbrake), keep (see footing), mu, drag, boost (m/s² past the tyres) }. Moves v, side, w and h by dt and returns what the wheels do.
export function grip(m, q, dt) {
  m.w ||= 0; const car = m.ride || PLAIN, { front: FRONT, rear: REAR, high: HIGH, turn: TURN } = car, L = FRONT + REAR; let slidF = 0, slidR = 0, ax = 0, ay = 0; const n = Math.max(1, Math.ceil(dt / .003)), t = dt / n;
  for (let i = 0; i < n; i++) {
    const v = m.v, sp = Math.hypot(v, m.side), c = Math.cos(m.steer), s = Math.sin(m.steer), shift = Math.max(-.22, Math.min(.22, -(m.ax || 0) * HIGH / (G * L)));
    const keep = q.hand ? 0 : q.keep || 0, more = cling(q.mu, q.brake, q.hand, keep, car), hard = bite(q.mu, car), loadF = G * (REAR / L + shift), loadR = G * (FRONT / L - shift), yF = m.side + m.w * FRONT, yR = m.side - m.w * REAR;
    const f = axle(loadF, q.mu, q.pull * .55, q.brake * FORE, c * v + s * yF, c * yF - s * v, 11, more, keep, hard), r = axle(loadR, q.mu * (q.hand || q.brake > 4 && !keep ? 1 : 1.3), q.pull * .45, q.brake * (1 - FORE) + (q.hand ? 9 : 0), v, yR, 19, more, keep, q.hand || q.brake > 4 && !keep ? hard : hard / 1.3 /* the extra hold behind is for corners only */ /* firmer behind: without braking the car runs wide rather than round */);
    const fx = f[0] * c - f[1] * s, fy = f[0] * s + f[1] * c; ax = fx + r[0] + (q.boost || 0) - q.drag * Math.sign(v) * Math.min(1, Math.abs(v) / (q.drag * t || 1)); ay = fy + r[1];
    // below walking pace tyres simply roll where they point, and forces divided by next to no speed would only shake
    const k = Math.max(0, Math.min(1, ((m.shaken > 0 ? Math.max(sp, Math.abs(m.w) * 1.4) : sp) /* a car spun round by a blow goes on turning */ - 1.2) / 2)), roll = v * Math.tan(m.steer) / L, ease = 1 - Math.exp(-t * 14);
    m.v += (ax + m.w * m.side * k) * t; if (v * m.v < 0 && !q.pull) m.v = 0; m.side += (ay - m.w * v) * t * k; m.w += (fy * FRONT - r[1] * REAR) / TURN * t * k;
    m.side += (roll * REAR - m.side) * ease * (1 - k); m.w += (roll - m.w) * ease * (1 - k); m.h += m.w * t;
    m.ax = (m.ax || 0) + (ax - (m.ax || 0)) * (1 - Math.exp(-t * 12)); slidF = Math.max(slidF, f[2]); slidR = Math.max(slidR, r[2]);
  }
  return { ax, ay, front: slidF, rear: slidR };
}
// Rolling over: a car on level ground slides long before it tips. It takes something that holds the wheels while the rest goes on, a kerb hit sideways. Then it is a body with these corners that rolls from one to the next.
// the wheels on the leading side strike an edge while the car slides sideways at this speed (left positive): most of the slide goes into rolling
export const trip = (side, c = PLAIN) => side * c.cg * .8 / (c.spin + c.roll * c.roll + c.cg * c.cg);
// o: { a: angle to the left, va: its speed, on: which corner, still }. Returns how high the centre is, and whether it has come to rest
export function tumble(o, dt, { body: BODY, spin: SPIN } = PLAIN) {
  const n = Math.max(1, Math.ceil(dt / .003)), t = dt / n; let low;
  for (let i = 0; i < n; i++) { const c = Math.cos(o.a), s = Math.sin(o.a); low = [1e9]; BODY.forEach(([l, z], k) => { const h = z * c - l * s; if (h < low[0]) low = [h, l * c + z * s, k]; }); const [, arm, k] = low; if (k !== o.on) { if (o.on !== undefined) o.va *= .62; o.on = k; o.since = 0; if (o.on !== undefined && Math.abs(o.va) < .35) o.va = 0; } const [l, z] = BODY[k]; o.va -= G * arm / (SPIN + l * l + z * z) * t; o.va *= Math.exp(-t * .25); o.a += o.va * t; o.since = (o.since || 0) + t; }
  o.still = Math.abs(o.va) < .3 && o.since < .2 /* lies on a face, not balanced on an edge */ ? (o.still || 0) + dt : 0; return -low[0];
}
