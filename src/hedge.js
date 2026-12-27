// A clipped hedge in pieces of about 1.2 m: a dark core of twigs, covered with the leaves of trees.js. The leaves lie loosely along the clipped surface, so the outline is soft and one hardly sees where a piece ends.
// Two forms, low and tall; { height, core, leaves near by, fewer and larger ones further off, very few far away }
import * as THREE from 'three';
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };
export const PIECE = 1.2;
const WIDE = .74, LONG = PIECE * 1.16;
// the clipped surface: s from 0 (foot of one side) over the top to 1 (foot of the other): [across, up, way out across, way out up]
const skin = (s, H) => { const W = WIDE / 2, r = .16, side = H - r, arc = r * Math.PI / 2, top = WIDE - 2 * r, all = side * 2 + arc * 2 + top; let d = s * all; if (d < side) return [-W - .03 * Math.sin(d / side * 3), d, -1, .05]; d -= side; if (d < arc) { const a = d / r; return [-W + r - r * Math.cos(a), side + r * Math.sin(a), -Math.cos(a), Math.sin(a)]; } d -= arc; if (d < top) return [-W + r + d, H, 0, 1]; d -= top; if (d < arc) { const a = d / r; return [W - r + r * Math.sin(a), side + r * Math.cos(a), Math.sin(a), Math.cos(a)]; } d -= arc; return [W + .03 * Math.sin((1 - d / side) * 3), side - d, 1, .05]; };
function leaves(H, many, size, seed) {
  const P = [], N = [], U = [], K = [], u = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3();
  const card = (x, y, z, i, k) => { const h = j => hash(i + seed * 97, j), a = h(1) * 6.283; t.set(h(2) - .5, h(3) - .5, h(4) - .5).multiplyScalar(.95).add(n).normalize(); u.set(Math.cos(a), Math.sin(a), h(5) - .5).cross(t).normalize(); w.crossVectors(t, u); const s = size * (.78 + .44 * h(6)), tile = h(7) < .7 ? [0, 0] : [0, 1], shade = k * (.8 + .34 * h(8));
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(x + (u.x * p + w.x * q) * s, Math.max(.01, y + (u.y * p + w.y * q) * s), z + (u.z * p + w.z * q) * s); const e = new THREE.Vector3(n.x + (h(9) - .5) * .5, n.y + .3 + (h(10) - .5) * .3, n.z + (h(11) - .5) * .5).normalize(); N.push(e.x, e.y, e.z); U.push((tile[0] + p / 2 + .5) / 2, (tile[1] + q / 2 + .5) / 2); K.push(shade, shade, shade); } };
  for (let i = 0; i < many; i++) { const s = (i + hash(i, seed + 3)) / many, [z, y, nz, ny] = skin(s, H), x = (((i * .618 + hash(seed, 5)) % 1) - .5) * PIECE, deep = -.02 - .07 * hash(i, seed + 4); n.set(0, ny, nz); card(x, y + ny * deep, z + nz * deep, i, .52 + .42 * Math.min(1, y / H) ** .8); }
  // both ends, for where the row stops
  const ends = Math.max(1, Math.round(many * .1)); for (const e of [-1, 1]) for (let i = 0; i < ends; i++) { n.set(e, .1, 0); const y = H * (.08 + .84 * (i + hash(i, seed + e + 8)) / ends); card(e * (LONG / 2 - .03), y, (((i * .618) % 1) - .5) * WIDE * .8, i + 900 + e * 50, .5 + .4 * y / H); }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', K, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g;
}
function core(H) { // a little inside the leaves, darker towards the foot
  const g = new THREE.BoxGeometry(LONG - .1, H - .09, WIDE - .13, 1, 2, 2).translate(0, (H - .09) / 2 - .02, 0), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / H; if (y > .8) p.setZ(i, p.getZ(i) * .8); c.set([.030 + .046 * y, .044 + .078 * y, .013 + .012 * y], i * 3); } g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
let made = null; export const hedges = () => made ||= [1.12, 1.6].map((H, i) => { const m = i ? 104 : 80; return { H, core: core(H), near: leaves(H, m, .25, i), lite: leaves(H, m * .25 | 0, .38, i + 4), far: leaves(H, m * .09 | 0, .52, i + 8) }; });
let twigs = null; export const twig = () => { if (!twigs) { twigs = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); twigs.userData.shared = true; } return twigs; };
// the tint of a garden's hedge: privet, beech, hornbeam, thuja. n: any number that belongs to the garden
const TINT = []; export const leafTint = n => { if (!TINT.length) for (let i = 0; i < 9; i++) TINT.push(new THREE.Color().setHSL(.2 + .1 * hash(i, 51), .2 + .16 * hash(i, 52), .56 + .22 * hash(i, 53))); return TINT[Math.floor(Math.abs(n)) % 9]; };
// a list of [x, y, heading, height] as what put() takes: for each form its pieces. Every other one is turned round, so that no pattern shows
export const laid = (list, tint = (x, y) => leafTint(hash(Math.floor(x / 19) + 3, Math.floor(y / 19)) * 9)) => hedges().map((f, k) => [f, list.flatMap(([x, y, a, h], i) => (h < 1.55 ? 0 : 1) === k ? [[x, y, a + (i % 2 ? Math.PI : 0), h / f.H, tint(x, y)]] : [])]);
// a hedge along a line, as such a list
export const along = (g, h) => { const s = h / (h < 1.55 ? 1.12 : 1.6), step = PIECE * s, out = []; let need = step / 2; for (let i = 0; i + 1 < g.length; i++) { const [a, b] = [g[i], g[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]); let u = need; for (; u < L; u += step) out.push([a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L, t, h]); need = u - L; } return out; };
