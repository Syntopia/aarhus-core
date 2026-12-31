// Rømerhus at Sankt Clemens Bro (1896): red brick and pale stone, a cut-off corner to the bridge, a low dark roof with broad eaves, and a slate dome with a lantern over the front to the river.
// The outline is OpenStreetMap's. Heights and windows are judged from three pictures from the user, two on Wikimedia Commons and six on Mapillary; the dome's place is read on the aerial photo. The shops stand level with the bridge, the cafés below at the river. By rule: the northern side. The shops' names are left out.
import { workshop } from './workshop.js';
import { arch, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, face, flat, frame, grow, tools } from './marks/kit.js';
import { disc, turned } from './masonry.js';

const BRICK = hex('#b06a52'), STONE = hex('#d5cdba'), PALE = hex('#e2dbca'), DARK = '#2c3033', PANEL = hex('#9c4f3d'), ROOF = hex('#2f3236'), SLATE = hex('#565b61');
const WAY = 1.6, BELT = 6.2, EAVE = 17, F = [[6.75, 9], [10.15, 12.5], [13.75, 15.75]]; // the bridge's level, the ledge over the shops, the eaves, three storeys of windows
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), f = frame([43.58, 47.2], -.8111), K = (a, b, c, d) => t.kit(f(a, b), f(c, d)), O = [[0, 0], [31.6, 0], [34.2, 2.9], [30.2, 25.1], [27.5, 27.2], [-1.1, 25.9]];
  const front = (k, n, { river, plain, door, foot = -1.8 } = {}) => { const c = k.L / n, w = Math.min(2.15, c - 1.2);
    for (let i = 0; i < n; i++) { const u = c * (i + .5), sw = Math.min(2.4, c - .9);
      if (!plain) { const y0 = door ? WAY + .1 : WAY + (river ? .35 : -.35); k.win(u, door ? 2.3 : sw, y0, 5.1, { lit: null, cols: door ? 2 : 1, rows: 1, frame: DARK, deep: .35, bar: .09 }); shop.shopfront(k, u - sw / 2 - .1, u + sw / 2 + .1, y0 - .1, 5.2, -.37, (i * .17 + n * .1) % 1); }
      if (river) { k.win(u, sw, -1.05, .55, { lit: null, kind: 'low', cols: 2, rows: 1, frame: DARK, deep: .35, bar: .08 }); shop.cafefront(k, u - sw / 2 - .1, u + sw / 2 + .1, -1.15, 1.2, -.37, (i * .23) % 1); shop.awning(k, u - c / 2 + .15, u + c / 2 - .15, 1.65, hex('#b9ad98'), null, 2.1); }
    }
    k.wall([0, k.L, foot, BELT], STONE, L.stone); // each wall is cut by the openings drawn just before it
    for (let i = 0; i < n; i++) { const u = c * (i + .5);
      F.forEach(([a, b], j) => { k.win(u, w, a, b, { cols: 2, rows: 1, frame: DARK, deep: .3, bar: .1 }); k.ring([[u - w / 2, a], [u + w / 2, a], [u + w / 2, b], [u - w / 2, b]], [[u - w / 2 - .2, a - .16], [u + w / 2 + .2, a - .16], [u + w / 2 + .2, b + .3], [u - w / 2 - .2, b + .3]], 0, .11, PALE, L.stone);
        if (j < 2) { k.box(u - w / 2 - .2, u + w / 2 + .2, b + .3, F[j + 1][0] - .16, 0, .05, PANEL, L.brick); const m = Math.round(w / .34); for (let q = 0; q < m; q++) k.slab(arch(u - w / 2 + w * (q + .5) / m, w / m * .62, b + .42, F[j + 1][0] - .42, 'round'), .05, .1, hex('#c08066'), L.brick); } else k.slab([[u - .28, b + .1], [u + .28, b + .1], [u + .36, b + .62], [u - .36, b + .62]], .1, .24, PALE, L.stone); }); }
    k.wall([0, k.L, BELT, EAVE], BRICK, L.brick);
    for (let i = 0; i <= n; i++) { const u = c * i, a = Math.max(0, u - .32), b = Math.min(k.L, u + .32); k.box(a, b, BELT + .1, EAVE - .9, 0, .2, STONE, L.stone); k.box(a - .05, b + .05, 12.95, 13.2, 0, .34, PALE, L.stone); k.box(a - .05, b + .05, EAVE - 1.15, EAVE - .85, 0, .4, PALE, L.stone); for (let y = BELT + .5; y < 12.6; y += .72) k.box(Math.max(0, u - .56), Math.min(k.L, u + .56), y, y + .34, 0, .07, STONE, L.stone); }
    k.box(0, k.L, BELT - .65, BELT - .5, 0, .16, PALE, L.stone); k.box(0, k.L, BELT - .15, BELT + .12, 0, .36, PALE, L.stone); k.box(0, k.L, 9.55, 9.72, 0, .13, PALE, L.stone); k.box(0, k.L, 12.98, 13.25, 0, .24, PALE, L.stone); k.box(0, k.L, EAVE - .85, EAVE - .45, 0, .3, PALE, L.stone); for (let u = .35; u < k.L - .2; u += .8) k.box(u, u + .26, EAVE - .45, EAVE - .02, 0, .85, PALE, L.stone); };
  { const k = K(...O[0], ...O[1]); front(k, 9, { river: true }); k.box(0, k.L, 1.25, 1.55, 0, .16, PALE, L.stone); }
  { const k = K(...O[1], ...O[2]); front(k, 1, { door: true }); }
  { const k = K(...O[2], ...O[3]); front(k, 6, { foot: -.5 }); }
  yield;
  { const k = K(...O[3], ...O[4]); front(k, 1, { plain: true, foot: -.5 }); }
  for (const [a, b] of [[4, 5], [5, 0]]) { const k = K(...O[a], ...O[b]); t.rows(k, { floors: 5, y0: 0, h: 3.35, sill: 1, bay: 3.4, w: 1.4, wh: 1.9, cols: 2, rows: 3, frame: DARK, deep: .2 }); k.wall([0, k.L, -1.8, EAVE], hex('#b9a48c'), L.plaster); }
  // ---------- the roof: broad dark eaves, a low slope, a flat top round the yard ----------
  const r = O.map(p => f(...p)), out = grow(r, 1.05), knee = grow(r, -5), top = 19.4, yard = [[9.2, 18.6], [18.5, 18.6], [20.2, 17.4], [20.2, 11], [9.6, 11], [8.6, 12]].map(p => f(...p)).reverse();
  out.forEach((p, i) => { const j = (i + 1) % out.length, q = out[j]; face(shop.pen, V(p, EAVE + .1), V(q, EAVE + .1), V(knee[j], top), V(knee[i], top), ROOF, L.metal); face(shop.pen, V(q, EAVE - .02), V(p, EAVE - .02), V(r[i], EAVE - .02), V(r[j], EAVE - .02), hex('#3b3f43'), L.wood); const k = t.kit(p, q); k.box(0, k.L, EAVE - .1, EAVE + .14, -.05, .04, ROOF, L.metal); });
  flat(shop.pen, knee, top - .01, ROOF, L.metal, { holes: [yard] }); t.round(yard, k => k.wall([0, k.L, 6, top], hex('#cfc8ba'), L.plaster)); flat(shop.pen, [...yard].reverse(), 6, hex('#55575a'), L.plaster);
  // an iron cresting at the corner over the bridge
  { const a = f(27, 5.4), b = f(28.6, 7.6); for (let i = 0; i <= 8; i++) t.rod([a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8, top], [a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8, top + (i % 2 ? .7 : 1)], .025, DARK, 4); t.rod([...a, top + .6], [...b, top + .6], .03, DARK, 4); }
  // ---------- the dome over the river front ----------
  { const u = 15.8, k = K(u - 3.1, .15, u + 3.1, .15), W = 6.2, B = 20.2; k.wall([0, W, EAVE - .5, B], STONE, L.stone); for (const x of [.35, W - .35]) k.box(x - .35, x + .35, EAVE, B - .5, 0, .28, PALE, L.stone); k.box(1.2, W - 1.2, 17.9, 19, 0, .1, hex('#a89a80'), L.stone); k.box(-.2, W + .2, B - .5, B - .2, 0, .45, PALE, L.stone); k.slab([[-.3, B - .2], [W + .3, B - .2], [W / 2, B + 1.5]], -.4, .5, STONE, L.stone); k.strip([-.4, B - .15], [W / 2, B + 1.6], .22, 0, .65, PALE, L.stone); k.strip([W / 2, B + 1.6], [W + .4, B - .15], .22, 0, .65, PALE, L.stone); k.slab(disc(W / 2, B + .45, .45, 14), .5, .62, PALE, L.stone);
    for (const [a, b, c, d] of [[u + 3.1, .15, u + 3.1, 6.2], [u + 3.1, 6.2, u - 3.1, 6.2], [u - 3.1, 6.2, u - 3.1, .15]]) { const q = K(a, b, c, d); q.wall([0, q.L, EAVE - .5, B], STONE, L.stone); q.box(0, q.L, B - .5, B - .2, 0, .3, PALE, L.stone); }
    const c = f(u, 3.2), a = f.a + Math.PI / 4, q = Math.SQRT2; turned(shop.pen, c, [[3.35 * q, B - .2], [3.3 * q, B + .1], [3.05 * q, B + 1.5], [2.6 * q, B + 2.9], [1.95 * q, B + 4], [1.25 * q, B + 4.7], [1.2 * q, B + 4.75], [.9 * q, B + 4.95]], 4, a, SLATE, L.slate);
    for (let i = 0; i < 4; i++) { const h = f.a + i * Math.PI / 2, g = frame(c, h), kk = t.kit(g(-.75, -2.95), g(.75, -2.95)); kk.box(-.1, 1.6, B + 1, B + 2.3, -1.2, .1, PALE, L.stone); kk.slab(disc(.75, B + 2.35, .62, 16), -1.2, .14, PALE, L.stone); kk.pane(.38, 1.12, B + 1.98, B + 2.72, .16, .5); kk.ring(disc(.75, B + 2.35, .36, 14), disc(.75, B + 2.35, .5, 14), .14, .22, hex('#8d8f8c')); }
    t.slabOf(t.circle(c, 1.35, 8, f.a), B + 4.9, B + 5.1, '#7b8085', L.metal); for (let i = 0; i < 8; i++) { const h = f.a + i * Math.PI / 4; t.post([c[0] + 1.05 * Math.cos(h), c[1] + 1.05 * Math.sin(h)], B + 5.1, B + 7, .09, '#c9c4b6', L.stone); } turned(shop.pen, c, [[1.45, B + 7], [1.4, B + 7.25], [1, B + 7.7], [.45, B + 8.3], [.12, B + 9], [.03, B + 11]], 8, f.a, SLATE, L.metal); t.under(t.circle(c, 1.45, 8, f.a), B + 7, '#8a8d8e'); t.ball(c, B + 9.4, .16, '#8f949a'); }
  for (const [u, v] of [[25, 14], [5, 20]]) t.stack(f(u, v), top - .2, top + 1.6, { a: f.a, w: 1.1, d: .7, col: '#a5604a', lay: L.brick });
  yield { ...shop.finish(mat, 64), lamps: [] };
}
