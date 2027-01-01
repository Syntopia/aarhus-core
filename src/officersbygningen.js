// Officersbygningen in Vester Allé (1874 to 1878), once of the barracks, now with Aarhus Musikskole: a long house of red brick with pale bands, round arches, a frieze of small arches below the eaves, and a middle bay one storey higher between slim piers.
// Outlines and the number of roof windows' rows are OpenStreetMap's and the aerial photo's. Heights, bays, windows, doors and colours are judged from two pictures on Wikimedia Commons and one on Mapillary. By rule: the front to Vester Allé, where only its storeys and the middle bay can be seen, and the two ends.
import { workshop } from './workshop.js';
import { arch, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { frame, rect, tools } from './marks/kit.js';
import { arches, bands, rooflight } from './masonry.js';

const BRICK = hex('#a4604a'), PALE = hex('#cda585'), DEEP = hex('#8b4a38'), WHITE = '#efede5', STONE = '#c9bda6', SLATE = '#2f3337';
const EAVE = 9.3, RIDGE = 13.3, HIGH = 12.7, PEAK = 16;
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), f = frame([-438.7, -261.07], Math.atan2(-35.85, 58.01)), K = (a, b, c, d) => t.kit(f(a, b), f(c, d));
  // a hood of pale brick round the head of a window
  const hood = (k, u, w, y, out = .1) => { const a = arch(u, w + .5, y, y, 'round').slice(2), b = arch(u, w + .06, y, y, 'round').slice(2); k.slab([[u + w / 2 + .25, y - .16], ...a, [u - w / 2 - .25, y - .16], [u - w / 2 - .03, y - .16], ...b.reverse(), [u + w / 2 + .03, y - .16]], 0, out, PALE, L.brick); };
  const door = (k, u, w = 1.5) => { k.win(u, w, .1, 2.3, { kind: 'round', cols: 2, rows: 0, frame: WHITE, deep: .28, bar: .12, lit: null }); k.rect(u - w / 2, u + w / 2, .1, 2.35, -.24, hex('#e9e6dc'), L.wood); k.pane(u - w / 2, u + w / 2, 2.35, 3.1, -.26, 1); k.box(u - w / 2, u + w / 2, 2.27, 2.39, -.28, -.12, hex(WHITE)); for (const s of [-1, 1]) for (const [a, b] of [[.35, 1.05], [1.2, 2.1]]) k.box(u + s * w / 4 - .24, u + s * w / 4 + .24, a, b, -.24, -.21, hex('#dcd8cb')); hood(k, u, w, 2.3, .14); k.box(u - w / 2 - .25, u + w / 2 + .25, 0, .1, 0, .7, hex('#9c978c'), L.stone); };
  // the two storeys and the basement of a stretch of wall with n bays; doors: numbers of the bays that have one
  const storeys = (k, n, doors = [], w = 1.15) => { const c = (k.L - .7) / n, mids = Array.from({ length: n }, (_, i) => .35 + c * (i + .5));
    mids.forEach((u, i) => { if (doors.includes(i)) door(k, u); else { k.win(u, 1, .22, .92, { cols: 2, rows: 1, frame: WHITE, deep: .22, bar: .06 }); k.win(u, w, 2.15, 3.72, { kind: 'low', cols: 2, rows: 3, frame: WHITE, deep: .24, bar: .07 }); k.box(u - w / 2 - .15, u + w / 2 + .15, 1.98, 2.15, 0, .13, hex(STONE), L.stone); } if (doors.includes(i)) return; const a = arch(u, w + .44, 3.72, 3.72, 'low').slice(2), b = arch(u, w + .05, 3.72, 3.72, 'low').slice(2); k.slab([...a, ...b.reverse()], 0, .08, PALE, L.brick); });
    for (const u of mids) { k.win(u, w, 5.35, 6.7, { kind: 'round', cols: 2, rows: 3, frame: WHITE, deep: .24, bar: .07 }); hood(k, u, w, 6.7); k.box(u - w / 2 - .15, u + w / 2 + .15, 5.18, 5.35, 0, .13, hex(STONE), L.stone); }
    const ys = []; for (let y = 1.42; y < 7.9; y += .47) if (Math.abs(y - 4.72) > .25) ys.push(y); bands(k, ys, .15, .018, PALE, L.brick); return mids; };
  const belts = k => { k.box(0, k.L, 1.1, 1.28, 0, .12, hex(STONE), L.stone); k.box(0, k.L, 4.62, 4.84, 0, .1, PALE, L.brick); };
  const eaves = (k, top) => { arches(k, .1, k.L - .1, top - .18, DEEP, { step: .62, out: .17, high: .72 }); k.box(0, k.L, top - .18, top, 0, .28, PALE, L.brick); k.box(0, k.L, top - .98, top - .9, 0, .07, PALE, L.brick); };
  const plain = (k, n, doors) => { storeys(k, n, doors); k.wall([0, k.L, -1, EAVE], BRICK, L.brick); belts(k); eaves(k, EAVE); };
  // a slim pier at a corner that ends in a pointed cap
  const pier = (u, v, top, s = .36) => { const r = rect(f, u - s, u + s, v - s, v + s); t.round(r, k => { k.wall([0, k.L, -1, top], BRICK, L.brick); k.box(-.06, k.L + .06, top - .2, top, 0, .08, PALE, L.brick); k.box(-.04, k.L + .04, 4.62, 4.84, 0, .05, PALE, L.brick); k.rect(.2, k.L - .2, top - 1.5, top - .45, .012, DEEP, L.brick); }); t.tent(r, top, top + .95, { col: '#5b5148', lay: L.slate, over: .08 }); };

  // ---------- the long house ----------
  const SPANS = [[4.3, 31.17, [2, 6]], [38.9, 64.15, [2, 6]]];
  for (const [a, b, doors] of SPANS) { plain(K(a, 0, b, 0), 9, doors); plain(K(b, 11.25, a, 11.25), 9, []); yield; }
  // ---------- the ends ----------
  const ENDS = [[-4.4, 4.3, -.48, 12.15], [64.15, 72.42, -.69, 11.68]];
  for (const [i, [a, b, c, d]] of ENDS.entries()) { plain(K(a, c, b, c), 3, i ? [] : [1]); plain(K(b, d, a, d), 3, []); if (i) { plain(K(b, c, b, d), 4, []); for (const [p, q] of [[0, c], [d, 11.25]]) { const k = K(a, Math.max(p, q), a, Math.min(p, q)); k.wall([0, k.L, -1, EAVE], BRICK, L.brick); } } else { plain(K(a, d, a, c), 4, []); for (const [p, q] of [[c, 0], [11.25, d]]) { const k = K(b, p, b, q); k.wall([0, k.L, -1, EAVE], BRICK, L.brick); } }
    for (const [u, v] of [[a, c], [b, c], [b, d], [a, d]]) pier(u, v, EAVE + 1.1); }
  yield;
  // ---------- the middle bay ----------
  for (const [k, back] of [[K(31.17, -.76, 38.9, -.76), 0], [K(38.9, 11.93, 31.17, 11.93), 1]]) { const m = k.L / 2; storeys(k, 3, back ? [] : [1]); k.wall([0, k.L, -1, 8.9], BRICK, L.brick); belts(k); if (!back) t.text(k, 'MUSIKSKOLEN', m, 8.32, .52, { ink: '#2b2724', font: '600 120px Futura, Avenir Next, sans-serif', o: .07 }); k.box(0, k.L, 8.78, 8.98, 0, .14, PALE, L.brick);
    for (let i = 0; i < 5; i++) { const u = m + (i - 2) * 1.02; k.win(u, .68, 9.35, 10.6, { kind: 'round', cols: 2, rows: 2, frame: WHITE, deep: .24, bar: .06 }); hood(k, u, .68, 10.6, .09); } k.wall([0, k.L, 8.9, HIGH], BRICK, L.brick); for (const s of [-1, 1]) k.box(m + s * 3.05 - .2, m + s * 3.05 + .2, 9, 11.2, 0, .09, PALE, L.brick); k.box(m - 2.75, m + 2.75, 9.2, 9.35, 0, .13, hex(STONE), L.stone); eaves(k, HIGH);
    // the low gable above
    k.wall([[0, HIGH], [k.L, HIGH], [m, PEAK - .55]], BRICK, L.brick); for (const s of [-1, 1]) { const q = s < 0 ? [[.2, HIGH + .15], [m, PEAK - .85]] : [[m, PEAK - .85], [k.L - .2, HIGH + .15]]; k.strip(q[0], q[1], .3, 0, .14, PALE, L.brick); } }
  for (const [u, s] of [[31.17, -1], [38.9, 1]]) { const k = s < 0 ? K(u, 11.93, u, -.76) : K(u, -.76, u, 11.93); k.wall([0, k.L, -1, HIGH], BRICK, L.brick); k.box(0, k.L, HIGH - .18, HIGH, 0, .2, PALE, L.brick); for (const v of [-.76, 11.93]) pier(u, v, HIGH + 1.35); }
  yield;
  // ---------- roofs: slate, with windows in them ----------
  const look = { col: SLATE, lay: L.slate, wall: '#a4604a', trim: '#6e6a62', verge: .03 }, sl = (RIDGE - EAVE) / (11.25 / 2);
  t.pitch(rect(f, 0, 68.2, 0, 11.25), EAVE, RIDGE, { ...look, bare: [1, 1], over: .32 });
  for (const [a, b, c, d] of ENDS) t.pitch([f(b, c), f(b, d), f(a, d), f(a, c)], EAVE, RIDGE + .12, { ...look, hip: (b - a) / 2, over: .34 });
  t.pitch([f(38.9, -.9), f(38.9, 12.07), f(31.17, 12.07), f(31.17, -.9)], HIGH, PEAK, { ...look, bare: [1, 1], over: .25 });
  for (const [a, b] of SPANS) for (const back of [0, 1]) { const k = back ? K(b, 11.25, a, 11.25) : K(a, 0, b, 0), n = 8; for (let i = 0; i < n; i++) { const u = k.L * (i + .5) / n + (i % 2 ? -.35 : .35); rooflight(t, k, EAVE, sl, u - .42, u + .42, 1.75, 2.85, { n: 1, m: 1, frame: '#9ba1a3' }); } }
  for (const [u, v] of [[14, 7.2], [27.2, 7.2], [44, 7.2], [57, 7.2]]) t.stack(f(u, v), 11.4, 14.4, { a: f.a, w: 1.5, d: .7, col: '#8b4a38', lay: L.brick });
  yield { ...shop.finish(mat, 64), lamps: [] };
}
