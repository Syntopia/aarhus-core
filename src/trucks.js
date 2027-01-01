// The fire brigade's two vehicles, for cars.js: the engine and the turntable ladder. Their shape, what is put on it, and what is painted on the sheet.
// After five pictures from the user (30 December 2026 and 1 January 2027, reference only). Judged from them: all measures, colours, checks, shutters, lamps. By rule: the backs, the roof of the engine, the numbers on the plates. No maker's name and no badge.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0); return Math.max(a, b) + h * h / (4 * k); }, smin = (a, b, k) => -smax(-a, -b, k);
export const RED = '#c0141a';
// cab: where it begins and ends, and its roof. boxes: [from, to, from height, to height, half width, how round]. doors: each from, to. shutters: [from, to, from height, to height]. blues: lamps on the roof [forward, half way out, height, size of the glow]
// wink: from how far out a lamp in front is a blinker. tall: how high the paint sheet reaches
export const TRUCKS = {
  fire:   { L: 8.2, W: 2.5, H: 3.14, belt: 1.72, cowl: 1.7, deck: 1.7, nose: 1.46, f: 2.62, b: -2.05, r: .5, ws: [3.97, 3.69], rw: [1.45, 1.45], style: 6, no: 0, big: 1, truck: 1, blue: 1, wink: 1.0, tall: 3.4, cab: [1.42, 4.0, 2.96], doors: [[2.66, 3.72], [1.54, 2.56]],
    boxes: [[-4.1, 1.3, .5, 3.14, 1.24, .045], [1.1, 1.6, .55, 2.7, 1.02, .04]], shutters: [[.06, 1.18, .66, 2.56], [-1.28, -.08, .66, 2.56], [-2.72, -1.42, 1.22, 2.56], [-3.92, -2.86, .66, 2.56]], blues: [[3.42, .82, 3.06, 1.5], [-3.95, 1.05, 3.24, .9]] },
  ladder: { L: 9.2, W: 2.5, H: 2.95, belt: 1.62, cowl: 1.6, deck: 1.5, nose: 1.36, f: 3.1, b: -2.3, r: .5, ws: [4.47, 4.2], rw: [2.55, 2.5], style: 6, no: 1, big: 1, truck: 2, blue: 1, wink: 1.0, tall: 3.72, cab: [2.5, 4.5, 2.78], doors: [[2.94, 4.22]],
    boxes: [[1.42, 2.38, .5, 2.72, 1.24, .045], [-4.6, 1.34, .5, 1.5, 1.24, .045], [1.2, 2.7, .55, 1.4, 1.02, .04]], shutters: [[1.54, 2.26, 1.56, 2.6], [-1.38, -.1, .64, 1.36], [.04, 1.22, .64, 1.36], [-4.44, -3.0, .9, 1.36]], blues: [[3.6, .86, 2.9, 1.5]] },
};
// A cab over the engine: an upright front that bows a little, a windscreen that leans back, and a bumper that follows the front
export function truckSolid(t) {
  const w = t.W / 2, h = t.L / 2, [c0, c1, top] = t.cab, box = (x, y, a, [x0, x1, y0, y1, z, r]) => { const u = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r, v = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r, s = a - z + r; return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(s, 0)) + Math.min(Math.max(u, v, s), 0) - r; };
  return (x, y, z) => { const a = Math.abs(z), q = a / w, up = clamp((y - t.cowl) / (top - t.cowl)), bow = .09 * q * q;
    const side = a - (w - .035 - .055 * up * up), front = x - (c1 - bow - .29 * up ** 1.15), roof = y - (top - .035 * q * q - .05 * clamp((x - c1 + .95) / .9) ** 2);
    let d = smax(smax(smax(side, front, .3), c0 - x, .05), roof, .2); d = smax(d, .5 - y, .05);
    d = smin(d, smax(smax(smax(x - (h - bow), a - w + .015, .3), Math.abs(y - .66) - .27, .1), c1 - .42 - x, .05), .018);
    for (const b of t.boxes) d = Math.min(d, box(x, y, a, b)); return d; };
}
// kinds as in cars.js, and two more: 5 dull aluminium, 6 yellow that glows in daylight
export function truckExtras(t, fine, tag, bar) {
  const out = [], [c0, c1, top] = t.cab, w = t.W / 2, R = t.r + .075, one = t.truck === 1, solid = truckSolid(t), put = (g, k) => { out.push(tag(g, k)); return g; };
  const soft = (l, h, d, x, y, z, k, r = .03, a = 0) => put((fine ? new RoundedBoxGeometry(l, h, d, 2, Math.min(r, l / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(l, h, d)).rotateZ(a).translate(x, y, z), k);
  const rod = (a, b, r, k, n = 8) => { const A = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(A), l = v.length(); put(new THREE.CylinderGeometry(r, r, l, fine ? n : 4, 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate(...A.addScaledVector(v, l / 2).toArray()), k); };
  // where the front lies at this height, this far out
  const face = (y, z) => { let a = c1 - 1, b = t.L / 2 + .2; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; solid(m, y, z) < 0 ? a = m : b = m; } return a; };
  // blue lamps in the roof's front corners, and small ones at the back
  const [lx, lz] = t.blues[0]; for (const s of [-1, 1]) { soft(.3, .05, .58, lx, top + .005, s * lz, 2, .02); soft(.25, .13, .54, lx, top + .085, s * lz, 4, .06); if (one) { soft(.16, .04, .16, -3.95, t.H + .02, s * 1.05, 2, .015); put(new THREE.CylinderGeometry(.06, .07, .13, fine ? 16 : 7).translate(-3.95, t.H + .1, s * 1.05), 4); } }
  // mirrors: a large and a small one above each other on two arms from the corner of the cab, well clear of the door
  for (const s of [-1, 1]) { const x = c1 - .2, z = s * 1.46, y = one ? 2.2 : 2.06; rod([x - .16, y + .42, s * 1.08], [x, y + .42, z], .022, 2); rod([x - .16, y - .34, s * 1.14], [x, y - .34, z], .022, 2); rod([x, y - .36, z], [x, y + .44, z], .018, 2);
    soft(.13, .46, .25, x, y - .09, z, 1, .05); soft(.12, .24, .24, x, y + .29, z, 1, .05); bar2(.006, .38, .19, x - .067, y - .09, z); bar2(.006, .17, .18, x - .062, y + .29, z); }
  function bar2(l, h, d, x, y, z) { out.push(bar(l, h, d, x, y, z, 3)); }
  // the grille stands in front of its dark field
  const slat = (y, half, k, hh, r) => { const n = fine ? 4 : 1; for (let i = 0; i < n; i++) { const z0 = -half + 2 * half * i / n, z1 = -half + 2 * half * (i + 1) / n, x0 = face(y, z0) + .012, x1 = face(y, z1) + .012, l = Math.hypot(z1 - z0, x1 - x0); put(new THREE.BoxGeometry(r, hh, l + .004).rotateY(Math.atan2(x1 - x0, z1 - z0)).translate((x0 + x1) / 2, y, (z0 + z1) / 2), k); } };
  const g0 = t.nose - .36; for (let i = 0; i < 3; i++) slat(g0 + i * .075, .68, 2, .034, .05); slat(g0 + .15, .5, 5, .03, .075);
  if (fine) for (const s of [-1, 1]) for (const z of [.8, .93]) put(new THREE.TorusGeometry(.058, .008, 6, 18).rotateY(Math.PI / 2).translate(face(.68, s * z) + .004, .68, s * z), 3);
  // wipers, the edge above the windscreen, handles, steps, and the rim of each wheel arch
  for (const [z0, z1] of [[-.95, -.16], [-.02, .8]]) rod([face(t.cowl + .07, z0) + .03, t.cowl + .07, z0], [face(t.cowl + .13, z1) + .03, t.cowl + .13, z1], .012, 2, 5);
  if (one) { const y = top - .2, x = face(y, 0); for (const s of [-1, 1]) put(new THREE.BoxGeometry(.2, .035, 1.06).rotateZ(-.35).rotateY(s * .09).translate(x + .05, y, s * .52), 2); }
  for (const s of [-1, 1]) { for (const ax of [t.f, t.b]) put(new THREE.TorusGeometry(R + .005, .03, fine ? 6 : 3, fine ? 28 : 10, Math.PI + .36).rotateZ(-.18).translate(ax, t.r, s * (w - .025)), 2);
    for (const [a, b] of t.doors) if (fine) rod([a + .05, 1.5, s * (w + .03)], [a + .05, 2.05, s * (w - .0)], .014, 2, 6), soft(.2, .07, .035, a + .2, 1.56, s * (w - .02), 2, .015);
    soft(.5, .05, .2, c1 - .36, .62, s * (w - .1), 5, .012); soft(.3, .28, .1, t.f - R - .2, .62, s * (w - .06), 2, .03);
    soft(t.f - t.b - 2 * R - .7, .07, .05, (t.f + t.b) / 2 - .3, .44, s * (w - .07), 5, .015);
    // frames round the shutters, and the bar one pulls them by
    for (const [a, b, y0, y1] of t.shutters) { const z = s * (w - .004), m = (a + b) / 2, n = (y0 + y1) / 2; for (const y of [y0, y1]) out.push(bar(b - a + .06, .035, .035, m, y, z, 5)); for (const x of [a, b]) out.push(bar(.035, y1 - y0, .035, x, n, z, 5)); if (fine) rod([a + .12, y0 + .1, s * (w + .014)], [b - .12, y0 + .1, s * (w + .014)], .016, 2, 6); } }
  if (one) { // on the engine's roof: a rail round it, a ladder, a box of hose, suction pipes and the water cannon
    const y = t.H; for (const s of [-1, 1]) { rod([-3.75, y + .2, s * 1.13], [1.1, y + .2, s * 1.13], .02, 5, 6); for (let i = 0; i < (fine ? 6 : 2); i++) rod([-3.75 + i * 4.85 / (fine ? 5 : 1), y, s * 1.13], [-3.75 + i * 4.85 / (fine ? 5 : 1), y + .2, s * 1.13], .016, 5, 5); rod([-3.3, y + .17, .28 + s * .2], [.5, y + .17, .28 + s * .2], .035, 5, 6); }
    if (fine) for (let i = 0; i < 12; i++) rod([-3.2 + i * .32, y + .17, .08], [-3.2 + i * .32, y + .17, .48], .016, 5, 5);
    soft(1.9, .26, .62, -2.5, y + .13, -.62, 5, .03); for (const z of [.7, .86]) rod([-3.5, y + .08, z], [-.4, y + .08, z], .065, 2, 10);
    put(new THREE.CylinderGeometry(.11, .14, .22, fine ? 16 : 7).translate(.7, y + .11, -.5), 2); rod([.55, y + .3, -.5], [1.18, y + .42, -.5], .06, 1, 12); rod([1.18, y + .42, -.5], [1.34, y + .45, -.5], .075, 2, 12);
    if (fine) { for (const z of [-1.02, -.62]) rod([-4.14, .9, z], [-4.14, y + .1, z], .016, 5, 6); for (let i = 0; i < 8; i++) rod([-4.14, 1.0 + i * .29, -1.02], [-4.14, 1.0 + i * .29, -.62], .013, 5, 5); }
    for (const x of [-3.4, .5]) for (const s of [-1, 1]) soft(.17, .09, .06, x, 2.72, s * (w + .012), 2, .02); return out; }
  // the ladder lies in three pieces, one in the other, from the turntable at the back out over the cab, where its cage hangs
  const X = -2.6, B = 2.98; put(new THREE.CylinderGeometry(1.0, 1.06, .16, fine ? 32 : 10).translate(X, 1.57, 0), 2); put(new THREE.CylinderGeometry(.82, .92, .2, fine ? 32 : 10).translate(X, 1.74, 0), 1);
  for (const s of [-1, 1]) { const arm = new THREE.Shape([[-.75, 0], [.55, 0], [.2, .55], [-.35, 1.25], [-.85, 1.25]].map(p => new THREE.Vector2(...p))); put(new THREE.ExtrudeGeometry(arm, { depth: .09, bevelEnabled: false }).translate(X, 1.82, s * .68 - .045), 1); rod([X + .35, 2.0, s * .42], [X + 1.55, 2.95, s * .42], .075, 5, 12); rod([X + .2, 1.9, s * .42], [X + .85, 2.4, s * .42], .1, 2, 12); }
  // the seat of whoever steers it, with a desk in front and a guard round it
  soft(1.25, .07, .62, X - .1, 1.88, .98, 5, .02); soft(.46, .14, .46, X - .42, 2.12, .98, 2, .05); soft(.13, .62, .44, X - .68, 2.42, .98, 2, .05, .16); soft(.16, .2, .2, X - .42, 1.98, .98, 2, .03); soft(.22, .5, .4, X + .3, 2.13, .98, 1, .05); soft(.26, .05, .44, X + .24, 2.42, .98, 2, .02, .45);
  rod([X + .48, 1.9, 1.24], [X + .48, 2.5, 1.24], .018, 6, 6); rod([X - .66, 1.9, 1.24], [X - .66, 2.5, 1.24], .018, 6, 6); rod([X - .66, 2.5, 1.24], [X + .48, 2.5, 1.24], .018, 6, 6);
  soft(1.05, .42, .42, X - .45, 2.06, -.95, 1, .05); soft(.9, .03, .3, X - .45, 2.28, -.95, 2, .01); // a box of machinery on the other side
  put(new THREE.CylinderGeometry(.17, .17, .96, fine ? 20 : 8).rotateX(Math.PI / 2).translate(-3.55, B + .2, 0), 2); for (const s of [-1, 1]) { put(new THREE.CylinderGeometry(.21, .21, .03, fine ? 20 : 8).rotateX(Math.PI / 2).translate(-3.55, B + .2, s * .47), 5); out.push(bar(.1, .56, .1, -3.5, B + .24, s * .62, 1)); }
  const slant = (x0, y0, x1, y1, z) => rod([x0, y0, z], [x1, y1, z], .016, 2, 5);
  for (let i = 0; i < 3; i++) { const x0 = -3.5 + i * .35, x1 = 3.05 + i * .4, l = x1 - x0, m = (x0 + x1) / 2, y = B + i * .06, h = .46 - i * .05, z = .6 - i * .1;
    for (const s of [-1, 1]) { out.push(bar(l, .075, .05, m, y, s * z, 2), bar(l, .05, .05, m, y + h, s * z, i ? 2 : 6)); if (fine && i !== 1) { const n = Math.round(l / .62), st = l / n; for (let j = 0; j < n; j++) { slant(x0 + st * j, y, x0 + st * (j + .5), y + h, s * z); slant(x0 + st * (j + .5), y + h, x0 + st * (j + 1), y, s * z); } } }
    if (fine && i === 2) for (let j = 0; j < l / .34; j++) rod([x0 + .1 + j * .34, y + .02, -z], [x0 + .1 + j * .34, y + .02, z], .015, 5, 5); if (!fine) out.push(bar(l, .02, z * 2, m, y + .02, 0, 2)); }
  for (const s of [-1, 1]) out.push(bar(2.6, .2, .04, -.1, B + .1, s * .645, 0)); // the name stands on these
  { const a = 4.02, b = 4.86, y = B - .02, m = (a + b) / 2; soft(.06, .6, 2.0, b, y + .33, 0, 0, .02); soft(b - a, .07, 1.96, m, y, 0, 2, .02); soft(.34, .3, .8, a - .1, y + .28, 0, 2, .04); // kind 0: the front of the cage takes its stripes from the sheet
    for (const s of [-1, 1]) { out.push(bar(b - a, .52, .04, m, y + .28, s * .98, 2)); rod([a, y + 1.02, s * .98], [b, y + 1.02, s * .98], .022, 5, 6); for (const x of [a, b]) rod([x, y + .5, s * .98], [x, y + 1.02, s * .98], .02, 5, 6); if (fine) rod([a, y + .78, s * .98], [b, y + .78, s * .98], .014, 5, 5); } rod([b, y + 1.02, -.98], [b, y + 1.02, .98], .022, 5, 6); rod([b - .1, y + .62, -.3], [b + .14, y + .78, -.3], .055, 2, 10); }
  for (const s of [-1, 1]) { soft(.34, .5, .1, .62 - 2.0, .5, s * (w - .09), 2, .02); } return out;
}
// s: the tools of `sheet` in cars.js
export function truckArt(t, s) {
  const { right, left, top, front, rear, both, box, poly, path, stroke, gap, text, clip, plate, blue, GLASS, TRIM, SHINY, LAMP } = s, YEL = '#d9e01a', INK = '#0b0c0d', DARK = '#0c1114', SILVER = '#a9aeb0', METAL = 'rgb(0,95,0)', h = t.L / 2, [c0, c1, roof] = t.cab, one = t.truck === 1, FIELD = 'rgba(255,0,0,0)';
  // one row of checks runs along the whole side, over doors and shutters alike: which are yellow is counted from the middle of the vehicle
  const checks = (x0, x1, y, a = .18) => { for (let i = Math.floor(x0 / a); i * a < x1; i++) { const u = Math.max(x0, i * a), v = Math.min(x1, (i + 1) * a); if (v > u) both(box(u, y + (i & 1 ? 0 : a), v - u, a), YEL, SHINY); } };
  const shutter = (x, y, w, hh) => { both(box(x, y, w, hh, 0), SILVER, METAL); for (let v = y; v < y + hh - .01; v += .05) { both(box(x, v, w, .014), 'rgba(28,33,37,.5)', 'rgba(0,40,0,.5)'); both(box(x, v + .034, w, .012), 'rgba(255,255,255,.35)', 'rgba(0,150,0,.5)'); } };
  const pane = p => { both(poly(p, .06), INK, SHINY); const cx = p.reduce((q, v) => q + v[0], 0) / p.length, cy = p.reduce((q, v) => q + v[1], 0) / p.length; both(poly(p.map(([x, y]) => [x + Math.sign(cx - x) * .04, y + Math.sign(cy - y) * .04]), .05), DARK, GLASS); };
  const shade = (x, y, w, hh, k) => both(box(x, y, w, hh), `rgba(0,0,0,${k})`, FIELD), disc = (x, y, r, c, m) => both(g => { g.beginPath(); g.arc(x, y, r, 0, 7); }, c, m), hatch = (x0, x1, y, a, b = '#a80f15') => { both(box(x0, y, x1 - x0, a), YEL, SHINY); clip(box(x0, y, x1 - x0, a), () => { for (let x = x0 - a; x < x1 + a; x += a * 1.5) both(poly([[x, y], [x + a * .7, y], [x + a * 1.5, y + a], [x + a * .8, y + a]]), b, SHINY); }); };
  const y0 = t.belt + .03, y1 = roof - .3, band = one ? 1.16 : 1.0, body = t.boxes[0][1];
  const flank = () => { both(box(-h - .2, 0, t.L + .4, .52), '#17191b', TRIM);
    for (const [a, b, c, d] of t.shutters) shutter(a, c, b - a, d - c);
    // the cab: doors, panes, a darker foot
    shade(c0, .5, c1 - c0, .14, .35); t.doors.forEach(([a, b], i) => { const lean = i ? 0 : .2; gap([[a - .06, .66], [a - .06, roof - .16], [b - lean, roof - .16], [b + .02, y0], [b + .02, 1.02]]); pane([[a + .04, y0], [a + .04, y1], [b - .09 - lean, y1], [b - .05, y0 + .18], [b - .05, y0]]); });
    shade(c0 - .13, .5, .15, roof, .8); // the gap behind it
    const from = one ? -h + .03 : -h + .03; checks(from, c1 - .12, band); both(box(from, .565, body - from - .03, .055), YEL, SHINY); if (!one) both(box(1.44, .565, .92, .055), YEL, SHINY);
    for (const [a, b] of t.doors) both(box(a + .1, 1.53, .2, .08, .02), '#141618', TRIM);
    for (const x of [t.f - .6]) both(box(x - .07, .7, .14, .07, .015), '#d98a2b', SHINY); // the blinker of cars.js lights up here
    if (one) { text('ØSTJYLLANDS BRANDVÆSEN', -1.35, 2.8, .27, YEL, SHINY, 4.0); text('Aarhus', 3.3, .98, .12, YEL, SHINY); text('1-1-2', -2.07, .9, .22, YEL, SHINY); gap([[-4.0, 2.64], [1.2, 2.64]]); for (const x of [-3.0, -.9, 1.0]) gap([[x, 2.66], [x, 3.05]]); }
    else { text('Aarhus', 3.86, .86, .12, YEL, SHINY); both(box(-1.45, 3.0, 2.75, .22), '#101214', SHINY); text('ØSTJYLLANDS BRANDVÆSEN', -.1, 3.08, .13, YEL, SHINY, 2.3); both(box(-4.6, 1.42, 5.9, .09), SILVER, METAL); text('1-1-2', 1.9, .82, .2, YEL, SHINY); }
    both(box(-h, .68, .08, .24, .02), '#a00f15', LAMP); };
  right(flank); left(flank);
  front(() => { const n = t.nose, f0 = t.cowl; both(box(-1.5, 0, 3, .43), '#17191b', TRIM);
    const s0 = [[-1.2, f0 + .05], [-1.12, roof - .17], [1.12, roof - .17], [1.2, f0 + .05]]; both(poly(s0, .09), INK, SHINY); clip(poly(s0.map(([x, y]) => [x * .955, y + (y < 2 ? .05 : -.05)]), .07), () => both(box(-2, 0, 4, 4), DARK, GLASS));
    text('ØSTJYLLANDS BRANDVÆSEN', 0, n + .15, .1, YEL, SHINY, 1.3); for (let i = -15; i < 15; i++) both(box(i * .05, n + .02 + (i & 1 ? 0 : .03), .05, .03), YEL, SHINY);
    // grille: an upper field with the long lamp, a lower one; on either side a dark corner with the day lamp and a blue one
    both(poly([[-.74, n - .42], [-.78, n - .04], [.78, n - .04], [.74, n - .42]], .05), '#08090a', TRIM); both(box(-.5, n - .225, 1, .035, .01), '#dfe6e8', SHINY);
    for (const k of [-1, 1]) { both(poly([[k * .84, n - .36], [k * .84, n + .0], [k * 1.3, n + .14], [k * 1.3, n - .36]], .05), INK, SHINY); both(poly([[k * .88, n - .05], [k * .88, n - .02], [k * 1.2, n + .07], [k * 1.2, n + .04]]), '#eef3f5', LAMP); blue(k > 0 ? .88 : -1.02, n - .2, .14, .05); blue(k > 0 ? .5 : -.64, n - .12, .14, .04); }
    // the bumper: hatched edges, the headlamps with two round lights each, the blinker outermost
    gap([[-1.25, .945], [1.25, .945]]); hatch(-1.25, 1.25, .845, .055); hatch(-.62, .62, .43, .05); both(box(-.62, .5, 1.24, .3, .05), 'rgba(0,0,0,.32)', FIELD);
    for (const k of [-1, 1]) { both(poly([[k * .7, .56], [k * .7, .8], [k * 1.3, .8], [k * 1.3, .56]], .05), '#14181b', SHINY); for (const x of [.8, .93]) { disc(k * x, .68, .06, '#8d9498', SHINY); disc(k * x, .68, .05, '#dfe7ea', LAMP); } both(box(k > 0 ? 1.01 : -1.16, .62, .15, .12, .03), '#d98a2b', SHINY); both(box(k > 0 ? 1.01 : -1.16, .665, .15, .03, .01), '#dfe7ea', LAMP); disc(k * .78, .5, .035, '#cfd6d9', SHINY); }
    plate(.655);
    if (!one) { both(box(-1.06, 2.9, 2.12, .8), '#15181a', TRIM); for (const k of [-1, 1]) clip(box(k > 0 ? .66 : -.94, 3.04, .28, .52), () => { both(box(-1, 3, 2, .6), YEL, SHINY); for (let i = -1; i < 5; i++) both(poly([[k * .6, 3.3 + i * .16 - .16], [k * 1, 3.1 + i * .16 - .16], [k * 1, 3.18 + i * .16 - .16], [k * .6, 3.38 + i * .16 - .16]]), '#c4161c', SHINY); }); both(box(-.56, 3.07, 1.12, .46, .02), '#1d2124', TRIM); } });
  rear(() => { both(box(-1.5, 0, 3, .52), '#17191b', TRIM); const hi = one ? 2.5 : 1.34; if (one) { both(box(-.5, .95, 1.24, 1.65, .01), '#6f7578', METAL); shutter(-.47, .98, 1.18, 1.59); } else shutter(-.55, .72, 1.1, .6);
    for (const k of [-1, 1]) { clip(box(k > 0 ? .8 : -1.2, .98, .4, hi - .98), () => { both(box(-1.3, .9, 2.6, 2), YEL, SHINY); for (let i = 0; i < 9; i++) both(poly([[k * .7, .9 + i * .3], [k * 1.3, .6 + i * .3], [k * 1.3, .75 + i * .3], [k * .7, 1.05 + i * .3]]), '#b8161b', SHINY); }); both(box(k > 0 ? .78 : -1.2, .7, .42, .17, .03), '#181a1c', SHINY); disc(k * 1.1, .785, .065, '#d3161c', LAMP); disc(k * .97, .785, .055, '#d97a1e', SHINY); disc(k * .85, .785, .05, '#e6e3da', SHINY); }
    text(one ? 'ØSTJYLLANDS BRANDVÆSEN' : '1-1-2', one ? .28 : 0, one ? 2.82 : 1.42, one ? .14 : .12, YEL, SHINY, one ? 1.55 : undefined); plate(.64); });
  top(() => { if (one) { both(box(-4.0, 0, 5.2, 1.08), '#73797c', METAL); for (let x = -3.9; x < 1.2; x += .1) both(box(x, 0, .02, 1.08), 'rgba(0,0,0,.18)', FIELD); } else { both(box(-4.52, 0, 5.8, 1.14), '#858b8e', METAL); for (let x = -4.5; x < 1.2; x += .1) both(box(x, 0, .02, 1.14), 'rgba(0,0,0,.18)', FIELD); both(box(1.5, 0, .8, 1.1), '#858b8e', METAL); } });
}
