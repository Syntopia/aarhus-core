// Ole Rømer Observatoriet (1911, by Anton Rosen): a low yellow house with a skirt of red tiles, and two silver domes.
// The plan is OpenStreetMap's, which has every part of it. Heights are judged from four pictures from the user. By rule: which way the slits point, the garden.
import { L, tools, C, rise, rect, frame, len, mid } from './kit.js';
import { V, face } from './kit.js';
import { skirt } from '../masonry.js';

const c = [-885, -3149], YELLOW = '#d9ae5a', TILE = '#b4532f', STONE = '#a09a8e', FELT = '#4d4c49', SILVER = '#a3aab0', WHITE = '#eceae2';
export default function* (w) {
  const Z = Math.max(rise(c[0] - 8, c[1] - 6), rise(...c)) + .05, t = tools(w, Z), f = frame(c, 0), P = l => l.map(([x, y]) => f(x, y));
  // half a ball of bent plates with a broad slit, on a ring
  const dome = (p, r, y, a, open = .5) => { const N = 24, M = 7, at = (i, j, R = r) => { const b = i / N * Math.PI * 2 + a, e = j / M * Math.PI / 2; return V([p[0] + R * Math.cos(e) * Math.cos(b), p[1] + R * Math.cos(e) * Math.sin(b)], Z + y + .35 + R * Math.sin(e) * .96); }; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = .9 + .14 * (i % 2); face(w.pen, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), C(SILVER).map(v => v * k), L.metal); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++) { const b = i / N * Math.PI * 2 + a, s = q => { const e = q / M * Math.PI / 2; return [p[0] + (r + .015) * Math.cos(e) * Math.cos(b), p[1] + (r + .015) * Math.cos(e) * Math.sin(b), y + .35 + (r + .015) * Math.sin(e) * .96]; }; t.bar(s(j), s(j + 1), .05, .05, '#d2d6d8'); }
    t.slabOf(t.circle(p, r + .1, 24), y - .1, y + .38, '#a3a9ac', L.metal);
    // the shutter: two ribs over the top, with a paler band between them
    const g = frame(p, a), e = (s, o, R) => [...g(R * Math.cos(s), o), y + .35 + R * Math.sin(s) * .97]; for (let i = 0; i < 12; i++) { const s0 = i / 12 * 2.1 + .12, s1 = (i + 1) / 12 * 2.1 + .12; for (const o of [-open, open]) t.bar(e(s0, o, r + .06), e(s1, o, r + .06), .1, .22, '#c9cfd2'); const q = [e(s0, -open, r + .05), e(s0, open, r + .05), e(s1, open, r + .05), e(s1, -open, r + .05)].map(v => [v[0], Z + v[2], -v[1]]); face(w.pen, ...q, C('#cfd4d6'), L.metal); } };
  const win = (k, u, a = .85, y = .95, h = 1.25) => k.win(u, a, y, y + h, { cols: 2, rows: 2, frame: WHITE, deep: .1, bar: .06 });
  // a wall of the house: dark foot, yellow plaster
  const wall = (k, h, col = YELLOW) => { k.wall([0, k.L, .45, h], C(col), L.plaster); k.box(0, k.L, -1.6, .45, -.05, .05, C(STONE), L.cobble); };
  // ---------- the large dome on its round drum ----------
  { const p = f(0, 9.5), r = t.circle(p, 4.15, 24, Math.PI / 24); t.round(r, (k, i) => { if (i === 6) k.win(k.L / 2, .8, .5, 2.6, { cols: 1, rows: 1, frame: '#3d4a40', deep: .15, lit: .2 }); wall(k, 3.35); k.box(0, k.L, .45, 1.1, 0, .03, C('#4b4844'), L.plaster); }); skirt(t, t.circle(p, 4.2, 24, Math.PI / 24), 3.3, 4.35, .42, { col: TILE, over: .16, trim: '#8d4a34' }); dome(p, 3.95, 4.35, 2.2); for (const q of [[0, 9.5]]) t.stop(...f(...q), 4.2); } yield;
  // ---------- the house: a flat roof with a skirt of tiles below it ----------
  { const body = P([[-6.4, -11.6], [7, -11.6], [7, 1.2], [1.9, 1.2], [1.9, 5.8], [-1.5, 5.8], [-1.5, 1.2], [-6.4, 1.2]]), E = 2.15, T = 3.55; t.round(body, (k, i) => { if (i === 0) { for (const u of [3.6, 6.7, 9.8]) win(k, u); } else if (i === 7) { k.win(9.6, .95, .46, 2.05, { cols: 1, rows: 1, frame: '#39463d', deep: .15, lit: .2 }); } else if (i === 1) win(k, 6.4); wall(k, E + .1); });
    const up = skirt(t, body, E, T, 1.15, { col: TILE, over: .3, trim: '#6d6a62' }); t.slabOf(up, T - .3, T, FELT, L.asphalt, '#8d8a82', L.plaster); t.top(up, T, { col: FELT, lay: L.asphalt, edge: .12, rim: '#77746c' });
    // windows in the tiles, a round light on the roof
    for (const [a, b, us] of [[0, 1, [3, 4.3, 9.2]], [7, 0, [3, 9]], [1, 2, [4]]]) { const k = t.kit(body[a], body[b]); for (const u of us) { const y = (E + T) / 2 - .05, s = 1.4 / 1.15, q = (du, dy) => [...k.plan(u + du, -(.58 + dy / s)), y + dy + .07], l = [q(-.4, -.45), q(.4, -.45), q(.4, .45), q(-.4, .45)]; face(w.pen, ...l.map(v => [v[0], Z + v[2], -v[1]]), C('#33434f'), L.smooth); for (let i = 0; i < 4; i++) t.bar(l[i], l[(i + 1) % 4], .08, .08, '#8b8f90'); } }
    t.ball(f(.5, -5), T, .55, '#dfe2df', L.smooth, 10); t.stack(f(4.6, -8), T, T + 1.1, { w: .8, d: .6, col: '#9a5a44', lay: L.brick });
    // the bays at the corners, with a small flat hat
    for (const [x, y, a] of [[-6.3, -11.5, Math.PI * 1.25], [6.9, -11.5, Math.PI * 1.75], [-6.3, 1.1, Math.PI * .75], [6.9, 1.1, Math.PI * .25]]) { const r = t.circle(f(x, y), 1.75, 8, a + Math.PI / 8); t.round(r, (k, i) => { const m = mid(...[r[i], r[(i + 1) % 8]]), out = (m[0] - c[0]) * (x > 0 ? 1 : -1) > 6.2 || (y < -5 ? m[1] < c[1] - 11.4 : m[1] > c[1] + 1.2); if (out) win(k, k.L / 2, .86, .95, 1.2); wall(k, 2.75); k.box(0, k.L, 2.5, 2.62, 0, .06, C(WHITE), L.smooth); }); t.slabOf(t.circle(f(x, y), 2.15, 8, a + Math.PI / 8), 2.72, 2.92, FELT, L.asphalt, '#8d8a82', L.plaster); t.under(t.circle(f(x, y), 2.15, 8, a + Math.PI / 8), 2.72, '#b9b4a4'); }
    // the round terrace to the west
    { const r = t.circle(f(-7.8, -5.3), 3.6, 20); t.round(r, k => wall(k, 1.05)); t.slabOf(t.circle(f(-7.8, -5.3), 3.9, 20), 1, 1.22, '#55534f', L.asphalt); } } yield;
  // ---------- the smaller dome on a square house whose tiled skirt sweeps out ----------
  { const p = f(14.2, -4.9), r = rect(f, 10.3, 18.1, -8.8, -1), E = 2.35; t.round(r, (k, i) => { if (i === 0 || i === 2) win(k, 2.1, .7, 1.1, .9); k.wall([0, k.L, .4, E + .1], C(WHITE), L.plaster); k.box(0, k.L, -1.6, .4, -.05, .1, C(STONE), L.cobble); for (let u = .15; u < k.L; u += .3) t.ball(k.plan(u, .1), .46, .12, i % 2 ? '#8d867a' : '#97917f', L.stone, 6); });
    const m = skirt(t, r, E, 3.4, 1.15, { col: TILE, over: .35, trim: '#6d6a62' }), o = t.circle(p, 3.05, 24, Math.PI / 24 - Math.PI * .75); // from the square to the round drum
    for (let i = 0; i < 24; i++) { const e = i => { const s = ((i % 24) + 24) % 24, n = Math.floor(s / 6), q = (s % 6) / 6; return [m[n][0] + (m[(n + 1) % 4][0] - m[n][0]) * q, m[n][1] + (m[(n + 1) % 4][1] - m[n][1]) * q]; }; const A = e(i), B = e(i + 1), a = t.circle(p, 3.05, 24, -Math.PI * .75)[i], b = t.circle(p, 3.05, 24, -Math.PI * .75)[(i + 1) % 24]; face(w.pen, V(A, Z + 3.4), V(B, Z + 3.4), V(b, Z + 4.35), V(a, Z + 4.35), C(TILE), L.pantile); }
    dome(p, 3.05, 4.4, 1.2, .42); t.stop(...p, 5.2); const l = rect(f, 6.8, 10.6, -6.6, -3); t.round(l, (k, i) => { if (i % 2 === 0) { win(k, 1.9, .8); wall(k, 2.25); } }); const u2 = skirt(t, l, 2.15, 3.2, 1, { col: TILE, over: .25, trim: '#6d6a62' }); t.slabOf(u2, 3, 3.22, FELT, L.asphalt); }
  // the path round it, lamps of old iron
  t.ribbon([[-14, -14], [-13, -4], [-8, 4], [-6.5, 9], [-4.5, 14.5], [0, 16.4], [5, 14.5], [9, 6], [20, 3]].map(p => f(...p)), 1.7, '#a39a86', L.asphalt, .19);
  yield;
}
