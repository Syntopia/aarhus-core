// Cars. Each body is a smooth solid described by a distance function (flanks, bonnet, nose, tail, cabin blended together)
// and turned into a mesh; windows, lamps, shut lines and plates are drawn on a sheet and projected from four sides.
import { BATTER, CRACKS, CREASE, TABLE, table } from './dents.js';
import { lean, once, painted, sheet as kept, smaller } from './lean.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FADE } from './fade.js';
import { soften } from './light.js';
import { TRUCKS, truckArt, truckExtras, truckSolid } from './trucks.js';
import { cabinUniforms, EYE, INTERIOR } from './cabin.js';

// x forward, y up, z right. ws/rw: windscreen and rear window as [x at base, x at roof]; f/b: axle positions
const T = {
  small:  { L: 3.62, W: 1.64, H: 1.49, belt: .95, cowl: .99, nose: .8, deck: .98, f: 1.17, b: -1.2, r: .3, ws: [1.02, .22], rw: [-1.68, -1.36], style: 0, spoiler: 1 },
  hatch:  { L: 4.2, W: 1.79, H: 1.46, belt: .95, cowl: .97, nose: .76, deck: .99, f: 1.27, b: -1.34, r: .325, ws: [.93, .06], rw: [-1.93, -1.42], style: 1, spoiler: 1 },
  estate: { L: 4.68, W: 1.83, H: 1.48, belt: .95, cowl: .97, nose: .77, deck: 1.0, f: 1.42, b: -1.4, r: .33, ws: [1.02, .14], rw: [-2.2, -1.86], style: 2, spoiler: 1, rails: 1 },
  saloon: { L: 4.72, W: 1.85, H: 1.44, belt: .94, cowl: .95, nose: .72, deck: 1.03, f: 1.45, b: -1.43, r: .34, ws: [1.06, .1], rw: [-1.78, -.72], style: 3, ev: 1 },
  suv:    { L: 4.46, W: 1.86, H: 1.64, belt: 1.07, cowl: 1.09, nose: .92, deck: 1.1, f: 1.33, b: -1.35, r: .36, ws: [.98, .16], rw: [-2.06, -1.62], style: 4, spoiler: 1, clad: 1, rails: 1 },
  van:    { L: 4.95, W: 1.95, H: 1.94, belt: 1.12, cowl: 1.16, nose: .95, deck: 1.2, f: 1.55, b: -1.5, r: .34, ws: [1.62, .92], rw: [-2.44, -2.36], style: 5, van: 1, clad: 1 },
  ambu:   { L: 5.7, W: 2.0, H: 2.5, belt: 1.27, cowl: 1.31, nose: 1.07, deck: 1.36, f: 1.92, b: -1.72, r: .36, ws: [1.98, 1.08], rw: [-2.8, -2.7], style: 5, van: 1, clad: 1, amb: 1, blues: [[.86, .45, 2.56, 1.5], [-2.58, .45, 2.52, 1.1]] },
  poli:   { L: 4.5, W: 1.86, H: 1.64, belt: 1.07, cowl: 1.09, nose: .94, deck: 1.1, f: 1.35, b: -1.35, r: .36, ws: [.98, .16], rw: [-2.08, -1.7], style: 4, spoiler: 1, clad: 1, pol: 1, blues: [[-.42, .34, 1.7, 1.25]] },
  bus:    { L: 12, W: 2.55, H: 3.08, belt: 1.15, f: 3.3, b: -2.75, r: .48, bus: 1, big: 1 },
  ...TRUCKS,
};
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0); return Math.max(a, b) + h * h / (4 * k); }, smin = (a, b, k) => -smax(-a, -b, k);
const cabinZ = (t, x, y) => { const u = y - t.belt; return t.W / 2 - .07 - u * (t.amb ? .05 : t.van ? .13 : .34) - u * u * (t.amb ? .035 : t.van ? .06 : .22) - .07 * clamp((-x - .4) / (t.L / 2)) ** 2 * (t.van ? 0 : 1.6) - .05 * clamp((x - .2) / 1.2) ** 2; };
const line = ([x0, x1], y0, y1) => y => x0 + (x1 - x0) * (y - y0) / (y1 - y0);

function solid(t) {
  if (t.truck) return truckSolid(t);
  const h = t.L / 2, w = t.W / 2;
  // a bus: the front bows out below the windscreen and leans back above it, the corners are round, the flanks draw in towards the ends and the roof, which carries two low housings
  if (t.bus) return (x, y, z) => {
    const a = Math.abs(z), q = a / w, up = clamp((y - 1.1) / 1.8), side = a - (w - .07 * up * up - .11 * clamp((x - 4.7) / 1.3) ** 2 - .06 * clamp((-x - 4.8) / 1.2) ** 2 - .05 * clamp((.55 - y) / .3) ** 2);
    const top = y - (t.H - .1 - .07 * q * q - .06 * clamp((Math.abs(x) - 4) / 2) ** 2), front = x - (h - .36 * q ** 3 - .34 * up ** 2.1 - .07 * clamp((.55 - y) / .27) ** 2), rear = -x - (h - .16 * q ** 3 - .12 * clamp((y - 2) / .9) ** 2);
    const d = smax(smax(smax(side, top, .46), smax(front, rear, .1), .24), .28 - y, .06); if (y < t.H - .4) return d;
    const pod = (m, l) => { const X = Math.max(Math.abs(x - m) - l + .16, 0), Y = Math.max(Math.abs(y - t.H + .1) - .02, 0), Z = Math.max(a - .62, 0); return Math.hypot(X * .55, Y, Z * .7) - .1; }; return smin(d, Math.min(pod(-2.9, 1.7), pod(1.7, 1)), .06);
  };
  const wsAt = line(t.ws, t.cowl, t.H), rwAt = line(t.rw, t.deck, t.H), wl = Math.hypot(t.ws[0] - t.ws[1], t.H - t.cowl) / (t.H - t.cowl), rl = Math.hypot(t.rw[0] - t.rw[1], t.H - t.deck) / (t.H - t.deck);
  return (x, y, z) => {
    const a = Math.abs(z), q = a / w;
    // flanks: pinched ends, tucked sill, shoulder, a scoop along the doors and flared arches
    let Z = w * (1 - .15 * clamp((x - h + 1.05) / 1.05) ** 2.4 - .1 * clamp((-x - h + 1) / 1) ** 2.4);
    Z -= .07 * clamp((.55 - y) / .4) ** 2 + .05 * clamp((y - .66) / (t.belt - .6)) ** 2.2;
    Z -= .02 * Math.exp(-(((y - .47) / .085) ** 2)) * ss(t.b + t.r, t.b + t.r + .3, x) * ss(t.f - t.r, t.f - t.r - .3, x);
    Z += .012 * ss(t.belt - .2, t.belt - .165, y) * (1 - ss(t.belt - .13, t.belt - .02, y));
    for (const ax of [t.f, t.b]) { const d = Math.hypot(x - ax, y - t.r) - t.r - .06; Z += .015 * Math.exp(-((Math.max(0, Math.abs(d - .02) - .03) / .1) ** 2)); }
    // bonnet, belt and boot
    const s = clamp((x - t.ws[0] + .25) / (h - t.ws[0] + .1)), e = clamp((-x + t.rw[0] + .3) / (h + t.rw[0] + .3));
    const top = (x > 0 ? t.cowl - .02 + (t.nose - t.cowl) * (.35 * s + .65 * s ** 2.6) : t.belt + .01 + (t.deck - t.belt) * ss(.3, h - .5, -x) - .04 * e * e) - (x > t.ws[0] ? .055 : .03) * q * q + (x > t.ws[0] ? .014 * ss(.52, .6, q) * (1 - s) : 0);
    const nose = x - (h - .2 * q ** 2.6 - .05 * clamp((y - .5) / .3) ** 2 - .11 * clamp((.4 - y) / .25) ** 1.6 + .018 * Math.exp(-(((y - .45) / .07) ** 2)));
    const tail = -x - (h - .13 * q ** 2.8 - .1 * clamp((y - .62) / .4) ** 1.5 - .1 * clamp((.42 - y) / .25) ** 1.6);
    let low = smax(a - Z, y - top, t.van ? .1 : .13); low = smax(low, nose, .13); low = smax(low, tail, .1); low = smax(low, .19 - y, .05);
    if (y < t.belt - .3) return low;
    const roof = y - (t.H - .035 * (z / .6) ** 2 - (t.van ? .012 : .03) * (x + .35) ** 2 * (x < -.35 ? (t.style === 3 ? 1.4 : .55) : 1.2));
    const screen = (x - (wsAt(y) + .035 * Math.sin(Math.PI * clamp((y - t.cowl) / (t.H - t.cowl))) - .16 * z * z)) / wl, back = (-x + rwAt(y) - .03 * Math.sin(Math.PI * clamp((y - t.deck) / (t.H - t.deck))) + .1 * z * z) / rl;
    let cab = smax(a - cabinZ(t, x, y), roof, t.van ? .13 : .12); cab = smax(cab, screen, .07); cab = smax(cab, back, t.van ? .09 : .08); cab = smax(cab, tail + .015, .06); cab = smax(cab, t.belt - .25 - y, .02);
    let d = smin(low, cab, .035);
    if (t.spoiler) { const dx = Math.abs(x - t.rw[1] + .07) - .075, dy = Math.abs(y - t.H + .06 + (x - t.rw[1]) * -.06) - .002, dz = a - .5; d = smin(d, Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - .02, .04); }
    return d;
  };
}
// surface nets, then every vertex is pulled exactly onto the surface and takes its true normal
function mesh(t, f, c) {
  const pad = Math.max(.13, c * 1.1), x0 = -t.L / 2 - pad, y0 = Math.min(.12, .28 - pad), z0 = -t.W / 2 - pad, nx = Math.ceil((t.L + 2 * pad) / c) + 2, ny = Math.ceil((t.H - y0 + pad) / c) + 2, nz = Math.ceil((t.W + 2 * pad) / c) + 2; // more than one cell of air all round, or the coarse models lose whole sides
  const V = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), P = [], at = (i, j, k) => (i * ny + j) * nz + k;
  // only near the surface does every point matter: a block of 3 × 3 × 3 whose middle lies further off than its corners and one cell more could reach is all air or all car
  const B = 3, far = (Math.sqrt(3) + 1) * c * 1.5; for (let i = 0; i < nx; i += B) for (let j = 0; j < ny; j += B) for (let k = 0; k < nz; k += B) { const d = f(x0 + (i + 1) * c, y0 + (j + 1) * c, z0 + (k + 1) * c), all = Math.abs(d) > far; for (let a = i; a < i + B && a < nx; a++) for (let b = j; b < j + B && b < ny; b++) for (let e = k; e < k + B && e < nz; e++) V[at(a, b, e)] = all || a === i + 1 && b === j + 1 && e === k + 1 ? d : f(x0 + a * c, y0 + b * c, z0 + e * c); }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Array(8);
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) for (let k = 0; k < nz - 1; k++) {
    let m = 0; for (let q = 0; q < 8; q++) { v[q] = V[at(i + (q >> 2), j + (q >> 1 & 1), k + (q & 1))]; if (v[q] < 0) m++; } if (!m || m === 8) continue;
    let n = 0, sx = 0, sy = 0, sz = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const u = v[a] / (v[a] - v[b]); sx += (a >> 2) + ((b >> 2) - (a >> 2)) * u; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * u; sz += (a & 1) + ((b & 1) - (a & 1)) * u; n++; }
    id[at(i, j, k)] = P.length / 3; P.push(x0 + (i + sx / n) * c, y0 + (j + sy / n) * c, z0 + (k + sz / n) * c);
  }
  const N = new Float32Array(P.length), e = .004, I = [];
  for (let q = 0; q < P.length; q += 3) { let gx, gy, gz; for (let it = 0; it < 4; it++) { const [x, y, z] = [P[q], P[q + 1], P[q + 2]], d = f(x, y, z); gx = (f(x + e, y, z) - f(x - e, y, z)) / (2 * e); gy = (f(x, y + e, z) - f(x, y - e, z)) / (2 * e); gz = (f(x, y, z + e) - f(x, y, z - e)) / (2 * e); if (it === 3 || Math.abs(d) < 2e-5) break; /* a fiftieth of a millimetre is near enough */ const g = Math.max(.2, gx * gx + gy * gy + gz * gz), s = clamp(d / g, -c * .5, c * .5); P[q] -= gx * s; P[q + 1] -= gy * s; P[q + 2] -= gz * s; } const l = Math.hypot(gx, gy, gz) || 1; N[q] = gx / l; N[q + 1] = gy / l; N[q + 2] = gz / l; }
  const tri = (a, b, d) => { const A = a * 3, B = b * 3, D = d * 3; if (N[A + 1] < -.8 && N[B + 1] < -.8 && N[D + 1] < -.8) return; const ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], wx = P[D] - P[A], wy = P[D + 1] - P[A + 1], wz = P[D + 2] - P[A + 2]; const o = (uy * wz - uz * wy) * (N[A] + N[B] + N[D]) + (uz * wx - ux * wz) * (N[A + 1] + N[B + 1] + N[D + 1]) + (ux * wy - uy * wx) * (N[A + 2] + N[B + 2] + N[D + 2]); o >= 0 ? I.push(a, b, d) : I.push(a, d, b); };
  const quad = (a, b, d, g) => { if (a < 0 || b < 0 || d < 0 || g < 0) return; tri(a, b, d); tri(a, d, g); };
  for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nz - 1; k++) { const s = V[at(i, j, k)] < 0;
    if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)]); if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i - 1, j, k)]); if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); return tag(g, 0);
}
// kind: 0 takes its look from the sheet, 1 plain paint, 2 black trim, 3 mirror glass / metal
const tag = (g, k) => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; };
const bar = (w, h, d, x, y, z, k) => tag(new THREE.BoxGeometry(w, h, d).translate(x, y, z), k);
function extras(t, fine) {
  const out = [], w = t.W / 2, R = t.r + .062;
  for (const ax of [t.f, t.b]) for (const s of [-1, 1]) { const d = t.big ? .4 : .2, c = new THREE.CylinderGeometry(R + .012, R + .012, d, fine ? 24 : 12, 1, true, 1.45, 3.383).rotateX(Math.PI / 2).translate(ax, t.r, s * (w - (t.big ? .1 : .21) - d / 2)), n = c.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); const x = c.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; out.push(tag(c, 2), bar(2 * R, R + .1, .02, ax, t.r + R / 2 - .03, s * (w - (t.big ? .1 : .21) - d), 2)); }
  out.push(bar(t.L - .7, .05, t.W - .75, 0, t.big ? .33 : .22, 0, 2)); if (t.truck) return out.concat(truckExtras(t, fine, tag, bar));
  for (const s of [-1, 1]) if (t.bus) { // mirrors that hang down from arms at the upper corners, and a rim round each wheel arch
      const arm = new THREE.CatmullRomCurve3([[5.42, 2.6, 1.08], [5.75, 2.68, 1.28], [6.02, 2.66, 1.38], [6.08, 2.5, 1.4]].map(([x, y, z]) => new THREE.Vector3(x, y, z * s))); out.push(tag(new THREE.TubeGeometry(arm, fine ? 12 : 4, .024, fine ? 7 : 4), 2), tag(new THREE.CapsuleGeometry(.09, .26, fine ? 5 : 2, fine ? 14 : 7).scale(.75, 1, 1.05).translate(6.08, 2.24, s * 1.41), 2), bar(.006, .3, .15, 6.0, 2.25, s * 1.41, 3));
      for (const ax of [t.f, t.b]) out.push(tag(new THREE.TorusGeometry(R + .018, .026, fine ? 6 : 3, fine ? 28 : 12, Math.PI + .5).rotateZ(-.25).translate(ax, t.r, s * (w - .012)), 1)); } else {
    const x = line(t.ws, t.cowl, t.H)(t.belt + .1) - .2, y = t.belt + .1, z = cabinZ(t, x, y), k = t.van ? 1.35 : 1, e = new THREE.SphereGeometry(1, fine ? 20 : 9, fine ? 14 : 7), p = e.attributes.position;
    for (let i = 0; i < p.count; i++) { let a = p.getX(i), b = p.getY(i), c = p.getZ(i); const f = v => Math.sign(v) * Math.abs(v) ** .72; p.setXYZ(i, Math.max(-.035, f(a) * .075) * k, f(b) * .072 * k * (t.van ? 1.3 : 1), f(c) * .108 * k); } e.computeVertexNormals();
    out.push(tag(e.translate(x, y + .015, s * (z + .15)), t.van ? 2 : 1), bar(.05, .03, .14, x, y - .055, s * (z + .05), 2), bar(.006, .1 * k, .17 * k, x - .037 * k, y + .015, s * (z + .15), 3));
    if (t.rails && fine) out.push(tag(new THREE.CapsuleGeometry(.016, 1.55, 3, 8).rotateZ(Math.PI / 2).translate(-.72, t.H - .012, s * (cabinZ(t, -.7, t.H) - .055)), 2)); }
  if (t.amb) { const pod = (w, h, d, x, y) => { const g = new THREE.CapsuleGeometry(.5, .8, fine ? 5 : 2, fine ? 14 : 7).rotateX(Math.PI / 2).scale(w, h, d / 1.8).translate(x, y, 0); out.push(tag(g, 4)); }; pod(.62, .26, 1.45, .86, t.H - .05); pod(.2, .15, 1.3, -2.58, t.H - .02); }
  if (t.pol) { const g = new THREE.CapsuleGeometry(.5, .8, fine ? 5 : 2, fine ? 14 : 7).rotateX(Math.PI / 2).scale(.27, .13, 1.12 / 1.8).translate(-.42, t.H + .055, 0); out.push(tag(g, 4), bar(.2, .06, .8, -.42, t.H, 0, 2)); }
  if (!t.bus && !t.van) out.push(tag(new THREE.SphereGeometry(1, 10, 6).scale(.075, .038, .02).translate(t.rw[1] + .3, t.H - .012, 0), 1));
  return out;
}

// ---------- the sheet ----------
// Danish plates since 2009: white with a thin red line inside the edge, a blue field with the stars and DK, two letters and five figures. The numbers are made up.
const NUMBERS = ['BK 27 614', 'CV 41 903', 'DE 60 258', 'EH 19 472', 'CR 83 156', 'DM 35 790', 'AZ 52 318', 'DB 28 604', 'DN 22 481', 'CZ 70 936'], PW = .504, PH = .12, numberOf = t => NUMBERS[t.truck ? 8 + t.no : t.bus ? 6 : t.pol ? 7 : t.style], paperOf = t => t.bus ? '#f0b820' : '#f4f4f1' /* those that carry people for money have yellow ones */;
function plateArt(g, text, X = 0, Y = 0, paper = '#f4f4f1') { // centred, metres, y down
  const box = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(X + x, Y + y, w, h, r); g.fill(); }, a = PW / 2, b = PH / 2; box(-a, -b, PW, PH, .012, '#f4f4f1'); box(-a + .0035, -b + .0035, PW - .007, PH - .007, .009, '#d8281f'); box(-a + .0085, -b + .0085, PW - .017, PH - .017, .005, paper);
  box(-a + .0085, -b + .0085, .037, PH - .017, .003, '#1456c4'); const cx = X - a + .027, cy = Y - b + .041; g.fillStyle = '#f7cf2e'; for (let i = 0; i < 12; i++) { const t = i / 6 * Math.PI, x = cx + Math.cos(t) * .0125, y = cy + Math.sin(t) * .0125; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? .0011 : .0027, u = k / 5 * Math.PI - Math.PI / 2; g.lineTo(x + Math.cos(u) * r, y + Math.sin(u) * r); } g.fill(); }
  // letters are set large and scaled down: browsers refuse very small type
  const put = (s, x, y, w, h, c, f) => { g.save(); g.translate(X + x, Y + y); g.font = f; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = c; const m = g.measureText(s), th = m.actualBoundingBoxAscent; g.scale(w / m.width, h / th); g.fillText(s, 0, th / 2); g.restore(); }; put('DK', -a + .027, b - .025, .023, .017, '#fff', '700 100px "DIN Alternate",Bahnschrift,Arial');
  const F = '700 100px "DIN Alternate",Bahnschrift,"Arial Narrow",Arial', [p, q, r] = text.split(' '); put(p, -.138, 0, .098, .073, '#15171a', F); put(q, -.022, 0, .098, .073, '#15171a', F); put(r, .148, 0, .152, .073, '#15171a', F);
}
// sharp plates for the car you drive, laid on its body
export function plates(model) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 244; const g = c.getContext('2d'); g.scale(1024 / PW, 244 / PH); plateArt(g, numberOf(model.t), PW / 2, PH / 2, paperOf(model.t)); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mat = reflect(new THREE.MeshStandardMaterial({ map, roughness: .4 }), .6), body = new THREE.Mesh(model.near, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(); return model.t.plates.map((y, i) => { const s = i ? -1 : 1, at = (h, z) => { ray.set(new THREE.Vector3(s * 5, h, z), new THREE.Vector3(-s, 0, 0)); return s * (ray.intersectObject(body)[0]?.point.x ?? 0); }, lo = Math.max(at(y - PH / 2, 0), at(y - PH / 2, .2)), hi = Math.max(at(y + PH / 2, 0), at(y + PH / 2, .2)), m = new THREE.Mesh(new THREE.BoxGeometry(PW, PH, .006), [0, 1, 2, 3, 5].reduce((l, k) => (l[k] = new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: .5 }), l), Object.assign([], { 4: mat }))); m.rotation.order = 'YXZ'; m.rotation.set(-Math.atan2(lo - hi, PH), s * Math.PI / 2, 0); m.position.set(s * ((lo + hi) / 2 + .006), y, 0); return m; });
}
const SPAN = t => t.truck ? [t.L + .4, t.tall, 2.9] : t.bus ? [12.4, 3.3, 3] : t.amb ? [6.1, 2.8, 2.3] : [5.2, 2.1, 2.1], rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const dressSheet = (q, srgb) => { if (srgb) q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; return q; };
function sheet(t, px) {
  const [SX, SY, SZ] = SPAN(t), W = Math.round((SX + SZ) * px), H = Math.round(3 * SY * px), make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); }, C = make(), M = make();
  // mask: red = paint shows, green = gloss, blue = lamp
  C.fillStyle = '#808080'; C.fillRect(0, 0, W, H); M.fillStyle = 'rgb(255,0,0)'; M.fillRect(0, 0, W, H);
  // every shape is drawn on both canvases; coordinates are metres, y up
  const view = (ox, oy, sx, cx) => fn => { for (const g of [C, M]) { g.save(); g.setTransform(px * sx, 0, 0, -px, (ox + cx) * px, (oy + SY) * px); g.lineJoin = 'round'; g.lineCap = 'round'; } fn(); C.restore(); M.restore(); };
  const right = view(0, 0, 1, SX / 2), left = view(0, SY, -1, SX / 2), top = view(0, 2 * SY, 1, SX / 2), front = view(SX, 0, -1, SZ / 2), rear = view(SX, SY, 1, SZ / 2);
  const both = (path, col, mask) => { for (const [g, s] of [[C, col], [M, mask]]) { path(g); g.fillStyle = s; g.fill(); } }, stroke = (path, col, wd, mask = 'rgb(0,60,0)') => { for (const [g, s] of [[C, col], [M, mask]]) { path(g); g.strokeStyle = s; g.lineWidth = wd; g.stroke(); } };
  const poly = (p, r = 0) => g => { g.beginPath(); const n = p.length; if (!r) { p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); return; } g.moveTo((p[0][0] + p[n - 1][0]) / 2, (p[0][1] + p[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; g.arcTo(p[i][0], p[i][1], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2, r); } g.closePath(); }, path = p => g => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); }, box = (x, y, w, h, r = 0) => g => rr(g, x, y, w, h, r);
  const GLASS = 'rgb(0,255,0)', TRIM = 'rgb(0,40,0)', SHINY = 'rgb(0,200,0)', LAMP = 'rgb(0,255,255)', GAP = '#0a0b0c', gap = p => { stroke(path(p.map(([x, y]) => [x, y - .006])), 'rgba(255,255,255,.35)', .004, 'rgba(255,0,0,0)'); stroke(path(p), GAP, .0085); };
  const clip = (p, fn) => { for (const g of [C, M]) { g.save(); p(g); g.clip(); } fn(); C.restore(); M.restore(); };
  t.plates = []; const plate = (y, x = 0) => { t.plates.push(y); both(box(x - PW / 2, y - PH / 2, PW, PH, .012), '#f4f4f1', SHINY); C.save(); C.translate(x, y); C.scale(C.getTransform().a < 0 ? -1 : 1, -1); plateArt(C, numberOf(t), 0, 0, paperOf(t)); C.restore(); };
  function text(s, x, y, sz, col, mask, w) { for (const [g, c] of [[C, col], [M, mask]]) { g.save(); g.translate(x, y); g.scale(g.getTransform().a < 0 ? -1 : 1, -1); g.font = `700 ${sz * 100}px "DIN Alternate","Avenir Next",Arial,sans-serif`; g.scale(.01, .01); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, 0, 0, w ? w * 100 : undefined); g.restore(); } }
  // the ambulance: two rows of green checks along the waist and the edge of the roof, the star of life, blue lamps. After a photo from the user; the number is made up
  const GREEN = '#00804f', checks = (x0, x1, y, s = .17) => { for (let i = 0, x = x0; x < x1 - .01; x += s, i++) both(box(x, y + (i % 2 ? 0 : s * .82), Math.min(s, x1 - x), s * .82), GREEN, SHINY); }, blue = (x, y, w, h) => both(box(x, y, w, h, .012), '#1d5cff', LAMP);
  const livery = h => { checks(-h, h, .62); checks(-h, .98, t.H - .36, .15); text('AMBULANCE', -.62, 1.16, .30, GREEN, SHINY, 1.62); const X = -.05, Y = 1.72, disc = (r, c) => both(g => { g.beginPath(); g.arc(X, Y, r, 0, 7); }, c, SHINY); disc(.25, '#a3182b'); disc(.175, '#f1f2ee'); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a); both(poly([[-.035, -.15], [.035, -.15], [.035, .15], [-.035, .15]].map(([u, v]) => [X + u * c - v * s, Y + u * s + v * c])), '#1c3f9c', SHINY); } stroke(path([[X, Y - .11], [X, Y + .11]]), '#f1f2ee', .012, SHINY); text('Præhospitalet', -1.55, 1.72, .15, '#15181a', SHINY); text('5510', 1.72, .98, .12, '#15181a', SHINY); };
  // the police car: white, a band of yellow-green low down, leaning blue blocks, a row of dashes along the doors. After a photo from the user (27 December 2026); the roof lamps are by rule
  const LIME = '#b9cf12', NAVY = '#17409f', lean = (x0, x1, y0, y1, col, k = .3) => both(poly([[x0, y0], [x1, y0], [x1 - (y1 - y0) * k, y1], [x0 - (y1 - y0) * k, y1]]), col, SHINY);
  const police = h => { const R = t.r + .125, fa = t.f - R, ba = t.b + R; both(box(ba - .1, .36, fa - ba + .2, .075), LIME, SHINY); lean(-.12, .46, .42, .74, LIME); lean(fa - .12, fa + .16, .435, .74, NAVY); lean(ba - .16, ba + .2, .435, .74, NAVY); both(box(-h, .36, h + t.b - R + .12, .38), LIME, SHINY); both(box(t.f + R - .1, .36, h, .38), LIME, SHINY);
    text('POLITI', .44, .855, .155, NAVY, SHINY, .56); for (let x = -1.86; x < 1.55; x += .062) if (x < .06 || x > .8) { lean(x, x + .036, .80, .868, NAVY); if (x < .02 || x > .86) stroke(path([[x + .006, .892], [x - .012, .945]]), '#1c2030', .007, SHINY); }
    lean(.62, .82, .985, 1.055, NAVY); lean(-.52, -.32, .985, 1.055, NAVY); lean(-1.62, -1.44, .985, 1.62, NAVY, .55); };
  function carArt() {
    const h = t.L / 2, w = t.W / 2, wx = line(t.ws, t.cowl, t.H), rx = line(t.rw, t.deck, t.H), lo = t.belt + .025, hi = t.H - (t.amb ? .5 : t.van ? .24 : .115), mid = t.amb ? .74 : t.van ? .28 : (t.f + t.b) / 2 + .1, S = t.style, sill = t.amb ? .5 : t.clad ? .36 : .27, front0 = t.f - t.r - .13;
    const flank = () => {
      both(box(-h, 0, t.L, sill, 0), '#17191b', TRIM); if (t.clad) for (const ax of [t.f, t.b]) both(g => { g.beginPath(); g.arc(ax, t.r, t.r + .125, 0, 7); }, '#17191b', TRIM);
      if (t.amb) livery(h); if (t.pol) police(h);
      const wf = y => wx(y) - .16, rf = y => rx(y) + (S === 3 ? .2 : S === 2 ? .15 : .2), pane = (a, b) => { const p = [[a(lo), lo], [a(hi), hi], [b(hi), hi], [b(lo), lo]]; return poly(p, .045); };
      const ex = .022, all = t.van ? pane(() => mid + .02, wf) : pane(rf, wf), frame = t.van ? [[mid, lo - ex], [mid, hi + ex], [wf(hi) + ex, hi + ex], [wf(lo) + ex * 2, lo - ex]] : [[rf(lo) - ex * 2, lo - ex], [rf(hi) - ex, hi + ex], [wf(hi) + ex, hi + ex], [wf(lo) + ex * 2, lo - ex]];
      both(poly(frame, .05), '#0d0f10', SHINY); if (S === 2 || S === 3) stroke(path([[rf(lo) - .02, lo - ex], [wf(lo) + .02, lo - ex]]), '#c9cdd0', .012, SHINY);
      clip(all, () => { both(box(-3, 0, 6, 3), '#0a0e10', GLASS); // seats and far windows, dimly
        for (const x of [mid + .22, mid - .72]) { if (t.van && x < mid) continue; both(poly([[x - .16, lo - .1], [x - .24, lo + .24], [x - .2, lo + .3], [x - .08, lo + .28], [x + .02, lo - .1]], .05), '#1b2024', GLASS); both(box(x - .24, lo + .29, .11, .13, .04), '#1b2024', GLASS); } both(poly([[mid - .5, lo + .02], [mid - .5, hi - .05], [mid + .5, hi - .05], [mid + .62, lo + .02]], .04), 'rgba(120,140,150,.12)', 'rgba(0,255,0,1)'); });
      both(box(mid - .045, lo - ex, .09, hi - lo + 2 * ex), '#101213', SHINY); const q = t.b + .42; if (!t.van) both(poly([[Math.max(rf(lo) + .14, q - .42), lo - ex], [Math.max(rf(hi) + .1, q - .5), hi + ex], [Math.max(rf(hi) + .1, q - .5) + .035, hi + ex], [Math.max(rf(lo) + .14, q - .42) + .035, lo - ex]]), '#101213', SHINY);
      // doors
      const fx = Math.min(front0, t.ws[0] - .06), bot = sill + .02; gap([[fx - .04, t.belt - .01], [fx, t.belt - .25], [fx, bot + .06], [fx - .05, bot]]); gap([[mid, lo - ex], [mid, bot]]); if (!t.van) { const a = t.b + t.r + .1; gap([[t.b - .02, lo - ex], [t.b + .05, t.r * 2 + .16], [a - .02, t.r + .22], [a, bot]]); gap([[fx - .05, bot], [a, bot]]); } else { gap([[fx - .05, bot], [t.b + .5, bot]]); gap([[t.b + .5, bot], [t.b + .5, t.H - .3]]); stroke(path([[-h + .15, t.amb ? 1.36 : 1.16], [mid - (t.amb ? 2 : .08), t.amb ? 1.36 : 1.16]]), '#131517', .022, TRIM); }
      for (const x of t.van ? [mid + .16, mid - .18] : [mid + .15, t.b + .16]) { both(box(x - .02, t.belt - .147, .22, .05, .025), 'rgba(0,0,0,.45)', 'rgba(255,0,0,0)'); C.fillStyle = 'rgba(0,0,0,.6)'; M.fillStyle = 'rgb(120,0,0)'; for (const g of [C, M]) { rr(g, x - .015, t.belt - .15, .2, .03, .015); g.fill(); } stroke(path([[x, t.belt - .108], [x + .17, t.belt - .108]]), '#dfe3e4', .007, 'rgb(170,120,0)'); }
      if (!t.van) { stroke(g => { g.beginPath(); g.roundRect(-h + .42, t.belt - .27, .15, .15, .035); }, GAP, .007); }
      gap([[h - .62, t.r * 2 + .1], [h - .44, .6], [h - .2, .57]]); gap([[-h + .52, t.r * 2 + .06], [-h + .3, .58], [-h, .56]]);
      lampSide(h, 1); lampSide(-h, -1); both(box(-h + .02, .33, .13, .035, .01), '#8f1216', SHINY); both(box(t.f - t.r - .32, .74, .05, .02, .008), '#d98a2b', SHINY);
    };
    const hy = t.nose - (t.van ? .17 : S === 4 ? .12 : .1), ty = t.van ? .95 : t.deck - .17, tall = S === 0 || S === 2 || t.van;
    function lampSide(x, s) { if (s > 0) { const l = poly([[x, hy - .055], [x, hy + .055], [x - .3, hy + .085], [x - .22, hy - .03]], .02); both(l, '#1b2024', GLASS); stroke(path([[x - .2, hy + .05], [x, hy + .03]]), '#f4f8ff', .016, LAMP); } else if (tall) both(box(x, ty - .16, .2, .36, .03), '#a00f15', LAMP); else both(poly([[x, ty - .07], [x, ty + .07], [x + .34, ty + .05], [x + .24, ty - .05]], .02), '#a00f15', LAMP); }
    right(flank); left(flank);
    front(() => {
      both(box(-2, 0, 4, t.amb ? .52 : .25), '#17191b', TRIM); if (t.amb) { checks(-1.02, 1.02, .54, .145); checks(-.75, .75, t.H - .29, .13); } const cz = y => cabinZ(t, t.ws[0], y), y0 = t.cowl + .005, y1 = t.H - (t.amb ? .33 : .075), scr = [[-cz(y0) + .035, y0], [-cz(y1) + .075, y1], [cz(y1) - .075, y1], [cz(y0) - .035, y0]], ins = scr.map(([x, y]) => [x * .965, y + (y < 1.2 ? .025 : -.02)]);
      both(poly(scr, .05), '#0a0b0c', SHINY); clip(poly(ins, .05), () => { both(box(-2, 0, 4, 3), '#0b1013', GLASS); for (const x of [-.37, .37]) { both(box(x - .23, 0, .46, y0 + .27, .1), '#1a1f23', GLASS); both(box(x - .12, y0 + .26, .24, .14, .05), '#1a1f23', GLASS); } both(box(-.11, y1 - .1, .22, .06, .02), '#050606', GLASS); both(box(-2, 0, 4, y0 + .05), '#121517', GLASS); }); stroke(path([[-.62, y0 + .035], [-.02, y0 + .055]]), '#08090a', .016, TRIM); stroke(path([[.02, y0 + .04], [.6, y0 + .05]]), '#08090a', .016, TRIM);
      gap([[-w * .8, t.nose + .02], [-w * .5, t.nose - .045], [w * .5, t.nose - .045], [w * .8, t.nose + .02]]);
      if (!t.ev) { both(poly([[-.47, hy - .05], [-.5, hy + .035], [.5, hy + .035], [.47, hy - .05]], .02), '#0c0e0f', SHINY); for (let i = 0; i < 3; i++) stroke(path([[-.46, hy - .035 + i * .026], [.46, hy - .035 + i * .026]]), '#2c3134', .006, SHINY); if (S === 2 || S === 4) stroke(path([[-.5, hy + .035], [.5, hy + .035]]), '#c9cdd0', .012, SHINY); both(g => { g.beginPath(); g.arc(0, hy + (S === 1 ? .005 : 0), .042, 0, 7); }, '#d6dadc', SHINY); } else both(g => { g.beginPath(); g.arc(0, hy + .03, .032, 0, 7); }, '#d6dadc', SHINY);
      both(poly([[-.62, .27], [-.56, .4], [.56, .4], [.62, .27]], .03), '#0c0e0f', TRIM); for (let i = 0; i < 4; i++) stroke(path([[-.55, .29 + i * .028], [.55, .29 + i * .028]]), '#24282a', .007, TRIM);
      for (const s of [-1, 1]) { both(poly([[s * .66, .29], [s * .64, .42], [s * .8, .45], [s * .82, .3]], .03), '#101213', TRIM); const l = poly([[s * .44, hy - .035], [s * .46, hy + .045], [s * (w + .1), hy + .09], [s * (w + .1), hy - .055], [s * .6, hy - .06]], .02); both(l, '#1b2024', GLASS); clip(l, () => { for (const x of [.56, .68]) both(g => { g.beginPath(); g.arc(s * x, hy + .003, .036, 0, 7); }, '#7f8a92', 'rgb(0,255,90)'); stroke(path([[s * .47, hy + .038], [s * .62, hy + .05], [s * w, hy + .07]]), '#f6faff', .016, LAMP); }); }
      if (t.amb) for (const s of [-1, 1]) blue(s * .33 - .07, hy - .035, .14, .04);
      if (t.pol) { for (const s of [-1, 1]) { both(box(s > 0 ? w - .3 : -w - .1, .36, .4, .3), LIME, SHINY); blue(s * .3 - .06, hy - .012, .12, .035); } both(box(-.12, t.nose - .02, .24, .06), NAVY, SHINY); }
      plate(t.amb ? .4 : t.ev ? hy - .1 : .47);
    });
    rear(() => {
      both(box(-2, 0, 4, t.clad ? .42 : .34), '#17191b', TRIM); if (t.amb) { checks(-1.02, 1.02, .74, .145); checks(-.9, .9, t.H - .36, .15); text('AMBULANCE', 0, 1.2, .2, GREEN, SHINY, 1.2); } if (t.pol) { both(box(-2, .42, 4, .24), LIME, SHINY); text('POLITI', 0, .955, .1, NAVY, SHINY, .4); } const cz = y => cabinZ(t, t.rw[0], y), y0 = t.deck + (t.van ? .06 : .045), y1 = t.H - (t.spoiler ? .1 : .075) - (t.amb ? .42 : t.van ? .1 : 0), win = [[-cz(y0) + .09, y0], [-cz(y1) + .1, y1], [cz(y1) - .1, y1], [cz(y0) - .09, y0]];
      const pane = (p) => { both(poly(p, .06), '#0a0b0c', SHINY); clip(poly(p.map(([x, y]) => [x * .96, y + (y < (y0 + y1) / 2 ? .022 : -.02)]), .05), () => { both(box(-2, 0, 4, 3), '#0b0f12', GLASS); for (const x of [-.4, .4]) both(box(x - .14, y0, .28, .16, .05), '#1a1f23', GLASS); for (let i = 1; i < 8; i++) stroke(path([[-2, y0 + (y1 - y0) * i / 8], [2, y0 + (y1 - y0) * i / 8]]), 'rgba(120,80,50,.28)', .003, 'rgba(0,255,0,0)'); }); };
      if (t.van) { pane([[-w + .22, y0], [-w + .24, y1], [-.07, y1], [-.07, y0]]); pane([[.07, y0], [.07, y1], [w - .24, y1], [w - .22, y0]]); gap([[0, .44], [0, t.H - .1]]); } else { pane(win); if (S !== 3) stroke(path([[.0, y0 + .02], [.33, y0 + .07]]), '#08090a', .015, TRIM); }
      const g0 = .56, gx = tall ? w - .26 : w - .2; gap(S === 3 ? [[-w + .24, t.deck - .01], [-gx, g0 + .1], [-gx + .06, g0], [gx - .06, g0], [gx, g0 + .1], [w - .24, t.deck - .01]] : [[-w + .15, t.deck + .1], [-gx, t.deck - .05], [-gx, g0 + .06], [-gx + .06, g0], [gx - .06, g0], [gx, g0 + .06], [gx, t.deck - .05], [w - .15, t.deck + .1]]);
      for (const s of [-1, 1]) { const l = tall ? poly([[s * (w - .24), ty - .17], [s * (w - .22), ty + .2], [s * (w + .1), ty + .2], [s * (w + .1), ty - .17]], .03) : poly([[s * .36, ty - .035], [s * .38, ty + .045], [s * (w + .1), ty + .075], [s * (w + .1), ty - .075], [s * .62, ty - .06]], .02); both(l, '#7d0b10', GLASS); clip(l, () => { if (tall) { both(box(s > 0 ? w - .21 : -w + .04, ty + .02, .17, .14, .02), '#d3161c', LAMP); both(box(s > 0 ? w - .21 : -w + .04, ty - .045, .17, .05, .01), '#e6e3da', GLASS); both(box(s > 0 ? w - .21 : -w + .04, ty - .13, .17, .07, .01), '#d97a1e', GLASS); } else { stroke(path([[s * .4, ty + .025], [s * .64, ty + .035], [s * w, ty + .05]]), '#ff2a24', .022, LAMP); stroke(path([[s * .64, ty - .03], [s * w, ty - .03]]), '#e01a1c', .03, LAMP); both(box(s > 0 ? .44 : -.6, ty - .03, .16, .03, .008), '#e6e3da', GLASS); } }); both(box(s > 0 ? w - .3 : -w + .14, .4, .16, .035, .01), '#8f1216', SHINY); if (!t.ev) both(box(s * .55 - .07, .235, .14, .045, .02), '#a9aeb0', SHINY); }
      if (S === 1 || S === 3) stroke(path([[-.36, ty + .01], [.36, ty + .01]]), '#ff2a24', .014, LAMP);
      both(box(-.16, t.H - .078, .32, .018, .008), '#c2161a', LAMP); const py = tall || S === 4 ? (t.van ? .62 : .72) : S === 3 ? .7 : ty - .16; both(box(-.31, py - .085, .62, .18, .03), 'rgba(0,0,0,.28)', 'rgba(255,0,0,0)'); plate(py, 0); both(g => { g.beginPath(); g.arc(0, S === 3 ? t.deck - .06 : ty + .1, .036, 0, 7); }, '#d6dadc', SHINY);
    });
    top(() => {
      const bx = h - .22; gap([[t.ws[0] + .02, -w * .86], [t.ws[0] + .5, -w * .8], [bx, -w * .62]]); gap([[t.ws[0] + .02, w * .86], [t.ws[0] + .5, w * .8], [bx, w * .62]]); both(poly([[t.ws[0] - .3, -.75], [t.ws[0] + .02, -.7], [t.ws[0] + .07, 0], [t.ws[0] + .02, .7], [t.ws[0] - .3, .75]], .04), '#0e1011', TRIM);
      if (t.pol) both(poly([[.02, -.9], [-.16, -.9], [-.16, .9], [.02, .9]]), NAVY, SHINY); else if (S === 3 || S === 4) both(box(t.rw[1] + .12, -.48, t.ws[1] - t.rw[1] - .3, .96, .08), '#0a0d0f', GLASS); else if (!t.van) for (const z of [-.5, .5]) stroke(path([[t.rw[1] + .1, z], [t.ws[1] - .05, z]]), 'rgba(0,0,0,.5)', .014, 'rgba(120,0,0,.6)'); if (S === 3) gap([[t.rw[0] - .02, -w * .8], [t.rw[0] - .1, -w * .72], [t.rw[0] - .1, w * .72], [t.rw[0] - .02, w * .8]]); if (t.van) for (let i = 0; i < 6; i++) stroke(path([[-2.2 + i * .5, -.7], [-2.2 + i * .5, .7]]), 'rgba(0,0,0,.25)', .02, 'rgba(255,0,0,0)');
    });
  }
  // the town bus, after a photo from the user: a dark band of windows up to the roof, doors of glass from top to bottom, a windscreen that runs round the corners with the sign in the same black. No name of the company; the number is made up.
  // What lies behind the panes is not painted here: cabin.js. Where that is off they are simply dark
  function busArt() {
    const INK = '#0b0c0d', DARK = '#0c1114', y0 = 1.1, y1 = 2.56, pane = (x, w, b = y0 + .05) => both(box(x, b, w, y1 - b - .05, .045), DARK, GLASS);
    const door = x => { both(box(x, .33, 1.38, y1 - .33 + .02, .05), INK, SHINY); for (const o of [.05, .71]) both(box(x + o, .43, .62, 2.05, .05), DARK, GLASS); stroke(path([[x + .69, .36], [x + .69, y1]]), '#26292b', .012, TRIM); };
    const flank = doors => () => {
      both(box(-6.2, 0, 12.4, .36), '#1b1d1f', TRIM); both(box(-5.72, y0, 9.9, y1 - y0, .09), INK, SHINY); both(poly([[4.05, y0], [4.05, y1], [5.02, y1 + .02], [5.02, 3.3], [6.4, 3.3], [6.4, .98], [5.62, y0 - .06]]), INK, SHINY); // the black of the windows meets that of the front
      if (doors) { pane(-5.66, .74); for (const x of [-3.42, -2.22, -1.02]) pane(x, 1.14); for (const x of [1.6, 2.86]) pane(x, 1.2); for (const x of [-4.9, .14, 4.12]) door(x); }
      else { for (const x of [-4.36, -2.98, -1.6, -.22, 1.16, 2.54]) pane(x, 1.33); both(box(-5.66, y0 + .05, 1.24, y1 - y0 - .1, .045), '#14171a', SHINY); pane(4.0, 1.42, .98); }
      for (const x of doors ? [-3.42, -2.22, -1.02, 1.6, 2.86] : [-4.36, -2.98, -1.6, -.22, 1.16, 2.54]) stroke(path([[x + .03, y1 - .4], [x + (doors ? 1.1 : 1.3), y1 - .4]]), '#1a1e20', .018, SHINY);
      pane(5.6, .8, 1.14); for (const x of doors ? [-3.45, -1.05, 1.58, 4.06] : [-4.4, -1.62, 1.14, 3.96]) gap([[x, .38], [x, y0 - .02]]); for (const [a, b] of doors ? [[-6, -4.92], [-3.48, .12], [1.54, 4.1], [5.52, 6]] : [[-6, 6]]) gap([[a, .62], [b, .62]]);
      if (!doors) for (let i = 0; i < 6; i++) stroke(path([[-5.5, .7 + i * .055], [-4.5, .7 + i * .055]]), 'rgba(0,0,0,.6)', .02, TRIM); both(box(-5.9, .86, .13, .13, .02), 'rgba(0,0,0,.25)', 'rgba(255,0,0,0)');
      both(box(3.48, 2.62, 1.6, .28, .04), '#0a0a08', SHINY); text('512', 5.68, .87, .14, '#17191b', SHINY); for (let i = 0; i < 10; i++) both(box(-5.833 + i * 1.21, .358, .116, .054, .014), '#d98a2b', SHINY); /* ten side blinkers, 1.21 m apart, which just clears both wheel arches */ lamp(1); beam(); };
    // three round lamps under one glass, which run round the corner
    const lamp = s => both(poly([[s * 5.66, .6], [s * 5.72, .74], [s * 6.3, .76], [s * 6.3, .5], [s * 5.8, .52]], .04), '#20262a', SHINY), beam = () => both(g => { g.beginPath(); g.arc(5.79, .635, .05, 0, 7); }, '#d7dfe4', LAMP);
    right(flank(1)); left(flank(0));
    front(() => { both(box(-1.5, 0, 3, .36), '#1b1d1f', TRIM); const sill = [[-1.5, 1.02], [-1.0, 1.06], [-.5, 1.1], [0, 1.11], [.5, 1.1], [1.0, 1.06], [1.5, 1.02]]; both(poly([...sill, [1.5, 3.3], [-1.5, 3.3]]), INK, SHINY); // black from the sill to the edge of the roof
      both(poly([[-1.4, 1.17], [-.6, 1.2], [.6, 1.2], [1.4, 1.17], [1.4, 2.42], [-1.4, 2.42]], .06), DARK, GLASS); both(box(-1.02, 2.46, 2.04, .4, .05), '#060606', SHINY);
      stroke(path([[-.95, 1.13], [-.5, 1.2], [.52, 1.34]]), '#050606', .035, TRIM); stroke(path([[.62, 1.13], [.9, 1.24], [.98, 1.75]]), '#050606', .03, TRIM);
      gap([[-.66, .64], [-.7, .84], [-.62, 1.04]]); gap([[.66, .64], [.7, .84], [.62, 1.04]]); gap([[-1.3, .9], [-.7, .84]]); gap([[1.3, .9], [.7, .84]]);
      both(poly([[-.7, .53], [-.7, .62], [0, .6], [.7, .62], [.7, .53], [0, .51]], .02), '#c4c8ca', SHINY);
      for (const s of [-1, 1]) { const l = poly([[s * .7, .5], [s * .72, .66], [s * .95, .74], [s * 1.5, .76], [s * 1.5, .5]], .04); both(l, '#20262a', SHINY); for (const [x, r] of [[.82, .052], [.96, .066], [1.11, .066]]) { both(g => { g.beginPath(); g.arc(s * x, .605, r + .012, 0, 7); }, '#8d9498', SHINY); both(g => { g.beginPath(); g.arc(s * x, .605, r, 0, 7); }, '#d7dfe4', LAMP); } both(box(s > 0 ? .98 : -1.24, .385, .26, .055, .02), '#17191b', TRIM); }
      plate(.43); });
    rear(() => { both(box(-1.5, 0, 3, .42), '#1b1d1f', TRIM); both(box(-1.04, 1.62, 2.08, .92, .1), INK, SHINY); both(box(-.99, 1.67, 1.98, .82, .08), DARK, GLASS); both(box(-.9, .74, 1.8, .74, .05), 'rgba(0,0,0,.18)', 'rgba(255,0,0,0)'); gap([[-.92, .72], [-.92, 1.5], [.92, 1.5], [.92, .72], [-.92, .72]]); for (let i = 0; i < 8; i++) stroke(path([[-.8, 1.02 + i * .055], [.8, 1.02 + i * .055]]), 'rgba(0,0,0,.65)', .022, TRIM);
      both(box(-.4, 2.6, .8, .26, .04), '#0a0a08', SHINY); for (const s of [-1, 1]) for (const [y, c, m] of [[1.38, '#d3161c', LAMP], [1.2, '#d97a1e', SHINY], [1.02, '#d3161c', LAMP], [.84, '#e6e3da', SHINY]]) { both(g => { g.beginPath(); g.arc(s * 1.09, y, .078, 0, 7); }, '#17191b', SHINY); both(g => { g.beginPath(); g.arc(s * 1.09, y, .064, 0, 7); }, c, m); } plate(.56); });
    top(() => { for (const [x, l] of [[-4.45, 3.1], [.85, 1.7]]) { gap([[x, -.62], [x + l, -.62]]); gap([[x, .62], [x + l, .62]]); for (let i = 0; i < 7; i++) stroke(path([[x + .3 + i * .16, -.42], [x + .3 + i * .16, .42]]), 'rgba(0,0,0,.55)', .04, TRIM); } for (const x of [-.5, 3.6]) stroke(g => { g.beginPath(); g.roundRect(x, -.4, .7, .8, .08); }, 'rgba(0,0,0,.4)', .02, 'rgba(120,0,0,.6)'); });
  }
  if (t.truck) truckArt(t, { right, left, top, front, rear, both, box, poly, path, stroke, gap, text, clip, plate, blue, GLASS, TRIM, SHINY, LAMP }); else if (t.bus) busArt(); else carArt();
  const tex = (g, srgb) => dressSheet(new THREE.CanvasTexture(g.canvas), srgb);
  return { color: tex(C, 1), mask: tex(M), size: new THREE.Vector4(SX, SY, SZ, 0) };
}

// ---------- paint shader ----------

const made = [];
export const reflect = (m, k = 1) => { m.userData.k = k; made.push(m); return m; }; // other shiny things in the street
export function setCarEnv(tex, intensity, fill = intensity) { for (const m of made) { soften(m); m.userData.fill.value = fill * (m.userData.k ?? 1); m.envMap = tex; m.envMapIntensity = intensity * (m.userData.k ?? 1); m.needsUpdate ||= !m.userData.had; m.userData.had = 1; } }
// what the buses say: one row of lamps for each line and destination, and the number alone at the right for the back
const SIGNS = { value: null }, ROWS = { value: 1 };
export function busSigns(lines) {
  const n = Math.max(1, lines.length), H = 40, make = () => painted(640, n * H, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 640, n * H); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = '600 32px "Avenir Next",Arial,sans-serif';
  lines.forEach((l, i) => { const y = (i + .54) * H; g.textAlign = 'left'; g.fillText(l.l, 12, y); const w = g.measureText(l.l).width; g.textAlign = 'center'; g.fillText(l.to, (w + 24 + 440) / 2, y, 416 - w); g.fillText(l.l, 544, y); }); });
  const t = kept(new THREE.CanvasTexture(make()), make); t.format = THREE.RedFormat; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; SIGNS.value = t; ROWS.value = n;
}
export function bodyMaterial(t, art, night, { lit = 1 } = {}) {
  const u = { ...cabinUniforms(t), isBus: { value: !!t.bus }, emergency: { value: !!(t.amb || t.pol || t.blue) }, sheetC: { value: art.color }, sheetM: { value: art.mask }, span: { value: art.size }, night, signs: SIGNS, rows: ROWS, lit: { value: lit }, brake: { value: 0 }, axles: { value: new THREE.Vector4(t.f, t.b, t.r, t.r + .062) }, inner: { value: t.W / 2 - (t.big ? .6 : .42) }, wink: { value: t.wink || t.W / 2 - (t.big ? .44 : .26) } /* from how far out a lamp blinks */, dents: table, mine: { value: 0 } /* its row of dents (dents.js), where the car is not one of a fleet */, says: { value: 0 } /* and its sign or blue lamps */, belt: { value: t.belt } };
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .5, metalness: 0, specularIntensity: .35, clearcoat: 1, clearcoatRoughness: .03, side: THREE.DoubleSide }); made.push(m); m.userData.u = u; if (lean.on) m.defines.NO_CABIN = 1; // for all types alike, so that they still share one shader
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float kind; attribute vec3 extra; varying vec2 vExtra; varying vec2 vScar; flat varying float vRow; uniform float mine, says; uniform bool isBus; flat varying vec3 vEye; flat varying float vSeed;\n${BATTER}\nvec3 beaten; varying vec3 vP, vO; varying float vK, vStop, vTurn;`).replace('#include <color_vertex>', '#include <color_vertex>\nvStop = 0.; vTurn = 0.;\n#ifdef USE_INSTANCING_COLOR\nvec3 kTold = step(4., instanceColor.rgb); vStop = kTold.r; vTurn = kTold.b * kTold.g > .5 ? 2. : kTold.b - kTold.g; vColor.rgb -= 8. * kTold;\n#endif').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvRow = extra.z + mine; vScar = vec2(0.); beaten = position; if (vRow > .5) vScar = batter(int(vRow + .5), position, beaten, objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = beaten; vP = position; vO = normal; vK = kind; vExtra = extra.xy + vec2(0., says);\n' + EYE);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vExtra; varying vec2 vScar; flat varying float vRow; varying vec3 vP, vO; varying float vK, vStop, vTurn; uniform sampler2D sheetC, sheetM, signs; uniform float belt; uniform bool isBus, emergency;
${TABLE}
${CREASE}
${CRACKS}
float dead = 0., bare = 0., shards = 0.; uniform float rows; uniform vec4 span, axles; uniform float night, lit, brake, inner, wink;
vec3 kMask; vec3 kCol; vec3 kIn = vec3(0.); float kTint = 0.; uniform float cabinOn; uniform float crew; uniform vec3 skyTop, skyLow; uniform vec4 seats, cabinBox; flat varying vec3 vEye; flat varying float vSeed;
#ifndef NO_CABIN
${INTERIOR}
#endif`).replace('#include <color_fragment>', `#include <color_fragment>
${FADE('vExtra.x')}
{ vec3 n = normalize(vO); vec2 q; vec2 tot = vec2(span.x + span.z, 3. * span.y);
  if (vK < .5 && abs(vP.z) > inner) for (int i = 0; i < 2; i++) { vec2 d = vP.xy - vec2(i == 0 ? axles.x : axles.y, axles.z); if (length(d) < axles.w || (abs(d.x) < axles.w && d.y < 0.)) discard; }
  if (isBus && vP.y > 2.92 && vP.x < 5.) n = vec3(0., 1., 0.); // the ends of the housings on the roof
  if (abs(n.z) > .62) q = n.z > 0. ? vec2(vP.x + span.x * .5, span.y - vP.y) : vec2(span.x * .5 - vP.x, 2. * span.y - vP.y);
  else if (abs(n.x) > .3) q = n.x > 0. ? vec2(span.x + span.z * .5 - vP.z, span.y - vP.y) : vec2(span.x + span.z * .5 + vP.z, 2. * span.y - vP.y);
  else q = vec2(vP.x + span.x * .5, 2. * span.y + span.y - vP.z - span.y * .0);
  vec2 uv = vec2(q.x / tot.x, 1. - q.y / tot.y); vec2 gx = dFdx(vP.xy + vP.zz) / tot, gy = dFdy(vP.xy + vP.zz) / tot;
  if (abs(n.z) <= .62 && abs(n.x) <= .3) uv.y = 1. - (3. * span.y - abs(vP.z)) / tot.y; // the sheet holds one half of the roof, the other is its mirror image
  kCol = textureGrad(sheetC, uv, gx, gy).rgb; kMask = textureGrad(sheetM, uv, gx, gy).rgb;
  if (vK > 4.5) { kCol = vK > 5.5 ? vec3(.62, .68, .03) : vec3(.36, .37, .38); kMask = vec3(0., .4, 0.); }
  else if (vK > .5) { kCol = vK > 2.5 ? vec3(.5) : vec3(.012); kMask = vK < 1.5 ? vec3(1., 0., 0.) : vK > 2.5 ? vec3(0., 1., 0.) : vec3(0.); }
  if (isBus && vK < .5 && vP.y > 2.48) { // the lit signs: line and destination in front and on the sides, the line alone behind. x runs from 0 to 1 as one reads
    vec3 r = n.x > .3 && vP.x > 5. && vP.y < 2.86 ? vec3((1. - vP.z) / 2., (vP.y - 2.5) / .32, 0.) : n.x < -.3 && vP.x < -5. ? vec3((vP.z + .35) / .7, (vP.y - 2.62) / .22, 1.) : abs(n.z) > .62 && abs(vP.x - 4.28) < .75 ? vec3(n.z > 0. ? (vP.x - 3.53) / 1.5 : (5.03 - vP.x) / 1.5, (vP.y - 2.65) / .22, 0.) : vec3(-1.);
    vec2 w = r.z > .5 ? vec2(448. + 192. * r.x, 1.) : vec2(448. * r.x, 1.); float on = textureGrad(signs, vec2(w.x / 640., 1. - (vExtra.y - clamp(r.y, .03, .97)) / rows), dFdx(vec2(vP.x + vP.z, 0.)) * .5, dFdy(vec2(0., vP.y)) * 4. / rows).r; vec2 bulb = vec2(abs(n.z) > .62 ? vP.x : vP.z, vP.y) / .0155; float dots = mix(1.35 - 1.5 * smoothstep(.25, .5, length(fract(bulb) - .5)), 1., smoothstep(.25, .6, max(fwidth(bulb.x), fwidth(bulb.y)))); // made of small lamps
    if (r.x > 0. && r.x < 1. && r.y > 0. && r.y < 1.) { kCol = mix(vec3(.004), vec3(1., .36, .04), vExtra.y > .5 ? on * dots : 0.); kMask = vec3(0., .5, mix(1., .4, night)); } }
  if (emergency && vK > 3.5 && vK < 4.5) { kCol = vec3(.05, .20, .62); kMask = vec3(0., 1., 1.); }
  float pane0 = vK < .5 && (isBus || vP.y > belt + .01 && vP.y < cabinBox.z && !(vP.x < 0. && vP.y < belt + .12 && abs(vP.z) > inner + .18)) ? smoothstep(.85, .97, kMask.g) * step(kMask.r + kMask.b, .3) : 0.; // panes, not lamps
  if (vRow > .5) { int row = int(vRow + .5); // damage: dents.js
    if (vK < .5) { vec4 g0 = dentAt(row, 18), g1 = dentAt(row, 19), g2 = dentAt(row, 20); int bit = vP.x > 0. ? (vP.z > 0. ? 1 : 2) : (vP.z > 0. ? 4 : 8); bool pane = kMask.g > .7 && kMask.r < .3 && kMask.b < .3 && vP.y > belt - .04;
      if (vP.y < belt + (vP.x < 0. ? .3 : .02) && abs(vP.z) > .25 && (int(g0.x + .5) & bit) != 0 && !pane) { bool lens = kMask.r < .3 && kMask.g > .7; dead = 1.; if (lens) { float c = dice(vP.zy * .45 + vP.x * .3); kCol = mix(kCol * .3, vec3(.16, .17, .18), c * .5); kMask = vec3(0., .35, 0.); } }
      if (pane) { bool flank = abs(n.z) > .62; float hard = flank ? (vP.z > 0. ? g1.x : g0.w) : vP.x > 0. ? g0.y : g0.z; if (hard > 0.) { vec2 at = flank ? vP.xy - vec2(vP.z > 0. ? g2.x : g1.w, belt + .2) : vP.zy - vec2(vP.x > 0. ? g1.y : g1.z, belt + .2); shards = flank || vP.x < 0. ? max(cracks(at, hard), dice(at) * smoothstep(.45, .7, hard) * .75) : cracks(at, hard); kCol = mix(kCol, vec3(.42, .45, .46), shards * .8); kMask.g *= 1. - .6 * shards; } } }
    if (vScar.x > .02 && kMask.b < .3 && !(kMask.g > .7 && kMask.r < .3)) { vec2 s = abs(n.z) > .5 ? vP.xy : abs(n.x) > .5 ? vP.zy : vP.xz; float edge = 1. - smoothstep(.0, .22, crease(vP)), rub = lump(vP * 9.) * .6 + lump(vP * 31.) * .4; // the paint goes from the ridges first
      float line = scratch(s, vScar.x * .2), worn = smoothstep(1.02, 1.12, rub + vScar.x * .42 + edge * .35 * vScar.x); bare = max(line, worn); vec3 under = mix(vec3(.34, .345, .35), vec3(.12, .122, .125), max(line * .4, smoothstep(1.16, 1.24, rub + vScar.x * .42 + edge * .35 * vScar.x)));
      kCol = mix(mix(kCol, diffuseColor.rgb, kMask.r), under, bare * .9); if (bare > .02) kMask = mix(vec3(0., kMask.g, kMask.b), vec3(0., .25, 0.), bare); } }
  if (pane0 > .01 && gl_FrontFacing) { float away = isBus ? smoothstep(60., 90., length(vP - vEye)) : smoothstep(26., 38., length(vP - vEye)), full = step(.8, lit); if (isBus) kIn = mix((skyLow + skyTop) * .03, vec3(1., .82, .56) * (.05 + .1 * smoothstep(.6, 2.6, vP.y)) * (n.x > .5 ? .4 : 1.) * full, night * .9);
#ifndef NO_CABIN
    if (cabinOn > .5 && away < 1.) kIn = mix(inside(vP, vSeed, full * crew, full, night), kIn, away);
#endif
    if (isBus) { kTint = pane0 * (1. - shards) * (n.x > .5 ? .3 : 1.); // a bus has tinted panes that mirror the street; the windscreen is clearer
      float slant = 1. - abs(dot(normalize(vP - vEye), n)); kIn = mix(kIn, vec3(dot(kIn, vec3(.3, .6, .1))) * vec3(.93, 1., .97), .4 * kTint) * mix(1., mix(.34, .25, night) * (1. - .75 * slant * slant * slant), kTint); }
    kIn *= pane0 * (1. - shards * .8); }
  if (!gl_FrontFacing) { kCol = vec3(.006); kMask = vec3(0.); }
  float shade = vK > 1.5 ? 1. : mix(.5, 1., smoothstep(.16, .62, vP.y));
  diffuseColor.rgb = mix(kCol, diffuseColor.rgb, kMask.r) * shade; if (vK < .5) { float g = fract(sin(dot(floor(vP.xy * 38.), vec2(12.9, 78.2))) * 43758.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .08, .065), smoothstep(.8, .22, vP.y + .16 * sin(vP.x * 5.) * sin(vP.x * 2.3 + 1.)) * (.42 + .22 * g)); } } // road dirt`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float h = 0.; if (vScar.y > .002) h = crease(vP) * min(.03, vScar.y * .24) * faceDirection; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float hx = dFdx(h), hy = dFdy(h), det = dot(sx, r1); // creases in the metal
  if (vScar.y > .002) nonPerturbedNormal = normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2)); }`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (kIn.r + kIn.b > 0.) gl_FragColor.a = 2.; // what is seen lies behind the pane: taa.js')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.75, .05, kMask.g), roughness, kMask.r);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(vK > 2.5 && vK < 3.5 ? 1. : 0., .0, kMask.r);')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += kIn; float front = step(0., vP.x); totalEmissiveRadiance += kCol * kMask.b * (1. - kMask.r) * lit * (front > .5 ? mix(1.1, 5., night) : mix(.12, 1.6, night) + max(brake, vStop) * 5.);
if (emergency && kMask.b > .5 && kMask.r < .5 && kCol.b > 2.2 * kCol.r) { float beat = vK > 3.5 ? step(.12, abs(vP.z)) * step(fract(abs(vP.z) * 5.), .7) : 1.; totalEmissiveRadiance = kCol * (vK > 3.5 ? .10 : .3) + vec3(.02, .14, 1.) * mix(13., 10., night) * beat * step(.5, vExtra.y) * step(0., (vExtra.y - 1.5) * vP.z); } // blue lamps: left and right in turn while on call
{ float side = vTurn > 1.5 ? abs(vP.z) : vP.z * vTurn, there = step(.5, abs(vTurn)) * step(wink, side) * (emergency && kCol.b > 2.2 * kCol.r ? 0. : 1.) /* blue lamps stay blue */, rep = step(.62, abs(normalize(vO).z)) * (isBus ? step(abs(vP.x + 5.775 - 1.21 * clamp(floor((vP.x + 5.775) / 1.21 + .5), 0., 9.)), .058) * step(abs(vP.y - .385), .027) : step(abs(vP.x - axles.x + .6), .08) * step(abs(vP.y - .74), .028)) * step(vK, .5); float on = there * max(step(.3, kMask.b) * (1. - kMask.r) * (isBus ? step(vP.y, 2.4) : 1.) /* not its sign */, rep) * (1. - dead); totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(1., .22, .0) * mix(2.4, 3.2, night), on); diffuseColor.rgb *= 1. - on; } // blinkers (2: both sides): the outer end of the lamps, and a small one behind the front wheel; on a bus ten along the side`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= max(kMask.r, kMask.g); material.clearcoatF0 = mix(material.clearcoatF0, vec3(.17), kTint); material.clearcoatRoughness = mix(.02, .03, kMask.r);');
  };
  m.customProgramCacheKey = () => 'car20';
  // its shadow has the same dents, or they would lie in the dark of the whole car
  const k = m.userData.shadow = new THREE.MeshDepthMaterial(); k.onBeforeCompile = s => { Object.assign(s.uniforms, { dents: table, axles: u.axles, mine: u.mine }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 extra; uniform float mine;\n${BATTER}`).replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float row = extra.z + mine; if (row > .5) { vec3 n = vec3(0., 1., 0.); batter(int(row + .5), position, transformed, n); } }'); }; k.customProgramCacheKey = () => 'carshadow'; return m;
}

// ---------- wheels ----------
const tint = (g, c) => { g = g.index ? g.toNonIndexed() : g; const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
function wheelModel(r, style, fine) { // outer face towards +z
  const R = r * .7, W = .105, seg = fine ? 40 : 14, l = [], lathe = (p, c) => l.push(tint(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), seg).rotateX(Math.PI / 2), c));
  lathe([[R, -W], [r - .025, -W], [r - .004, -W + .025], [r, -.05], [r, .05], [r - .004, W - .025], [r - .025, W], [R + .02, W + .004], [R, W - .006]], '#121314'); lathe([[R, W - .004], [R - .012, W - .004], [R - .025, W - .03], [R - .03, -W]].map(([a, b]) => [a, b]), '#9da2a5');
  l.push(tint(new THREE.CircleGeometry(R - .02, seg).translate(0, 0, -.02), '#0b0c0d'), tint(new THREE.CylinderGeometry(R * .72, R * .72, .02, seg).rotateX(Math.PI / 2).translate(0, 0, .005), '#5c5f61'));
  const col = ['#a9aeb1', '#b9bec1', '#c3c7c9', '#4b5053', '#8c9194', '#9b9fa2', '#8f9497'][style] || '#b0b5b8', n = [7, 5, 10, 5, 5, 6, 8][style] || 5, dbl = style === 1 || style === 3;
  const spoke = (a, w0, w1) => { const s = new THREE.Shape([[-w0, .03], [w0, .03], [w1, R - .012], [-w1, R - .012]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: .022, bevelEnabled: fine, bevelSize: .004, bevelThickness: .006, bevelSegments: 1 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + .055 + .02 * (p.getY(i) / R) ** 2); g.computeVertexNormals(); l.push(tint(g.rotateZ(a), col)); };
  if (style === 6) { // a bus: a steel disc bent inwards, with holes round it, ten nuts and a hub that sticks out
    lathe([[.001, .045], [R * .3, .045], [R * .36, .0], [R * .55, -.01], [R * .84, .05], [R - .012, .06], [R, W - .02]].reverse(), '#9aa0a3'); const spot = (r1, a, s, z, c) => l.push(tint(new THREE.CylinderGeometry(s, s, .012, fine ? 10 : 5).rotateX(Math.PI / 2).translate(Math.cos(a) * r1, Math.sin(a) * r1, z), c));
    for (let i = 0; i < 10; i++) { spot(R * .72, i * .6283, R * .085, .03, '#121415'); if (fine) spot(R * .46, i * .6283 + .3, R * .04, .008, '#a9aeb0'); } l.push(tint(new THREE.CylinderGeometry(R * .2, R * .26, .09, fine ? 20 : 8).rotateX(Math.PI / 2).translate(0, 0, .07), '#54595c')); return mergeGeometries(l); }
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832; if (dbl) { spoke(a - .15, .014, .017); spoke(a + .15, .014, .017); } else spoke(a, .028, n > 6 ? .016 : .036); }
  l.push(tint(new THREE.CylinderGeometry(.046, .056, .035, fine ? 20 : 8).rotateX(Math.PI / 2).translate(0, 0, .07), col), tint(new THREE.CylinderGeometry(.026, .026, .01, fine ? 16 : 6).rotateX(Math.PI / 2).translate(0, 0, .09), '#24282a'));
  return mergeGeometries(l);
}
export function carModel(name, cells, px) {
  const t = T[name], f = solid(t), art = sheet(t, px), body = (c, fine) => mergeGeometries([mesh(t, f, c), ...extras(t, fine)]), z = t.W / 2 - (t.big ? .2 : .125);
  const light = () => { const l = []; for (const x of [t.f, t.b]) for (const s of [-1, 1]) l.push(tint(new THREE.CylinderGeometry(t.r, t.r, .2, 9).rotateX(Math.PI / 2).translate(x, t.r, s * z), '#1a1b1c'), tint(new THREE.CircleGeometry(t.r * .66, 8).rotateY(s < 0 ? Math.PI : 0).translate(x, t.r, s * (z + .104)), '#8d9295')); return mergeGeometries(l); }, four = fine => { const w = wheelModel(t.r, t.big ? 6 : t.style, fine), l = []; for (const x of [t.f, t.b]) for (const s of [-1, 1]) l.push(w.clone().rotateZ(x + s).rotateY(s < 0 ? Math.PI : 0).translate(x, t.r, s * z)); return mergeGeometries(l); };
  return { t, art, near: body(cells[0], true), far: body(cells[1], false), dot: body(cells[2], false), wheels: [four(true), four(false), light()], wheel: wheelModel(t.r, t.big ? 6 : t.style, true), r: t.r, z };
}
// The models take most of a second, so a worker makes them (build.js): shapes as plain arrays and the paint sheets as pictures. carsFrom() puts them together again
export async function makeCars() {
  const plain = g => ({ a: Object.fromEntries(Object.entries(g.attributes).map(([k, v]) => [k, [v.array, v.itemSize, v.normalized]])), i: g.index?.array }), pic = t => createImageBitmap(t.image, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...smaller(t.image.width, t.image.height) }), out = {};
  for (const n of ['small', 'hatch', 'estate', 'saloon', 'suv', 'van', 'ambu', 'poli', 'bus', 'fire', 'ladder']) { const { art, near, far, dot, wheels, wheel, ...rest } = carModel(n, T[n].truck ? [.085, .2, .4] : n === 'bus' ? [.09, .2, .42] : n === 'ambu' ? [.055, .13, .26] : [n === 'hatch' ? .034 : .042, .1, .21], n === 'hatch' ? 280 : T[n].truck ? 125 : n === 'bus' ? 133 : n === 'ambu' ? 170 : 200); out[n] = { ...rest, size: art.size.toArray(), color: await pic(art.color), mask: await pic(art.mask), geo: [near, far, dot, ...wheels, wheel].map(plain) }; }
  return out;
}
// new paint sheets for cars that are there already, after a lost graphics card
export function repaint(cars, all) { for (const n in all) { cars[n].art.color.back(all[n].color); cars[n].art.mask.back(all[n].mask); } }
export function carsFrom(all) {
  const shape = ({ a, i }) => { const g = new THREE.BufferGeometry(); for (const k in a) g.setAttribute(k, new THREE.BufferAttribute(...a[k])); if (i) g.setIndex(new THREE.BufferAttribute(i, 1)); return g; }, out = {};
  for (const n in all) { const { size, color, mask, geo, ...rest } = all[n], [near, far, dot, w0, w1, w2, wheel] = geo.map(shape), sheet = (p, srgb) => { const t = once(dressSheet(new THREE.Texture(p), srgb)); t.flipY = false; t.needsUpdate = true; return t; }; out[n] = { ...rest, near, far, dot, wheels: [w0, w1, w2], wheel, art: { color: sheet(color, 1), mask: sheet(mask), size: new THREE.Vector4(...size) } }; }
  return out;
}
export const wheelMaterial = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .3, color: 0xb0b0b0 }); m.userData.k = .8; made.push(m);
  // a fleet's wheels are one mesh: each turns about its own hub, the front ones steer as well. drive = angle of the front wheels, how far they have rolled
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
#ifdef USE_INSTANCING
attribute vec3 hub, drive; varying float vGone;
vec3 onHub(vec3 p) { float c = cos(drive.y), s = sin(drive.y); p.xy = vec2(c * p.x + s * p.y, c * p.y - s * p.x); if (hub.x > 0.) { c = cos(drive.x); s = sin(drive.x); p.xz = vec2(c * p.x + s * p.z, c * p.z - s * p.x); } return p; }
#endif`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n#ifdef USE_INSTANCING\nobjectNormal = onHub(objectNormal);\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed = hub + onHub(transformed - hub); vGone = drive.z;\n#endif');
    s.fragmentShader = '#ifdef USE_INSTANCING\nvarying float vGone;\n#endif\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n#ifdef USE_INSTANCING\n${FADE('vGone')}\n#endif`); };
  m.customProgramCacheKey = () => 'wheel3'; return m; };
export const COLOURS = ['#dfe0dd', '#e9e9e6', '#14171a', '#1a1d20', '#8b9093', '#a9adaf', '#4a5054', '#5b6266', '#7d1517', '#1c3557', '#23435c', '#2f3d34', '#8e8471', '#a33a1e'];

// what the paint mirrors: a ring of house fronts and paving under the real sky
export function streetReflection() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const e = document.createElement('canvas'); e.width = 1024; e.height = 128;
  const paint = night => { const g = c.getContext('2d'); g.clearRect(0, 0, 1024, 128); let x = 0, i = 0; const col = ['#8d5a48', '#c9b28a', '#d8d2c4', '#7a4a3b', '#b8a68c', '#a9aeb0', '#caa262', '#925544'], r = k => { const s = Math.sin(k * 91.7) * 4375.5; return s - Math.floor(s); }; while (x < 1024) { const w = 40 + 50 * r(i), h = 62 + 60 * r(i + 40); if (r(i + 9) > .12) { g.fillStyle = night ? '#0b0f16' : col[i % 8]; g.fillRect(x, 128 - h, w, h); for (let a = x + 5; a < x + w - 5; a += 10) for (let b = 128 - h + 8; b < 120; b += 15) { if (!night && r(a * 7 + b * 3) < .25) continue; g.fillStyle = night ? (r(a * 3 + b) > .72 ? '#ffc777' : '#111823') : 'rgba(42,50,56,.3)'; g.fillRect(a, b, 5, 9); } if (night) { g.fillStyle = '#ffd9a0'; g.fillRect(x + 4, 114, w - 8, 9); } } x += w; i++; } };
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const wall = new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, transparent: true, alphaTest: .5, fog: false, toneMapped: false }), floor = new THREE.MeshBasicMaterial({ color: 0x55534f, fog: false, toneMapped: false }), group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 17, 48, 1, true), wall), ground = new THREE.Mesh(new THREE.CircleGeometry(400, 32).rotateX(-Math.PI / 2), floor); ring.position.y = 7; ground.position.y = -1.4; group.add(ring, ground);
  return { group, show(i, sunny) { paint(i === 2); map.needsUpdate = true; wall.color.setScalar([1.5, 1.3, 1.6][i]); floor.color.set([sunny ? 0x8a857c : 0x5c5a56, 0x5a5047, 0x0c0e12][i]); } };
}
