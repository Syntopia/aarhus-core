// Ceres Plaza between Silkeborgvej and Ceresbyen: wings of sand-coloured brick with rows of balconies round a long yard, a tower of nearly black brick at the western end and another towards the square, and in the east the office house behind the old yellow front of the brewery: src/ceresfront.js.
// Outlines are OpenStreetMap's. Their heights there do not fit (two storeys, and one piece of fourteen): here they are judged from eight pictures and from the length of the shadows on the aerial photo, `HIGH`, which build-data reads too. Balconies and windows follow the pictures' rhythm; by rule: which window sits where, the sides no picture shows.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat, rise, rnd, tools } from './marks/kit.js';
import { stacked, tray } from './masonry.js';
import { HIGH } from './ceresplaza-plan.js';
import { front } from './ceresfront.js';
const SAND = hex('#c6a77d'), BLACK = hex('#4a4341'), FR = '#2b2f31', S = 3.05;
export function* build(city, mat, night) {
  const shop = workshop(city, night), ids = Object.keys(HIGH).map(Number), t = tools(shop, rise(-890, 100) + .1), { pen, B } = shop; shop.own(ids, () => true); const DEEP = -3.4;
  const parts = ids.map(id => { const n = id % 100, kind = [0, 8, 9].includes(n) ? 'black' : n === 13 ? 'hut' : n > 11 ? 'front' : 'sand'; return { r: B(id).r[0], y0: 0, y1: n === 12 ? 29.6 : n === 11 ? 21.97 : HIGH[id], kind, n }; }), work = []; stacked(t, parts, (k, p, y, i) => work.push([k, p, y, i]));
  let c = 0; for (const [k, p, y0, side] of work) {
    if (c++ % 9 === 8) yield; const H = p.y1, ny = -k.d[0], nx = k.d[1], seed = p.n * 7 + side;
    if (p.kind === 'front') continue; // src/ceresfront.js
    if (p.kind === 'hut') { const m = Math.max(1, Math.round(k.L / 3.6)), a = k.L / m; if (k.L > 3) for (let j = 0; j < m; j++) { k.win(a * (j + .5) - .4, 1.5, .35, 2.9, { cols: 1, rows: 1, frame: FR, deep: .2, bar: .07 }); k.box(a * (j + .5) + .4, a * (j + .5) + 1.45, .35, 2.9, -.02, .02, hex('#2f3133')); } k.wall([0, k.L, DEEP, H], BLACK, L.brick); continue; }
    const black = p.kind === 'black', wall = black ? BLACK : SAND, F = Math.round((H - .7) / S), sunny = ny < -.5 || black && Math.abs(nx) > .6 && (p.n ? nx > 0 : nx < 0) || p.n === 10 && nx > .5, n = Math.max(1, Math.round(k.L / (sunny ? 5.2 : 3.4))), w = k.L / n, top = [];
    for (let f = 0; f < F; f++) { const y = f * S; if (y + 2.6 < y0) continue; for (let j = 0; j < n; j++) { const u = w * (j + .5), s = (f + j) % 2 ? 1 : -1; if (sunny && k.L > 4) { k.win(u + s * .45, 2.1, y + .12, y + 2.4, { cols: 2, rows: 1, frame: FR, deep: .18, bar: .07 }); if (w > 4.4) { k.win(u - s * 1.75, .85, y + .35, y + 2.4, { cols: 1, rows: 1, frame: black ? '#d3d5d4' : FR, deep: .18 }); if (black) k.box(u - s * 1.75 + (s > 0 ? .43 : -1.05), u - s * 1.75 + (s > 0 ? 1.05 : -.43), y + .35, y + 2.4, -.02, .02, hex('#2f3133')); } if (f) top.push([u + s * .55, y + .1, Math.min(3.7, w - .9)]); }
        else if (k.L > 1.8) { const wide = (f * 5 + j * 3 + seed) % 3; k.win(u + s * .35, wide ? .95 : 1.65, y + .4, y + 2.45, { cols: wide ? 1 : 2, rows: 1, frame: black ? '#d3d5d4' : FR, deep: .2, bar: .07 }); } } }
    k.wall([0, k.L, y0 ? y0 - .1 : DEEP, H], wall, L.brick); if (black) for (let f = 2; f < F; f += 3) k.box(0, k.L, f * S - .03, f * S + .03, 0, .012, hex('#2d2928')); for (const [u, y, b] of top) tray(t, k, u, y, b, 1.55, { col: '#c5bfb1' }); }
  yield; for (const p of parts) { if (p.kind === 'front') continue; t.top(p.r, p.y1, { col: '#54585c', edge: .3, rim: p.kind !== 'sand' ? '#3a3837' : '#8f8c84' }); const c0 = [0, 1].map(i => p.r.reduce((s, q) => s + q[i], 0) / p.r.length); if (p.kind !== 'hut') t.slabOf([[-1.1, -.9], [1.1, -.9], [1.1, .9], [-1.1, .9]].map(([x, y]) => [c0[0] + x, c0[1] + y]), p.y1, p.y1 + 1.2, '#7c8082', L.metal); }
  yield* front(t, shop);
  yield { ...shop.finish(mat, 48), lamps: [] };
}
