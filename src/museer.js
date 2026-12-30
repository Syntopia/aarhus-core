// The museums in the university park, all yellow brick under yellow tiles: Naturhistorisk Museum (1941), a tall house with low wings round a yard, and Steno Museet (1994), three gabled houses pushed past each other.
// Outlines and the main house's height are OpenStreetMap's, the roofs' lie from the aerial photo. The entrances are judged from six pictures on Wikimedia Commons (Kenny Arne Lang Antonsen, RhinoMind, Villy Fink Isaksen, CC BY-SA) and two on Mapillary (tryl, CC BY-SA). By rule: windows on the sides no picture shows. The turtle above the door is a plain shape of ours.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat } from './shapes.js';
import { frame, rect, rise, tools } from './marks/kit.js';

const BRICK = hex('#c4a76c'), WALL = '#c4a76c', TILE = '#c3a56b', WHITE = '#e9e7df', DARK = '#3b4042', WOOD = hex('#8a5230'), STEP = hex('#b98d52'), GREY = '#8a8f90';
export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen } = shop, base = pts => tools(shop, Math.max(...pts.map(p => rise(...p)))), roof = { col: TILE, lay: L.pantile, over: .12, verge: .1, trim: WALL, wall: WALL, thick: .12 };
  // a gabled house over four corners; the ridge runs along the first side. win: [side, floors, bay, first storey]
  const house = (r, eave, top, wins, { t = base(r), each, hip } = {}) => { const m = (r[0][0] + r[3][0]) / 2; t.round(r, (k, i) => { for (const [s, floors, bay, first = 0, w = 1.5] of wins) if (s === i) t.rows(k, { floors, first, h: 3.1, sill: 1, w, wh: 1.35, bay, cols: 2, rows: 1, frame: WHITE, deep: .16, bar: .07, ledge: '#c8b27c' }); each?.(k, i, t); const g = i % 2 === 1 && !hip; k.wall(g ? [[0, -2.5], [k.L, -2.5], [k.L, eave], [k.L / 2, top], [0, eave]] : [0, k.L, -2.5, eave], BRICK, L.brick); }); t.pitch(r, eave, top, { ...roof, bare: hip ? [] : [1, 1], hip: hip || 0 }); return t; };
  // ---------- Naturhistorisk Museum ----------
  { const main = [[-264.8, 1267.8], [-277.5, 1302.2], [-290.3, 1297.5], [-277.5, 1263]]; house(main, 11.2, 16.6, [[0, 3, 3.1, 0, 1.3], [2, 3, 3.1, 1, 1.3]], { each: (k, i, t) => { if (i === 3) { // the gable to the yard: the name and the door above broad steps
        const u = k.L * .42; k.win(u, 2.1, 1.45, 3.9, { cols: 2, rows: 1, frame: '#8a5230', deep: .3, lit: .8 }); for (const s of [-1, 1]) k.box(u + s * 1.62 - .52, u + s * 1.62 + .52, 1.45, 3.95, 0, .09, WOOD, L.wood); k.box(u - 2.4, u + 2.4, 3.98, 4.12, 0, .25, hex('#7f9c8f'), L.metal); t.text(k, 'NATURHISTORISK MUSEUM', k.L / 2, 4.75, .62, { ink: '#e6e4dc', o: .09, wide: 13.5 }); for (let s = 0; s < 8; s++) k.box(u - 3.4, u + 3.4, -1.2, 1.42 - s * .175, 0, 1.4 + s * .34, STEP, L.brick); shop.ivy(k, 0, k.L, 5.6, 12, (a, b) => b < 11.2 + (1 - Math.abs(a / k.L * 2 - 1)) * 4 ? .55 : 0, 7);
        { const c = [k.L * .3, 7]; k.slab(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283; return [c[0] + .95 * Math.cos(a) * (1 - .15 * Math.cos(a)), c[1] + .52 * Math.sin(a)]; }), .25, .55, hex('#75838a'), L.metal); for (const [a, b, x, y] of [[-.8, 0, -1.5, .1], [-.5, .35, -1.1, 1.1], [-.4, -.3, -1, -.9], [.7, .2, 1.3, .6], [.7, -.2, 1.3, -.5]]) k.slab([[c[0] + a, c[1] + b - .14], [c[0] + x, c[1] + y - .06], [c[0] + x, c[1] + y + .06], [c[0] + a, c[1] + b + .14]].sort((p, q) => Math.atan2(p[1] - c[1] - (b + y) / 2, p[0] - c[0] - (a + x) / 2) - Math.atan2(q[1] - c[1] - (b + y) / 2, q[0] - c[0] - (a + x) / 2)), .3, .42, hex('#75838a'), L.metal); }
      } else if (i === 1) for (const s of [-3, 0, 3]) k.win(k.L / 2 + s, 1.3, 8.3, 9.9, { cols: 2, rows: 1, frame: WHITE, deep: .16 }); } });
    house([[-313.7, 1275.8], [-326.4, 1271], [-314.2, 1238.3], [-301.5, 1243]].map((p, i, a) => a[(i + 1) % 4]), 5.4, 9.8, [[0, 2, 3.2, 0, 1.7], [2, 2, 3.2, 0, 1.7], [1, 2, 4.2], [3, 2, 4.2]], {});
    house([[-261.9, 1260], [-243.2, 1266.9], [-247.8, 1279.4], [-266.6, 1272.4]], 4.6, 8.6, [[0, 1, 3.1], [2, 1, 3.1], [1, 1, 4.4]]);
    house([[-267.5, 1248.3], [-273.5, 1264.5], [-286.1, 1259.8], [-280.1, 1243.6]], 4.6, 8.6, [[0, 1, 3.1], [2, 1, 3.6], [3, 1, 4.4]]);
    // the flat house under metal between the wings, and the two low links
    { const r = [[-301.3, 1258.3], [-278.9, 1266.7], [-286.1, 1286], [-308.5, 1277.7]], t = base(r), H = 5.6; t.round(r, k => { t.rows(k, { floors: 1, h: 3, sill: 1.1, w: 1.9, wh: 1.5, bay: 3, cols: 2, rows: 1, frame: DARK, deep: .16 }); k.wall([0, k.L, -2.5, H], BRICK, L.brick); }); t.top(r, H, { col: GREY, lay: L.metal, edge: .15, rim: '#9aa0a1' }); const f = frame(r[0], Math.atan2(8.4, 22.4)); for (let u = 1.5; u < 23.5; u += 1.6) t.bar([...f(u, .4), H + .03], [...f(u, 20.2), H + .03], .06, .1, '#7b8182'); t.slabOf(rect(f, 11, 12.6, 12, 13.4), H, H + 1, '#a9654a', L.brick); }
    for (const [r, h] of [[[[-306.5, 1256.4], [-305.2, 1252.8], [-286.1, 1259.8], [-277.5, 1263], [-278.9, 1266.7], [-301.3, 1258.3]], 3.6], [[[-268.1, 1276.7], [-266.6, 1272.4], [-258.7, 1275.3], [-260.3, 1279.6]], 3]]) { const t = base(r); t.round(r, (k, i) => { if (k.L > 6 && i < 3) t.rows(k, { floors: 1, h: 3, sill: .6, w: 1.7, wh: 1.9, bay: 2.4, cols: 2, rows: 1, frame: DARK, deep: .16 }); k.wall([0, k.L, -2.5, h], BRICK, L.brick); }); t.top(r, h, { col: '#6f6c67', edge: .1, rim: GREY }); } }
  yield;
  // ---------- Steno Museet ----------
  { const all = [[[-286.6, 1024.9], [-297.6, 1055.4], [-311.2, 1050.5], [-300.1, 1020]], [[-276.6, 1039.6], [-286.7, 1067.5], [-300.2, 1062.6], [-290.1, 1034.7]], [[-258.7, 1032.2], [-269.6, 1062.4], [-283.1, 1057.5], [-272.1, 1027.4]]], t = base(all.flat());
    all.forEach((r, n) => { const eave = [6.2, 7, 6.2][n], top = eave + 5.4; house(r, eave, top, n === 1 ? [] : [[0, 1, 5, 0, 1.6], [2, 1, 5, 0, 1.6]], { t, each: (k, i) => { const m = k.L / 2; if (i === 1) { // the gables in the north
          if (n === 1) { k.win(m - 1.2, 4.6, .1, 3, { cols: 4, rows: 3, frame: WHITE, deep: 1, bar: .06, lit: .9 }); k.holes.push([[[m - 3.5, 3.02], [m + 1.1, 3.02], [m + 1.1, 7.1], [m - 3.5, 7.1]], .55]); k.rect(m - 3.5, m + 1.1, 3.02, 7.1, -.55, BRICK, L.brick); t.text(k, 'STENO MUSEET', m + 4, 2.95, .42, { ink: '#e9e7df', o: .07, wide: 9 }); } else { k.win(m - .5, 1.7, 3.4, 5, { cols: 2, rows: 2, frame: WHITE, deep: .2 }); k.box(m + .5, m + 3, top - 2.6, top - 2.1, 0, .05, hex('#7f7048'), L.metal); } }
        else if (i === 3) { k.win(m, 7, .2, 2.9, { cols: 6, rows: 2, frame: WHITE, deep: .5, bar: .07, lit: .8 }); k.win(m, 3.4, 4, 5.7, { cols: 3, rows: 1, frame: WHITE, deep: .25, bar: .07 }); } } }); });
    // glass where the houses pass each other is by rule; the round herb garden lies in the south
  }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
