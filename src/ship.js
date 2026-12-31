// SHiP on Aarhus Ø (2018): a long house by the sea with four wings towards the marina, five storeys behind white balconies whose edges zigzag, each storey of a wing ending a little shorter than the one below.
// The outline is OpenStreetMap's. Storeys, the steps of the wings, balconies, screens and glass are judged from five pictures from the user and four panoramas on Mapillary. By rule: where each edge breaks, which bays have a screen, what stands on the roof.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat, frame, grow, len, rnd, tools } from './marks/kit.js';

const WHITE = hex('#e6e5e0'), STONE = hex('#6d706f'), FRAME = hex('#24282a'), GLASS = hex('#a9bcc0'), TIMBER = hex('#a07748'), ROOF = hex('#3c3e40');
const O = [[143.2, 0], [133.2, 93.4], [119.2, 88.1], [126.6, 14.9], [99.2, 15.5], [92.5, 76], [78.3, 70], [85, 15.2], [60.7, 15.8], [56.2, 59.5], [40.8, 52.9], [45.2, 14.8], [22.8, 15.5], [19, 41.9], [7, 36.8], [0, 0]], END = [[1, 0], [2, 3], [5, 4], [6, 7], [9, 8], [10, 11], [13, 12], [14, 15]];
const G = 3.7, S = 3.12, STEP = 3.1, y = k => k ? G + (k - 1) * S : 0; // the height of floor k; 5 is the roof
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), f = frame([1141.45, 1209.78], .7606);
  const plan = k => { const r = O.map(p => [...p]), s = Math.max(0, k - 1) * STEP; for (const [i, j] of END) { const l = len(O[i], O[j]); r[i] = [O[i][0] + (O[j][0] - O[i][0]) * s / l, O[i][1] + (O[j][1] - O[i][1]) * s / l]; } return r.map(p => f(...p)); };
  // the edge of floor k: straight pieces that swing out and in
  const edge = k => { const r = plan(k), e = []; r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = len(p, q), n = Math.max(1, Math.round(l / 7.5)), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; e.push(p); for (let j = 1; j < n; j++) { const o = (j + k) % 2 ? 1.35 : .1, s = l * (j + (rnd(j + i * 7, k) - .5) * .3) / n; e.push([p[0] + d[0] * s - d[1] * o, p[1] + d[1] * s + d[0] * o]); } }); return e; };
  for (let k = 1; k <= 5; k++) { const e = edge(k), h = y(k), last = k === 5, th = last ? .45 : .5; flat(shop.pen, e, h, last ? ROOF : hex('#b9b6ae'), L.plaster); t.under(e, h - .42, '#c4c2bb'); const low = grow(e, -.16);
    e.forEach((p, i) => { const j = (i + 1) % e.length, a = t.kit(p, e[j]); a.pen.quad([low[i][0], h - .42, -low[i][1]], [low[j][0], h - .42, -low[j][1]], a.at(a.L, h + th * .3, 0), a.at(0, h + th * .3, 0), a.N, [0, 0, a.L, 0, a.L, .6, 0, .6], WHITE, L.plaster, 0); a.box(0, a.L, h + th * .3 - .04, h + th * .3, -.14, 0, WHITE, L.plaster);
      if (!last) { a.rect(.05, a.L - .05, h + .16, h + 1.12, -.12, GLASS, L.smooth); t.back(a, .05, a.L - .05, h + .16, h + 1.12, -.14, hex('#9aadb2')); a.box(0, a.L, h + 1.12, h + 1.15, -.15, -.11, hex('#c9ced0'), L.metal); } }); if (k % 2) yield; }
  // the walls behind the balconies
  for (let k = 0; k < 5; k++) { const r = grow(plan(k + 1), -2.35), y0 = y(k), y1 = y(k + 1) - .42; t.round(r, (a, i) => { const n = Math.max(1, Math.round((a.L - .6) / 3.3)), c = (a.L - .6) / n; a.wall([0, a.L, y0, y1], STONE, L.slab); if (a.L < 2.5) return;
      for (let j = 0; j < n; j++) { const u = .3 + c * (j + .5), q = rnd(i * 13 + j, k), w = q < .3 ? c * .5 : c * .82, v0 = y0 + .08, v1 = y1 - .22; a.pane(u - w / 2, u + w / 2, v0, v1, .03, 1); for (const x of w > 2 ? [u - w / 2, u + w * (q - .5) * .4, u + w / 2] : [u - w / 2, u + w / 2]) a.box(x - .04, x + .04, v0, v1, .03, .09, FRAME, L.metal); a.box(u - w / 2, u + w / 2, v1 - .05, v1 + .04, .03, .09, FRAME, L.metal);
        if (k && (j + k) % 2 && j) for (let s = 0; s < 6; s++) a.box(.3 + c * j - .035, .3 + c * j + .035, y0 + .02, y0 + 1.95, .1 + s * .25, .3 + s * .25, TIMBER, L.wood); } }); if (k % 2) yield; }
  // on the roof: small dark boxes for lifts and air
  { const top = y(5); for (const [u, v] of [[12, 8], [30, 7], [50, 8], [70, 7], [92, 8], [112, 7], [132, 8], [11, 18], [49, 27], [87, 38], [128, 52]]) { const g = frame(f(u, v), f.a), r = [g(-1.6, -1.1), g(1.6, -1.1), g(1.6, 1.1), g(-1.6, 1.1)]; t.slabOf(r, top, top + 1.1, '#4a4d4f', L.metal); t.post(g(2.8, 0), top, top + .9, .35, '#55585a'); } }
  // planting in front of the ground floor, low and rough
  { const bush = []; for (let u = 4; u < 140; u += 1.5) bush.push([...f(u, -2.2 - rnd(u, 3) * 1.4), rnd(u, 4) * 6.28, .38 + rnd(u, 5) * .22]); t.reeds(bush, .05); }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
