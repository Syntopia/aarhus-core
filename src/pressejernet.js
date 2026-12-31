// The corner house at Mindebro, where Åboulevarden meets Skolegade: two wings of white plaster that run to a cut corner, a ground floor of tall arches with dark doors and lamps between them, a long black awning, and red tiles with a row of dormers on either side.
// The outline is OpenStreetMap's, the roof with its dormers from the aerial photo. Storeys, arches, windows and lamps are judged from seven pictures. By rule: the sides to the yard, tables and parasols, which are thinner on the ground than in summer. No name of the bars that change here.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, face, grow, rise, rnd, tools } from './marks/kit.js';
import { bowl, chair, menu, parasol } from './outside.js';
import { growth } from './hedge.js';
import { leafOf } from './trees.js';
const WHITE = hex('#e4e2da'), CREAM = hex('#cfc8b6'), BLACK = hex('#1d1f20'), FR = '#eef0ec', TILE = '#a5502f', E = 11.7, G = 4.75, TOP = 16;
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, rise(247, -146) + .1), { pen } = shop, green = [], bulbs = [], lamps = []; shop.own([1516018828], () => true); const DEEP = -.6;
  const R = [[236.3, -133.5], [232, -142], [249.8, -157.2], [254.4, -155.5], [255.7, -133.7], [245.3, -132.8], [244.4, -139.8]];
  t.round(R, (k, i) => {
    if (i < 1 || i > 3) { t.rows(k, { floors: 2, h: 3.45, y0: G, bay: 2.9, w: 1.1, wh: 1.9, sill: .8, rows: 3, frame: FR }); k.wall([0, k.L, DEEP, E], WHITE, L.plaster); return; }
    const corner = i === 2, n = corner ? 1 : i === 1 ? 8 : 7, c = k.L / n, w = corner ? 2.3 : 1.55, door = j => corner || j % 3 === 1;
    for (let j = 0; j < n; j++) { const u = c * (j + .5), y0 = door(j) ? .12 : .55, ys = 3.55 - (corner ? .35 : 0); k.win(u, w, y0, ys, { kind: 'round', cols: 2, rows: 3, frame: '#1e2223', lit: null, deep: .38, bar: .07 }); shop.cafefront(k, u - w / 2 - .1, u + w / 2 + .1, .1, ys + w / 2 + .05, -.42, rnd(j, i), j % 2 ? 'bar' : 'restaurant'); }
    k.wall([0, k.L, DEEP, G], CREAM, L.plaster); k.box(0, k.L, DEEP, .42, 0, .06, hex('#8d887c'), L.granite); k.box(-.05, k.L + .05, G - .1, G + .14, 0, .14, WHITE, L.plaster); if (corner) for (const s of [0, 1]) for (let q = 0; q < 1; q++) k.box(s ? k.L - .3 : 0, s ? k.L : .3, .4, G, 0, .1, CREAM, L.plaster);
    for (let j = 0; j <= n; j++) { const u = corner ? (j ? k.L - .55 : .55) : Math.min(k.L - .45, Math.max(.45, c * j)), P = (r, h, o) => k.at(u + r, h, o); for (const [a, b] of [[[-.17, .05], [0, .24]], [[0, .24], [.17, .05]]]) face(pen, P(0, 2.45, .06), P(0, 2.45, .061), P(b[0], 3.15, b[1]), P(a[0], 3.15, a[1]), hex('#4a3a2c'), L.metal); bulbs.push([...k.plan(u, .13), 3.2]); }
    for (let f = 0; f < 2; f++) for (let j = 0; j < (corner ? 1 : i === 1 ? 9 : 8); j++) { const m = corner ? 1 : i === 1 ? 9 : 8; k.win(k.L * (j + .5) / m, corner ? 1.9 : 1.12, G + .85 + f * 3.45, G + 2.85 + f * 3.45, { cols: corner ? 3 : 2, rows: 3, frame: FR, deep: .16, sill: '#d5d2c8' }); }
    k.wall([0, k.L, G, E], WHITE, L.plaster); k.box(-.1, k.L + .1, E - .35, E - .05, 0, .22, WHITE, L.plaster); if (corner) { k.box(.8, k.L - .8, G + 3.05, G + 3.75, 0, .05, hex('#d3d0c6'), L.plaster); return; }
    // the awning, in three lengths, with a string of lamps along its edge
    const m = 3, a = (k.L - 2.4) / m; for (let j = 0; j < m; j++) shop.awning(k, 1.2 + a * j + .06, 1.2 + a * (j + 1) - .06, 3.6, BLACK, null, 2.3); for (let u = 1.6; u < k.L - 1.4; u += 1.5) bulbs.push([...k.plan(u, 2.2), 2.5]);
    // tables along the wall
    for (let j = 0; j < n; j++) { if (door(j)) { if (j % 2) menu(t, k.plan(c * (j + .5) + 1.25, 2.6), Math.atan2(k.d[1], k.d[0]), {}); continue; } const u = c * (j + .5), p = k.plan(u, 1.35), h = Math.atan2(k.d[1], k.d[0]); t.post(p, 0, .72, .035, '#25282a', L.metal, .035, 6); t.post(p, .72, .75, .36, '#6d4b34', L.wood, .36, 14); t.post(p, 0, .02, .22, '#25282a', L.metal, .22, 10); for (const s of [-1, 1]) chair(t, k.plan(u + s * .72, 1.35), h + (s > 0 ? Math.PI : 0), { col: '#2c2a28', seat: '#6a5034' }); t.stop(...p, .6); }
    lamps.push([...k.plan(k.L * .3, 2.2), 3], [...k.plan(k.L * .75, 2.2), 3]); });
  yield;
  // ---------- the roof: two slopes that meet over the corner ----------
  { const o = grow(R, .38), W = (p, y) => V(p, t.z + y), P = [249.85, -150.95], w = [234.15, -137.75], e = [250.5, -133.25], K = hex(TILE), y = E - .28, q = (...c) => face(pen, ...c, K, L.pantile); q(W(o[1], y), W(o[2], y), W(P, TOP), W(w, TOP)); q(W(o[2], y), W(o[3], y), W(P, TOP), W(P, TOP)); q(W(o[3], y), W(o[4], y), W(e, TOP), W(P, TOP)); q(W(R[5], y), W(R[6], y), W(P, TOP), W(e, TOP)); q(W(R[6], y), W(R[0], y), W(w, TOP), W(P, TOP));
    face(pen, W(R[0], y), W(R[1], y), W(w, TOP), W(w, TOP), WHITE, L.plaster); face(pen, W(R[4], y), W(R[5], y), W(e, TOP), W(e, TOP), WHITE, L.plaster); for (let i = 1; i < 4; i++) { const k = t.kit(o[i], o[i + 1]); k.box(0, k.L, y - .16, y + .02, -.4, .04, hex('#d9d6cc'), L.smooth); }
    for (const [i, n] of [[1, 6], [3, 7]]) { const k = t.kit(R[i], R[i + 1]); for (let j = 0; j < n; j++) t.dormer(k, i === 1 ? 2.6 + j * 2.95 : k.L - 2 - j * 2.75, E + .75, { w: 1.35, h: 1.45, o: -1, deep: 2.1, col: '#e9e8e2', roof: '#b9bdbd', round: false }); } t.stack([240, -141], TOP - 1.6, TOP + 1.1, { a: -.7, w: 1.3, d: .7, col: '#9a4c33', lay: L.brick }); }
  yield;
  // ---------- on the pavement by the river: two large black parasols and planters ----------
  { const k = t.kit(R[1], R[2]), h = Math.atan2(k.d[1], k.d[0]); for (const u of [8.5, 14.5]) { const p = k.plan(u, 5.9); parasol(t, p, { r: 2.1, h: 2.45, col: '#26282b', n: 4, a: h + .785, solid: true }); for (const [a, b] of [[-1.1, -.9], [1.1, -.9], [-1.1, .9], [1.1, .9]]) { const c = k.plan(u + a, 5.9 + b); t.post(c, 0, .72, .035, '#25282a', L.metal, .035, 6); t.post(c, .72, .75, .36, '#6d4b34', L.wood, .36, 14); for (const s of [-1, 1]) chair(t, k.plan(u + a + s * .62, 5.9 + b), h + (s > 0 ? Math.PI : 0), { col: '#2c2a28', seat: '#6a5034' }); t.stop(...c, .6); } } for (const [u, o] of [[5.6, 7.6], [11.5, 7.6], [17.4, 7.6], [17.6, 4.6]]) bowl(t, green, k.plan(u, o), { r: .42, h: .6, col: '#4a3b30', tall: 1.9 }); }
  shop.group.add(...growth(green, leafOf(), true)); t.bulbs(bulbs, shop, { r: .07, bright: 4.5, col: '#ffcf8a' }); yield { ...shop.finish(mat, 48), lamps };
}
