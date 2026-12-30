// Kommunehospitalet (from 1893 on): the red wings on Nørrebrogade with their tiled mansards, dormers, tall chimneys and open galleries to the garden.
// Outlines, the wings' and the galleries' places and all chimneys are OpenStreetMap's, heights from the city model. Storeys, windows, mansards, galleries and ivy are judged from seven pictures on Mapillary (tryl, CC BY-SA). By rule: how many windows a wall has. The other, later houses of the hospital are ordinary ones.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat } from './shapes.js';
import { frame, rect, tools } from './marks/kit.js';
import { mansard } from './masonry.js';
import { NAMED } from './named-plan.js';

const BRICK = hex('#8e4c3b'), WALL = '#8e4c3b', DARK = hex('#74392c'), WHITE = '#efede5', TILE = '#8d4632', STONE = hex('#8f897e');
export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen } = shop, f = frame([32.4, 1249.01], .3558), Z = 31.5, t = tools(shop, Z), K = (a, b, c, d) => t.kit(f(a, b), f(c, d)), S = 3.75, E = 12.9, Y = j => 1.5 + j * S;
  const wall = (t, k, { h = E, floors = 3, bay = 2.75, skip = () => false, low = -4 } = {}) => { const n = Math.max(1, Math.round((k.L - .8) / bay)), c = (k.L - .8) / n; if (k.L > 2) for (let j = 0; j < n; j++) { const u = .4 + c * (j + .5); if (!skip(j, n, -1)) k.win(u, 1.15, -.35, .75, { cols: 3, rows: 2, frame: WHITE, deep: .2 }); for (let i = 0; i < floors; i++) if (!skip(j, n, i)) k.win(u, 1.35, Y(i) + .85, Y(i) + 2.95, { kind: i === 0 ? 'low' : 'flat', cols: 3, rows: 5, frame: WHITE, deep: .16, bar: .055, sill: '#74392c' }); }
    k.wall([0, k.L, low, h], BRICK, L.brick); k.box(0, k.L, low, -.6, 0, .12, STONE, L.granite); k.box(0, k.L, 1.2, 1.4, 0, .1, DARK, L.brick); k.box(0, k.L, Y(1) + .3, Y(1) + .5, 0, .08, DARK, L.brick); k.box(0, k.L, h - .5, h, 0, .3, hex('#d6d0c2'), L.plaster); k.box(0, k.L, h - .75, h - .5, 0, .14, DARK, L.brick); };
  const roof = (r, o = {}) => mansard(t, r, E, 16.2, o.ridge || 20.2, { col: TILE, run: 1.5, over: .5, trim: '#d9d5ca', hip: o.hip ?? 4 });
  const dormers = (k, us) => { for (const u of us) t.dormer(k, u, E + .55, { w: 1.6, h: 1.75, o: -.2, deep: 1.6, col: WHITE, roof: TILE, round: false, cols: 3, rows: 3 }); };
  // ---------- the long wing with its pavilions; u from the end on Nørrebrogade, v towards the garden ----------
  { const a = K(0, -13.4, 102.3, -13.4), b = K(102.3, 0, 0, 0); wall(t, a, { skip: j => { const u = .4 + 2.747 * (j + .5); return u > 42.6 && u < 59.4; } }); wall(t, b, { skip: j => { const u = 102.3 - .4 - 2.747 * (j + .5); return u > 42.6 && u < 59.4 || u > 21 && u < 36 || u > 69.5 && u < 84.7 || u < 22 || u > 84; } }); wall(t, K(0, 0, 0, -13.4)); wall(t, K(102.3, -13.4, 102.3, 0)); roof(rect(f, 0, 102.3, -13.4, 0), { hip: 6.5 });
    dormers(a, [3.4, 8, 12.6, 17.2, 21.8, 26.4, 31, 35.6, 40.2, 62, 66.6, 71.2, 75.8, 80.4, 85, 89.6, 94.2, 98.8]); dormers(b, [3.4, 8, 12.6, 39.8, 66, 88, 94.3, 98.8]); }
  yield;
  { const lo = -14.9, hi = 15.3, r = rect(f, 43.4, 58.8, lo, hi); t.round(r, (k, i) => wall(t, k, { h: E, skip: (j, n) => i % 2 === 1 && (i === 1 ? .4 + 2.7 * (j + .5) < 15.6 : k.L - .4 - 2.7 * (j + .5) < 15.6) })); mansard(t, [r[1], r[2], r[3], r[0]], E + .02, 16.6, 21.2, { col: TILE, run: 1.5, over: .52, hip: 5 }); for (const i of [0, 1, 2, 3]) { const k = t.kit(r[i], r[(i + 1) % 4]); dormers(k, i % 2 ? (i === 1 ? [19, 23, 27] : [3, 7, 11]) : [4, 7.7, 11.4]); }
    const k = t.kit(r[0], r[1]), m = k.L / 2; k.rect(m - 1, m + 1, -1, 2.3, .03, hex('#4a3a2c'), L.wood); k.box(m - 1.5, m - 1, -1, 3, 0, .3, hex('#cfc8b8'), L.stone); k.box(m + 1, m + 1.5, -1, 3, 0, .3, hex('#cfc8b8'), L.stone); k.box(m - 1.7, m + 1.7, 3, 3.5, 0, .5, hex('#cfc8b8'), L.stone); k.box(m - 2, m + 2, -4, -1, 0, 1.5, STONE, L.granite); }
  // the two stair pavilions to the garden, with gables of their own
  for (const [a, b, lo, hi, s] of [[22, 35, -.2, 4.8, 25.6], [70.6, 83.6, -.2, 5.4, 73.7]]) { const r = rect(f, a, b, lo, hi); t.round(r, (k, i) => i && wall(t, k, { h: E + 1.2, bay: 3 })); t.pitch([f(b, hi), f(b, -9), f(a, -9), f(a, hi)].reverse(), E + 1.2, 20.6, { col: TILE, over: .5, wall: WALL, bare: [1, 0], verge: .35 }); const q = rect(f, s, s + 6.4, hi, hi + 2.3); t.round(q, (k, i) => i && wall(t, k, { h: 10.6, bay: 2.9 })); t.top(q, 10.6, { col: '#6f5a4e', edge: .2, rim: '#d6d0c2' }); }
  yield;
  // open galleries of three storeys between them: piers of brick, dark behind, rails
  for (const [a, b] of [[1, 22], [83.7, 101.3]]) { const D = 4.9, H = 11.9, k = K(b, D, a, D), n = Math.round((b - a) / 3.5), c = (b - a) / n; for (let i = 0; i < 3; i++) for (let j = 0; j < n; j++) k.holes.push([[[c * j + .42, Y(i) + .05], [c * (j + 1) - .42, Y(i) + .05], [c * (j + 1) - .42, Y(i) + 3.05], [c * j + .42, Y(i) + 3.05]], .4]); k.wall([0, k.L, -4, H], BRICK, L.brick); k.box(0, k.L, -4, -.6, 0, .12, STONE, L.granite); k.box(0, k.L, H - .4, H, 0, .25, hex('#d6d0c2'), L.plaster);
    for (let i = 0; i < 3; i++) { flat(pen, rect(f, a, b, 0, D - .4), Z + Y(i) + .04, hex('#8a8078'), L.plaster); flat(pen, rect(f, a, b, 0, D - .4), Z + Y(i) + 3.08, hex('#cfc8b8'), L.plaster, { down: true }); const q = K(b, .02, a, .02); q.rect(0, q.L, Y(i), Y(i) + 3.1, 0, hex('#a59a8c'), L.plaster); for (let j = 0; j < n; j++) { q.pane(c * (j + .5) - .9, c * (j + .5) + .9, Y(i) + .1, Y(i) + 2.6, .03, .7); for (const s of [-.9, 0, .9]) q.box(c * (j + .5) + s - .04, c * (j + .5) + s + .04, Y(i) + .1, Y(i) + 2.6, .03, .09, hex(WHITE)); for (const y of [.5, 1.02]) k.box(c * j + .42, c * (j + 1) - .42, Y(i) + y, Y(i) + y + .05, -.25, -.2, hex('#3a3f41'), L.metal); for (let u = c * j + .6; u < c * (j + 1) - .5; u += .3) k.box(u, u + .025, Y(i) + .05, Y(i) + 1.02, -.24, -.21, hex('#3a3f41'), L.metal); } }
    for (const e of [a, b]) { const w = e === a ? K(e, D, e, 0) : K(e, 0, e, D); w.wall([0, D, -4, H], BRICK, L.brick); } t.top(rect(f, a, b, 0, D), H, { col: '#6f5a4e', edge: .2, rim: '#d6d0c2' }); }
  // ivy on the end by the road
  { const k = K(0, 0, 0, -13.4); shop.ivy(k, .2, 13.2, -1, 11.5, (u, v) => { const j = (u - .4) / 2.52, q = Math.abs(j - Math.floor(j) - .5) * 2.52, y = (v + 2.25) % 3.75; return q < .85 && y > .7 && y < 3.05 ? 0 : v < 5 + 3.4 * Math.sin(u * .9 + 1) + 2 * Math.sin(u * 2.3) ? 1 : 0; }, 11); }
  yield;
  // ---------- the smaller wing nearer the road ----------
  { const g = frame([43.8, 1202.27], -1.2093), z = 28.7, T = tools(shop, z), G = (a, b, c, d) => T.kit(g(a, b), g(c, d)), e = 9.1, S2 = 3.75; const W = (k, o) => wall(T, k, { h: e, floors: 2, ...o }); W(G(0, 0, 34.7, 0), { skip: (j, n) => Math.abs(j - (n - 1) / 2) < 2.3 }); W(G(34.7, 12.95, 0, 12.95), { skip: (j, n) => Math.abs(j - (n - 1) / 2) < 2.3 }); W(G(0, 12.95, 0, 0)); W(G(34.7, 0, 34.7, 12.95)); T.pitch(rect(g, 0, 34.7, 0, 12.95), e, 14, { col: TILE, over: .5, hip: 5.5 });
    const r = rect(g, 11.4, 23, -1, 13.9); T.round(r, (k, i) => W(k, { h: e + 1.4, floors: i % 2 ? 0 : 2, bay: 2.9 })); T.pitch([r[1], r[2], r[3], r[0]], e + 1.4, 15.3, { col: TILE, over: .5, wall: WALL, verge: .35 }); for (const [a, b] of [[G(0, 0, 34.7, 0), u => u], [G(34.7, 12.95, 0, 12.95), u => u]]) for (const u of [3.2, 7.4, 27.3, 31.5]) T.dormer(a, b(u), e + .6, { w: 1.5, h: 1.3, o: -.75, deep: 2, col: WHITE, roof: TILE, round: false, cols: 3 }); }
  // every chimney of the map
  for (const id of NAMED.kommune.ids) { const b = shop.B(id); if (!b || b.a > 4 || !b.r) continue; const r = b.r[0], c = [(r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2], far = c[1] < 1210, T = tools(shop, far ? 28.7 : Z), l = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]), m = Math.hypot(r[2][0] - r[1][0], r[2][1] - r[1][1]); T.stack(c, far ? 11 : 16.5, far ? 16.4 : 22.6, { a: Math.atan2(r[1][1] - r[0][1], r[1][0] - r[0][0]), w: Math.max(.8, l), d: Math.max(.8, m), col: WALL, lay: L.brick }); }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
