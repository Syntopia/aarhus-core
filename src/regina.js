// Reginabygningen at Søndergade and Sønder Allé: cream plaster, a hollow corner of three bays with the house's name, a stone cornice with a rail and urns, a low roof of red tiles behind it, shops below.
// The outline is OpenStreetMap's, but its hollow corner is drawn as an even curve. Heights of the storeys, windows, urns and doors are judged from nine open pictures. By rule: the number of windows, the yard side, the roof's slopes. No shop's name.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat, frame, len, mid, rect, tools } from './marks/kit.js';
import { rail, turned } from './masonry.js';

const CREAM = hex('#dccda9'), STONE = hex('#a08a78'), TRIM = hex('#b9a48c'), DARK = '#2d2e2e', RED = hex('#6d2c1d'), COPPER = hex('#5d7f72');
const EAVE = 17.9, SHOP = 4.75, F = [[6, 8.35], [9.85, 12.2], [14.3, 16]];
const N = [-93.7, -257.8], P = [-129.1, -322.6], Q = [-124, -332.8], E = [-85.7, -339.1];
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), posts = []; let hollow;
  const windows = (k, us, w = 1.25) => { for (const u of us) F.forEach(([a, b], j) => { k.win(u, w, a, b, { cols: 2, rows: j === 2 ? 2 : 4, frame: '#f0ede4', deep: .16, bar: .055 }); k.box(u - w / 2 - .16, u + w / 2 + .16, a - .16, a, 0, .14, TRIM, L.stone); if (j < 2) k.box(u - w / 2 - .2, u + w / 2 + .2, b + .1, b + .24, 0, .15, TRIM, L.stone); }); };
  const lines = k => { k.box(0, k.L, SHOP, SHOP + .22, 0, .2, TRIM, L.stone); k.box(0, k.L, 13.15, 13.4, 0, .14, STONE, L.stone); k.box(0, k.L, EAVE - .75, EAVE - .4, 0, .16, STONE, L.stone); k.box(0, k.L, EAVE - .2, EAVE + .1, -.5, .5, STONE, L.stone); };
  const glass = (k, u, w, i) => { k.win(u, w, .55, SHOP - .75, { lit: null, cols: w > 3.2 ? 3 : 2, rows: 1, frame: DARK, deep: .3, bar: .07 }); shop.shopfront(k, u - w / 2 - .1, u + w / 2 + .1, .45, SHOP - .65, -.32, (i * .19 + .07) % 1); };
  // an entrance: doors of dark red wood far in, a canopy on posts of stone that end in a ball
  const door = (k, u, tall) => { const w = 2.7; k.win(u, w, .12, 3.5, { lit: null, cols: 0, rows: 0, frame: '#6d2c1d', deep: 1.1 }); k.rect(u - w / 2, u + w / 2, .12, 3.6, -1.08, RED, L.wood); for (const s of [-1, 1]) { k.box(u + s * .42 - .3, u + s * .42 + .3, .3, 2.75, -1.07, -1.02, RED.map(v => v * .8), L.wood); k.pane(u + s * .42 - .16, u + s * .42 + .16, 1.1, 2.6, -1.01, 1); k.box(u + s * 1.75 - .28, u + s * 1.75 + .28, 0, tall, 0, .42, TRIM, L.stone); k.box(u + s * 1.75 - .36, u + s * 1.75 + .36, tall, tall + .16, 0, .5, STONE, L.stone); t.ball(k.plan(u + s * 1.75, .24), tall + .5, .33, '#8d7766', L.stone); } k.box(u - 2.5, u + 2.5, 3.65, 3.95, 0, 1.55, COPPER, L.metal); };
  // the posts of the cornice; every one bears an urn
  const crown = (k, us) => { for (const u of us) { const p = k.plan(u, .1); posts.push(p); k.box(u - .3, u + .3, EAVE + .1, EAVE + 1.1, -.25, .4, STONE, L.stone); turned(shop.pen, p, [[.16, EAVE + 1.1], [.24, EAVE + 1.25], [.42, EAVE + 1.75], [.44, EAVE + 2.05], [.3, EAVE + 2.35], [.2, EAVE + 2.42], [.24, EAVE + 2.55], [0, EAVE + 2.62]], 8, 0, STONE, L.stone); } };
  const front = (a, b, { bay, entry, awn }) => { const k = t.kit(a, b), n = Math.round(k.L / bay), c = k.L / n, us = Array.from({ length: n }, (_, i) => c * (i + .5)), at = Math.round(n * entry);
    const e = c * (at + .5), wide = c * 2; for (let i = 0; i * 2 + 1 < n; i++) { const u = wide * (i + .5); if (Math.abs(u - e) < c + 2.1) continue; glass(k, u, wide - 1.1, i); if (awn) shop.awning(k, u - wide / 2 + .4, u + wide / 2 - .4, SHOP - .55, hex('#55565a'), null, 1.5); }
    door(k, e, 7.4); k.wall([0, k.L, 0, SHOP], CREAM, L.plaster); k.box(0, e - 2.1, .02, .5, 0, .07, STONE, L.granite); k.box(e + 2.1, k.L, .02, .5, 0, .07, STONE, L.granite);
    windows(k, us); k.wall([0, k.L, SHOP, EAVE], CREAM, L.plaster); lines(k); crown(k, Array.from({ length: Math.floor(n / 2) + 1 }, (_, i) => Math.min(k.L - .35, Math.max(.35, c * 2 * i)))); return k; };
  front(N, P, { bay: 3.5, entry: .42, awn: true }); yield;
  // ---------- the hollow corner ----------
  { const l = len(P, Q), d = [(Q[0] - P[0]) / l, (Q[1] - P[1]) / l], SAG = 1.5, R = (l * l / 4 + SAG * SAG) / (2 * SAG), m = mid(P, Q), c = [m[0] + d[1] * (R - SAG), m[1] - d[0] * (R - SAG)], a0 = Math.atan2(P[1] - c[1], P[0] - c[0]); let a1 = Math.atan2(Q[1] - c[1], Q[0] - c[0]); while (a1 - a0 > Math.PI) a1 -= 2 * Math.PI; while (a1 - a0 < -Math.PI) a1 += 2 * Math.PI;
    const s = [0, .085, .249, 1 / 3, .418, .582, 2 / 3, .751, .915, 1], p = s.map(v => [c[0] + R * Math.cos(a0 + (a1 - a0) * v), c[1] + R * Math.sin(a0 + (a1 - a0) * v)]);
    for (let i = 0; i < 9; i++) { const k = t.kit(p[i], p[i + 1]), mitte = i % 3 === 1; if (mitte) { k.win(k.L / 2, k.L - .2, i === 4 ? .15 : .55, SHOP - .75, { lit: null, cols: 1, rows: 1, frame: DARK, deep: .3, bar: .07 }); shop.shopfront(k, 0, k.L, .1, SHOP - .65, -.32, i * .13); } k.wall([0, k.L, 0, SHOP], CREAM, L.plaster); if (mitte) windows(k, [k.L / 2], 1.2); k.wall([0, k.L, SHOP, EAVE], CREAM, L.plaster); lines(k);
      if (i === 4) t.text(k, 'REGINA', k.L / 2, 16.65, .95, { ink: '#6e5a4c', font: '500 150px Optima, Avenir Next, sans-serif', o: .2 }); if (i === 3 || i === 5) { const u = k.L / 2; k.box(u - .27, u + .27, 0, 6.6, 0, .4, TRIM, L.stone); k.box(u - .34, u + .34, 6.6, 6.76, 0, .47, STONE, L.stone); t.ball(k.plan(u, .22), 7.1, .32, '#8d7766', L.stone); } if (i === 3 || i === 6) crown(k, [0]); }
    rail(t, p.map(q => [...q, EAVE + .1]), { h: .85, step: .5, bars: 1, col: '#7a7d7c' }); hollow = p; }
  front(Q, E, { bay: 3.4, entry: .74 }); yield;
  for (const [a, b] of [[N, P], [Q, E]]) rail(t, [[...a, EAVE + .1], [...b, EAVE + .1]], { h: .85, step: .5, bars: 1, col: '#7a7d7c' });
  // ---------- the yard ----------
  const yard = [E, [-83.8, -326.1], [-90.1, -325.2], [-89.6, -321.9], [-94.6, -321], [-95.2, -324.4], [-110.9, -321.8], [-110.9, -318.4], [-111.5, -316.9], [-113.5, -314.8], [-106.1, -301.3], [-103, -302.9], [-100, -297.3], [-102.7, -295.7], [-93, -277.2], [-91.6, -278], [-88.3, -272.2], [-90.1, -271.2], [-87.9, -266.9], [-79.2, -271.6], [-72.1, -273.6], [-71.2, -270.2], [-72, -269.1], N];
  for (let i = 0; i + 1 < yard.length; i++) { const k = t.kit(yard[i], yard[i + 1]); if (i && i < yard.length - 2) t.rows(k, { floors: 5, y0: 0, h: 3.5, sill: 1, bay: 3.1, w: 1.15, wh: 1.7, cols: 2, rows: 3, frame: '#f0ede4', deep: .16 }); k.wall([0, k.L, 0, EAVE], CREAM.map(v => v * .97), L.plaster); }
  flat(shop.pen, [...yard, ...hollow], EAVE - .02, hex('#6a6663'), L.plaster);
  // ---------- two roofs of tiles that meet behind the corner ----------
  const wing = (a, b, deep, hips) => { const l = len(a, b), f = frame(a, Math.atan2(b[1] - a[1], b[0] - a[0])); t.pitch(rect(f, 1.1, l - .6, 1.3, deep), EAVE + .15, EAVE + 4.6, { col: '#a4553c', hips, over: .1, trim: '#8a8078', wall: '#d3c5a3', wlay: L.plaster }); return f; };
  const a = wing(N, P, 11.4, [0, 4.6]); wing(Q, E, 11.6, [4.6, 0]);
  for (const [u, v] of [[14, 6.4], [33, 6.4], [52, 6.4]]) t.stack(a(u, v), EAVE + 3.4, EAVE + 5.7, { a: a.a, w: 1.3, d: .7, col: '#a5604a', lay: L.brick });
  yield { ...shop.finish(mat, 64), lamps: [] };
}
