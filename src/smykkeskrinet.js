// Smykkeskrinet ("the jewel box"), once the State Library, by Hack Kampmann (1902): red brick, groups of tall windows between posts of sandstone, a heavy cornice on carved brackets, and a long lantern of dark wood along the ridge.
// Outline and the height of the eaves are OpenStreetMap's, the lantern's place is from the aerial photo. The rest is judged from eight pictures on Wikimedia Commons (Gardar Rurak, Beethoven9, RhinoMind, Frans Drewniak, CC BY-SA). The ground, which in reality falls towards the park, is level here. By rule: the north-eastern end and what the reliefs show.
import { workshop } from './workshop.js';
import { face, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V } from './shapes.js';
import { frame, tools } from './marks/kit.js';
import { disc, lights } from './masonry.js';

const BRICK = hex('#9c4e3b'), SAND = hex('#bdb399'), CARVED = hex('#a39a83'), DARK = hex('#6d6759'), GRANITE = hex('#7d7973'), WOOD = hex('#5a3a36'), DOOR = hex('#8a4423'), SLATE = '#5d6265', IRON = '#33302f';
const O = [-453.9, -164], A = Math.atan2(20.7, 33.2), LEN = 39.1, WID = 22.05, TOP = 11.2;
export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen } = shop, t = tools(shop, 0), f = frame(O, A), wall = (a, b) => t.kit(f(...a), f(...b)), R = [f(0, 0), f(LEN, 0), f(LEN, WID), f(0, WID)];
  // a relief: a few raised shapes on a panel, not meant to be told
  const relief = (k, u, y, w, h, s) => { k.box(u - w / 2, u + w / 2, y - h / 2, y + h / 2, 0, .1, SAND, L.stone); for (let i = 0; i < 4; i++) { const a = Math.sin(s * 7.3 + i * 2.1), b = Math.cos(s * 3.7 + i * 2.9); k.slab(disc(u + a * w * .24, y + b * h * .24, Math.min(w, h) * (.16 + .05 * i % .11), 9), .1, .15 + i * .008, CARVED, L.stone); } };
  // a narrow door to a balcony of iron, framed in stone
  const door = (k, u, y, rail) => { k.win(u, .8, y, y + 1.75, { kind: 'round', cols: 1, rows: 1, lit: null, deep: .3 }); k.rect(u - .45, u + .45, y - .05, y + 2.2, -.3, DOOR, L.wood); for (const s of [-1, 1]) k.box(u + s * .55 - .16, u + s * .55 + .16, y - .1, y + 1.7, 0, .1, BRICK, L.brick); k.box(u - .85, u + .85, y + 2.2, y + 2.48, 0, .16, SAND, L.stone); for (const s of [-1, 1]) k.box(u + s * .72 - .12, u + s * .72 + .12, y + 1.85, y + 2.2, 0, .2, SAND, L.stone); if (rail) { t.balcony(k, u, y - .02, 1.5, .8, { col: IRON, plate: '#6d6759', thick: .16, high: .95 }); for (const s of [-1, 1]) k.box(u + s * .5 - .1, u + s * .5 + .1, y - .6, y - .18, 0, .55, DARK, L.stone); } };
  const shell = k => { k.wall([0, k.L, 0, TOP], BRICK, L.brick); k.box(0, k.L, 0, 1.3, 0, .1, GRANITE, L.granite); k.box(0, k.L, 1.3, 1.45, 0, .16, GRANITE, L.stone); };
  // ---------- the side towards the court: the portal in the middle ----------
  { const k = wall([0, 0], [LEN, 0]), m = k.L / 2; for (const i of [-2, -1, 1, 2]) lights(k, m + i * 7.75, 3, .95, .3, [[2.2, 4.6], [6.35, 9.5]], SAND, { bars: [3, 4], panel: (a, w, y0, y1) => { for (let j = 0; j < 3; j++) relief(k, a + .3 + .475 + j * 1.25, (y0 + y1) / 2 + .02, 1, 1.15, i * 3 + j); } });
    k.win(m, 2, .75, 3.95, { cols: 1, rows: 1, lit: null, deep: .6 }); k.rect(m - 1.05, m + 1.05, .7, 4, -.6, DOOR, L.wood); k.box(m - .02, m + .02, .75, 3.95, -.6, -.55, hex('#4a2413'), L.wood); for (const s of [-1, 1]) { k.box(m + s * .5 - .42, m + s * .5 + .42, 2.4, 2.46, -.6, -.55, hex('#b08d4a'), L.metal); k.poly(disc(m + s * .5, 3.2, .16, 14), [], -.58, hex('#3f5f86'), L.smooth); }
    for (const s of [-1, 1]) k.win(m + s * .72, 1.05, 7.15, 9.35, { cols: 2, rows: 3, frame: '#eceae2', deep: .3 }); shell(k);
    k.ring([[m - 1.15, .7], [m + 1.15, .7], [m + 1.15, 4.12], [m - 1.15, 4.12]], [[m - 2.35, .7], [m + 2.35, .7], [m + 2.35, 6.5], [m - 2.35, 6.5]], 0, .12, SAND, L.stone); k.box(m - 1.28, m + 1.28, 4.1, 4.35, .1, .3, SAND, L.stone); for (const s of [-1, 1]) k.box(m + s * 1.2 - .1, m + s * 1.2 + .1, .75, 4.1, .1, .3, SAND, L.stone);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 15; j++) { const u = m - 2.15 + i * .391, y = .95 + j * .38; if (Math.abs(u - m) < 1.42 && y < 4.5 || Math.abs(u - m) < .62) continue; k.box(u - .1, u + .1, y - .1, y + .1, .12, .21, CARVED, L.stone); } k.slab([[m - .5, 6.1], [m - .5, 5.3], [m, 4.62], [m + .5, 5.3], [m + .5, 6.1]], .12, .3, CARVED, L.stone); k.box(m - 2.7, m + 2.7, 6.5, 6.78, 0, .34, DARK, L.stone);
    for (const s of [-1, 1]) { k.box(m + s * 1.95 - .62, m + s * 1.95 + .62, 6.85, 9.55, 0, .1, SAND, L.stone); relief(k, m + s * 1.95, 8.2, .8, 2.1, s * 5); k.box(m + s * 1.29 - .05, m + s * 1.29 + .05, 7.1, 9.4, 0, .12, SAND, L.stone); } k.box(m - .14, m + .14, 7.1, 9.35, 0, .16, SAND, L.stone); k.box(m - 1.4, m + 1.4, 6.85, 7.12, 0, .14, SAND, L.stone); k.box(m - 2.6, m + 2.6, 9.38, 9.7, 0, .16, SAND, L.stone);
    for (const [j, y] of [[0, .7], [1, .47], [2, .24]]) k.box(m - 2.6 - j * .1, m + 2.6 + j * .1, 0, y, 0, 1.6 + j * .4, GRANITE, L.granite); for (const s of [-1, 1]) k.box(m + s * 2.75 - .18, m + s * 2.75 + .18, 0, 1.6, .1, 2, DARK, L.stone); }
  // ---------- the side towards the park: five tall groups over low windows ----------
  { const k = wall([LEN, WID], [0, WID]); for (let i = -2; i <= 2; i++) lights(k, k.L / 2 + i * 7.75, 4, .92, .28, [[2.35, 3.65], [5.35, 10.05]], SAND, { bars: [2, 7] }); shell(k); }
  // ---------- the two ends: two groups, and three columns of balcony doors ----------
  for (const [a, b] of [[[0, WID], [0, 0]], [[LEN, 0], [LEN, WID]]]) { const k = wall(a, b), m = k.L / 2; for (const s of [-1, 1]) lights(k, m + s * 4.35, 4, .78, .24, [[2.35, 3.55], [5.3, 9.9]], SAND, { bars: [2, 7] }); for (const u of [1.5, m, k.L - 1.5]) { door(k, u, 7.55, true); door(k, u, 4.55, true); if (u === m) door(k, u, 1.5); } shell(k); }
  yield;
  // ---------- the cornice: a pale band, brackets, a slab, and the heads of the roof's beams ----------
  t.round(R, k => { k.box(0, k.L, 10.45, 10.75, 0, .1, SAND, L.stone); k.box(0, k.L, 10.75, TOP + .35, 0, .16, CARVED, L.stone); const n = Math.round(k.L / .92); for (let i = 0; i <= n; i++) { const u = i / n * k.L; k.box(u - .15, u + .15, 10.95, 11.55, .1, 1.02, DARK, L.stone); k.box(u - .15, u + .15, 10.72, 10.98, .1, .55, DARK, L.stone); k.box(u - .1, u + .1, 11.76, 11.98, .75, 1.32, DARK, L.stone); if (i < n) { k.ring(disc(u + k.L / n / 2, 11.15, .1, 8), disc(u + k.L / n / 2, 11.15, .2, 8), .16, .21, DARK, L.stone); } } k.box(-1.2, k.L + 1.2, 11.55, 11.78, -.2, 1.2, DARK, L.stone); });
  const slope = (15.1 - 11.75) / (WID / 2); t.pitch(R, 11.75 + slope * 1.2 * .35, 15.1, { col: SLATE, lay: L.metal, hips: [11, 11], over: .85, trim: '#6d6759', thick: .05 });
  // the lantern along the ridge, louvred, with its own low roof and a spike at each end
  { const h = 3.3, a = 8.6, b = LEN - 8.6, m = WID / 2, r = [f(a, m - h), f(b, m - h), f(b, m + h), f(a, m + h)]; t.round(r, k => { k.rect(0, k.L, 13.3, 15.35, 0, WOOD, L.wood); for (let j = 0; j < 3; j++) k.box(.15, k.L - .15, 14.4 + j * .28, 14.5 + j * .28, 0, .1, hex('#3b2523'), L.wood); const n = Math.round(k.L / 1.6); for (let i = 0; i <= n; i++) k.box(k.L * i / n - .07, k.L * i / n + .07, 13.4, 15.3, 0, .14, WOOD, L.wood); });
    const e = 15.3, top = 16.9; t.pitch(r, e, top, { col: SLATE, lay: L.metal, over: .7, verge: .8, wall: '#5a3a36', wlay: L.wood, trim: '#4a2f2c' }); for (const u of [a - .7, b + .7]) { t.rod([...f(u, m), top - .1], [...f(u, m), top + 1.3], .05, IRON); t.ball(f(u, m), top + .15, .12, IRON); }
    // three skylights in either slope of its roof
    const at = (u, v) => V(f(u, v), top - Math.abs(v - m) * (top - e) / h + .05), G = hex('#93a9ae'); for (let i = 0; i < 3; i++) { const p = a + 1 + i * 7, q = p + 5.6; for (const s of [-1, 1]) { const v0 = m + s * 3, v1 = m + s * .5, c = s < 0 ? [at(p, v0), at(q, v0), at(q, v1), at(p, v1)] : [at(q, v0), at(p, v0), at(p, v1), at(q, v1)]; face(pen, ...c, G, L.smooth); for (let j = 0; j <= 5; j++) { const u = p + (q - p) * j / 5, z = v => top - Math.abs(v - m) * (top - e) / h + .08; t.bar([...f(u, v0), z(v0)], [...f(u, v1), z(v1)], .07, .06, '#d6dad9'); } } } }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
