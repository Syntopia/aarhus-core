// Damage to cars: dents, scraped paint, dead lamps and cracked glass. The sums are plain, so they can be tested in node; the shader pieces at the end are used by bodyMaterial in cars.js.
// Every damaged car has a row in one small table, which the shader reads; row 0 means whole. A car's own axes: x forward, y up, z to the right, as its model has them.
// How far metal gives, what breaks a lamp or a window: judged, not measured.
import { DataTexture, FloatType, NearestFilter, RGBAFormat } from 'three';
export const ROWS = 64, DENTS = 6, WIDE = DENTS * 3 + 3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), data = new Float32Array(ROWS * WIDE * 4), owner = new Array(ROWS).fill(null);
export const table = { value: new DataTexture(data, WIDE, ROWS, RGBAFormat, FloatType) }; table.value.minFilter = table.value.magFilter = NearestFilter; table.value.needsUpdate = true;
// lamps: 1 front right, 2 front left, 4 rear right, 8 rear left. Windows: how badly, 0 to 1, and where they were hit
const whole = () => ({ dents: [], lamps: 0, glass: { front: 0, back: 0, right: 0, left: 0 }, at: { front: 0, back: 0, right: 0, left: 0 }, sum: 0, peak: 0, when: -9, side: '' });
let now = 0; // counts blows, to know whose are the oldest
// t: the car's measures; told(row): called when its row changes
export const panel = (t, told) => ({ t, told, row: 0, last: 0, ...whole() });
const write = p => { const o = p.row * WIDE * 4; data.fill(0, o, o + WIDE * 4); p.dents.forEach((d, i) => data.set([d.x, d.y, d.z, d.r, d.dx, d.dy, d.dz, d.scar, d.long, d.seed, 0, 0], o + i * 12)); const g = p.glass, a = p.at; data.set([p.lamps, g.front, g.back, g.left, g.right, a.front, a.back, a.left, a.right, 0, 0, 0], o + DENTS * 12); table.value.needsUpdate = true; };
// the damage goes with the car when it passes from one crowd to another (a parked car somebody takes): `to` gets the row, `from` is whole again
export const pass = (from, to) => { mend(to); if (from.row) { const { dents, lamps, glass, at, sum, peak, when, side, last, row } = from; Object.assign(to, { dents, lamps, glass, at, sum, peak, when, side, last, row }); owner[row] = to; from.row = 0; Object.assign(from, whole()); from.told?.(0); to.told?.(row); } return to; };
export const mend = p => { if (!p?.row) return; data.fill(0, p.row * WIDE * 4, (p.row + 1) * WIDE * 4); owner[p.row] = null; p.row = 0; Object.assign(p, whole()); p.told?.(0); table.value.needsUpdate = true; };
// The table is full: whoever was hit longest ago is whole again, but never the player's own car (firm)
const claim = p => { p.last = ++now; if (p.row) return; let r = owner.indexOf(null, 1); if (r < 0) { let old = null; for (let i = 1; i < ROWS; i++) if (!owner[i].firm && (!old || owner[i].last < old.last)) old = owner[i]; r = old.row; mend(old); } owner[r] = p; p.row = r; p.told?.(r); };
export const deep = v => v < 1.2 ? 0 : Math.min(.42, (v - 1.2) * .034); // metres for a blow of so many m/s
const MOST = { front: .42, back: .38, right: .17, left: .17, top: .14 };
// A blow of v m/s at (x, z), or as near to it as the body goes. Several within a moment, as while a post holds the car, count as one; what only leans on the car or pushes it steadily fades away again and leaves nothing.
// { r: how wide the thing is that hits; y: how high; time: seconds; rub: metres it scraped along; top: on the roof }. Returns what broke: 'lamp', 'glass' or nothing
export function beat(p, x, z, v, { r = .55, y, time = 0, rub = 0, top = false } = {}) {
  const t = p.t, L = t.L / 2, W = t.W / 2, nose = Math.abs(x) / L, flank = Math.abs(z) / W, side = top ? 'top' : nose > flank ? x > 0 ? 'front' : 'back' : z > 0 ? 'right' : 'left', ends = side === 'front' || side === 'back', broke = new Set();
  if (time - p.when > .45 || side !== p.side) p.sum = p.peak = 0; p.sum = Math.max(0, p.sum - (time - p.when) * 9) + Math.max(0, v); p.when = time; p.side = side; const add = Math.max(0, deep(p.sum) - deep(p.peak)), more = p.sum > p.peak; p.peak = Math.max(p.peak, p.sum); const scar = clamp((more && p.sum > .8 ? v * .16 : 0) + rub * .35, 0, 1); if (add < .001 && scar < .004) return broke;
  claim(p); x = ends ? Math.sign(x) * L * .97 : clamp(x, -L * .92, L * .92); z = side === 'right' || side === 'left' ? Math.sign(z) * W * .96 : clamp(z, -W * .9, W * .9); y = top ? t.H : y ?? (t.big ? .9 : ends ? .6 : .66);
  const n = top ? [0, -1, 0] : ends ? [-Math.sign(x), 0, 0] : [0, 0, -Math.sign(z)];
  let d = null, near = r * .8; for (const e of p.dents) if (e.side === side) { const l = Math.hypot((e.x - x) / e.long, e.y - y, e.z - z); if (l < near) { near = l; d = e; } }
  if (!d && p.dents.length === DENTS) { let best = 1e9; for (const e of p.dents) { const l = (e.side === side ? 0 : 9) + Math.hypot(e.x - x, e.z - z) + e.depth; if (l < best) { best = l; d = e; } } if (d.side !== side) { p.dents.splice(p.dents.indexOf(d), 1); d = null; } }
  if (!d) p.dents.push(d = { side, x, y, z, r, dx: 0, dy: 0, dz: 0, depth: 0, scar: 0, long: 1, seed: (x * 7.3 + z * 3.1 + p.last) % 17 });
  d.depth = Math.min(MOST[side] * (t.big ? .7 : 1), d.depth + add); d.r = Math.min(ends ? .95 : .8, Math.max(d.r, r) + add * .5); d.scar = Math.min(1, d.scar + scar); if (!ends && !top && rub) d.long = Math.min(3.2, d.long + rub * .25); [d.dx, d.dy, d.dz] = n.map(q => q * d.depth);
  if (ends && p.sum > 3) for (const [s, bit] of [[1, 1], [-1, 2]]) { const b = x > 0 ? bit : bit * 4; if (!(p.lamps & b) && Math.abs(z - s * W * .74) < r * .55 + p.sum * .035) { p.lamps |= b; broke.add('lamp'); } }
  const crack = (w, k, at) => { if (k <= p.glass[w]) return; if (!p.glass[w]) p.at[w] = at; if (k > p.glass[w] + .15 || !p.glass[w]) broke.add('glass'); p.glass[w] = Math.min(1, k); };
  if (ends && p.sum > 7) crack(side, clamp((p.sum - 4) / 12, .25, 1), clamp(z * .7, -.45, .45)); if ((side === 'right' || side === 'left') && p.sum > 5) crack(side, clamp((p.sum - 2) / 9, .3, 1), clamp(x, -1.1, .7)); if (top && p.sum > 2) { crack('front', .6, z * .6); crack(z < 0 ? 'left' : 'right', .8, 0); }
  write(p); return broke;
}
// how far a point of the body has moved: the same as in the shader, but for the fine creases. For what is laid on the body, such as the plates
export function shift(p, x, y, z) { const o = [0, 0, 0]; for (const d of p.dents) { const q = (((x - d.x) / d.long) ** 2 + (y - d.y) ** 2 + (z - d.z) ** 2) / d.r ** 2; if (q >= 1) continue; const f = (1 - q) ** 2, k = d.dx ? clamp((Math.abs(x) - Math.abs(x > 0 ? p.t.f : p.t.b) - p.t.r * .8) / .3, .1, 1) : 1; o[0] += d.dx * f * k; o[1] += d.dy * f; o[2] += d.dz * f; } return o; }
// Where two cars touch, from their places (a, b: { x, y, h, L, W }): the middle of what they share, or of the two nearest edges, seen from each: [x, z of a, x, z of b]
export function meet(a, b) {
  const corners = (m, e) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => { const c = Math.cos(m.h), s = Math.sin(m.h), u = i * (m.L / 2 + e), w = j * (m.W / 2 + e); return [m.x + c * u - s * w, m.y + s * u + c * w]; }), own = (m, [x, y]) => { const c = Math.cos(m.h), s = Math.sin(m.h), dx = x - m.x, dy = y - m.y; return [dx * c + dy * s, dx * s - dy * c]; };
  for (const e of [.05, .2, .45]) { let l = corners(a, e); const c = Math.cos(b.h), s = Math.sin(b.h); for (const [nx, ny, far] of [[c, s, b.L / 2 + e], [-c, -s, b.L / 2 + e], [-s, c, b.W / 2 + e], [s, -c, b.W / 2 + e]]) { const o = [], v = q => (q[0] - b.x) * nx + (q[1] - b.y) * ny - far; l.forEach((q, i) => { const r = l[(i + 1) % l.length], f = v(q), g = v(r); if (f <= 0) o.push(q); if (f < 0 !== g < 0) { const k = f / (f - g); o.push([q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k]); } }); l = o; if (!l.length) break; } if (l.length) { const m = l.reduce((o, q) => [o[0] + q[0] / l.length, o[1] + q[1] / l.length], [0, 0]); return [...own(a, m), ...own(b, m)]; } }
  return null;
}

// ---------- in the shader ----------
export const TABLE = `uniform highp sampler2D dents; vec4 dentAt(int row, int k) { return texelFetch(dents, ivec2(k, row), 0); }`;
// moves p and turns n; gives how scraped it is there, and how far pushed in (for the fine creases, which are drawn in crease). Near the wheels the metal gives less, or the tyres would come through
export const BATTER = `${TABLE}
uniform vec4 axles;
vec2 batter(int row, vec3 at, inout vec3 p, inout vec3 n) { vec2 scar = vec2(0.); float hub = abs(at.x) - abs(at.x > 0. ? axles.x : axles.y), nose = clamp((hub - axles.z * .8) / .3, .1, 1.), door = mix(.3, 1., smoothstep(axles.z, axles.z + .35, abs(hub)));
  for (int i = 0; i < ${DENTS}; i++) { vec4 a = dentAt(row, i * 3), b = dentAt(row, i * 3 + 1), c = dentAt(row, i * 3 + 2); if (a.w <= 0.) break; vec3 d = (at - a.xyz) / vec3(c.x, 1., 1.); float q = dot(d, d) / (a.w * a.w); if (q >= 1.) continue;
    float f = (1. - q) * (1. - q), deep = length(b.xyz), u = at.x * 8. + at.y * 11. + c.y, w = at.z * 8. - at.y * 6. + c.y * 2.; float fold = .24 * smoothstep(.03, .2, deep), k = 1. + fold * sin(u) * sin(w); vec3 D = b.xyz * vec3(nose, 1., door);
    vec3 g = -4. * (1. - q) / (a.w * a.w) * d / vec3(c.x, 1., 1.) * k + f * fold * (cos(u) * sin(w) * vec3(8., 11., 0.) + sin(u) * cos(w) * vec3(0., -6., 8.));
    p += D * f * k; n = normalize(n - g * dot(D, n) / max(.35, 1. + dot(g, D))); scar = max(scar, vec2(b.w * smoothstep(.95, .1, q), f * deep)); }
  return scar; }`;
// creased metal: sharp ridges between flat pieces, as a height; and scratches, thin lines of different length that lie roughly along
export const CREASE = `
float rnd1(float n) { return fract(sin(n * 78.233 + 3.7) * 43758.547); }
float rnd3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float lump(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(rnd3(i), rnd3(i + vec3(1., 0., 0.)), f.x), mix(rnd3(i + vec3(0., 1., 0.)), rnd3(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(rnd3(i + vec3(0., 0., 1.)), rnd3(i + vec3(1., 0., 1.)), f.x), mix(rnd3(i + vec3(0., 1., 1.)), rnd3(i + 1.), f.x), f.y), f.z); }
float crease(vec3 p) { return abs(lump(p * 5.) - .5) * 2. + abs(lump(p * 11. + 7.) - .5) * .7; }
float scratch(vec2 s, float much) { float o = 0.; for (int i = 0; i < 3; i++) { float k = float(i), t = (k - 1.) * .16; vec2 q = vec2(s.x + s.y * t, s.y - s.x * t + .012 * sin(s.x * 6. + k * 2.)) * vec2(2.6 + k, 46. + 17. * k); float row = floor(q.y), at = q.x + rnd1(row + k * 91.) * 9., n = floor(at), on = step(rnd1(row * 3.1 + n * 17. + k), much), wide = .06 + .22 * rnd1(row + n * 5.), e = fwidth(q.y); float x = fract(at); o = max(o, on * smoothstep(wide + e, wide * .4, abs(fract(q.y) - .5)) * smoothstep(0., .2, x) * smoothstep(1., .55, x) * min(1., .5 / max(e, .001))); } return o; }`;
// q: metres from where the pane was hit; hard: 0 to 1. A windscreen holds together, with rays and rings; side windows fall into small dice
export const CRACKS = `
float cracks(vec2 q, float hard) { float r = length(q) + 1e-4, a = atan(q.y, q.x) / 6.28318 * 15. + 7.5, e = max(length(fwidth(q)) * .7, .0009), s = floor(a), o = 0.;
  for (int i = -1; i < 2; i++) { float m = mod(s + float(i), 15.), at = s + float(i) + .5 + .32 * (rnd1(m) - .5) + .10 * (abs(fract(r * (2.5 + 2. * rnd1(m + 9.)) + rnd1(m)) - .5) - .25); float far = (.25 + 1.1 * rnd1(m + 31.)) * hard; o = max(o, smoothstep(e, 0., abs(a - at) / 15. * 6.28318 * r) * smoothstep(far, far * .6, r) * min(1., .003 / e + .25)); }
  float ring = r * 13. + 1.2 * rnd1(s) + .5 * (fract(a) - .5) * (rnd1(s + 5.) - .5); o = max(o, smoothstep(e * 13., 0., abs(fract(ring) - .5)) * min(1., .003 / e + .2) * step(.45, rnd1(s * 7. + floor(ring))) * step(r, .42 * hard)); return max(o * .85, .8 * smoothstep(.05 * hard, .005, r)); }
float dice(vec2 q) { vec2 g = q * 55., c = floor(g); float a = 9., b = 9.; for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { vec2 o = c + vec2(i, j); float d = length(g - o - .5 - .42 * vec2(rnd1(o.x + o.y * 57.) - .5, rnd1(o.y + o.x * 31.) - .5) * 2.); if (d < a) { b = a; a = d; } else b = min(b, d); } return smoothstep(.22, .02, b - a); }`;
