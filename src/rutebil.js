// Aarhus Rutebilstation: narrow pale islands between the bays, each with a steel rail, a pad of studs edged in yellow at the end where people cross, a number, and tall masts whose wires carry rows of small lamps. The waiting house is a low curved wedge of glass under a flat dark roof.
// The islands, bays, terminal and its covered walk are OpenStreetMap's, checked on the aerial photo; the numbers are the real ones. Rails, pads, masts and wires are judged from five pictures from the user; which island has a mast is by rule. The buses are life.js's.
import * as THREE from 'three';
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { grow, len, mid, tools } from './marks/kit.js';
import * as A from './art.js';

const STEEL = '#a9aeb1', YELLOW = hex('#d9a52c'), WHITE = hex('#d8d8d2');
// each island: the end where people cross, the other end, the bay it serves, and 1 where a mast stands
const ISLES = [[79.3, -486.6, 91.4, -461.4, 1, 1], [85.1, -484.4, 98.6, -457.8, 2], [92.2, -482.2, 106.2, -454.4, 3, 1], [99.4, -479.2, 114.4, -450.4, 4], [106.6, -476.6, 122.3, -446.6, 5, 1], [113.7, -473.9, 129.6, -443.2, 6], [120.7, -471.4, 137.3, -439.6, 7, 1], [128.1, -468.6, 144, -437.8, 8], [135.6, -465.9, 149.3, -440, 9, 1], [142.8, -462.6, 146.8, -456.6, 10],
  [60.2, -454.4, 78.5, -460.6, 12, 1], [66.1, -451.2, 85.6, -457.8, 13], [70, -447.2, 92.3, -454.7, 14, 1], [74.8, -443.4, 99, -451.6, 15], [79.6, -439.6, 105.4, -448.5, 16, 1], [84.3, -435.7, 111.9, -445.4, 17], [91.2, -428.6, 122.4, -440.4, 19, 1]];
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), lamps = [], bulbs = [], tips = [], flags = [];
  for (const [ax, ay, bx, by, n, mast] of ISLES) { const a = [ax, ay], b = [bx, by], l = len(a, b), k = t.kit(a, b), q = (u, o) => k.plan(u, o), y = .125;
    // the pad: yellow edge, pale studs in rows
    k.box(.2, 3.2, y - .02, y + .012, -.72, .72, YELLOW, L.smooth); k.box(.32, 3.08, y, y + .02, -.6, .6, hex('#bdb8ab'), L.slab); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) k.box(.5 + i * .32, .68 + i * .32, y + .02, y + .032, -.48 + j * .27, -.36 + j * .27, WHITE, L.smooth); for (const s of [-1, 1]) k.box(3.2, l * .8, y - .02, y + .01, s * .82 - .05, s * .82 + .05, YELLOW, L.smooth);
    // the rail, in two pieces with a gap
    for (const [u0, u1] of [[3.8, l * .55 - .7], [l * .55 + .7, l - 2.2]]) { if (u1 - u0 < 1) continue; const c = Math.max(1, Math.round((u1 - u0) / 1.7)); for (let i = 0; i <= c; i++) t.post(q(u0 + (u1 - u0) * i / c, 0), y, 1.12, .028, STEEL, L.metal); for (const h of [.42, .76, 1.1]) t.rod([...q(u0, 0), h], [...q(u1, 0), h], h > 1 ? .032 : .018, STEEL, 5); shop.block.push(...Array.from({ length: Math.ceil((u1 - u0) / .7) }, (_, i) => [...q(u0 + i * .7, 0), .22])); }
    if (mast) { const p = q(l * .55, .1), e = q(l - 1.2, 0); for (const m of l > 22 ? [p, e] : [p]) { t.post(m, 0, 9.2, .13, '#c2c7ca', L.metal, .08); shop.block.push([...m, .2]); tips.push(m); } }
    flags.push([q(3.5, .35), n, k.d]); t.post(q(3.5, .35), 0, 3, .035, STEEL, L.metal); }
  yield;
  // wires from mast to mast, sagging a little, with lamps hanging along them
  const pairs = []; tips.forEach((a, i) => tips.map((b, j) => [len(a, b), j]).filter(([d, j]) => j !== i && d < 33).sort((p, q) => p[0] - q[0]).slice(0, 3).forEach(([, j]) => { if (!pairs.some(([p, q]) => p === j && q === i)) pairs.push([i, j]); }));
  for (const [i, j] of pairs) { const a = tips[i], b = tips[j], d = len(a, b), n = Math.max(3, Math.round(d / 4)), p = s => [...mid(a, b, s), 8.9 - 4 * s * (1 - s) * d * .022]; for (let m = 0; m < n; m++) t.rod(p(m / n), p((m + 1) / n), .012, '#3a3d3f', 3); for (let m = 1; m < n; m += 1) { const c = p(m / n); t.slabOf(t.circle(c, .17, 6), c[2] - .16, c[2] - .06, '#8f9598', L.metal); bulbs.push([c[0], c[1], c[2] - .2]); if (m % 3 === 1) lamps.push([c[0], c[1], c[2] - .2]); } }
  t.bulbs(bulbs, shop, { r: .11, bright: 5, col: '#fff0d2' });
  // dashes along both sides where people cross
  for (const [a, b] of [[[76.5, -489.4], [147, -464.8]], [[74.2, -491.6], [146, -467.2]], [[57.6, -453.6], [92, -427.2]], [[55.4, -452], [89.4, -425.6]]]) { const k = t.kit(a, b); for (let u = 0; u < k.L; u += 1.5) k.box(u, u + .8, .012, .022, -.11, .11, WHITE, L.smooth); }
  // the numbers on one sheet: blue plates, white figures
  { const tex = A.canvas(1024, 128, (g, W, H) => flags.forEach(([, n], i) => { const w = W / 20, x = i * w; g.fillStyle = '#1d6fb0'; g.fillRect(x, 0, w, H); g.fillStyle = '#e8b52a'; g.fillRect(x, H * .72, w, H * .28); g.fillStyle = '#fff'; g.font = '700 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + w / 2, H * .37); })), P = [], T = [], I = [];
    flags.forEach(([p, , d], i) => { const m = [-d[1], d[0]]; for (const s of [1, -1]) { const o = P.length / 3, u = i / 20, v = (i + 1) / 20; for (const [a, h, x, z] of [[0, 2.35, 0, 0], [2, 2.35, 1, 0], [2, 3, 1, 1], [0, 3, 0, 1]]) { P.push(p[0] + m[0] * (a ? .52 : .04) + d[0] * s * .012, h, -(p[1] + m[1] * (a ? .52 : .04) + d[1] * s * .012)); T.push(u + (v - u) * (s > 0 ? x : 1 - x), z); } I.push(...(s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(j => j + o)); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); shop.group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: .5 }))); }
  yield;
  // ---------- the waiting house ----------
  { const b = shop.B(51265475), r = (b.r?.[0] || b.w.map(w => [w[0], w[1]])).map(p => [p[0], p[1]]), H = 4.3; const area = r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (area < 0) r.reverse();
    t.round(r, k => { const n = Math.max(1, Math.round(k.L / 1.9)), c = k.L / n; for (let i = 0; i < n; i++) k.win(c * (i + .5), c - .16, .3, H - .55, { cols: 1, rows: 2, frame: '#6f767a', deep: .12, bar: .05, lit: 1 }); k.wall([0, k.L, 0, H], hex('#8b9194'), L.metal); }); const o = grow(r, .9); t.slabOf(o, H, H + .35, '#cfd3d4', L.metal); t.under(o, H, '#dcdedb'); t.top(grow(r, .6), H + .35, { col: '#33383b', edge: .12, rim: '#8b9194' });
    for (const [x, y] of [[50, -466], [58, -474], [62, -480], [47, -461]]) t.slabOf(t.circle([x, y], .9, 8), H + .4, H + 1.1, '#9a9fa1', L.metal); }
  // the covered walk along its round side
  { const line = [[73.6, -483], [72, -478.9], [70.7, -476.3], [67.9, -471.8], [64.6, -467.4], [60.6, -463.4], [57, -460.4], [51.8, -457.1], [48.2, -455.5]]; for (let i = 0; i + 1 < line.length; i++) { const k = t.kit(line[i], line[i + 1]); k.box(-.1, k.L + .1, 3.2, 3.38, -1.6, 1.6, hex('#c8cccd'), L.metal); const p = k.plan(0, 1.2); t.post(p, 0, 3.2, .06, STEEL); shop.block.push([...p, .12]); } }
  yield { ...shop.finish(mat, 64), lamps };
}
