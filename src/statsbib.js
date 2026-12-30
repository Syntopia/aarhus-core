// Statsbiblioteket, now Det Kgl. Bibliotek, round the foot of Bogtårnet (which src/uni.js draws): two long wings of greyish yellow brick under yellow tiles, two links between them and the reading room in the middle under ridges of glass.
// Outlines are OpenStreetMap's; roofs, links and the glass from the aerial photo. The southern front is judged from pictures on Wikimedia Commons (RhinoMind, Nils Jepsen; CC BY-SA) and Mapillary (tryl, CC BY-SA). By rule: the northern side, the spacing of the windows and where the ivy climbs.
import { workshop } from './workshop.js';
import { face, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V } from './shapes.js';
import { frame, rect, tools } from './marks/kit.js';

const BRICK = hex('#bfa878'), WALL = '#bfa878', TILE = '#c39a58', WHITE = '#eceae2', STONE = hex('#a9a498');
export function* build(city, mat, night) {
  const Z = 44.3, shop = workshop(city, night), { pen } = shop, t = tools(shop, Z), f = frame([-543.8, 1557], .3568), K = (a, b, c, d) => t.kit(f(a, b), f(c, d));
  const rf = { col: TILE, lay: L.pantile, over: .3, wall: WALL, trim: '#8d8064', thick: .16 }, big = { cols: 4, rows: 3, frame: WHITE, deep: .2, bar: .05, trim: '#a9a498', tw: .07, sill: '#a9a498' };
  // a wall of three storeys over a cellar; `skip` leaves room for something else
  const wall = (k, h, { bay = 3.6, w = 2, rows = [[1.9, 2], [5.3, 1.9], [8.7, 1.8]], cellar = true, skip = () => false, green = 0 } = {}) => { const n = Math.max(1, Math.floor((k.L - .8) / bay)), at = i => k.L / 2 + (i - (n - 1) / 2) * bay; for (let i = 0; i < n; i++) { const u = at(i); if (skip(u)) continue; if (cellar) k.win(u, 1.6, .1, .7, { cols: 2, rows: 1, frame: WHITE, deep: .2 }); for (const [y, wh] of rows) if (y + wh < h - .3) k.win(u, w, y, y + wh, big); } k.wall([0, k.L, -3, h], BRICK, L.brick); k.box(0, k.L, -3, .02, 0, .06, STONE, L.granite); k.box(0, k.L, h - .22, h, 0, .16, STONE, L.stone);
    if (green) for (let i = 0; i <= n; i++) { const u = k.L / 2 + (i - n / 2) * bay, r = Math.abs(Math.sin(u * 12.9 + k.L)); if (r > green || skip(u)) continue; const a = Math.max(.1, u - .75), b = Math.min(k.L - .1, u + .75), top = 5 + 6 * Math.abs(Math.sin(u * 4.7)); if (b > a) shop.ivy(k, a, b, 0, Math.min(h - .4, top), (x, y) => y < top - 1.5 * Math.abs(x - u) ? 1 : .25, 1); } };
  // ---------- the southern wing with the entrance ----------
  { const W = 78.4, D = 12.15, E = 11.9, m = 33; const k = K(0, 0, W, 0), door = u => Math.abs(u - m) < 4; k.win(m, 5, .1, 4.4, { cols: 4, rows: 2, frame: WHITE, deep: .5, lit: .9, bar: .1 }); k.win(m, 5, 5.3, 7.2, { ...big, cols: 8 }); k.win(m, 5, 8.7, 10.5, { ...big, cols: 8 }); wall(k, E, { skip: door, green: .7 }); k.box(m - 3, m + 3, 4.45, 4.75, 0, 1.3, hex(WHITE), L.smooth); t.text(k, 'DET KGL. BIBLIOTEK', m, 5, .4, { ink: '#3c3c38', o: .05 }); k.box(m - 3.2, m + 3.2, -.6, .08, 0, 2.4, STONE, L.granite);
    for (const u of [m - 6, m + 6]) { const p = f(u, -3); t.rod([...p, -.3], [...p, 9.5], .055, '#f2f1ec', 6, L.smooth); }
    wall(K(W, D, 0, D), E, { bay: 3.6 }); wall(K(0, D, 0, 0), E, { green: .9, w: 1.8 }); wall(K(W, 0, W, D), E, { green: .9, w: 1.8 });
    t.pitch(rect(f, 0, W, 0, D), E, E + 4.1, rf); t.stack(f(20, 7.6), E + 2, E + 5.4, { a: f.a, w: 1.6, d: .8, col: WALL, lay: L.brick }); t.stack(f(62, 7.6), E + 2, E + 5.4, { a: f.a, w: 1.6, d: .8, col: WALL, lay: L.brick }); }
  yield;
  // ---------- the northern wing ----------
  { const a = 7.4, b = 95.6, c = 27.8, d = 37.3, E = 12.3; wall(K(a, c, b, c), E, { w: 1.7, bay: 3.3 }); wall(K(b, d, a, d), E, { w: 1.7, bay: 3.3, green: .35 }); wall(K(a, d, a, c), E, { w: 1.5, bay: 3 }); wall(K(b, c, b, d), E, { w: 1.5, bay: 3 }); t.pitch(rect(f, a, b, c, d), E, E + 3.4, rf); for (const u of [30, 70]) t.stack(f(u, 31), E + 1.6, E + 4.6, { a: f.a, w: 1.4, d: .8, col: WALL, lay: L.brick }); }
  // ---------- the links, and the reading room between them ----------
  for (const [a, b] of [[21, 28.6], [49.7, 60.9]]) { const E = 9; wall(K(a, 27.8, a, 12.15), E, { cellar: false, rows: [[1.6, 2], [5.2, 2]], w: 1.8, bay: 3.1 }); wall(K(b, 12.15, b, 27.8), E, { cellar: false, rows: [[1.6, 2], [5.2, 2]], w: 1.8, bay: 3.1 }); t.pitch([f(b, 12.15), f(b, 27.8), f(a, 27.8), f(a, 12.15)], E, E + (b - a) * .38, { ...rf, over: .2, verge: .03, bare: [1, 1] }); }
  { const a = 28.6, b = 49.7, H = 7.4, G = hex('#b9c7c6'), F = '#e4e5e0', P = (u, v, y) => V(f(u, v), Z + y); t.top(rect(f, a, b, 12.15, 27.8), H, { col: '#6b6d6b', edge: 0 }); for (let i = 0; i < 5; i++) { const v = 13.7 + 2.55 * i, w = 1, u0 = a + 1.4, u1 = b - 1.4, y0 = H + .3, y1 = H + 1.25; t.round(rect(f, u0, u1, v, v + 2 * w), k => { if (k.L > 3) k.wall([0, k.L, H, y0], hex(F), L.smooth); else k.wall([[0, H], [k.L, H], [k.L, y0], [k.L / 2, y1], [0, y0]], hex(F), L.smooth); }); face(pen, P(u0, v, y0), P(u1, v, y0), P(u1, v + w, y1), P(u0, v + w, y1), G, L.smooth); face(pen, P(u1, v + 2 * w, y0), P(u0, v + 2 * w, y0), P(u0, v + w, y1), P(u1, v + w, y1), G, L.smooth); } }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
