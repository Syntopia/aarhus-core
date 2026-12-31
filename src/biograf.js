// Trøjborg Biograf (1941): red brick flats with white balconies over a cinema front: a broad grey-blue canopy, below it a lit strip with the day's films, and three openings between granite pillars, the last with red frames.
// Outline, height and the two passages beside it are OpenStreetMap's and the city model's. The front is judged from three pictures from the user and two on Mapillary; the films are made up. By rule: the back. No company's name or mark.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { frame, tools } from './marks/kit.js';
import * as A from './art.js';

const BRICK = hex('#8a4636'), GRANITE = hex('#7d7469'), PAINT = hex('#dcdcd6'), HOOD = hex('#3c4653'), WHITE = '#e9e8e2';
export function* build(city, mat, night) {
  const Z = 28.06, H = 17.3, shop = workshop(city, night), t = tools(shop, Z), f = frame([517.69, 1591.43], 1.4384), W = 25.5, D = 10.3, k = t.kit(f(0, 0), f(W, 0)), F = 3.9;
  // ---------- the flats ----------
  const flats = (q, back) => { const n = 8, c = q.L / n; for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const u = c * (i + .5), y = 5.4 + j * 2.95, wide = i % 4 === 1 || i % 4 === 2; if (wide && !back) { k.win(u, 2.1, y - .5, y + 1.55, { cols: 3, rows: 1, frame: WHITE, deep: .14, bar: .08 }); } else q.win(u, 1.35, y, y + 1.5, { cols: 2, rows: 1, frame: WHITE, deep: .14, bar: .08, sill: '#c9c5bb' }); if (wide && !back && i % 4 === 1) { const b = c * (i + 1); q.box(b - 2.7, b + 2.7, y - .75, y - .55, 0, 1.25, PAINT, L.plaster); q.box(b - 2.7, b + 2.7, y - .55, y + .35, 1.15, 1.25, PAINT, L.plaster); for (const x of [b - 2.7, b - .05, b + 2.6]) q.box(x, x + .1, y - .55, y + .35, 0, 1.2, PAINT, L.plaster); } } };
  flats(k); k.wall([0, W, F, H], BRICK, L.brick); // then the shop fronts to the right of the cinema
  for (const [u, w] of [[17.4, 2.7], [20.6, 2.7], [23.9, 2.3]]) { k.win(u, w, .5, 3.1, { lit: null, cols: 2, rows: 1, frame: '#5a544c', deep: .25 }); shop.shopfront(k, u - w / 2 - .1, u + w / 2 + .1, .4, 3.2, -.27, u * .07); }
  k.wall([15.4, W, 0, F], hex('#a29c90'), L.stone);
  // the cinema: two broad openings and a door in red
  k.win(3.4, 4.7, .06, 2.75, { lit: null, cols: 2, rows: 1, frame: '#8d8a80', deep: .5 }); shop.cafefront(k, .9, 5.9, 0, 2.85, -.52, .42, 'cafe'); k.win(8.9, 3.3, .06, 2.75, { cols: 4, rows: 1, frame: '#b9b2a2', deep: 1.1, lit: 1 }); k.win(13.3, 2.9, .06, 2.75, { cols: 2, rows: 1, frame: '#8c3a24', deep: .45, bar: .16, lit: .8 });
  k.wall([0, 15.4, 0, F], GRANITE, L.granite); for (const u of [6.45, 11.2]) { k.box(u - .45, u + .45, .75, 2.35, .02, .1, hex('#c9c6bc'), L.metal); k.rect(u - .38, u + .38, .82, 2.28, .105, hex(u < 8 ? '#6d3a4a' : '#2f5866'), L.smooth); }
  { const a = .5, b = 14.9, y = 2.85, h = 1.05; k.box(a - .08, b + .08, y - .06, y + h + .06, 0, .3, hex('#5b5d5e'), L.metal); shop.decal(k, A.canvas(2048, 150, (g, w, h) => { g.fillStyle = '#f6eebf'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8cf9c'; for (const v of [.34, .67]) g.fillRect(0, h * v, w, 2); g.fillStyle = '#1c1b19'; g.font = '700 78px "Arial Narrow", Arial'; g.textBaseline = 'middle'; [['SOMMER VED BUGTEN', .04], ['NATBUSSEN 2', .43], ['HAVNENS LYS', .73]].forEach(([s, x]) => g.fillText(s, w * x, h * .52, w * .29)); }), a, b, y, y + h, .31, { lamp: 1.7, day: .45 });
    // the canopy: a deep box whose front leans outwards
    const y0 = 4.15, y1 = 5.05, P = (u, v, o) => k.at(u, v, o), O = 1.9; k.box(0, 15.4, y1 - .06, y1, 0, O + .25, HOOD, L.metal); k.pen.quad(P(0, y0, O - .15), P(15.4, y0, O - .15), P(15.4, y1, O + .25), P(0, y1, O + .25), k.N, [0, 0, 15, 0, 15, 1, 0, 1], HOOD, L.metal, 0); k.box(0, 15.4, y0 - .02, y0 + .04, 0, O - .15, hex('#c9c0a6'), L.wood); for (const u of [0, 15.32]) k.box(u, u + .08, y0, y1, 0, O, HOOD, L.metal); for (let u = 1.4; u < 15; u += 2.5) { k.box(u - .09, u + .09, y0 - .3, y0 - .12, O - .45, O - .2, hex('#22252a'), L.metal); } t.text(k, 'TRØJBORG BIOGRAF', 7.7, 4.62, .62, { ink: '#f2f3f4', o: O + .2, lamp: 1.8 });
    t.bulbs(Array.from({ length: 6 }, (_, i) => [...k.plan(1.4 + i * 2.5, O - .5), y0 - .28]), shop, { r: .09, bright: 5 }); }
  yield;
  { const q = t.kit(f(W, D), f(0, D)); flats(q, 1); for (let i = 0; i < 6; i++) q.win(2.2 + i * 4.2, 1.4, 1.2, 2.7, { cols: 2, rows: 1, frame: WHITE, deep: .14 }); q.wall([0, W, -.6, H], BRICK, L.brick); }
  for (const [a, b] of [[f(W, 0), f(W, D)], [f(0, D), f(0, 0)]]) t.kit(a, b).wall([0, D, -.6, H], BRICK, L.brick);
  for (const q of [k, t.kit(f(W, D), f(0, D))]) q.box(0, W, H - .3, H, 0, .35, PAINT, L.plaster); t.pitch([f(0, 0), f(W, 0), f(W, D), f(0, D)], H, H + 2.7, { col: '#8c4634', lay: L.pantile, over: .35, wall: '#8a4636', wlay: L.brick, verge: .1 }); for (const u of [6, 19]) t.stack(f(u, D / 2), H + 1.8, H + 3.9, { a: f.a, w: 1, d: .7, col: '#8a4636', lay: L.brick });
  yield { ...shop.finish(mat, 64), lamps: [[...k.plan(4, 2.4), Z + 3.6], [...k.plan(11, 2.4), Z + 3.6]] };
}
