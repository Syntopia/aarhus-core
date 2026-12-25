// What lies on the large roofs: skylights, solar panels, walkways, vaults, terraces and glazed courts.
// Places and sizes were measured on an aerial photo; everything here is built from plain shapes.
import * as THREE from 'three';
import { LAYER as L } from './textures.js';
import { Pen } from './mesh.js';
import { hex, face } from './kit.js';
import { inside } from './levels.js';
const WHITE = hex('#d5d9da'), GLASS = hex('#7f9aa3'), DEEP = hex('#46626f'), SEA = hex('#3f8c8c'), PV = hex('#2b3a5a'), PALE = hex('#b9c0c4'), WALK = hex('#c9c6be'), DECK = hex('#8d5e4c'), PLANT = hex('#a3abaf');
export const FELT = hex('#5b5f62');
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), ccw = r => { let a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a > 0 ? r : [...r].reverse(); };
export const inset = (r, d) => r.map((p, i) => { const n = r.length, u = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, a = u(r[(i + n - 1) % n], p), b = u(p, r[(i + 1) % n]), k = d / Math.max(.4, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; }); // anticlockwise ring, moved inwards
export function toolkit(pen) {
  const at = (p, z) => [p[0], z, -p[1]];
  const flat = (r, z, col, lay = L.smooth) => { r = ccw(r); const i = pen.n; for (const p of r) pen.v(p[0], z, -p[1], 0, 1, 0, p[0], p[1], col, lay, 0); for (const t of THREE.ShapeUtils.triangulateShape(r.map(p => new THREE.Vector2(...p)), [])) pen.I.push(...t.map(q => i + q)); };
  const block = (r, z0, z1, col, lay = L.smooth, top = col) => { r = ccw(r); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; face(pen, at(p, z0), at(q, z0), at(q, z1), at(p, z1), col, lay); }); flat(r, z1, top, lay); };
  const beam = (a, b, z, w, h, col) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; pen.box([(a[0] + b[0]) / 2, z, -(a[1] + b[1]) / 2], [d[0], -d[1]], [d[1], d[0]], l, h, w, col, L.smooth, 0); };
  // four corners, glazed in n x m panes between white bars
  const glazed = (q, z, h, n, m, col = GLASS, bar = WHITE, w = .13) => { block(q, z, z + h, bar, L.smooth, col); for (let i = 0; i <= n; i++) beam(lerp(q[0], q[1], i / n), lerp(q[3], q[2], i / n), z + h, i % n ? w : w * 2.4, .1, bar); for (let j = 0; j <= m; j++) beam(lerp(q[0], q[3], j / m), lerp(q[1], q[2], j / m), z + h, j % m ? w : w * 2.4, .1, bar); };
  // rows of panels like a saw, ridges running from the first side to the third
  const solar = (q, z, n) => { for (let i = 0; i < n; i++) { const a = lerp(q[0], q[1], (i + .03) / n), b = lerp(q[0], q[1], (i + .97) / n), c = lerp(q[3], q[2], (i + .97) / n), d = lerp(q[3], q[2], (i + .03) / n), m0 = lerp(a, b, .5), m1 = lerp(d, c, .5); face(pen, at(d, z + .15), at(m1, z + .6), at(m0, z + .6), at(a, z + .15), PV, L.smooth); face(pen, at(m1, z + .6), at(c, z + .15), at(b, z + .15), at(m0, z + .6), PV, L.smooth); } };
  return { at, flat, block, beam, glazed, solar };
}

// ---------- Dokk1 ----------  a frame turned like the building: i metres along, j metres down, from its middle
export function dokkRoof(pen, z) {
  const { glazed, solar, block, flat } = toolkit(pen), P = (i, j) => [412 + .962 * i + .272 * j, -276 + .272 * i - .962 * j], px = (x, y) => [349.5 + x / 8.384 - 5.5, -214.5 - y / 8.384], loc = (x, y) => { const p = px(x, y), a = p[0] - 412, b = p[1] + 276; return [.962 * a + .272 * b, .272 * a - .962 * b]; };
  const rect = (x, y, w, h) => { const [i, j] = loc(x, y); return [P(i - w / 2, j + h / 2), P(i + w / 2, j + h / 2), P(i + w / 2, j - h / 2), P(i - w / 2, j - h / 2)]; };
  for (const [x, y, w] of [[342, 405, 15.6], [585, 336, 15.6], [817, 271, 14], [566, 730, 15.6], [809, 660, 15.6], [334, 797, 13.8]]) glazed(rect(x, y, w, 16.2), z, .9, 8, 6);
  { const [i, j] = loc(373, 590); block([P(i - 5.7, j + 5.2), P(i, j + 5.2), P(i, j - 5.2), P(i - 5.7, j - 5.2)], z, z + 1, PALE); glazed([P(i, j + 5.2), P(i + 5.7, j + 5.2), P(i + 5.7, j - 5.2), P(i, j - 5.2)], z, .95, 4, 5, DEEP); }
  for (const [x, y, w = 6.3, h = 6.5] of [[256, 273], [481, 208], [704, 142], [793, 447], [443, 924], [669, 859], [892, 794], [577, 530, 7, 13], [952, 650, 4.6, 8.5]]) block(rect(x, y, w, h), z, z + 1.6, PALE);
  for (const [x, y, w, h, n] of [[159, 338, 10, 11.5, 3], [184, 478, 13.2, 19, 4], [213, 636, 16.5, 12, 5], [392, 186, 7, 16.5, 2], [451, 333, 10, 19, 3], [494, 540, 7, 24, 2], [680, 455, 17.3, 15, 5], [712, 543, 14, 5.4, 4], [676, 665, 10.5, 19.5, 3], [786, 118, 10, 12, 3], [922, 438, 13, 7, 4], [965, 560, 9.6, 20.5, 3], [992, 737, 11, 11, 3], [358, 940, 10, 12, 3], [748, 855, 6.7, 24, 2]]) solar(rect(x, y, w, h), z, n);
  for (const l of [[[100, 600], [315, 540], [297, 490]], [[422, 440], [537, 408]], [[662, 370], [885, 320], [900, 380]], [[113, 730], [245, 692], [255, 745]], [[405, 838], [518, 805]], [[648, 768], [765, 735]], [[890, 700], [1040, 657]]]) for (let i = 1; i < l.length; i++) { const a = px(...l[i - 1]), b = px(...l[i]), m = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / m * 1.15, (b[1] - a[1]) / m * 1.15]; flat([[a[0] - d[0] + d[1], a[1] - d[1] - d[0]], [b[0] + d[0] + d[1], b[1] + d[1] - d[0]], [b[0] + d[0] - d[1], b[1] + d[1] + d[0]], [a[0] - d[0] - d[1], a[1] - d[1] + d[0]]], z + .03 + i * .01, WALK, L.plaster); }
  flat([px(892, 347), px(1010, 325), px(1016, 380), px(902, 409)], z + .06, WALK, L.plaster);
}

// ---------- the Rådhus ----------
export function hallRoof(pen, z) { // on the low block: four shallow vaults over the hall and a glazed court
  const { glazed, at, block, beam } = toolkit(pen), q = [[-306.8, -383.2], [-281.1, -390.3], [-276.9, -373.4], [-302.2, -365.9]], N = 4, S = 6, G = hex('#5a5e61');
  for (let i = 0; i < N; i++) for (let s = 0; s < S; s++) { const t = k => [(i + .03 + .94 * k / S) / N, .15 + 1.3 * Math.sin(Math.PI * k / S)], [a, ha] = t(s), [b, hb] = t(s + 1), A = lerp(q[0], q[1], a), B = lerp(q[0], q[1], b), C = lerp(q[3], q[2], b), D = lerp(q[3], q[2], a); face(pen, at(A, z + ha), at(B, z + hb), at(C, z + hb), at(D, z + ha), G, L.metal); for (const [e, f] of [[A, B], [C, D]]) { const h = e === A ? [ha, hb] : [hb, ha]; face(pen, at(e, z), at(f, z), at(f, z + h[1]), at(e, z + h[0]), PALE, L.smooth); } }
  for (let i = 0; i <= N; i++) beam(lerp(q[0], q[1], i / N), lerp(q[3], q[2], i / N), z, .4, .35, PALE);
  glazed([[-277.4, -387.6], [-259.1, -391.3], [-257.1, -381.9], [-275.1, -377.2]], z, .8, 7, 4, DEEP); block([[-298, -361.6], [-294.6, -362.5], [-294.8, -363.4], [-298.2, -362.5]], z, z + .5, PALE);
}
export function officeRoof(pen, z) { const { glazed } = toolkit(pen), a = [-271.2, -396.6], b = [-288, -461.4], l = Math.hypot(a[0] - b[0], a[1] - b[1]), n = [(a[1] - b[1]) / l * 2, -(a[0] - b[0]) / l * 2]; glazed([[b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]]], z, .55, 4, 46, DEEP, hex('#a9b8bb'), .07); }

// ---------- the rest of the city ----------
export function roofs(city, mat) {
  const pen = new Pen(), { glazed, solar, block, flat, at, beam } = toolkit(pen), height = (x, y) => city.buildings.reduce((h, b) => inside(x, y, b.r[0]) ? Math.max(h, b.H) : h, 0);
  { // the shops by Sankt Clemens Bro: glass roof, plant rooms and a brown terrace
    const z = height(20, 20) + 5.22; if (z > 6) { // above its slate edge (src/clemens.js)
       glazed([[23.2, 6.6], [33.8, 18.3], [14, 34.1], [5.7, 23.1]], z, 2.6, 5, 22, SEA, hex('#9fc4c0'), .16); block([[1.7, 39.8], [11.4, 30.6], [5.2, 23.1], [-5.8, 32.8]], z, z + 2.4, PLANT); block([[33.8, 18.3], [39.9, 13.9], [30.3, -.2], [23.4, 6]], z, z + 2.4, PLANT); flat([[13.1, 13.9], [22.8, 6.4], [30.3, -.2], [39.9, 12.6], [41.2, 11.3], [25.4, -9.8], [19.3, 2], [11.4, 9.9]], z + .05, DECK, L.wood); solar([[8.6, 34.6], [13.2, 30.2], [15.2, 32.4], [10.6, 36.8]], z, 3); } }
  { // Europaplads: glazed court, solar panels, roof garden
    const z = height(268, -306); if (z) { glazed([[231.4, -305], [256.8, -315], [258.8, -306.8], [245, -291]], z, 1.1, 9, 5, DEEP); solar([[253, -318.5], [262.5, -322], [276, -305.5], [268, -298]], z, 6); solar([[241, -310.5], [250, -313.5], [249, -318.5], [239, -315]].reverse(), z, 3); flat([[255.5, -324], [260.5, -326.5], [257.5, -329.5], [254, -328]], z + .05, DECK, L.wood); } }
  { // the eight-sided court behind Hotel Royal has a glass roof like a star
    const b = city.buildings.find(b => b.id === 1182346546); if (b) { b.noRoof = true; const r = ccw(b.r[0]), z = b.H, top = [...b.c, z + 3.2]; r.forEach((p, i) => { const q = r[(i + 1) % r.length], a = at(p, z), c = at(q, z), t = [top[0], top[2], -top[1]], n = 4; const N = new THREE.Vector3(...c).sub(new THREE.Vector3(...a)).cross(new THREE.Vector3(...t).sub(new THREE.Vector3(...a))).normalize(), I = pen.n; for (const v of [a, c, t]) pen.v(...v, N.x, N.y, N.z, v[0], v[2], DEEP, L.smooth, 0); pen.I.push(I, I + 1, I + 2); for (let k = 0; k < n; k++) { const s = lerp(a, c, k / n), w = k ? .1 : .22, e = [(c[0] - a[0]), (c[2] - a[2])], l = Math.hypot(...e), d = [e[0] / l * w / 2, e[1] / l * w / 2]; face(pen, [s[0] - d[0], s[1] + .06, s[2] - d[1]], [s[0] + d[0], s[1] + .06, s[2] + d[1]], [t[0] + d[0] * .5, t[1] + .06, t[2] + d[1] * .5], [t[0] - d[0] * .5, t[1] + .06, t[2] - d[1] * .5], WHITE, L.smooth); } beam(p, q, z, .3, .25, WHITE); }); block(r.map(p => lerp(b.c, p, .1)), z + 2.9, z + 3.4, hex('#c9a79c')); } }
  const m = pen.mesh(mat), group = new THREE.Group(); if (m) group.add(m); return { group };
}
