// Badeanstalten Spanien (1933), the public baths in the street Spanien: dark red brick, a swimming hall with tall windows, a tower of brick piers with a flat hat, and three doors to the street for swimming, steam and showers.
// Outline and the height of the eaves are OpenStreetMap's, the roofs' form and the yard are from the aerial photo. The rest is judged from eight pictures on Wikimedia Commons (Nico-dk, RhinoMind, Fugit hora, CC BY-SA) and one on Mapillary (beer119, CC BY-SA). By rule: the southern side and the yard.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat } from './shapes.js';
import { frame, tools } from './marks/kit.js';

const BRICK = hex('#75453b'), PIER = hex('#7d4a3f'), TILE = hex('#a05a48'), STONE = hex('#aaa291'), DARK = hex('#33383a'), ROOF = '#767c7d', GREEN = '#5f9484', FR = '#e6e5df', E = 13.7;
export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen } = shop, t = tools(shop, 0), f = frame([206.2, -488], -.2411), wall = (a, b) => t.kit(f(...a), f(...b)), rc = (u0, u1, v0, v1) => [f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)];
  const shell = (k, H = E) => { k.wall([0, k.L, 0, H], BRICK, L.brick); k.box(0, k.L, 0, .55, 0, .06, hex('#6e6a64'), L.granite); };
  // four storeys of small windows set in pale tiles
  const rows = (k, us, ys = [1.7, 4.9, 8.1, 11.2], w = 1.45, h = 1.6) => { for (const y of ys) for (const u of us) k.win(u, w, y, y + (y === ys[0] ? h * .95 : h), { cols: 2, rows: 2, frame: FR, trim: '#99766a', tw: .1, deep: .16 }); };
  const spread = (k, n, a = 1.6, b = a) => Array.from({ length: n }, (_, i) => a + (k.L - a - b) * i / (n - 1));
  // a tall window of the hall, set deep between splayed sides of red tiles, on a sill with two brackets
  const tall = (k, u) => { k.win(u, 1.75, 6.1, 12.3, { cols: 2, rows: 5, frame: FR, deep: .5, reveal: '#a05a48', bar: .06 }); k.ring([[u - .875, 6.1], [u + .875, 6.1], [u + .875, 12.3], [u - .875, 12.3]], [[u - 1.05, 6], [u + 1.05, 6], [u + 1.05, 12.48], [u - 1.05, 12.48]], 0, .06, TILE, L.smooth); k.box(u - 1.2, u + 1.2, 5.85, 6.05, 0, .3, TILE, L.smooth); for (const s of [-1, 1]) k.box(u + s * .8 - .09, u + s * .8 + .09, 5.3, 5.85, 0, .16, TILE, L.smooth); };
  // ---------- the street ----------
  { const k = wall([0, 24.9], [0, 0]), us = spread(k, 8, 1.7), doors = [14.4, 17.6, 20.8]; rows(k, us, [4.9, 8.1, 11.2]); rows(k, us.filter(u => u < 12), [1.7]); for (const u of [...doors, 23.6]) if (u > 23) k.win(u, 1.2, 1.7, 3.1, { cols: 2, rows: 2, frame: FR }); else k.win(u, 1.55, .3, 3, { cols: 2, rows: 3, frame: '#6d7570', deep: .55, bar: .07 }); shell(k);
    [['SVØMMEBAD', '#ff4a4a'], ['DAMPBAD', '#d8dfe0'], ['BRUSEBAD', '#4a78ff']].forEach(([s, ink], i) => { const u = doors[i]; for (const e of [-1, 1]) for (const [d, o] of [[.93, .16], [1.17, .07]]) k.box(u + e * d - .12, u + e * d + .12, 0, 3.25 + (o < .1 ? .15 : 0), 0, o, STONE, L.stone); k.box(u - 1.05, u + 1.05, 3, 3.25, 0, .16, STONE, L.stone); k.box(u - 1.3, u + 1.3, 3.25, 3.42, 0, .1, STONE, L.stone); k.box(u - 1.35, u + 1.35, 3.6, 4.2, 0, .18, DARK, L.metal); t.text(k, s, u, 3.9, .5, { ink, o: .21, lamp: i === 1 ? .3 : 2.4 }); k.box(u - 1.2, u + 1.2, 0, .28, 0, 1, STONE, L.granite); });
    k.box(13, 22.4, .95, 1, 1.5, 1.55, hex('#8d9496'), L.metal); for (let u = 13; u < 22.5; u += 1.56) k.box(u - .02, u + .02, 0, 1, 1.5, 1.54, hex('#8d9496'), L.metal); }
  // ---------- the office wing round its yard ----------
  { const k = wall([26.1, 24.9], [0, 24.9]); rows(k, spread(k, 9, 1.7)); shell(k); } { const k = wall([0, 0], [9.8, 0]); shell(k); } { const k = wall([9.8, 0], [9.8, 2]); shell(k); } { const k = wall([9.8, 2], [36.6, 2]); rows(k, spread(k, 8, 1.8)); shell(k); }
  { const q = rc(10.6, 20.5, 10, 15.4); [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([a, b]) => { const k = t.kit(q[b], q[a]); rows(k, spread(k, k.L > 7 ? 3 : 2, 1.5)); shell(k); }); flat(pen, q, .05, hex('#77746d'), L.slab); }
  flat(pen, rc(20.5, 37, 9.6, 15.6), 12.6, hex('#8d8a82'), L.plaster); for (const [u, v] of [[25, 12.4], [31, 13]]) t.slabOf(rc(u - .7, u + .7, v - .7, v + .7), 12.6, 13.3, '#9aa5a5', L.metal);
  yield;
  // ---------- the hall: five tall windows to the north, eight to the east ----------
  const HU = 36.6, U = 57.4, VN = 33.2, VS = .1;
  { const k = wall([U, VN], [HU, VN]); for (let i = 0; i < 5; i++) tall(k, 4.9 + i * 3.05); for (let i = 0; i < 5; i++) k.win(4.9 + i * 3.05, 1.5, 1.75, 2.9, { cols: 3, rows: 2, frame: FR, sill: '#8a5a4c' }); k.win(2.1, .6, 1.8, 2.8, { cols: 1, rows: 2, frame: FR }); shell(k); }
  { const k = wall([U, VS], [U, VN]); for (let i = 0; i < 8; i++) tall(k, 5.6 + i * 3.15); for (let i = 0; i < 8; i++) k.win(5.6 + i * 3.15, 1.6, 2.2, 3.4, { cols: 3, rows: 2, frame: FR, trim: '#99766a', tw: .1 }); shell(k); }
  { const k = wall([34.8, VS], [U, VS]); for (let i = 0; i < 4; i++) tall(k, 5 + i * 4.2); shell(k); } { const k = wall([34.8, 2], [34.8, VS]); shell(k); } { const k = wall([HU, VN], [HU, 24]); shell(k); }
  // ---------- roofs of green-grey copper ----------
  const o = { col: ROOF, lay: L.metal, over: .55, thick: .14, trim: GREEN };
  t.pitch([f(U, VS), f(U, VN), f(HU, VN), f(HU, VS)], E, 18.4, { ...o, hips: [8.5, 8.5] }); t.pitch([f(10.6, 0), f(10.6, 24.9), f(0, 24.9), f(0, 0)], E, 16.9, { ...o, hips: [5, 5] }); t.pitch(rc(0, 27, 15.4, 24.9), E, 16.6, { ...o, hips: [5, 0], wall: '#75453b', verge: .03 }); t.pitch(rc(5, 38, 2, 10), E, 16.2, { ...o, hips: [4, 0], wall: '#75453b', verge: .03 });
  // the short tower for the air on the corner of the roofs
  { const r = rc(4, 7, 18.4, 21.4); t.round(r, k => { k.rect(0, k.L, 15, 18.3, 0, hex('#5b6b68'), L.metal); for (let y = 16.7; y < 18.2; y += .3) k.box(.1, k.L - .1, y, y + .12, 0, .08, hex('#43504e'), L.metal); }); t.slabOf(rc(3.4, 7.6, 17.8, 22), 18.3, 18.55, GREEN, L.metal); t.under(rc(3.4, 7.6, 17.8, 22), 18.3, '#4a5a56', L.metal); }
  yield;
  // ---------- the tower: brick piers all round, a long strip of glass to the north, the name in letters down the western side ----------
  const T0 = 26.1, T1 = 36.6, V0 = 23.6, V1 = 34.2, H = 25.2;
  { const r = rc(T0, T1, V0, V1); t.round(r, (k, i) => { const m = k.L / 2, north = i === 2, west = i === 3, piers = [.35, 2.05, m - 1.15, m + 1.15, k.L - 2.05, k.L - .35];
      if (north) { k.win(m, 1.75, 5.4, 16.9, { cols: 2, rows: 9, frame: FR, deep: .35, bar: .06 }); k.win(m, 3.0, .15, 3.1, { cols: 4, rows: 2, frame: '#4e5f73', deep: .4, bar: .08 }); }
      if (north || west) { for (const s of [-1, 1]) { const u = m + s * 3; k.win(u, .5, 18, 22.4, { cols: 1, rows: 6, frame: FR, deep: .4 }); k.win(u, .5, 14.3, 15.6, { cols: 1, rows: 2, frame: FR, deep: .4 }); for (const y of [1.8, 4.9, 8.1, 11.2]) k.win(u, .95, y, y + 1.7, { cols: 1, rows: 3, frame: FR, deep: .3 }); } }
      shell(k, H); for (const u of piers) { k.box(u - .35, u + .35, 0, H + .75, 0, .32, PIER, L.brick); k.box(u - .35, u + .35, H, H + .75, -.5, 0, PIER, L.brick); k.box(u - .4, u + .4, H + .75, H + .85, -.55, .37, STONE, L.stone); } k.box(0, k.L, H - .1, H + .12, -.4, .05, STONE, L.stone);
      if (north) t.text(k, 'TÅRNET', m, 3.42, .4, { ink: '#b43a3a', o: .05 });
      if (west) { [...'BADEANSTALT'].forEach((c, j) => t.text(k, c, m, 23.3 - j * 1.62, 1.55, { ink: '#2d3133', o: .2 })); for (const s of [-1, 1]) k.box(m + s * .72 - .03, m + s * .72 + .03, 5.6, 24.4, .1, .16, DARK, L.metal); } });
    flat(pen, r, H - .02, hex('#6d6f6c'), L.plaster); const q = rc(T0 + 1.6, T1 - 1.6, V0 + 1.6, V1 - 1.6); t.round(q, k => { const n = 6; for (let j = 0; j < n; j++) k.win(k.L * (j + .5) / n, k.L / n - .12, H + .5, H + 2.4, { cols: 1, rows: 1, frame: '#54716a', deep: .08 }); k.wall([0, k.L, H - .1, H + 2.8], hex(GREEN), L.metal); });
    const w = rc(T0 - .6, T1 + .6, V0 - .6, V1 + .6); t.slabOf(w, H + 2.8, H + 3.15, '#6f7d79', L.metal, GREEN, L.metal); t.under(w, H + 2.8, '#7d6a58', L.wood); t.round(w, k => { const n = Math.round(k.L / .7); for (let j = 0; j < n; j++) k.box(k.L * (j + .5) / n - .06, k.L * (j + .5) / n + .06, H + 2.62, H + 2.8, -1.3, -.03, hex('#6b594a'), L.wood); }); }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
