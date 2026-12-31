// Jægergårdsgade, the northern side from Hallssti to Helgolandsgade: two rows of small town houses in many colours with cafés, bars and shops below, each with a door, an awning and room behind the glass of its own; tables of rattan, black boxes with ivy and heather, menus and coloured bulbs along the pavement.
// The outlines of the two blocks are OpenStreetMap's. The map does not say where one house ends and the next begins: how the rows are shared out, storeys, colours and shopfronts follow nine pictures of the street, but which house stands where is by rule. The names on the signs only say what is sold. The southern side is the outer town's.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { frame, rect, rise, rnd, tools } from './marks/kit.js';
import { bowl, cafe, chair, menu } from './outside.js';
import { growth } from './hedge.js';
import { leafOf } from './trees.js';
const DEEP = -.5, LOW = 8.2, D = 9, RATTAN = '#c2a36c', DARK = '#26292b', LAMPS = ['#ff5a4a', '#5a8cff', '#ffd24a', '#55d07a'];
// wide, wall, brick?, eaves, ridge, storeys above the shops, windows across, roof; then the shop: colour below, awning, sign, bar?, what stands outside
const ROWS = [{ id: 1543042, a: [-515.9, -874.4], b: [-463.6, -871.5], houses: [
  [8.4, '#b7b5ab', 0, 8.6, 12, 2, 3, '#6b6f72', { base: '#8c8f8b', awn: '#8d9289', fascia: '#3b4042', sign: 'Blomster' }],
  [7.2, '#7c2f2b', 0, 6.4, 10.2, 1, 3, '#5a4a45', { base: '#d9d6cc', awn: '#e4e0d4', fascia: '#1f2324', sign: 'Kaffe', dark: 1, out: 'bench' }],
  [9.6, '#a65a3f', 1, 10.6, 13.6, 2, 4, '#54585c', { base: '#cfcabd', fascia: '#2b2f31', sign: 'Bageri' }],
  [7.6, '#d8a94e', 0, 9.6, 12.8, 2, 3, '#9a4d36', { base: '#e6e3da', awn: '#1c1f20', awnText: 'Værtshus', dark: 1, out: 'tables', lanterns: 1 }],
  [8.2, '#98503a', 1, 10.2, 13.4, 2, 3, '#5a5e61', { base: '#4f5558', fascia: '#e8c33c', ink: '#6e2a20', sign: 'Møbler' }],
  [0, '#5b8296', 0, 10.9, 13.9, 2, 4, '#54585c', { base: '#3d2826', awn: '#221b1b', fascia: '#3d2826', sign: 'Bar & køkken', dark: 1, out: 'rattan', surround: 1 }]] },
{ id: 108610284, a: [-448.73, -869.99], b: [-396.18, -867.1], houses: [
  [9.8, '#97a67c', 0, 8.3, 11.4, 2, 4, '#5f3a33', { base: '#2d3a48', fascia: '#24508a', sign: 'Rejser', mansard: 1 }],
  [8, '#b8674a', 1, 10, 13.2, 2, 3, '#8f4632', { base: '#4a5055', dome: '#b02432', sign: 'Bistro', dark: 1, out: 'folding' }],
  [8.4, '#dcd4c0', 0, 9.4, 12.6, 2, 3, '#55595c', { base: '#dcd4c0', awn: '#26292b', awnText: 'Vinbar', dark: 1, out: 'box', bulbs: 1 }],
  [7.6, '#7f9bb4', 0, 8.8, 12, 2, 3, '#9a4d36', { base: '#e2dfd5', fascia: '#33383a', sign: 'Boghandel' }],
  [9, '#a34f36', 1, 10.4, 13.6, 2, 4, '#54585c', { base: '#33383b', awn: '#2f4a3c', fascia: '#2b2f30', sign: 'Spisehus', dark: 1, out: 'tables' }],
  [0, '#e2dccb', 0, 9.2, 12.4, 2, 4, '#8f4632', { base: '#767b74', fascia: '#2f3334', sign: 'Cykler' }]] }];
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, rise(-456, -866) + .1), green = [], bulbs = [], lamps = []; shop.own(ROWS.map(r => r.id), () => true);
  for (const row of ROWS) { const k = t.kit(row.a, row.b), f = frame(row.a, Math.atan2(row.b[1] - row.a[1], row.b[0] - row.a[0])), R = shop.B(row.id).r[0]; let u0 = 0;
    // the yard's sides, and the corners at the ends of the row in the colour of their house
    const ends = [row.houses[0], row.houses.at(-1)], same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .7; t.round(R, s => { const p = s.plan(0), q = s.plan(s.L); if (same(p, row.a) && same(q, row.b)) return; const c = f(0), m = [(p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1]], u = m[0] * Math.cos(f.a) + m[1] * Math.sin(f.a), v = m[1] * Math.cos(f.a) - m[0] * Math.sin(f.a), end = v < D + 1 && (u < 2.5 ? ends[0] : u > k.L - 2.5 ? ends[1] : null), n = Math.max(1, Math.round(s.L / 2.9)), top = end ? end[3] - .02 : LOW, lay = end && !end[2] ? L.plaster : L.brick, col = end ? hex(end[1]) : hex('#a08a78');
      if (s.L > 2.4) for (let j = 0; j < n; j++) for (const y of [.9, 3.9, 6.6]) if (y + 1.7 < top) { if (end && y < 1) { s.win(s.L * (j + .5) / n, 1.8, .3, 2.7, { cols: 2, rows: 1, frame: '#22282a', deep: .25 }); } else s.win(s.L * (j + .5) / n, 1.1, y, y + 1.55, { cols: 2, rows: 3, frame: '#ece8dc', deep: .16 }); }
      if (end) { s.wall([0, s.L, DEEP, 3.45], hex(end[8].base), L.plaster); s.wall([0, s.L, 3.45, top], col, lay); s.box(0, s.L, top - .25, top, 0, .22, hex('#e4dfd1')); } else s.wall([0, s.L, DEEP, top], col, lay); }); t.top(R, LOW, { col: '#5b5f61', edge: .1, rim: '#7c7f7e' }); yield;
    for (let h = 0; h < row.houses.length; h++) { const [w, wall, brick, E, ridge, floors, n, roof, o] = row.houses[h], u1 = w ? u0 + w : k.L, lay = brick ? L.brick : L.plaster, W = u1 - u0;
      shop.house(k, u0, u1, { wall, lay, g: 3.45, H: E, n, floors, doors: 2, base: o.base, blay: L.plaster, fascia: o.fascia, ink: o.ink, sign: o.sign, awn: undefined, dark: o.dark, s: h * .19 + row.id % 7 * .1, frame: h % 3 === 1 ? '#3b2a26' : '#ece8dc', surround: o.surround || brick, kind: brick ? 'low' : 'flat' });
      if (o.awn) shop.awning(k, u0 + .3, u1 - .3, 3, hex(o.awn), o.awnText, 1.35);
      if (o.dome) { const c = u0 + W * .42, r = 2.6, col = hex(o.dome); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI / 2, b = (i + 1) / 6 * Math.PI / 2; k.slab([[c - r, 2.35 + 1.25 * Math.sin(a)], [c + r, 2.35 + 1.25 * Math.sin(a)], [c + r, 2.35 + 1.25 * Math.sin(b)], [c - r, 2.35 + 1.25 * Math.sin(b)]], 0, 1.35 * Math.cos((a + b) / 2), col, L.smooth); } k.box(c - r, c + r, 2.08, 2.36, 1.28, 1.34, col, L.smooth); for (let i = 0; i < 12; i++) k.box(c - r + .05 + i * .43, c - r + .42 + i * .43, 2, 2.08, 1.29, 1.33, col, L.smooth); const m = u1 - 1; k.box(m - .4, m + .4, .9, 2.6, 0, .16, hex('#8a6238'), L.wood); k.rect(m - .32, m + .32, 1, 2.5, .165, hex('#e8e6dc'), L.smooth); for (let i = 0; i < 10; i++) k.rect(m - .24, m + .2 - i % 3 * .08, 2.3 - i * .12, 2.33 - i * .12, .17, hex('#6d7072'), L.smooth); }
      if (o.lanterns) for (const s of [.08, .36, .64, .92]) { const p = k.plan(u0 + W * s, .22); k.box(u0 + W * s - .02, u0 + W * s + .02, 2.05, 2.09, 0, .22, hex(DARK)); t.post(p, 1.75, 2.05, .07, '#c98f3a', L.smooth, .1, 6); bulbs.push([...p, 1.92, '#ffc070']); }
      // the roof with its gables and dormers, and the back above the yard
      if (E > LOW) { const s = t.kit(f(u1, D), f(u0, D)); s.wall([0, W, LOW - .05, E], hex(wall), lay); } for (const [a, b] of [[f(u1, 0), f(u1, D)], [f(u0, D), f(u0, 0)]]) { const s = t.kit(a, b); s.wall([0, D, 3, E], hex(wall), lay); }
      t.pitch(rect(f, u0, u1, 0, D), E, ridge, { col: roof, lay: L.pantile, over: .28, wall, wlay: lay, verge: .03, trim: '#5d534b' }); for (let j = 0; j < (o.mansard ? 3 : W > 8 ? 2 : 1); j++) t.dormer(k, u0 + W * (j + .5) / (o.mansard ? 3 : W > 8 ? 2 : 1), E + .55, { w: 1.25, h: 1.15, o: -.75, deep: 1.7, col: '#e4e0d5', roof: '#6b6e6f', cols: 2, rows: 1 }); t.stack(f(u0 + .55, D / 2), ridge - .7, ridge + 1.1, { w: 1, d: .6, col: '#8b4632' });
      // what stands on the pavement: never more than 1.4 m out, so that people can pass
      if (o.out) lamps.push([...k.plan(u0 + W / 2, 1.2), 2.7]); const set = (u, col, top, seat) => { cafe(t, k.plan(u, .72), { col, top }); for (const s of [-1, 1]) chair(t, k.plan(u + s * .68, .72), f.a + (s > 0 ? 1.57 : -1.57), { col, seat }); };
      if (o.out === 'bench') { k.box(u0 + .8, u0 + 3, .4, .46, .15, .6, hex('#9b7a52'), L.wood); for (const u of [1, 2.7]) k.box(u0 + u, u0 + u + .1, 0, .4, .2, .55, hex(DARK)); t.stop(...k.plan(u0 + 1.9, .35), .4); set(u1 - 2, DARK, '#4b5052', DARK); }
      if (o.out === 'tables') for (const u of [2, 4.4, 6.2]) if (u < W - .9) set(u0 + u, '#33383a', '#5a5f61', '#33383a'); if (o.out === 'folding') for (const u of [1.6, 3.6, 5.4]) set(u0 + u, '#3c4042', '#b88f5c', '#b88f5c'); if (o.out === 'rattan') for (const u of [2, 4.6, 7.2]) if (u < W - .8) set(u0 + u, RATTAN, '#d8cfb8', '#e4dcc4');
      if (o.out === 'rattan' || o.out === 'box') for (const u of [.6, W - 1.7]) { k.box(u0 + u, u0 + u + 1.3, .06, .62, .3, .85, hex(DARK), L.wood); for (const y of [.24, .43]) k.box(u0 + u, u0 + u + 1.3, y, y + .012, .85, .855, hex('#0f1112')); for (let i = 0; i < 7; i++) { const p = k.plan(u0 + u + .1 + i * .18, .57); green.push([p[0], t.z + .62, p[1], .2, rnd(i, u), 1]); } if (o.out === 'box') { for (const q of [.06, 1.24]) k.box(u0 + u + q - .03, u0 + u + q + .03, .6, 1.5, .78, .84, hex(DARK)); k.box(u0 + u, u0 + u + 1.3, 1.44, 1.6, .7, .92, hex(DARK), L.wood); for (let i = 0; i < 12; i++) { const p = k.plan(u0 + u + .05 + i * .11, .82 + .1 * rnd(i, 3)); green.push([p[0], t.z + 1.5 - .28 * rnd(i, 4), p[1], .22, rnd(i, u + 1), .8]); } } t.stop(...k.plan(u0 + u + .65, .55), .6); }
      if (o.out === 'box') set(u0 + W / 2 + .3, RATTAN, '#d8c79a', '#e4dcc4'); if (o.bulbs || o.out === 'rattan') for (let i = 0; i <= 9; i++) bulbs.push([...k.plan(u0 + .4 + (W - .8) * i / 9, 1.3), 2.0 - .1 * Math.sin(i * 1.9) ** 2, LAMPS[i % 4]]); if (o.out && o.out !== 'bench') menu(t, k.plan(u0 + .5 + (o.out === 'box' ? 2.1 : 0), 1.05), f.a, { w: .5, h: 1 }); if (!o.out && h % 2 === 0) for (const u of [.45, W - .45]) bowl(t, green, k.plan(u0 + u, .4), { r: .24, h: .42, col: DARK, foot: .8, tall: 1.6 });
      u0 = u1; if (h % 2) yield; } }
  for (const c of [...LAMPS, '#ffc070']) t.bulbs(bulbs.filter(b => b[3] === c), shop, { r: .04, bright: 4, col: c }); shop.group.add(...growth(green, leafOf(), true)); yield { ...shop.finish(mat, 40), lamps };
}
