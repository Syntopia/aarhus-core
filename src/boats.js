// The marina west of Bernhardt Jensens Boulevard and the pontoons in Bassin 7. Jetties and pontoons lie where the aerial photo shows them;
// the boats themselves are made here, by rule: length, kind, colour and which berths are empty.
import * as THREE from 'three';
import { LAYER as L } from './textures.js';
import { Pen } from './mesh.js';
import { WATER } from './ground.js';
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, rnd = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return s - Math.floor(s); };
// from the open end to the quay
const JETTIES = [[[792.5, 963.5], [813.5, 941.5]], [[815.9, 1001], [844.5, 972.3]], [[823.4, 1054.7], [874.5, 1001.8]], [[854.7, 1081.2], [904.8, 1030.3]], [[884, 1111], [932, 1061]], [[914.3, 1144.7], [963.6, 1088]], [[942.3, 1180.8], [993, 1117]], [[972, 1212], [1021.5, 1143]]];
// the rest of the marina, from OpenStreetMap: along Kystpromenaden, by Træskibshavnen and in the basin to the north
const MORE = [[[915.3, 1205.4], [854.8, 1236.8]], [[801.6, 1082.6], [780.6, 1092.6]], [[887.1, 1166.4], [833.1, 1193.6]], [[810.5, 1106.2], [793.6, 1114.5]], [[858, 1128.8], [812.2, 1151.4]], [[1006.5, 1261.8], [1038.4, 1193.1]], [[1109.1, 1460.9], [1128.5, 1501.8]], [[1001, 1389.5], [932.7, 1424.7]], [[1036, 1463], [963, 1487.5]], [[897.4, 1366], [971, 1330.3]], [[1031, 1298], [1082, 1409]], [[1018.5, 1287.6], [1042, 1275.5]], [[1028, 1249.8], [1040, 1275]]];
const SPINES = [[[930.2, 1426.8], [962.2, 1488.4]], [[1000, 1387], [1007.6, 1404.5]], [[1032.2, 1449.5], [1038, 1463]], [[968.7, 1328.2], [976, 1342.5]]]; // walks without berths
const HEADS = [[[780, 954], [802, 974.9]], [[804.7, 991.5], [825.6, 1011.8]]]; // jetties that end in a T
const QUAY = [[794.6, 930.6, 9], [790.4, 925.8, 10], [774.8, 911.4, 9], [771.5, 907.6, 8], [766.8, 902.8, 7], [762.5, 898.6, 7]]; // x, y, length: stern to the quay
// x, y, degrees, length, width
const PONTOONS = [[1013.4, 881.9, 47, 17, 2.2], [1019.1, 875.6, 49, 11, 1.2], [1030.7, 861.4, 51, 14, .7], [1037.2, 857.3, 45, 11, 1.2], [987.6, 852.5, 46, 12.4, 2.2], [985, 853.3, 46, 21, .7], [992.9, 846.2, 47, 17, 2.2], [991.3, 847.3, 46, 22, .7], [1010, 839.7, 53, 11, 1.2], [1002.4, 833.4, 58, 9, 1], [1011, 827.5, 46, 13.6, 2.4], [1012, 830.4, 47, 20, .7], [969.8, 825.6, 46, 9, .5]];
const RAFTS = [[1028, 873.8, 35, 4, 3.4], [967.1, 830.5, 30, 4.4, 2.6], [964.7, 820.8, 35, 3.5, 2.5], [975, 823.4, 60, 4.5, 2.6], [982, 820, 60, 3.6, 2.6, 1], [984.4, 810.9, -35, 3.8, 3], [993.3, 805.4, -35, 4, 3.5]]; // the last mark: planted

// flat-shaded shapes; bow towards +x, y up from the waterline
class Shape {
  constructor() { this.P = []; this.C = []; }
  tri(a, b, c, k) { this.P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.C.push(...k); }
  quad(a, b, c, d, k) { this.tri(a, b, c, k); this.tri(a, c, d, k); }
  // a box whose top may be shorter and narrower than its foot
  block(x0, x1, w, y0, y1, k, { f = 0, r = 0, n = 0, top = k } = {}) { const a = [[x0, y0, w], [x1, y0, w], [x1, y0, -w], [x0, y0, -w]], b = [[x0 + r, y1, w - n], [x1 - f, y1, w - n], [x1 - f, y1, n - w], [x0 + r, y1, n - w]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(a[i], a[j], b[j], b[i], k); } this.quad(...b, top); }
  geo() { const g = new THREE.BufferGeometry(), c = new THREE.Color(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); const C = []; for (let i = 0; i < this.C.length; i += 3) { c.setRGB(this.C[i] / 255, this.C[i + 1] / 255, this.C[i + 2] / 255, THREE.SRGBColorSpace); C.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; }
}
const W = hex('#eceeec'), DECK = hex('#d9d6cb'), TEAK = hex('#9a7a58'), GLASS = hex('#1f2a30'), ALU = hex('#b9bec0'), SAILS = ['#24406b', '#d8d2c0', '#5b2a2c', '#2c2f33'];
// len metres long, w half as wide; returns the hull alone, which each boat colours for itself
function hull(len, w, free, sheer) {
  const s = new Shape(), n = 9, at = i => { const u = i / n, b = w * (u < .45 ? .74 + .26 * Math.sin(u / .45 * Math.PI / 2) : Math.cos((u - .45) / .55 * Math.PI / 2) ** .72), y = free + sheer * u * u; return { x: (u - .5) * len, b: Math.max(b, .02), y }; };
  for (let i = 0; i < n; i++) { const p = at(i), q = at(i + 1), k = [255, 255, 255], low = [70, 74, 84], e = .28; for (const m of [1, -1]) { const A = [p.x, -.35, p.b * .7 * m], B = [q.x - (i === n - 1 ? .5 : 0), -.35, q.b * .7 * m], a = [p.x, e * .5, p.b * .9 * m], b = [q.x - (i === n - 1 ? .25 : 0), e * .5, q.b * .9 * m], C = [q.x, q.y, q.b * m], D = [p.x, p.y, p.b * m]; m > 0 ? (s.quad(A, B, b, a, low), s.quad(a, b, C, D, k)) : (s.quad(B, A, a, b, low), s.quad(b, a, D, C, k)); } }
  const p = at(0); s.quad([p.x, -.35, -p.b * .7], [p.x, -.35, p.b * .7], [p.x, p.y, p.b], [p.x, p.y, -p.b], [255, 255, 255]); return { geo: s.geo(), at, n };
}
const lid = (s, h, k, drop = .05) => { for (let i = 0; i < h.n; i++) { const p = h.at(i), q = h.at(i + 1); s.quad([p.x, p.y - drop, p.b * .97], [q.x, q.y - drop, q.b * .97], [q.x, q.y - drop, -q.b * .97], [p.x, p.y - drop, -p.b * .97], k); } };
function sail(cover) { // cabin, cockpit, mast, boom with the sail rolled up under its cover, furled foresail
  const h = hull(9.6, 1.6, .85, .4), s = new Shape(); lid(s, h, DECK); s.block(-.6, 2.7, .95, .85, 1.45, W, { f: .9, r: .1, n: .16, top: DECK }); for (const z of [.9, -.9]) s.block(-.1, 1.5, .02, 1.05, 1.27, GLASS); for (const m of [1, -1]) s.quad(...[[0, 1.02], [1.5, 1.02], [1.35, 1.3], [.05, 1.3]].map(([x, y]) => [x, y, m * (.955 - (y - .85) * .22)])[m > 0 ? 'slice' : 'reverse'](), GLASS);
  s.block(-3.9, -.75, .75, .7, .84, TEAK); s.block(-4, -.7, .95, .8, 1.12, W, { n: .02, top: DECK }); s.block(-3.8, -.8, .7, 1.12, 1.14, hex('#6e5a45')); s.block(-1.1, -.55, .9, 1.4, 1.95, hex(cover), { f: .35, n: .15 }); // sprayhood
  s.block(1.05, 1.19, .07, .9, 13.2, ALU); s.block(-3, 1.05, .15, 2.15, 2.5, hex(cover), { n: .08, r: .3 }); for (const y of [5.4, 9.2]) s.block(1.08, 1.16, .85, y, y + .05, ALU);
  const a = [4.55, 1.25], b = [1.25, 12.8], d = .07; for (const m of [1, -1]) { const q = [[a[0], a[1], d * m], [a[0] + d, a[1], 0], [b[0] + d, b[1], 0], [b[0], b[1], d * m * .5]]; s.quad(...(m > 0 ? q : q.reverse()), W); s.quad(...(m > 0 ? [[a[0] - d, a[1], 0], q[0], q[3], [b[0] - d, b[1], 0]] : [[b[0] - d, b[1], 0], [b[0], b[1], -d * .5], [a[0], a[1], -d], [a[0] - d, a[1], 0]]), W); }
  return [h.geo, s.geo(), 9.6];
}
function motor(cover) { // raked windscreen, flybridge, canopy aft
  const h = hull(9.4, 1.65, 1.05, .45), s = new Shape(); lid(s, h, DECK); s.block(-1.5, 2.6, 1.25, 1.1, 1.75, W, { f: .7, n: .06 }); s.block(-1.5, 1.85, 1.19, 1.75, 2.35, GLASS, { f: .95, n: .12 }); s.block(-1.7, 1, 1.15, 2.35, 2.47, W); s.block(-.9, .7, .95, 2.47, 2.85, W, { f: .3, top: hex('#4c5257') }); s.block(-4.3, -1.55, 1.25, 1.1, 1.3, TEAK); s.block(-3.6, -1.5, 1.2, 1.9, 2.3, hex(cover), { n: .12, r: .3 }); for (const [x, z] of [[-3.5, 1.1], [-3.5, -1.1]]) s.block(x - .03, x + .03, .03, 1.1, 1.95, ALU); s.block(-1.3, -1.2, .7, 2.47, 3.5, ALU); return [h.geo, s.geo(), 9.4];
}
function skiff() { const h = hull(5, .95, .5, .2), s = new Shape(); lid(s, h, hex('#7d8286'), .22); s.block(-.5, .2, .38, .3, 1.15, hex('#33393d'), { f: .2 }); s.block(.1, .16, .36, 1.1, 1.45, GLASS); s.block(-2.75, -2.4, .2, .1, 1.05, hex('#23272a')); s.block(-1.2, -.75, .6, .3, .7, hex('#b9a88c')); return [h.geo, s.geo(), 5]; }

// ---------- wooden ships ----------
// a round-ish spar from a to b; and a rolled-up sail along one
const spar = (s, a, b, r, k, r1 = r) => { const d = [0, 1, 2].map(i => b[i] - a[i]), l = Math.hypot(...d), e = d.map(v => v / l), n = Math.abs(e[1]) > .9 ? [1, 0, 0] : [0, 1, 0], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; let u = cross(n, e); const m = Math.hypot(...u); u = u.map(v => v / m); const v = cross(e, u), N = r > .08 ? 6 : 3, at = (p, i, q) => p.map((c, j) => c + q * (u[j] * Math.cos(i / N * 6.2832) + v[j] * Math.sin(i / N * 6.2832))); for (let i = 0; i < N; i++) s.quad(at(a, i, r), at(a, i + 1, r), at(b, i + 1, r1), at(b, i, r1), k); };
const PINE = hex('#8a5a30'), VARN = hex('#74401f'), ROPE = hex('#5c564c'), WALE = hex('#e8e4d8');
// masts: [x, height, boom's length]; cloth: the rolled-up sails; house: a wheelhouse at x
function gaffer(len, w, free, masts, cloth, { house, sprit = .24, hatch = '#6d2a28' } = {}) {
  const h = hull(len, w, free, free * .75), s = new Shape(); lid(s, h, hex('#a58a68'), .16);
  for (let i = 0; i < h.n; i++) { const p = h.at(i), q = h.at(i + 1); for (const m of [1, -1]) { spar(s, [p.x, p.y + .02, p.b * m], [q.x, q.y + .02, q.b * m], .075, PINE); spar(s, [p.x, p.y - .3, p.b * m * 1.005], [q.x, q.y - .3, q.b * m * 1.005], .04, WALE); } }
  const top = x => { const u = (x / len + .5); return free + free * .75 * u * u; }, bow = len / 2; if (sprit) spar(s, [bow - len * .1, top(bow) + .15, 0], [bow + len * sprit, top(bow) + len * .045, 0], len * .008, PINE, len * .005);
  s.block(-len * .12, len * .12, w * .42, free - .1, free + .5, VARN, { n: .06, f: .1, top: hex(hatch) }); s.block(len * .2, len * .27, w * .3, free, free + .55, WALE, { n: .05 }); s.block(-len * .36, -len * .2, w * .4, free - .1, free + .62, VARN, { n: .05, f: .1, top: hex('#d9d2bf') });
  if (house) { s.block(-len * .36, -len * .16, w * .5, free, free + 2.05, W, { n: .06, f: .15 }); s.block(-len * .355, -len * .17, w * .505, free + 1.15, free + 1.75, GLASS, { n: .03, f: .13 }); s.block(-len * .39, -len * .14, w * .58, free + 2.05, free + 2.15, hex('#7da6c4')); }
  for (const [x, H, boom] of masts) { const y = top(x), r = H * .0095 + .02, k = hex('#7a4a28'); spar(s, [x, y - .2, 0], [x - H * .015, H, 0], r, k, r * .5); s.block(x - .1 - H * .013, x + .1 - H * .013, .1, H * .66, H * .68, WALE); const b = y + 1.5 + len * .02, e = x - boom; spar(s, [x - .2, b, 0], [e, b + .25, 0], .07, PINE); spar(s, [x - .3, b + .3, 0], [e + boom * .12, b + .5, 0], .2 + boom * .012, hex(cloth), .12); spar(s, [x - .25, b + .62, 0], [e + boom * .22, b + .85, 0], .055, PINE);
    for (const m of [1, -1]) for (const d of [-.05, .02, .09]) { const q = Math.min(1, Math.max(0, (x - d * len) / len + .5)), at = h.at(Math.round(q * h.n)); spar(s, [x - d * len, top(x), m * at.b * .97], [x - H * .012, H * .67, 0], .016, ROPE); } spar(s, [e + boom * .1, b + .3, 0], [x - H * .015, H * .95, 0], .012, ROPE); }
  if (sprit && masts.length) { const [x, H] = masts[0]; for (const [to, up] of [[bow + len * sprit * .96, .93], [bow, .68]]) spar(s, [to, top(bow) + len * .04, 0], [x, H * up, 0], .018, ROPE); spar(s, [bow + len * sprit * .5, top(bow) + .5, 0], [bow - len * .08, top(bow) + .7 + len * .06, 0], .14, hex(cloth), .06); }
  return [h.geo, s.geo(), len];
}
// laid up below a tarpaulin
function covered(len, w, free, cloth) { const h = hull(len, w, free, free * .6), s = new Shape(), k = hex(cloth), ridge = i => .55 * Math.sin((i + .6) / (h.n + 1.2) * Math.PI) + .75; for (let i = 0; i < h.n; i++) { const p = h.at(i), q = h.at(i + 1), a = p.y + ridge(i), b = q.y + ridge(i + 1), j = k.map(v => v * (i % 2 ? .94 : 1.02)); for (const m of [1, -1]) { const A = [p.x, p.y - .15, p.b * 1.02 * m], B = [q.x, q.y - .15, q.b * 1.02 * m], C = [q.x, b, 0], D = [p.x, a, 0]; m > 0 ? s.quad(A, B, C, D, j) : s.quad(B, A, D, C, j); } } const e = h.at(0); s.tri([e.x, e.y - .15, -e.b], [e.x, e.y - .15, e.b], [e.x, e.y + ridge(0), 0], k); return [h.geo, s.geo(), len]; }
// Træskibshavnen, read off the aerial photo: [pixel east, pixel south, length in pixels, kind, hull, 1 with the bow towards the south]. Kinds: 8 a ketch, 9 and 10 cutters with rusty and pale sails, 11 a fishing boat, 12 and 13 below blue and white tarpaulin, 5 and 7 as elsewhere
const BLACK = '#23282a', OAK = '#8a4c26', IVORY = '#eeece4', TEAL = '#2f5a55';
const WOODEN = [[160, 300, 100, 9, TEAL], [185, 340, 62, 11, TEAL], [217, 353, 68, 11, IVORY], [248, 365, 80, 10, '#8fa7b8'], [283, 370, 92, 9, IVORY], [308, 393, 78, 10, OAK], [346, 408, 76, 11, BLACK], [378, 420, 98, 9, OAK], [415, 437, 96, 10, IVORY], [455, 448, 106, 9, BLACK], [495, 460, 116, 10, BLACK], [540, 465, 152, 12, IVORY], [582, 487, 142, 8, IVORY], [675, 525, 166, 8, BLACK],
  [237, 497, 82, 9, OAK, 1], [272, 505, 72, 11, IVORY, 1], [307, 527, 90, 11, OAK, 1], [341, 545, 88, 5, IVORY, 1], [413, 585, 104, 9, OAK, 1], [459, 597, 76, 11, BLACK, 1], [493, 608, 76, 10, OAK, 1], [558, 670, 128, 13, IVORY, 1], [603, 677, 108, 13, IVORY, 1], [626, 692, 58, 12, IVORY, 1],
  [92, 885, 92, 9, OAK], [120, 905, 78, 10, IVORY], [165, 905, 118, 9, OAK], [237, 940, 120, 5, IVORY], [268, 970, 76, 10, IVORY], [298, 995, 72, 11, OAK], [335, 997, 100, 10, IVORY], [367, 1010, 100, 9, OAK], [397, 1038, 88, 13, IVORY], [490, 1090, 182, 13, IVORY, 1], [498, 980, 58, 11, IVORY],
  [745, 62, 90, 13, IVORY, 1], [772, 60, 74, 10, IVORY, 1], [798, 77, 82, 9, OAK, 1], [825, 80, 86, 10, IVORY, 1], [873, 118, 84, 9, OAK, 1], [940, 150, 158, 8, '#2d5a48', 1]];
const photo = (x, y) => { const a = (x - 75) * .125, b = (335 - y) * .125, c = Math.cos(-.023), s = Math.sin(-.023); return [932.7 + a * c - b * s, 1424.7 + a * s + b * c]; };

// what a marina is made of: jetties (slab, line), berths with boats (moor, berths) and the boats themselves, which launch() puts on the water in two parts, split by part(boat)
export function flotilla(pen, group, ships = false) {
  const y0 = WATER, wood = hex('#9d948a'), pale = hex('#cfd0cc'), dark = hex('#4a4d4f'), fleet = [];
  const slab = (x, y, a, len, w, z, h, col, lay = L.smooth) => pen.box([x, y0 + z, -y], [Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)], len, h, w, col, lay, 0, 1);
  const line = (a, b, w, col, lay) => slab((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]), w, -.1, .72, col, lay);
  const KINDS = [...SAILS.map(sail), ...SAILS.slice(0, 3).map(motor), skiff(), ...ships ? [gaffer(19, 2.6, 1.35, [[3.2, 18, 7.6], [-6, 13, 4.6]], '#6b3228'), gaffer(12, 1.75, 1, [[1.6, 11.5, 5.4]], '#7a3527'), gaffer(11, 1.6, .9, [[1.4, 12, 5]], '#d6cbb0', { hatch: '#c9bfa6' }), gaffer(8.6, 1.5, .95, [[1.6, 4.6, 1.8]], '#6b3228', { house: true, sprit: 0 }), covered(17, 2.4, 1.2, '#2b62a8'), covered(15, 2.2, 1.2, '#e4e6e4')] : []], lists = KINDS.map(() => []), PAINT = ['#f2f3f1', '#f2f3f1', '#f2f3f1', '#eceae2', '#f2f3f1', '#26395c', '#f2f3f1', '#7a2b2b', '#e9e3cf', '#31504a'];
  const moor = (kind, x, y, a, len, s, c) => { const k = KINDS[kind][2]; lists[kind].push({ x, y, a, s: len / k, c: c || PAINT[Math.floor(rnd(s, 5) * PAINT.length)], p: rnd(s, 6) * 6.28 }); };
  const choose = (s, share) => rnd(s, 1) < share ? 4 + Math.floor(rnd(s, 2) * 3) : Math.floor(rnd(s, 2) * 4);
  // berths along both sides, bow or stern to the jetty, with an empty one now and then
  const berths = (a, b, seed, { from = 2, to = 6, fill = .78, motors = .25, long = 9 } = {}) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (const m of [1, -1]) { let u = from; for (let i = 0; u < l - to; i++) { const s = seed * 100 + i * 2 + (m > 0 ? 1 : 0), len = long * (.78 + .36 * rnd(s, 3)) * (m > 0 ? .9 : 1.05), gap = len * .33 + .65; u += gap / 2; if (rnd(s, 4) < fill) { const o = 1.7 + len / 2, x = a[0] + d[0] * u - d[1] * o * m, y = a[1] + d[1] * u + d[0] * o * m, h = Math.atan2(d[0] * m, -d[1] * m) + (rnd(s, 7) - .5) * .12; moor(choose(s, motors), x, y, rnd(s, 8) < .7 ? h : h + Math.PI, len, s); } if (i % 2) { const q = a[0] + d[0] * (u + gap / 2) - d[1] * m * 1.3, r = a[1] + d[1] * (u + gap / 2) + d[0] * m * 1.3; slab(q, r, 0, .22, .22, .5, .55, dark, L.metal); } u += gap / 2; } } };
  const launch = part => {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32 }), top = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), c = new THREE.Color();
  // hulls and what stands on them, in two halves of the harbour so that one of them is often out of view
  KINDS.forEach(([hullGeo, topGeo], k) => { for (const half of [0, 1]) { const list = lists[k].filter(b => !!part(b) === !!half); if (!list.length) continue; const pair = [[hullGeo, paint], [topGeo, top]].map(([g, m]) => { const q = new THREE.InstancedMesh(g, m, list.length); q.castShadow = q.receiveShadow = true; group.add(q); return q; }); list.forEach((b, i) => pair[0].setColorAt(i, c.set(b.c))); fleet.push({ list, pair, sail: k < SAILS.length, mid: [list.reduce((s, b) => s + b.x, 0) / list.length, list.reduce((s, b) => s + b.y, 0) / list.length] }); } });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), Z = new THREE.Vector3();
  const set = (f, t) => { f.list.forEach((b, i) => { E.set(Math.sin(t * .9 + b.p) * .022, b.a, Math.sin(t * .7 + b.p * 1.7) * .009); M.compose(V.set(b.x, y0 + Math.sin(t * .8 + b.p) * .035, -b.y), Q.setFromEuler(E), Z.setScalar(b.s)); f.pair[0].setMatrixAt(i, M); f.pair[1].setMatrixAt(i, M); }); for (const m of f.pair) m.instanceMatrix.needsUpdate = true; };
  for (const f of fleet) { set(f, 0); for (const m of f.pair) { m.computeBoundingSphere(); m.boundingSphere.radius += 2; } }
  // they rock on the water where one can see it, and are not drawn from the old town
  return { group, count: lists.reduce((s, l) => s + l.length, 0), fleet, tick(t, camera) { for (const f of fleet) { const d = Math.hypot(camera.position.x - f.mid[0], camera.position.z + f.mid[1]), on = d < 850; for (const m of f.pair) m.visible = on; if (d < 260) set(f, t); } } }; };
  return { slab, line, moor, choose, berths, launch, wood, pale, dark };
}
export function boats(city, mat) {
  const group = new THREE.Group(), pen = new Pen(), { slab, line, moor, choose, berths, launch, wood, pale, dark } = flotilla(pen, group, true);
  JETTIES.forEach(([a, b], i) => { line(a, b, 2.3, wood, L.wood); berths(a, b, i + 1, { from: i < 2 ? 4 : 1.5, motors: i < 3 ? .55 : .15, long: i < 2 ? 10 : 9.2 }); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let u = 6; u < l; u += 11) slab(a[0] + (b[0] - a[0]) * u / l, a[1] + (b[1] - a[1]) * u / l, h, .26, .26, .62, 1.05, pale, L.metal); });
  MORE.forEach(([a, b], i) => { line(a, b, 2.4, wood, L.wood); if (!(i > 6 && i < 10)) berths(a, b, i + 41, { from: 1.5, to: 4, fill: .74, motors: i < 5 ? .3 : .12, long: 8.6 }); });
  SPINES.forEach(([a, b]) => line(a, b, 2.2, wood, L.wood));
  WOODEN.forEach(([x, y, l, kind, c, south], i) => moor(kind, ...photo(x, y), 1.12 + (rnd(i, 7) - .5) * .08 + (south ? Math.PI : 0), l * .125, 700 + i, c));
  HEADS.forEach(([a, b], i) => { line(a, b, 2.6, wood, L.wood); berths(b, a, i + 21, { from: 1, to: 2, fill: .85, motors: .9, long: 11 }); });
  { const a = Math.atan2(1, -1); QUAY.forEach(([x, y, len], i) => moor(choose(i + 500, .6), x, y, a, len, i + 500)); moor(5, 830, 961.5, .78, 10, 520); }
  PONTOONS.forEach(([x, y, a, len, w], i) => { const h = a * Math.PI / 180; slab(x, y, h, len, w, -.12, .6, pale, L.plaster); slab(x, y, h, len + .1, w + .1, .12, .12, dark); if (w > 2) { for (const u of [-.4, -.13, .13, .4]) slab(x + Math.cos(h) * u * len, y + Math.sin(h) * u * len, h, .18, w * .8, .48, .07, wood, L.wood); } }); // no boats beside them: the user had them taken away on 31 December 2026
  RAFTS.forEach(([x, y, a, len, w, green], i) => { const h = a * Math.PI / 180; slab(x, y, h, len, w, -.12, .55, pale, L.plaster); if (green) slab(x, y, h, len - .3, w - .3, .43, .1, hex('#6f7a4c'), L.grass); else { slab(x, y, h, len - .3, w - .3, .43, .03, wood, L.wood); slab(x + Math.cos(h) * len * .12, y + Math.sin(h) * len * .12, h, len * .42, w * .62, .46, i % 2 ? 1.9 : .9, i % 2 ? hex('#8a5a3c') : pale, i % 2 ? L.wood : L.plaster); } });
  for (const m of pen.tiles(mat, 90)) { m.castShadow = true; group.add(m); }
  return launch(b => b.y > 1062);
}
