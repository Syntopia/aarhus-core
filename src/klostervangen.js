// Klostervangen by Langelandsgade (about 1970): two tall slabs of flats in a grid of pale concrete, open galleries all along either side and closed ends, with upright fins that stand up over the roof.
// Outlines, heights and the huts on the roofs are OpenStreetMap's, the tall one 46.5 m with 16 storeys. The grid is judged from three pictures on Wikimedia Commons (RhinoMind, CC BY-SA) and four on Mapillary (jenspeterhansen, tryl, CC BY-SA). By rule: what stands behind the parapets, which flats have screens.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat, rnd } from './shapes.js';
import { frame, len, rect, rise, tools } from './marks/kit.js';

const CONC = hex('#aeaca4'), PALE = hex('#c3c1b9'), DEEP = hex('#8b8a84'), BACK = hex('#75736d'), BLUE = hex('#3f6b80'), FR = '#e3e2dc', H = 2.78;
export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen } = shop;
  // r: four corners, a long side first. The side of the galleries is drawn as real plates in front of a wall that stands back
  const slab = (r, floors, top, n) => {
    const Z = Math.max(...r.map(p => rise(...p))), t = tools(shop, Z), W = len(r[0], r[1]), D = len(r[1], r[2]), f = frame(r[0], Math.atan2(r[1][1] - r[0][1], r[1][0] - r[0][0])), K = (a, b, c, d) => t.kit(f(a, b), f(c, d)), B = 1.45, c = W / n, h = (top - 3.1) / (floors - 1), y = j => j ? 3.1 + (j - 1) * h : 0;
    for (const [side, k, edge] of [[0, K(0, B, W, B), K(0, 0, W, 0)], [1, K(W, D - B, 0, D - B), K(W, D, 0, D)]]) {
      for (let j = 1; j < floors; j++) for (let i = 0; i < n; i++) { k.win(c * (i + .5) - c * .16, c * .5, y(j) + .15, y(j) + 2.25, { cols: 2, rows: 1, frame: FR, deep: .1, bar: .07 }); k.win(c * (i + .5) + c * .3, c * .18, y(j) + .9, y(j) + 2.25, { cols: 1, rows: 1, frame: FR, deep: .1, bar: .07 }); }
      k.wall([0, W, 3.1, top], BACK, L.plaster); // the ground floor stands further back: blue walls, white doors
      { const g = k; for (let i = 0; i < n; i++) if (i % 2 === 0) g.win(c * (i + .5), 1, .1, 2.2, { cols: 1, rows: 1, frame: FR, deep: .12, bar: .1 }); g.wall([0, W, -2.5, 3.1], BLUE, L.plaster); }
      for (let j = 1; j < floors; j++) { const e = edge, v = y(j); e.box(0, W, v - .16, v + .02, -B, 0, CONC, L.plaster); e.box(0, W, v - .22, v + .95, -.12, .02, side ? CONC : PALE, L.plaster); t.back(e, 0, W, v, v + .95, -.12, DEEP, L.plaster); for (let i = 0; i < n; i++) if (rnd(i * 3.7 + side, j) < .1) e.box(c * i + .3, c * i + c * .55, v + .95, v + h - .3, -.5, -.44, hex(['#8d9aa0', '#a48d6c', '#6d7f73', '#b3a99a'][Math.floor(rnd(j, i) * 4)]), L.smooth); }
      for (let i = 0; i <= n; i++) { const u = Math.min(W - .11, Math.max(.11, c * i)); edge.box(u - .11, u + .11, -2.5, top + 1.05, -B, .14, PALE, L.plaster); } edge.box(0, W, top - .25, top + .25, -B, .05, PALE, L.plaster);
    }
    for (const k of [K(0, D, 0, 0), K(W, 0, W, D)]) { k.wall([0, D, -2.5, top + .25], CONC, L.plaster); for (let j = 1; j < floors; j++) k.box(0, D, y(j) - .015, y(j) + .015, 0, .012, DEEP, L.plaster); k.box(D / 2 - .012, D / 2 + .012, 0, top, 0, .012, DEEP, L.plaster); }
    t.top([f(0, 0), f(W, 0), f(W, D), f(0, D)], top + .22, { col: '#5b5e60', edge: .1, rim: '#8b8a84' }); return { t, f, W, D, K, Z };
  };
  // ---------- the tall one, 16 storeys ----------
  { const { t, f, W, D, K } = slab([[-627.2, 782], [-617.4, 768.5], [-568.7, 802.8], [-578.6, 816.5]].map((p, i, a) => a[(i + 1) % 4]), 16, 46.3, 16); for (const u of [5, 16, 27, 38, 49]) if (u < W - 4) t.slabOf(rect(f, u, u + 3.8, D * .45, D * .45 + 4), 46.4, 48.4, '#8f8d86', L.plaster); for (let u = 3; u < W - 3; u += 4.1) t.slabOf(rect(f, u, u + 2.6, D * .2, D * .34), 46.4, 47.2, '#a3a7a8', L.metal);
    // low porches on the southern side
    for (const u of [11, 27, 43]) { const r = rect(f, u, u + 3.4, -5.5, -.1); t.round(r, (k, i) => { if (i === 0) k.win(k.L / 2, 1.8, .1, 2.3, { cols: 2, rows: 1, frame: FR, deep: .2 }); k.wall([0, k.L, -2.5, 2.9], CONC, L.plaster); }); t.top(r, 2.9, { col: '#5b5e60', edge: .12, rim: '#a3a7a8' }); }
    // the small houses at its eastern end
    for (const [r, h, w] of [[[[-566.7, 805.5], [-565.3, 806.3], [-556.1, 812.9], [-564.9, 825], [-575.2, 817.6]], 7.3, 2], [[[-566.6, 799.8], [-563.6, 795.9], [-560.3, 798.7], [-562.9, 802.6]], 3.2, 1], [[[-568.7, 802.8], [-566.6, 799.8], [-562.9, 802.6], [-565.3, 806.3], [-566.7, 805.5], [-572.4, 813.6], [-575, 811.6]], 3.9, 1]]) { const s = tools(shop, Math.max(...r.map(p => rise(...p)))); s.round(r, k => { if (k.L > 4) s.rows(k, { floors: w, h: 3.4, sill: .7, w: 1.6, wh: 1.9, bay: 2.3, cols: 1, rows: 1, frame: '#4a5154', deep: .15 }); k.wall([0, k.L, -2.5, h], hex('#a9b4b8'), L.plaster); }); s.top(r, h, { col: '#5b5e60', edge: .2, rim: '#8d979b' }); } }
  yield;
  // ---------- the long one, 12 storeys ----------
  { const { t, f, W, D } = slab([[-646.5, 725.1], [-578.6, 627.2], [-564.1, 637.2], [-632.8, 734.7]], 12, 35.2, 32); for (let u = 6; u < W - 6; u += 11) t.slabOf(rect(f, u, u + 3.8, D * .45, D * .45 + 4.2), 35.3, 37.3, '#8f8d86', L.plaster); for (let u = 3; u < W - 3; u += 5.2) t.slabOf(rect(f, u, u + 2.6, D * .2, D * .34), 35.3, 36.1, '#a3a7a8', L.metal); }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
