// Ridehuset (1860) at Vester Allé: the barracks' riding hall, one long room of brick with crenellated corner turrets, friezes of small arches, a rose in each gable and a gate of oak.
// Outline and heights are OpenStreetMap's. The gables, the gate and the windows are judged from four pictures on Wikimedia Commons (RhinoMind, CC BY-SA 4.0) and four on Mapillary (beer119, 2025 and 2026, CC BY-SA). By rule: how many windows the long sides have.
import { workshop } from './workshop.js';
import { arch, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat } from './shapes.js';
import { tools } from './marks/kit.js';
import { arches, rose } from './masonry.js';

const BRICK = hex('#b4674a'), RIM = hex('#a05840'), PALE = '#c9b688', IRON = '#4a2f2a', GATE = hex('#5b2a2a'), PLINTH = hex('#a19f98'), SLATE = '#474b50';
const NE = [[-331.56, -314.2], [-350.98, -302.27]], SW = [[-377.18, -344.93], [-357.76, -356.86]], H = 8, TOP = 14;
export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen } = shop, t = tools(shop, 0);
  const win = (k, u, w, y0, ys, o = {}) => { k.win(u, w, y0, ys, { kind: 'round', cols: 4, rows: 6, frame: IRON, trim: PALE, tw: .24, tlay: L.brick, deep: .4, bar: .045, sill: '#8f8d86', ...o }); k.ring(arch(u, w + .5, ys - .2, ys, 'round'), arch(u, w + 1.1, ys - .2, ys, 'round'), 0, .13, RIM, L.brick); };
  // a door of planks below the panes of an arch
  const door = (k, u, w, h, ys, pattern) => { win(k, u, w, 0, ys, { sill: undefined, lit: .4, rows: pattern ? 8 : 7 }); k.box(u - w / 2, u + w / 2, 0, h, -.4, -.3, GATE, L.wood); k.box(u - w / 2, u + w / 2, h - .1, h + .16, -.4, -.24, hex('#3f1f1f'), L.wood); if (!pattern) { for (let i = -3; i <= 3; i++) k.box(u + i * w / 8 - .012, u + i * w / 8 + .012, .1, h - .1, -.3, -.285, hex('#3f1f1f')); return; }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const c = u + (i - 1) * w / 3, y = .15 + j * (h - .2) / 3, q = (h - .2) / 3; k.box(c - w / 6 + .1, c + w / 6 - .1, y + .12, y + q - .1, -.3, -.26, hex('#6b3434'), L.wood); for (const a of i === 1 ? [-.28, .28] : [0]) for (const b of [.33, .66]) k.box(c + a - .17, c + a + .17, y + q * b - .17, y + q * b + .17, -.26, -.2, GATE, L.wood); } for (const s of [-1, 1]) k.box(u + s * w / 6 - .015, u + s * w / 6 + .015, .05, h - .1, -.3, -.25, hex('#331818')); };
  // the gable: three blind arches, the rose, a frieze that climbs with the roof
  const gable = (k, gate) => { const m = k.L / 2, blind = 5; for (const s of [-1, 0, 1]) { const u = m + s * 6.35; if (gate && !s) door(k, u, 3.5, 4.4, 5.05, true); else if (!gate && s < 0) door(k, u, 1.7, 2.9, 4.2); else win(k, u, 1.7, 1.75, 4.2); }
    rose(k, m, 9.35, 1.2, { trim: PALE, tw: .26, frame: IRON, deep: .35 }); k.wall([[0, 0], [k.L, 0], [k.L, H], [m, TOP], [0, H]], BRICK, L.brick); k.ring(disc(m, 9.35, 1.46), disc(m, 9.35, 1.8), 0, .12, RIM, L.brick);
    // the arches stand out from the wall between them as shallow piers do
    for (const s of [-1, 0, 1]) { const u = m + s * 6.35, w = blind - (gate && !s ? 0 : .5), ys = gate && !s ? 5.35 : 4.9; k.ring(arch(u, w, .8, ys, 'round'), arch(u, w + .55, .8, ys, 'round'), 0, .16, BRICK, L.brick); }
    const y = u => H + (TOP - H) * (1 - Math.abs(u - m) / m) - .12; arches(k, 1.7, m, y, RIM, { step: .95, out: .24, high: .95 }); arches(k, m, k.L - 1.7, y, RIM, { step: .95, out: .24, high: .95 }); k.box(0, k.L, 0, .95, 0, .1, PLINTH, L.granite); if (gate) t.text(k, '1860', m, 7.75, .42, { ink: '#6d3b2c', o: .02 }); };
  const disc = (u, v, r) => Array.from({ length: 28 }, (_, i) => [u + r * Math.cos(i / 14 * Math.PI), v + r * Math.sin(i / 14 * Math.PI)]);
  gable(t.kit(...NE), true); gable(t.kit(...SW), false); yield;
  for (const [k, doors] of [[t.kit(SW[1], NE[0]), []], [t.kit(NE[1], SW[0]), [6, 7]]]) { const n = 8, a = 2.6, c = (k.L - 2 * a) / n; for (let i = 0; i < n; i++) { const u = a + c * (i + .5); doors.includes(i) ? door(k, u, 1.6, 2.9, 4.2) : win(k, u, 1.6, 2.1, 4.3); } k.wall([0, k.L, 0, H], BRICK, L.brick); k.box(0, k.L, 0, .95, 0, .1, PLINTH, L.granite); arches(k, 1.6, k.L - 1.6, H - .28, RIM, { step: .95, out: .24, high: .9 }); k.box(0, k.L, H - .28, H - .02, 0, .34, RIM, L.brick); }
  // a turret at each corner
  const ax = Math.atan2(NE[0][1] - SW[1][1], NE[0][0] - SW[1][0]); for (const p of [...NE, ...SW]) { const c = [-354.37, -329.57], l = Math.hypot(p[0] - c[0], p[1] - c[1]), o = [p[0] - (p[0] - c[0]) / l * .75, p[1] - (p[1] - c[1]) / l * .75], sq = s => t.circle(o, s * Math.SQRT2, 4, ax + Math.PI / 4), body = sq(1.05); t.round(body, k => { k.wall([0, k.L, 0, 9.7], BRICK, L.brick); k.box(0, k.L, 0, .95, 0, .12, PLINTH, L.granite); for (let i = 0; i < 4; i++) { const u = k.L * (i + .5) / 4; k.box(u - .13, u + .13, 8.75, 9.15, 0, .14, RIM, L.brick); k.box(u - .13, u + .13, 9.15, 9.45, 0, .27, RIM, L.brick); } k.box(-.3, k.L + .3, 9.45, 9.75, -.2, .3, RIM, L.brick); });
    const up = sq(1.36); t.round(up, k => { k.box(0, k.L, 9.75, 10, -.35, 0, BRICK, L.brick); for (let i = 0; i < 4; i++) { const u = .22 + (k.L - .44) * i / 3; k.box(u - .22, u + .22, 10, 10.45, -.35, 0, BRICK, L.brick); k.box(u - .25, u + .25, 10.45, 10.55, -.38, .03, PLINTH, L.stone); } }); flat(pen, up, 9.76, hex('#6d6a64'), L.stone); }
  // the roof and its three vents along the ridge
  { const [b, c] = NE, [d, a] = SW; const e = [Math.cos(ax) * .6, Math.sin(ax) * .6], to = (p, s) => [p[0] + e[0] * s, p[1] + e[1] * s]; t.pitch([to(a, 1), to(b, -1), to(c, -1), to(d, 1)], H, TOP, { col: SLATE, lay: L.slate, over: .35, verge: .78 /* its own gables stand behind the glass of the roses */, wall: '#b4674a', trim: '#8d9295' }); const g = s => [(a[0] + d[0]) / 2 + (b[0] + c[0] - a[0] - d[0]) / 2 * s, (a[1] + d[1]) / 2 + (b[1] + c[1] - a[1] - d[1]) / 2 * s]; for (const s of [.2, .5, .8]) { const r = t.circle(g(s), 1, 4, ax + Math.PI / 4), u = [Math.cos(ax), Math.sin(ax)], q = r.map(p => { const x = (p[0] - g(s)[0]) * u[0] + (p[1] - g(s)[1]) * u[1]; return [p[0] + u[0] * x * 1.6, p[1] + u[1] * x * 1.6]; }); t.round(q, k => k.rect(0, k.L, TOP - .8, TOP + .3, 0, hex('#33302e'), L.wood)); t.pitch(q, TOP + .3, TOP + .75, { col: SLATE, lay: L.slate, over: .25, wall: '#33302e', trim: '#33302e' }); } }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
