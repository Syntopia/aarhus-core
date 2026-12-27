// Places in the open that the map does not know, worked out on a grid: how far it is to the nearest edge or step too high to take. inside.js moves people on them, rooftop-plan.js and the terrace of Dokk1 below use this.
import { TOP, terrace, stairs } from './dokk-plan.js';
import { inside } from './levels.js';
const { min, max, hypot, abs, floor, SQRT2 } = Math;

// at(a, b): the height of the floor there, or something below -1 where one cannot stand. Returns free(a, b), worked out when first asked for
export function field(a0, b0, na, nb, q, at) {
  let far = null; const work = () => { const z = new Float32Array(na * nb); far = new Float32Array(na * nb); for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) z[j * na + i] = at(a0 + i * q, b0 + j * q);
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const k = j * na + i, rim = !i || !j || i === na - 1 || j === nb - 1; far[k] = z[k] < -1 || rim || [1, -1, na, -na].some(o => z[k + o] > -1 && abs(z[k + o] - z[k]) > .5) ? 0 : 99; }
    const go = (k, o, d) => { if (far[k + o] + d < far[k]) far[k] = far[k + o] + d; }, D = q * SQRT2; for (let j = 1; j < nb - 1; j++) for (let i = 1; i < na - 1; i++) { const k = j * na + i; go(k, -1, q); go(k, -na, q); go(k, -na - 1, D); go(k, -na + 1, D); } for (let j = nb - 2; j; j--) for (let i = na - 2; i; i--) { const k = j * na + i; go(k, 1, q); go(k, na, q); go(k, na + 1, D); go(k, na - 1, D); } };
  return (a, b) => { const x = (a - a0) / q, y = (b - b0) / q, i = floor(x), j = floor(y), u = x - i, v = y - j, k = j * na + i; if (i < 0 || j < 0 || i > na - 2 || j > nb - 2) return -1; if (!far) work(); return (far[k] * (1 - u) + far[k + 1] * u) * (1 - v) + (far[k + na] * (1 - u) + far[k + na + 1] * u) * v - .1; };
}

// ---------- the terrace of Dokk1 and its four fans of steps ----------
const APRON = 1.8, GLASS = [[361.6, -260.7], [373.6, -303.1], [389.9, -329.8], [458.8, -310.3], [462.2, -292.2], [450.6, -251.7], [440.6, -235.1], [429.6, -226], [369.3, -243.2]]; // the glass hall, as in dokk1.js
// how far up a fan one is, 0 at its foot to 1 on the terrace, and how far that is in metres
const fans = stairs.map(({ a, b, A, B }) => { const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], f = m(A, B), t = m(a, b), l = hypot(t[0] - f[0], t[1] - f[1]), e = [(t[0] - f[0]) / l, (t[1] - f[1]) / l], cut = (x, y, p, q) => ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / hypot(q[0] - p[0], q[1] - p[1]), s = cut(...a, A, B) > 0 ? 1 : -1;
  return { e, l, foot: (x, y) => s * cut(x, y, A, B), up: (x, y) => { const g = s * cut(x, y, A, B), r = -s * cut(x, y, a, b); return g / (g + r || 1); }, on: (x, y) => { const g = s * cut(x, y, A, B); return g > -APRON && s * cut(x, y, a, b) < .3 && cut(x, y, A, a) * cut(...B, A, a) > 0 && cut(x, y, B, b) * cut(...A, B, b) > 0; } }; });
const play = [[461.6, -243.5, 2.6], [469.4, -268.5, 2.2], [348.6, -273.5, 4.4], [347.6, -256.5, 1.5]], // the figures of the playground
  fan = (x, y) => fans.find(f => f.on(x, y));
const high = (x, y) => { if (inside(x, y, GLASS) || play.some(([a, b, r]) => hypot(x - a, y - b) < r)) return -9; if (inside(x, y, terrace)) return TOP; const f = fan(x, y); return f ? max(.12, min(1, f.up(x, y)) * TOP) : -9; };
export const DOKK = { id: 'dokk terrace', sign: 'Dokk1', house: 'dokk', free: field(335, -348, 320, 312, .5, high), height: (x, y) => { const z = high(x, y); return z < 0 ? .12 : z; },
  on: (x, y, z, vx, vy) => { const f = fan(x, y); if (!f || abs(z - high(x, y)) > .7) return false; const g = f.foot(x, y); return g > .1 || g > -1 && vx * f.e[0] + vy * f.e[1] > .3; },
  off: (x, y, vx, vy) => { const f = fan(x, y); return !!f && f.foot(x, y) < -.05 && vx * f.e[0] + vy * f.e[1] < .1; } };
