// Bryggerhaven on the old Ceres ground, after eight photos. Measured: the four outlines. Judged: storeys, the balconies' rhythm, the wide arch in the south front, the corner shop. By rule: which window is where.
import { L, tools, C, rise, ccw, tidy, mid } from './kit.js';
const BRICK = '#b5aea1', MID = [-1160, -56];
const RINGS = [
  [7, [[-1113.3, -42.6], [-1111.7, -67.8], [-1123, -68.5], [-1123.2, -64.4], [-1121.6, -64.3], [-1123, -42.6], [-1120.7, -42.5], [-1121.5, -30.3], [-1123.2, -30.4], [-1123.5, -25.3], [-1112.7, -24.6], [-1111.6, -42.5]]],
  [6, [[-1132.9, -25.6], [-1132.3, -36.8], [-1162.1, -38.3], [-1162, -41.1], [-1184.2, -42.2], [-1184.1, -44.6], [-1209.5, -45.8], [-1210.1, -34.3], [-1186, -33.1], [-1186, -31.3], [-1163.1, -30.2], [-1163.2, -27.1]]],
  [7, [[-1159.9, -75.8], [-1160, -74], [-1135.1, -73], [-1135.1, -74.4], [-1110.7, -73.4], [-1110.2, -84.7], [-1134.8, -85.7], [-1134.9, -84.4], [-1158.2, -85.4], [-1158.1, -86.9], [-1182.8, -87.9], [-1183, -82.3], [-1207.1, -83.3], [-1207.6, -71.9], [-1183.5, -70.9], [-1183.2, -76.7]]],
  [5, [[-1206.9, -50], [-1193.6, -49.5], [-1192.8, -68.9], [-1206.1, -69.4]]]];
export default function* (w, extra) {
  const t = tools(w, Math.max(rise(-1160, -56), rise(-1115, -30), rise(-1205, -80)) + .12);
  for (const [n, [floors, r0]] of RINGS.entries()) { const r = ccw(r0); t.flats(r, { floors, wall: BRICK, low: -2.5, side: k => { const [x, y] = k.plan(k.L / 2), out = (x - MID[0]) * k.N[0] - (y - MID[1]) * k.N[2]; return k.L < 14 ? k.L < 4 ? 'blank' : 'end' : out > 0 ? 'street' : 'yard'; },
      ground: (k, u, j, c) => { if (n === 0 || j % 3 === 0) { k.win(u, c - .9, .1, 2.8, { lit: null, cols: 2, rows: 1, frame: '#2e3335', deep: .3 }); w.shopfront(k, u - c / 2 + .4, u + c / 2 - .4, 0, 2.85, -.32, (j * .23 + n * .31) % 1); } else k.win(u, 1.6, .6, 2.7, { cols: 2, rows: 1, frame: '#3a3f42', deep: .2 }); },
      more: (k, i) => { const [x, y] = k.plan(k.L / 2);
        if (n === 2 && Math.abs(x + 1146.5) < 3 && y < -84) { // the wide flat arch, its shop set back at one side, a way through at the other
          const m = k.L / 2, W = 17.5; k.win(m, W, .02, .3, { kind: 'low', lit: null, cols: 1, rows: 1, bar: .01, frame: BRICK, deep: 2.4 }); for (let a = 0; a <= 26; a++) { const g = Math.PI * a / 26, p = [m + (W / 2 + .2) * Math.cos(g), .3 + (W / 2 * .42 + .2) * Math.sin(g)]; k.slab([[p[0] - .11, p[1] - .22], [p[0] + .11, p[1] - .22], [p[0] + .11, p[1] + .22], [p[0] - .11, p[1] + .22]], 0, .025, C('#a59d90'), L.brick); }
          w.shopfront(k, m - 1, m + W / 2, 0, 3.6, -2.2, .4); w.shopfront(k, m - W / 2 + 1.5, m - 5, 0, 3.6, -2.2, .7); k.rect(m - 5, m - 1, 0, 3.8, -2.35, C('#23272a'), L.smooth); for (const u of [-1, 1.2, 3.4, 5.6]) k.box(m + u - .05, m + u + .05, 0, 3.7, -2.2, -2.08, C('#2e3335'), L.metal); return 1.4; } return 0; } });
    if (n === 0) { const k = t.kit([-1112.7, -24.6], [-1123.5, -25.3]); void k; const e = t.kit([-1111.7, -67.8], [-1113.3, -42.6]); e.box(-.2, e.L, 2.95, 3.6, 0, .35, C('#8a4a2c'), L.wood); }
    yield; }
  { const k = t.kit([-1110.7, -60], [-1111.2, -52]); w.awning(k, 1, 6.5, 2.9, C('#2b3a55')); }
  // the yard: low walls of brick and benches of timber
  for (const [a, b] of [[[-1128, -46], [-1128, -58]], [[-1150, -66], [-1166, -66.6]], [[-1176, -50], [-1186, -50.4]]]) { t.bar([...a, .28], [...b, .28], .5, .56, '#a9a69e', L.plaster); t.bar([...a, .6], [...b, .6], .55, .08, '#7a5c40', L.wood); t.fence(a, b, .35); }
}
