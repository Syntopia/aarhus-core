// Kunsthal Aarhus in the park at J.M. Mørks Gade (1917): low white walls under tall red tiled roofs with panes in them, a high portal between, an eight-sided pavilion with a lantern, and the new part of 1993 with its curved wall, four small pyramids of glass and a glazed entrance.
// Outlines are OpenStreetMap's; roofs and panes from the aerial photo. Heights and the fronts are judged from six pictures on Wikimedia Commons (RhinoMind, Orf3us, SilleKB, Amiel2014, Hans Christian Fredberg Knudsen; CC BY-SA and CC0). By rule: how the panes are divided. Posters and sculptures are left out.
import { workshop } from './workshop.js';
import { face, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, flat } from './shapes.js';
import { frame, rect, tools } from './marks/kit.js';
import { rooflight, turned } from './masonry.js';

const WALL = hex('#f2efe8'), FOOT = hex('#8d8a84'), TILE = '#b5583c', LEAD = '#8a9396', RED = '#8c2f27', E = 3.9;
export function* build(city, mat, night) {
  // u along the front from the south-east, v into the house
  const shop = workshop(city, night), { pen } = shop, t = tools(shop, 0), f = frame([-323.4, -108.4], 2.571), K = (a, b, c, d) => t.kit(f(a, b), f(c, d)), done = (k, h = E) => { k.wall([0, k.L, 0, h], WALL, L.plaster); k.box(0, k.L, 0, .3, 0, .06, FOOT, L.stone); }, roof = { col: TILE, lay: L.pantile, over: .3, trim: '#d8d3c6', thick: .14 };
  // ---------- the two wings, and the portal where they meet ----------
  for (const e of [[0, 0, 8.4, 0], [15.1, 0, 30.7, 0], [30.7, 0, 30.7, 11], [10.4, 16.5, 0, 16.5], [0, 16.5, 0, 0]]) done(K(...e));
  t.pitch([f(10.4, 0), f(10.4, 16.5), f(0, 16.5), f(0, 0)], E, 8.5, { ...roof, hip: 5 }); t.pitch([f(5.2, 0), f(30.7, 0), f(30.7, 11), f(5.2, 11)], E, 8.4, { ...roof, hips: [0, 5], bare: [1, 0] });
  rooflight(t, K(9, 0, 30.7, 0), E, 4.5 / 5.5, 7.4, 16.2, 2.2, 4.7, { n: 12, m: 2 }); rooflight(t, K(30.7, 11, 10.4, 11), E, 4.5 / 5.5, 6.4, 14.4, 2.4, 4.7, { n: 11, m: 2 }); { const k = K(0, 16.5, 0, 0); rooflight(t, k, E, 4.6 / 5.2, 4.8, 9.6, 2, 4.4, { n: 7, m: 2 }); rooflight(t, K(10.4, 0, 10.4, 16.5), E, 4.6 / 5.2, 7, 11.8, 2, 4.4, { n: 7, m: 2 }); }
  { const k = K(8.4, -.35, 15.1, -.35), m = k.L / 2, H = 6.6, P = hex('#dad5c8'); k.win(m, 1.7, .45, 2.75, { cols: 2, rows: 4, frame: RED, deep: .35, bar: .1, lit: .8 }); done(k, H); k.ring([[m - .95, .3], [m + .95, .3], [m + .95, 2.95], [m - .95, 2.95]], [[m - 1.25, .3], [m + 1.25, .3], [m + 1.25, 3.3], [m - 1.25, 3.3]], 0, .14, P, L.stone); k.box(m - 1.4, m + 1.4, 3.3, 3.5, 0, .28, P, L.stone); k.box(m - 1.5, m + 1.5, 0, .22, 0, 1.1, FOOT, L.granite); k.box(m - 1.3, m + 1.3, .22, .42, 0, .7, FOOT, L.granite); t.text(k, 'KUNST', m, 5.1, .82, { ink: '#3b3835', o: .05 });
    for (const s of [-1, 1]) { const u = m + s * 2.35; k.box(u - .16, u + .16, 2.5, 3.4, .14, .46, hex('#4d6257'), L.metal); k.box(u - .1, u + .1, 2.6, 3.3, .46, .47, hex('#e8dfb8')); k.box(u - .22, u + .22, 3.4, 3.5, .08, .52, hex('#3d5248'), L.metal); k.box(u - .03, u + .03, 3.5, 3.9, 0, .3, hex('#3d5248'), L.metal); }
    for (const [a, b, c, d] of [[15.1, -.35, 15.1, 5], [8.4, 5, 8.4, -.35]]) K(a, b, c, d).wall([0, 5.35, 0, H], WALL, L.plaster); t.pitch([f(8.4, -.35), f(15.1, -.35), f(15.1, 8), f(8.4, 8)], H, 9.4, { ...roof, over: .12, wall: '#e6e2d8', wlay: L.plaster, verge: .05 }); rooflight(t, k, H, 2.8 / 4.175, m - .85, m + .85, .7, 1.7, { n: 3 }); K(15.1, 8, 8.4, 8).wall([0, 6.7, E, H], WALL, L.plaster); for (const [a, b, c, d] of [[15.1, 5, 15.1, 8], [8.4, 8, 8.4, 5]]) K(a, b, c, d).wall([0, 3, E, H], WALL, L.plaster); }
  yield;
  // ---------- the pavilion with eight sides ----------
  { const c = [-344.5, -87.4], a = -.316; t.round(t.circle(c, 5.2, 8, a), k => { done(k, 4.3); k.box(0, k.L, 3.6, 3.75, 0, .1, WALL, L.plaster); }); turned(pen, c, [[5.5, 4.15], [2.1, 6.9]], 8, a, hex(TILE), L.pantile); turned(pen, c, [[2.15, 6.88], [2.15, 7.1], [0, 8.6]], 8, a, hex('#a9bcc0'), L.smooth); for (let i = 0; i < 16; i++) { const b = a + i * Math.PI / 8, r = i % 2 ? 2.15 * Math.cos(Math.PI / 8) : 2.15; t.rod([c[0] + r * Math.cos(b), c[1] + r * Math.sin(b), 7.12], [...c, 8.62], .035, LEAD, 4); } t.rod([...c, 8.6], [...c, 9.6], .04, LEAD); t.under(t.circle(c, 5.5, 8, a), 4.15, '#cfcabd'); }
  // ---------- the new part: a curved white wall, a dark flat roof, four pyramids of glass ----------
  const N = [[30.7, 10.4], [30.8, 16.6], [28.4, 19.2], [25.4, 21], [22.5, 22.2], [19.4, 22.8], [15.8, 23], [11.4, 23.3], [10.4, 16.5], [10.4, 10.4]].map(p => f(...p)), H = 4.35;
  t.round(N, (k, i) => { if (i > 7) return; if (i === 5 || i === 6 || i === 7) { const n = Math.max(2, Math.round(k.L / 1.15)), c = k.L / n; for (let j = 0; j < n; j++) k.win(c * (j + .5), c - .08, .12, 3.3, { cols: 1, rows: 2, frame: '#6f7d80', deep: .1, bar: .05, lit: .8 }); } done(k, H); });
  flat(pen, N, H - .08, hex('#474b4e'), L.plaster); t.round(N, (k, i) => { if (i < 8) k.box(0, k.L, H - .1, H + .18, -.28, .05, WALL, L.plaster); });
  for (let i = 0; i < 4; i++) { const u = 15.2 + i * 3.3, v = 17, r = rect(f, u - 1.35, u + 1.35, v - 1.35, v + 1.35), c = f(u, v), y = H + .35, top = y + 1.35; t.round(r, k => { k.wall([0, k.L, H - .1, y], hex(LEAD), L.metal); }); r.forEach((p, j) => { const q = r[(j + 1) % 4]; face(pen, V(p, y), V(q, y), V(c, top), V(c, top), hex('#9fb4b9'), L.smooth); t.rod([...p, y], [...c, top], .04, LEAD, 4); t.rod([...p, y], [...q, y], .04, LEAD, 4); for (const s of [.33, .67]) t.rod([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, y], [...c, top], .022, LEAD, 4); }); }
  // the glazed porch in front of the curve
  { const g = [[20.6, 22.9], [19.8, 24.7], [15.8, 25.2], [11.2, 25.1], [11.2, 23.2]].map(p => f(...p)).reverse(), y = 3.35; g.slice(0, -1).forEach((p, i) => { const k = t.kit(g[i + 1], p), n = Math.max(1, Math.round(k.L / 1.1)); for (let j = 0; j < n; j++) { k.pane(k.L * j / n, k.L * (j + 1) / n, .1, y, 0, .7); k.box(k.L * j / n - .03, k.L * j / n + .03, 0, y, -.03, .05, hex('#7d8a8d'), L.metal); } for (const v of [.05, 2.2, y - .06]) k.box(0, k.L, v, v + .07, -.03, .05, hex('#7d8a8d'), L.metal); }); const r = [...g].reverse(); flat(pen, r, y + .04, hex('#8fa3a8'), L.smooth); for (let i = 0; i < r.length - 1; i++) t.rod([...r[i], y + .05], [...r[i + 1], y + .05], .05, '#7d8a8d', 4); }
  // the small house in the yard
  { const r = [[-345.8, -128.8], [-348.5, -132.9], [-344.3, -135.7], [-341.6, -131.6]]; t.round(r, (k, i) => { if (i % 2 === 0) for (const u of [.25, .5, .75]) k.win(k.L * u, k.L / 4 - .15, .2, 2.5, { cols: 1, rows: 1, frame: '#33383b', deep: .1 }); k.wall([0, k.L, 0, 3.1], hex('#4a5053'), L.metal); }); t.top(r, 3.1, { col: '#54585a', edge: .1, rim: '#6f7577' }); }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
