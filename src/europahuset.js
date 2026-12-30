// Europahuset (1957, clad anew later) at Europaplads: concrete ends with square windows round a dark curtain of glass, a drawn-back top storey under a green copper edge, a glass ground floor.
// Outline and heights are OpenStreetMap's. Bays, the lift shaft's dark slot in the ends and the ground floor of today are judged from a picture on Wikimedia Commons (RhinoMind, CC BY-SA 4.0) and four on Mapillary (beer119, 2025 and 2026, CC BY-SA). Both long sides are taken to be alike. The shops' names are left out.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat } from './shapes.js';
import { tools } from './marks/kit.js';

const CONCRETE = hex('#c4bfb1'), JOINT = hex('#8f8c82'), PANEL = hex('#2f3438'), BAR = hex('#8b8d84'), DARK = hex('#1b1d1f'), GREEN = hex('#4f8f7b'), BAND = hex('#33504a');
export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen, B } = shop, t = tools(shop, 0), H = 37, G = 4.6, N = 11, S = (H - G) / N, r = B(109331291).r[0];
  t.round(r, k => { const long = k.L > 30, sq = (u, f, w = 1.25) => k.win(u, w, G + f * S + .85, G + f * S + 2.3, { cols: 1, rows: 1, frame: '#3a3f42', deep: .12, bar: .06 });
    if (long) { const e = 5.2, c = e / 2, n = 24, a = e, b = k.L - e, w = (b - a) / n; for (let f = 0; f < N; f++) for (const s of [0, 1]) for (let i = 0; i < 2; i++) sq(c * (i + .5) + s * b, f); for (const f of [0, N - 1]) for (let i = 0; i < n; i++) sq(a + w * (i + .5), f, .95);
      k.holes.push([[[a, G + S], [b, G + S], [b, H - S], [a, H - S]], .16]);
      for (let f = 1; f < N - 1; f++) { const y = G + f * S; k.rect(a, b, y, y + .95, -.14, PANEL, L.metal); for (let i = 0; i < n; i++) k.pane(a + w * i, a + w * (i + 1), y + .95, y + S, -.14, 1); for (const v of [y, y + .95]) k.box(a, b, v - .03, v + .03, -.14, -.05, BAR, L.metal); } for (let i = 0; i <= n; i++) k.box(a + w * i - .03, a + w * i + .03, G + S, H - S, -.14, -.03, BAR, L.metal); }
    else { const a = k.L * .4, b = k.L * .6; k.holes.push([[[a, G + S], [b, G + S], [b, H - .6], [a, H - .6]], .9]); k.rect(a, b, G + S, H - .6, -.9, DARK, L.smooth); for (let f = 1; f < N; f++) { const y = G + f * S; k.box(a, b, y - .12, y + .12, -.85, -.35, PANEL, L.metal); k.pane(a + .15, b - .15, y + .4, y + S - .3, -.86, 1); } }
    k.wall([0, k.L, G - .05, H], CONCRETE, L.plaster); for (let f = 0; f <= N; f++) for (const [a, b] of long ? (f > 1 && f < N - 1 ? [[0, 5.2], [k.L - 5.2, k.L]] : [[0, k.L]]) : (f > 1 ? [[0, k.L * .4], [k.L * .6, k.L]] : [[0, k.L]])) k.box(a, b, G + f * S - .025, G + f * S + .025, 0, .012, JOINT, L.smooth);
    // the ground floor: panes between slim posts, a dark green band above
    const n = Math.round(k.L / 2.05), w = k.L / n; for (let i = 0; i < n; i++) { shop.cafefront(k, i * w, (i + 1) * w, .25, 3.55, -.35, (i * .137 + k.L * .01) % 1); k.box(i * w - .04, i * w + .04, .1, 3.6, -.35, -.22, BAND, L.metal); } k.rect(0, k.L, 0, .25, -.33, DARK, L.granite); k.box(0, k.L, 3.55, 3.75, -.4, .02, BAND, L.metal); k.rect(0, k.L, 3.75, G, -.02, hex('#6f8580'), L.smooth); k.box(0, k.L, G - .14, G, -.3, .16, BAND, L.metal); if (long) t.text(k, 'EUROPAHUSET', k.L * (k.d[1] > 0 ? .62 : .38), 4.17, .62, { ink: '#e9e7de', font: '600 120px Georgia, serif', lamp: .6 }); });
  yield;
  // the storey on top, its roof reaching out over the eaves
  flat(pen, r, H - .01, hex('#5d5f60'), L.plaster); t.round(r, k => k.box(0, k.L, H - .05, H + .3, -.3, .03, CONCRETE, L.plaster));
  const up = B(231542854).r[0]; t.round(up, k => { const n = Math.max(3, Math.round(k.L / 1.9)), w = k.L / n; for (let i = 0; i < n; i++) { k.pane(i * w, (i + 1) * w, H + .7, H + 2.7, 0, 1); k.box(i * w - .04, i * w + .04, H, H + 2.7, 0, .06, DARK, L.metal); } k.rect(0, k.L, H, H + .7, 0, PANEL, L.metal); });
  const c = r.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]), lid = r.map(p => [c[0] + (p[0] - c[0]) * .985, c[1] + (p[1] - c[1]) * .965]); t.round(lid, k => { k.box(0, k.L, H + 2.7, H + 3.4, -.3, 0, GREEN, L.metal); for (let u = 0; u < k.L; u += .8) k.box(u - .02, u + .02, H + 2.7, H + 3.4, 0, .03, GREEN, L.metal); }); flat(pen, lid, H + 3.38, hex('#5b6b65'), L.metal); flat(pen, lid, H + 2.71, hex('#7f8a86'), L.smooth, { down: true });
  { const f = (u, v) => [c[0] + (r[1][0] - r[0][0]) / 49.2 * u + (r[2][0] - r[1][0]) / 14 * v, c[1] + (r[1][1] - r[0][1]) / 49.2 * u + (r[2][1] - r[1][1]) / 14 * v]; t.slabOf([f(-9, -2.5), f(4, -2.5), f(4, 2.5), f(-9, 2.5)], H + 3.4, H + 5, '#8f9290', L.metal); }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
