// What a blow does to the player's car, and to a post that gives way. Plain sums without three.js, so they can be tested in node.
// A car is thrown round by a blow beside its middle: every blow acts at the point where it lands, along the surface's normal, with some friction along the surface.
// Its weight, size and resistance to turning are those of its type (m.ride, rides.js), or of an ordinary car.
import { PLAIN } from './tyres.js';
// m: { x, y, h, v along, side to the left, w turning }. At (px, py) something pushes along the normal (nx, ny), which points from it to the car. (ox, oy): how fast that thing moves itself.
// bounce: 0 the car stays, 1 it flies back as fast. rub: friction. most: the largest change of speed it can give (for things that yield). Returns the change of speed, m/s
export function blow(m, px, py, nx, ny, { ox = 0, oy = 0, bounce = .12, rub = .28, most = Infinity } = {}) {
  const ROUND = (m.ride || PLAIN).turn, c = Math.cos(m.h), s = Math.sin(m.h), rx = px - m.x, ry = py - m.y; let vx = c * m.v - s * m.side, vy = s * m.v + c * m.side, w = m.w || 0;
  const ux = vx - w * ry - ox, uy = vy + w * rx - oy, vn = ux * nx + uy * ny; if (vn >= 0) return 0;
  const rn = rx * ny - ry * nx, j = Math.min(most, -vn * (1 + (vn < -1 ? bounce : 0)) / (1 + rn * rn / ROUND)), tx = -ny, ty = nx, rt = rx * ty - ry * tx, vt = ux * tx + uy * ty, f = Math.max(-rub * j, Math.min(rub * j, -vt / (1 + rt * rt / ROUND)));
  vx += nx * j + tx * f; vy += ny * j + ty * f; w += (rn * j + rt * f) / ROUND; m.v = vx * c + vy * s; m.side = vy * c - vx * s; m.w = Math.max(-7, Math.min(7, w)); return j;
}
// Where a round thing of radius r at (x, y) touches the car: null, or [px, py, nx, ny, depth]. Its middle may lie inside the car: then the way out is the shortest one
export function touch(m, x, y, r) {
  const { half: HALF, wide: WIDE } = m.ride || PLAIN, c = Math.cos(m.h), s = Math.sin(m.h), dx = x - m.x, dy = y - m.y, u = dx * c + dy * s, w = dy * c - dx * s, qx = Math.max(-HALF, Math.min(HALF, u)), qy = Math.max(-WIDE, Math.min(WIDE, w)); let ex = qx - u, ey = qy - w, l = Math.hypot(ex, ey), d;
  if (l > r) return null; if (l > 1e-6) { ex /= l; ey /= l; d = r - l; } else { const a = HALF - Math.abs(u), b = WIDE - Math.abs(w); if (a < b * 1.6) { ex = -Math.sign(u) || -1; ey = 0; d = a + r; } else { ex = 0; ey = -Math.sign(w) || 1; d = b + r; } }
  return [m.x + qx * c - qy * s, m.y + qx * s + qy * c, ex * c - ey * s, ex * s + ey * c, d];
}
// What gives way, and how much it takes. work: joules until it breaks off; give: how far it lets the bumper through before that (m). The force is one divided by the other.
// Judged from what is known of such things, crumpling of the car included: a steel lamp post of 5 m breaks from about 35 km/h, a traffic light from 31, a bicycle rack from about 12 (it stands on two legs), a shed or a bus shelter from about 28.
export const KINDS = {
  lamp: { work: 62e3, give: .55, shape: 'lamp', tall: 5.3 }, light: { work: 50e3, give: .5, shape: 'light', tall: 3.5 }, man: { work: 42e3, give: .5, shape: 'man', tall: 2.75 },
  rack: { work: 4.5e3, give: .34, shape: 'rack', tall: .74, hoop: 1, thin: .02 }, /* a bicycle rack: a thin steel hoop set in the paving */
  hut: { work: 40e3, give: .3, shape: 'hut', stiff: 1 }, shed: { work: 42e3, give: .3, shape: 'shed', stiff: 1 },
};
// a tree of this height: its trunk is about a thirty-fifth of it thick, and what it takes grows faster than its section. The thick ones stand firm at any speed
export const tree = h => { const d = h / 35, work = 9e5 * (d / .4) ** 2.5; return d > .36 ? null : { work, give: .4, shape: 'tree:' + Math.round(h * 2) / 2, tall: h, wood: 1 }; };
const SPRING = .03; // so much of a bend goes back
// One moment of the car against a post. p: { x, y, r, kind, bx, by: how far it is bent at bumper height, used: joules }. Returns null when they do not touch, else { hit: change of speed, broke }
export function against(m, p, dt) {
  const t = touch(m, p.x + p.bx, p.y + p.by, p.r); if (!t) return null; const [px, py, nx, ny, depth] = t, K = p.kind, F = K.work / K.give, hit = blow(m, px, py, nx, ny, { bounce: 0, rub: .35, most: F / (m.ride || PLAIN).mass * dt });
  p.bx -= nx * depth; p.by -= ny * depth; if (hit > 1e-3) p.used += F * Math.min(depth, .3); /* a car that only stands against it wears nothing out */ p.touched = 1; const l = Math.hypot(p.bx, p.by); if (l > K.give || p.used > K.work * 1.15) return { hit, broke: true };
  return { hit, broke: false };
}
// the car has gone: the post springs back a little
export const settle = p => { const l = Math.hypot(p.bx, p.by), k = l ? Math.max(0, l - SPRING) / l : 0; p.bx *= k; p.by *= k; p.touched = 0; };
// how a pole flies when it is struck at bumper height and lets go below: its foot is taken along, its top stays behind. V: the car's speed. Returns [speed of its middle, turning]
export const flung = (V, tall, low = .5) => { const mid = tall * .45, arm = Math.max(0, mid - low), k = tall * tall / 12, v = V / (1 + arm * arm / k); return [v, v * arm / k]; };
