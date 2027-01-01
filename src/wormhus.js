// Wormhus at Sankt Clemens Bro (1884): a corner house in white render, with a round corner to the bridge that goes on above the roof as a drum with a slate dome, lead ribs and a closed lantern.
// The outline is OpenStreetMap's. Heights, windows, pilasters and the dome are judged from five pictures on Wikimedia Commons and two from the user. The shops stand level with the bridge, a low storey below them at the river; there is less room for it here than in reality, since the bridge of the game lies lower. By rule: the sides to the yard, the far end, the ornaments' leaves. The food hall Banken, in the house since 2024, has its name over the doors, brown doors and tables on the bridge, after the user's pictures; the tables' number is by rule, and the drawings on its panes are left out.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat, tools } from './marks/kit.js';
import { disc, turned } from './masonry.js';
import { growth } from './hedge.js';
import { leafOf } from './trees.js';
import { bowl, cafe, menu } from './outside.js';

const WALL = hex('#ebe9e3'), PALE = hex('#f4f2ec'), SHADE = hex('#d2cfc6'), FRAME = '#eeece5', DARK = '#33383a', SLATE = hex('#453a31'), LEAD = hex('#8d989f'), ROOF = hex('#35373a');
const WAY = 1.6, BELT = 6.2, EAVE = 14.35, TOP = 16.25, F = [[7.05, 9], [10.75, 12.7]]; // the bridge's level, the ledge over the shops, the foot of the cornice's upper part, the top of the low storey, two storeys of windows
const RING = [[77.97, 17.52], [77.81, 16.66], [77.11, 16.09], [78.19, 12.47], [77.68, 11.79], [78.52, 10.83], [87.37, .81], [94.47, 6.55], [88.44, 13.37], [90.26, 17.9], [92.81, 20.07], [93.23, 20.15], [94.11, 20.94], [94.17, 21.92], [93.33, 22.85], [93.71, 23.19], [94.96, 21.75], [99.8, 25.82], [92.84, 33.26], [88.97, 32.88], [77.43, 17.58]];
const C = [80.12, 15.02], R = 3.2, OUT = Math.atan2(-.286, -.958) /* the way the corner faces */, PANE = 17.5 * Math.PI / 180, POST = 6.5 * Math.PI / 180, B = 19.7;

export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), { pen } = shop, green = [];
  // a window of two lights with a cross-bar high up
  const sash = (k, u, w, a, b) => { k.win(u, w, a, b, { cols: 2, rows: 1, frame: FRAME, deep: .2, bar: .085 }); const y = a + (b - a) * .68; k.box(u - w / 2, u + w / 2, y - .05, y + .05, -.2, -.1, hex(FRAME)); };
  // a slender fluted pilaster on its own foot, with a capital of leaves
  const pillar = (k, u, a, b, w = .3) => { k.box(u - w / 2 - .05, u + w / 2 + .05, a - .62, a - .06, 0, .12, PALE, L.plaster); k.box(u - w / 2, u + w / 2, a - .06, b - .05, 0, .1, PALE, L.plaster); for (const q of [-.28, 0, .28]) k.box(u + w * q - .018, u + w * q + .018, a + .12, b - .2, .1, .112, SHADE, L.plaster); k.slab([[u - w / 2, b - .1], [u + w / 2, b - .1], [u + w / 2 + .09, b + .2], [u - w / 2 - .09, b + .2]], 0, .19, PALE, L.plaster); for (const q of [-1, 0, 1]) k.slab(disc(u + q * w * .36, b + .05, .07, 7), .19, .24, PALE, L.plaster); };
  // brown doors under a pane, and the food hall's name on the ledge above
  const doors = (k, u, w, y, o) => { const B = hex('#9a6a35'), D = hex('#7d5428'); for (const s of [-1, 1]) { const a = s < 0 ? u - w / 2 : u + .015, b = a + w / 2 - .015; for (const [x0, x1, y0, y1] of [[a, b, y, y + .55], [a, b, y + 2.05, y + 2.2], [a, a + .1, y + .55, y + 2.05], [b - .1, b, y + .55, y + 2.05]]) k.box(x0, x1, y0, y1, o, o + .07, B, L.wood); k.box(u + s * .09 - .015, u + s * .09 + .015, y + .85, y + 1.5, o + .07, o + .11, D, L.metal); } k.box(u - w / 2, u + w / 2, y + 2.2, y + 2.32, o, o + .09, D, L.wood); };
  const name = (k, u, y, h, o) => t.text(k, 'BANKEN', u, y, h, { ink: '#1f1c1a', font: '800 130px "Avenir Next", Futura, Arial, sans-serif', o });
  // the shield with scrolls and leaves that sits on the ledge below each strip of blocks
  const shield = (k, u, y) => { k.slab([[u - .3, y], [u + .3, y], [u + .42, y + .3], [u + .33, y + .72], [u + .12, y + .98], [u - .12, y + .98], [u - .33, y + .72], [u - .42, y + .3]], .1, .24, PALE, L.plaster); k.slab(disc(0, 0, 1, 16).map(([a, b]) => [u + a * .17, y + .54 + b * .25]), .24, .33, WALL, L.plaster); for (const s of [-1, 1]) { k.slab(disc(u + s * .31, y + .74, .12, 10), .2, .33, PALE, L.plaster); for (let i = 0; i < 3; i++) { const a = .5 + i * .42, leaf = [[u + s * .1, y + .06 + i * .05], [u + s * (.16 + .36 * Math.cos(a)), y + .02 + .42 * Math.sin(a)], [u + s * (.06 + .34 * Math.cos(a)), y + .14 + .42 * Math.sin(a)]]; k.slab(s > 0 ? leaf : leaf.reverse(), .2, .3 + i * .01, PALE, L.plaster); } } k.slab(disc(u, y + 1.04, .13, 9), .14, .3, PALE, L.plaster); };
  // ledges and brackets along a straight front
  const ledges = k => { k.box(0, k.L, BELT - .5, BELT - .34, 0, .12, PALE, L.plaster); k.box(0, k.L, BELT - .12, BELT + .1, 0, .34, PALE, L.plaster); k.box(0, k.L, F[1][0] - .78, F[1][0] - .64, 0, .14, PALE, L.plaster); k.box(0, k.L, 13.3, 13.45, 0, .12, PALE, L.plaster); const n = Math.round(k.L / .42); for (let i = 0; i < n; i++) { const u = k.L * (i + .5) / n; k.slab([[u - .09, EAVE - .42], [u + .09, EAVE - .42], [u + .09, EAVE], [u - .09, EAVE]], 0, .42, PALE, L.plaster); } k.box(0, k.L, EAVE, EAVE + .28, 0, .62, PALE, L.plaster); k.box(0, k.L, EAVE + .28, EAVE + .36, 0, .7, LEAD, L.metal); };
  // a front: strips of blocks at `strips`, windows at `groups` (each a list of middles), the low storey at the river or not
  const front = (k, strips, groups, W, { river, door }) => {
    const all = groups.flat(), small = .98, foot = river ? -1.9 : -.6;
    all.forEach((u, i) => { const d = i === door; k.win(u, d ? 1.25 : W + .08, d ? WAY - .3 : 2.35, 5.2, { cols: d ? 2 : 1, rows: 1, frame: DARK, deep: .25, bar: .07, trim: '#f1efe6', tw: .06 }); if (river) { k.win(u, W + .1, .12, 1.02, { cols: 1, rows: 1, frame: DARK, deep: .25, bar: .07 }); k.win(u, W + .1, -.95, -.3, { cols: 1, rows: 1, frame: DARK, deep: .25, bar: .07, lit: 0 }); } });
    k.wall([0, k.L, foot, BELT], WALL, L.plaster); if (river) { k.box(0, k.L, 1.28, 1.52, 0, .2, PALE, L.plaster); k.box(0, k.L, -1.9, -1.18, 0, .12, SHADE, L.plaster); }
    for (const u of all) for (const [a, b] of F) sash(k, u, W, a, b);
    if (door !== undefined) { doors(k, all[door], W, WAY - .28, -.24); name(k, all[door], 5.47, .36, .13); }
    groups.forEach(g => { const d = g.length > 1 ? (g[1] - g[0]) / 2 : 0; for (let i = 0; i <= g.length; i++) { const u = g.length === 1 ? g[0] + (i ? 1 : -1) * (W / 2 + .2) : i < g.length ? g[i] - d : g[i - 1] + d, w = g.length === 1 || i === 0 || i === g.length ? .22 : .32, q = g.length > 1 && (i === 0 || i === g.length) ? (i ? -.1 : .1) : 0; for (const [a, b] of F) pillar(k, u + q, a, b, w); } for (const [a, b] of F) k.box(g[0] - W / 2 - .3, g.at(-1) + W / 2 + .3, b + .2, b + .34, 0, .15, PALE, L.plaster); });
    for (const u of all) k.win(u, small, TOP - 1.02, TOP - .36, { cols: 2, rows: 1, frame: FRAME, deep: .16, bar: .07 });
    k.wall([0, k.L, BELT, TOP], WALL, L.plaster);
    strips.forEach(([a, b]) => { const u = (a + b) / 2; for (let y = BELT + 1.25; y < 13.2; y += .46) k.box(a + .04, b - .04, y, y + .4, 0, .16, WALL, L.plaster); k.box(a, b, BELT + .1, BELT + 1.25, 0, .1, WALL, L.plaster); shield(k, u, BELT + .12); k.slab([[a + .02, 13.5], [u, 13.28], [b - .02, 13.5], [b + .04, 13.86], [a - .04, 13.86]], 0, .24, PALE, L.plaster); for (const q of [a + .1, u, b - .1]) k.slab(disc(q, 13.6, .09, 8), .24, .32, PALE, L.plaster); k.box(a + .03, b - .03, EAVE + .36, TOP + .08, 0, .14, WALL, L.plaster); for (const y of river ? [-1.18, 1.52] : [WAY - .4]) k.box(a + .03, b - .03, y, y < 1 ? 1.28 : BELT - .5, 0, .09, WALL, L.plaster); });
    ledges(k); k.box(0, k.L, TOP, TOP + .16, -.3, .1, PALE, L.plaster);
  };
  { const k = t.kit([78.52, 10.83], [87.37, .81]); front(k, [[.02, .85], [5.95, 6.6], [8.2, 8.85], [10.4, 11.05], [12.6, k.L - .02]], [[1.87, 3.4, 4.93], [7.4], [9.62], [11.82]], 1.06, { river: true }); }
  yield;
  { const k = t.kit([88.97, 32.88], [77.43, 17.58]); front(k, [[.02, .8], [7.4, 8.15], [10.95, 11.7], [18.35, k.L - .02]], [[1.68, 3.28, 4.88, 6.48], [9.55], [12.64, 14.24, 15.84, 17.44]], 1.06, { door: 4 }); }
  yield;
  // the narrow sides of the strips beside the round corner
  for (const [a, b] of [[[77.43, 17.58], [77.97, 17.52]], [[77.97, 17.52], [77.81, 16.66]], [[77.81, 16.66], [77.11, 16.09]], [[78.19, 12.47], [77.68, 11.79]], [[77.68, 11.79], [78.52, 10.83]]]) { const k = t.kit(a, b); k.wall([0, k.L, -1.9, TOP], WALL, L.plaster); k.box(0, k.L, BELT - .12, BELT + .1, 0, .3, PALE, L.plaster); k.box(0, k.L, EAVE, EAVE + .28, 0, .5, PALE, L.plaster); k.box(0, k.L, EAVE + .28, EAVE + .36, 0, .58, LEAD, L.metal); k.box(0, k.L, TOP, TOP + .16, -.3, .1, PALE, L.plaster); for (let y = BELT + 1.25; y < 13.2; y += .46) k.box(.03, k.L - .03, y, y + .4, 0, .06, WALL, L.plaster); }

  // ---------- the round corner ----------  three windows a storey to the eaves, and five round the drum above
  const p = (a, r = R) => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)], STEP = PANE + POST, round = (n, y0, y1, f) => { for (let i = -n; i <= n; i++) { const m = OUT + i * STEP; f(t.kit(p(m - PANE / 2), p(m + PANE / 2)), 1, i); if (i < n) f(t.kit(p(m + PANE / 2), p(m + PANE / 2 + POST)), 0, i); } };
  round(1, 0, 0, (k, pane, i) => { const u = k.L / 2; if (pane) { k.win(u, .9, i ? 2.35 : WAY - .1, 5.2, { cols: 1, rows: 1, frame: DARK, deep: .22, bar: .07 }); k.win(u, .9, .12, 1.02, { cols: 1, rows: 1, frame: DARK, deep: .22, bar: .07 }); k.wall([0, k.L, -1.9, BELT], WALL, L.plaster); for (const [a, b] of F) sash(k, u, .9, a, b); } k.wall([0, k.L, pane ? BELT : -1.9, TOP], WALL, L.plaster); });
  // the wall goes on behind the outer pilasters, a little way into the house, so that no gap is left beside them
  for (const s of [-1, 1]) { const e = OUT + s * (STEP + PANE / 2), g = OUT + s * .76, k = s < 0 ? t.kit(p(g), p(e)) : t.kit(p(e), p(g)); k.wall([0, k.L, -1.9, TOP], WALL, L.plaster); }
  for (let i = -2; i <= 1; i++) { const a = OUT + (i + .5) * STEP, k = t.kit(p(a - POST / 2), p(a + POST / 2)); for (const [x, y] of F) pillar(k, k.L / 2, x, y, .27); k.box(0, k.L, WAY, BELT - .5, 0, .08, WALL, L.plaster); k.box(0, k.L, -1.9, 1.28, 0, .12, WALL, L.plaster); }
  const o = t.circle(C, R, 48, OUT), belt = (y0, y1, out, col = PALE, lay = L.plaster) => t.belt(o, y0, y1, out, col, lay); belt(BELT - .5, BELT - .34, .1); belt(BELT - .12, BELT + .1, .28); belt(1.28, 1.52, .16); belt(F[1][0] - .78, F[1][0] - .64, .12); belt(12.92, 13.05, .12); belt(13.55, 13.68, .1);
  const teeth = (y, h, n, from, to) => { for (let i = 0; i < n; i++) { const a = from + (to - from) * (i + .5) / n, k = t.kit(p(a - .026), p(a + .026)); k.slab([[0, y - h], [k.L, y - h], [k.L, y], [0, y]], 0, .4, PALE, L.plaster); } };
  teeth(EAVE, .42, 13, OUT - .8, OUT + .8); belt(EAVE, EAVE + .28, .55); belt(EAVE + .28, EAVE + .36, .63, LEAD, L.metal);
  { const a = p(OUT - .3), b = p(OUT + .3), k = t.kit(a, b); t.text(k, 'WORMHUS', k.L / 2, 13.3, .36, { ink: '#4a4038', font: '600 120px Copperplate, Optima, Georgia, serif', o: .32 }); }
  { const k = t.kit(p(OUT - PANE / 2), p(OUT + PANE / 2)); doors(k, k.L / 2, .88, WAY - .08, -.21); name(t.kit(p(OUT - .3), p(OUT + .3)), R * Math.sin(.3), 5.47, .4, .27); }
  // tables, tubs with small trees and a board on the bridge before the corner
  { const q = (a, r) => p(OUT + a, R + r), z = 1.72 /* the bridge's boards */; for (const s of [-.36, .36]) bowl(t, green, q(s, .5), { z, r: .24, h: .5, col: '#8a5a3c', tall: 2.6, big: .7 }); [[.56, 2], [.48, 3.7], [.22, 2.9], [.34, 5.5]].forEach(([a, r], i) => { const c = q(a, r); cafe(t, c, { z, n: 2 + i % 2, a: i * 1.3, col: '#2d2f31', top: '#3a3633', seat: '#3d3b39' }); t.stop(...c, .7); }); menu(t, q(-.75, 1.6), OUT + 1.4, { z }); }
  yield;
  // the drum
  const D0 = EAVE + .36, D = [16.3, 18.15]; for (let i = 0; i < 15; i++) { const m = OUT + i * STEP, j = i > 7 ? i - 15 : i, glass = Math.abs(j) <= 2, k = t.kit(p(m - PANE / 2), p(m + PANE / 2)), q = t.kit(p(m + PANE / 2), p(m + PANE / 2 + POST)); if (glass) sash(k, k.L / 2, .9, ...D); k.wall([0, k.L, D0, B - .5], WALL, L.plaster); q.wall([0, q.L, D0, B - .5], WALL, L.plaster); if (j % 2 || glass || Math.abs(j) < 4) pillar(q, q.L / 2, ...D, .27); if (j === -2) { const e = t.kit(p(m - PANE / 2 - POST), p(m - PANE / 2)); pillar(e, e.L / 2, ...D, .27); } }
  belt(D[0] - .78, D[0] - .62, .14); belt(18.36, 18.48, .1); belt(18.8, 18.92, .1); teeth(B - .2, .42, 44, 0, 2 * Math.PI); belt(B - .5, B - .2, .03, WALL); belt(B - .2, B + .1, .55); belt(B + .1, B + .2, .48);
  // the dome of slates, its ribs, round windows in lead, and the lantern
  const DOME = [[3.28, B + .2], [3.2, B + .75], [3.02, B + 1.35], [2.72, B + 1.95], [2.3, B + 2.5], [1.78, B + 2.98], [1.2, B + 3.36], [.9, B + 3.5]]; turned(pen, C, [[3.7, B + .1], [3.28, B + .22], ...DOME.slice(1)], 32, OUT, SLATE, L.slate);
  for (let i = 0; i < 8; i++) { const a = OUT + (i + .5) * Math.PI / 4; for (let j = 0; j < 7; j++) { const [r0, y0] = DOME[j], [r1, y1] = DOME[j + 1]; t.rod([...p(a, r0 + .03), y0], [...p(a, r1 + .03), y1], .075, '#98a2a8', 5); } }
  for (let i = 0; i < 8; i++) { const a = OUT + i * Math.PI / 4, q = t.kit([p(a, 2.98)[0] + .5 * Math.sin(a), p(a, 2.98)[1] - .5 * Math.cos(a)], [p(a, 2.98)[0] - .5 * Math.sin(a), p(a, 2.98)[1] + .5 * Math.cos(a)]), y = B + 1.35; if (q.L < .9) continue; eye(q, y); }
  function eye(k, y) { const u = k.L / 2, rim = [[u - .3, y - .62], [u + .3, y - .62], [u + .42, y - .35], [u + .36, y + .1], [u + .46, y + .36], [u + .3, y + .55], [u, y + .66], [u - .3, y + .55], [u - .46, y + .36], [u - .36, y + .1], [u - .42, y - .35]]; k.slab(rim, -.75, .2, LEAD, L.metal); k.ring(disc(u, y + .08, .22, 14), disc(u, y + .08, .33, 14), .2, .3, hex('#a3adb2'), L.metal); k.slab(disc(u, y + .08, .22, 14), .2, .215, hex('#1d2327'), L.smooth); k.strip([u - .36, y + .46], [u, y + .62], .08, .2, .32, hex('#a3adb2'), L.metal); k.strip([u, y + .62], [u + .36, y + .46], .08, .2, .32, hex('#a3adb2'), L.metal); }
  turned(pen, C, [[1.02, B + 3.42], [.95, B + 3.55], [.68, B + 3.78], [.6, B + 3.85], [.6, B + 4.9], [.8, B + 5.02], [.92, B + 5.1], [.92, B + 5.26], [.3, B + 5.42], [.17, B + 5.5], [.1, B + 6.5], [.05, B + 7.2]], 8, OUT + Math.PI / 8, LEAD, L.metal); t.ball(C, B + 7.2, .11, '#9fa9ae');

  // ---------- yard sides and roofs ----------
  for (let i = 6; i < 19; i++) { const k = t.kit(RING[i], RING[i + 1]); t.rows(k, { floors: 4, y0: 2.2, h: 3.5, sill: .8, bay: 3, w: 1.1, wh: 1.7, cols: 2, rows: 2, frame: FRAME, deep: .18 }); k.wall([0, k.L, -1.9, TOP], WALL, L.plaster); }
  flat(pen, RING, TOP - .06, ROOF, L.metal);
  const look = { col: '#35373a', lay: L.metal, over: .28, wall: '#d8d4c8', wlay: L.plaster, trim: '#5a6063', verge: .03 };
  t.pitch([[78.52, 10.83], [87.37, .81], [94.19, 6.83], [85.34, 16.85]], TOP + .12, 18.3, { ...look, hips: [4.4, 0], ends: [0, 0] }); t.pitch([[88.97, 32.88], [77.43, 17.58], [84.6, 12.16], [96.15, 27.47]], TOP + .12, 18.3, { ...look, hips: [0, 4.4], ends: [0, 0] });
  t.stack([87.6, 6.4], 17.6, 19.4, { a: 2.29, w: .9, d: .6, col: '#7a4234', lay: L.brick }); t.stack([90.1, 25.1], 17.6, 19.4, { a: .92, w: .9, d: .6, col: '#7a4234', lay: L.brick });
  shop.group.add(...growth(green, leafOf(), true));
  yield { ...shop.finish(mat, 64), lamps: [] };
}
