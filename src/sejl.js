// Aarhus Internationale Sejlsportscenter (2015): raw concrete at the tip of Aarhus Ø, a band of concrete on slanting and upright columns before glass, a tall gate to the slipway, a roof that falls towards the land, and steps of timber up to its terrace.
// The outline is OpenStreetMap's. The roof's fall, columns, gate and steps are judged from four pictures from the user and six panoramas on Mapillary. By rule: what is behind the glass, where exactly each column stands.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, face, flat, frame, tools } from './marks/kit.js';
import { rail } from './masonry.js';

const RAW = hex('#b9b6ae'), DARK = hex('#8f8d87'), STEEL = '#5b6468', RED = '#c4392f', WOOD = '#a97f52';
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), f = frame([1176.6, 1409.18], 2.0547), h = ([u]) => u >= 40 ? 9.9 + (u - 40) * .095 : 5.3 + Math.max(0, u + 2) * .11; // the roof over a point
  // the hall itself, and the low part towards the land with a terrace on top
  const A = [[0, 0], [56.2, 0], [57.4, 21.2], [40.3, 17.9]], B = [[0, 0], [40.3, 17.9], [28.4, 47.1], [6.4, 38.3]], Z = [[0, 0], [6.4, 38.3], [-17.7, 28.7]], LOW = 4.3;
  const side = (p, q, { gate, brace = [], low, solid } = {}) => { const k = t.kit(f(...p), f(...q)), at = u => low ? LOW : h([p[0] + (q[0] - p[0]) * u / k.L, 0]), band = low ? 1 : 2.1, n = Math.max(1, Math.round(k.L / 3.9)), c = k.L / n; if (k.L < .4) return k;
    k.poly([[0, at(0) - band], [k.L, at(k.L) - band], [k.L, at(k.L) + .15], [0, at(0) + .15]], [], 0, RAW, L.plaster); k.poly([[0, 0], [k.L, 0], [k.L, .55], [0, .55]], [], 0, RAW, L.plaster); k.pen.quad(k.at(0, at(0) - band, -.7), k.at(k.L, at(k.L) - band, -.7), k.at(k.L, at(k.L) - band, 0), k.at(0, at(0) - band, 0), [0, -1, 0], [0, 0, k.L, 0, k.L, .7, 0, .7], DARK, L.plaster, 0); k.pen.quad(k.at(0, .55, 0), k.at(k.L, .55, 0), k.at(k.L, .55, -.7), k.at(0, .55, -.7), [0, 1, 0], [0, 0, k.L, 0, k.L, .7, 0, .7], RAW, L.plaster, 0);
    for (let i = 0; i < n; i++) { const a = c * i, b = a + c, y = Math.min(at(a), at(b)) - band, Y = Math.max(at(a), at(b)) - band; if (solid?.(i, n)) { k.poly([[a, .5], [b, .5], [b, at(b) - band], [a, at(a) - band]], [], 0, RAW, L.plaster); continue; }
      if (gate && a < gate[1] - .5 && b > gate[0] + .5) continue; k.pane(a, b, .55, Y + .05, -.7, 1); k.rect(a, b, .5, y, -.78, hex('#2c3133'), L.smooth); for (let v = 1.5; v < y; v += .95) k.box(a, b, v, v + .07, -.7, -.52, hex(STEEL), L.metal); k.box(a + c / 2 - .035, a + c / 2 + .035, .55, y, -.7, -.58, hex(STEEL), L.metal); k.box(a - .22, a + .22, .5, at(a) - band + .1, -.66, -.02, RAW, L.plaster); if (brace.includes(i)) k.slab([[a + .1, .55], [a + .55, .55], [b - .1, at(b) - band], [b - .55, at(b) - band]], -.5, -.05, RAW, L.plaster); if (brace.includes(-i - 1)) k.slab([[b - .55, .55], [b - .1, .55], [a + .55, at(a) - band], [a + .1, at(a) - band]], -.5, -.05, RAW, L.plaster); }
    if (gate) { const [a, b] = gate, w = Math.max(at(a), at(b)); k.poly([[a - 1.2, 0], [b + 1.2, 0], [b + 1.2, at(b + 1.2) - band + .05], [a - 1.2, at(a - 1.2) - band + .05]], [[[a, 0], [b, 0], [b, w - 1.5], [a, w - 1.5]].map(p => [p[0], Math.min(p[1], at(p[0]) - band)])], 0, RAW, L.plaster); for (let v = 0; v < w - 1.6; v += .5) k.box(a, b, v, v + .46, -.35, -.25, hex('#c5c3bd'), L.metal); for (const u of [a, b]) k.box(u - .06, u + .06, 0, w - 1.6, -.35, 0, DARK, L.plaster); }
    k.box(k.L - .25, k.L, 0, at(k.L) - band + .1, -.7, 0, RAW, L.plaster); k.box(0, .25, 0, at(0) - band + .1, -.7, 0, RAW, L.plaster); return k; };
  side(A[0], A[1], { brace: [0, -14] }); side(A[1], A[2], { brace: [0, -5] }); side(A[2], A[3], { gate: [5.5, 12.4], brace: [0] }); yield;
  side(A[3], B[2], { gate: [2, 8], brace: [-8] }); side(B[2], B[3], { solid: (i, n) => i > n - 3 }); 
  { const k = side(Z[1], Z[2], { low: true, solid: i => i !== 1 }); for (let u = 9; u < k.L - 2; u += .3) k.box(u, u + .13, .1, LOW - 1, 0, .12, RAW, L.plaster); t.text(k, 'AARHUS INTERNATIONALE SEJLSPORTSCENTER', k.L * .62, LOW - .5, .42, { ink: RED }); } side(Z[2], Z[0], { low: true, solid: i => i % 3 === 0 });
  // roofs
  for (const r of [A, B]) { const p = r.map(q => f(...q)); face(shop.pen, ...r.map((q, i) => V(p[i], h(q))), hex('#8d8c87'), L.plaster); } flat(shop.pen, Z.map(q => f(...q)), LOW, hex(WOOD), L.wood); { const k = t.kit(f(...Z[1]), f(...Z[0])); k.poly([[0, LOW], [k.L, LOW], [k.L, h([0]) + .15], [0, h([6.4]) + .15]], [], 0, RAW, L.plaster); for (let u = 4; u < k.L - 4; u += 5) { k.pane(u, u + 3.6, LOW + .1, h([0]) - .2, .03, 1); } }
  rail(t, [Z[1], Z[2], Z[0]].map(q => [...f(q[0] * .985, q[1] * .985), LOW]), { col: '#6b7174', h: 1.05, step: .9, bars: 2 });
  for (const [u, v] of [[12, 12], [24, 26], [36, 12], [48, 10], [18, 36]]) { const g = frame(f(u, v), f.a), y = h([u]); t.slabOf([g(-1.5, -1), g(1.5, -1), g(1.5, 1), g(-1.5, 1)], y - .3, y + .5, '#a9aba9', L.metal); }
  // the steps of timber up to the terrace, along the low part's western side
  { const k = t.kit(f(...Z[1]), f(...Z[2])), n = 25; for (let i = 0; i < n; i++) { const u = 1 + i * .3; k.box(u, u + .32, 0, LOW * (i + 1) / n, .15, 2.6, hex(WOOD), L.wood); } k.box(1 + n * .3, 1 + n * .3 + 1.6, LOW - .25, LOW, 0, 2.6, hex(WOOD), L.wood); k.box(1 + n * .3 + 1.4, 1 + n * .3 + 1.6, 0, LOW, .15, 2.6, hex(WOOD), L.wood); k.slab([[1, .9], [1 + n * .3, LOW + 1], [1 + n * .3 + 1.6, LOW + 1], [1 + n * .3 + 1.6, LOW], [1 + n * .3, LOW], [1, 0]], 2.55, 2.7, hex(WOOD), L.wood); }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
