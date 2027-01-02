// Filling stations: canopy, pumps on their islands, posts, and the board of prices by the road. One module for all in STATIONS; their shops are ordinary houses of the map.
// Outlines and places of the roofs are OpenStreetMap's. Colours, the boards and where they stand are judged from pictures on Mapillary (mapnerd_dk, mszilas, tryl, nico, jan_solem; CC BY-SA). By rule: heights, the number of pumps, the prices, the far sides of the car wash. No company's name or mark.
import { L, tools, C, frame, rect, rise, fillet } from './kit.js';

const WHITE = C('#e6e7e4'), DARK = C('#2c3235');
// roof: its outline, against the clock; way: where the cars point; at: the islands' middles [x, y, way of its own]; board: [x, y, the road's way]; band and board colours
export const STATIONS = {
  'tank-ring': { roof: [[516, 2106.8], [531.8, 2097.3], [540.3, 2111.2], [524.5, 2120.7]], way: 1.024, at: [[527.4, 2109.5], [520.2, 2113.8]], board: [511, 2104, -2.2], band: '#c93a34', edge: '#e6e7e4', tall: 6.5 },
  'tank-randers': { roof: [[-446.8, 2561], [-434.4, 2565.8], [-437, 2572.5], [-449.4, 2567.8]], way: .369, at: [[-445, 2565.6], [-438.8, 2568]], board: [-457, 2556, 1.96], band: '#e8772e', edge: '#e8772e', tall: 7.5 },
  'tank-randers2': { roof: [[-500.2, 2656], [-492.9, 2635.8], [-477.9, 2641.3], [-482.8, 2654.9], [-484.4, 2659], [-485.3, 2661.4]], way: 1.92, at: [[-486.6, 2643.9], [-490, 2653.4]], board: [-492.5, 2631.5, 1.97], band: '#20344f', edge: '#20344f', tall: 7 },
  'tank-skander': { roof: [[-1530.6, -1806.1], [-1534, -1798.2], [-1540.5, -1800.9], [-1547.3, -1794.5], [-1553.2, -1801], [-1545.3, -1807.9], [-1545.3, -1818.6], [-1537.2, -1818.6], [-1537.2, -1808.7]], way: .8, at: [[-1547, -1801.2], [-1541.2, -1813.6, 1.571]], board: [-1546, -1824, 0], band: '#c93a34', edge: '#e6e7e4', tall: 6.5 },
  'tank-viby': { roof: [[-1736.8, -1893.3], [-1724.7, -1908.2], [-1715.7, -1901], [-1725.4, -1889.4], [-1733.7, -1890.7]], way: -.89, at: [[-1729, -1895.4], [-1723.2, -1902.5]], board: [-1704, -1904, -2.46], band: '#e9b72c', edge: '#e6e7e4', tall: 7 },
  'tank-soren': { roof: [[-1685.3, -259], [-1690, -253.3], [-1706.7, -267.1], [-1701.9, -272.9]], way: .69, at: [[-1689.8, -258.4], [-1696, -263.1], [-1702.2, -267.9]], board: [-1680, -273, -2.84], band: '#ecc52e', edge: '#ecc52e', tall: 6.5 },
  'tank-frichs': { roof: [[-2515.5, -620.5], [-2523.6, -609.6], [-2529.4, -613.9], [-2521.3, -624.8]], way: .66, at: [[-2520, -620.6], [-2525, -613.9]], board: [-2512, -627.5, .29], band: '#e8772e', edge: '#e8772e', tall: 6 },
  'tank-viborg': { roof: [[-2410.1, 991.1], [-2403.9, 997.8], [-2417, 1006.8], [-2422.1, 999.5]], way: -.6, at: [[-2414.2, 1003], [-2408.4, 999]], board: [-2400, 999, 2.53], band: '#e8772e', edge: '#e8772e', tall: 5.5 },
  // the one with a car wash, after pictures of May 2017 (tryl): a round yellow edge, pumps without a shop
  'tank-silkeborg': { roof: [[-3268.3, -151.3], [-3265.2, -157.5], [-3252.7, -151.1], [-3255.9, -144.9]], round: 1.1, way: .473, at: [[-3264.3, -152.7], [-3256.7, -148.8]], board: [-3273, -166.3, .12], band: '#f2b90f', edge: '#f2b90f', foot: '#f2b90f', tall: 6, wash: [[-3273.5, -132.9], [-3267.4, -144.6], [-3256.9, -139.2], [-3262.9, -127.4]], masts: [[-3262, -166.6], [-3250.5, -164.4]] },
};
export default function* (w, extra) {
  const S = STATIONS[extra.mark.id], R = S.roof, a2 = R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), r0 = a2 > 0 ? R : [...R].reverse(), r = S.round ? fillet(r0, S.round, .35) : r0, Z = Math.max(...r.map(p => rise(...p))), top = tools(w, Z), h = 4.8, band = C(S.band), edge = C(S.edge);
  top.round(r, k => { k.box(0, k.L, h, h + 1, -.2, 0, edge, L.smooth); k.box(-.02, k.L + .02, h + .22, h + .78, -.02, .03, band, L.smooth); k.box(0, k.L, h - .06, h, -.3, .02, WHITE, L.metal); }); top.top(r, h + .85, { col: '#8b9092', lay: L.metal, edge: 0 }); top.under(r, h + .04, '#e2e5e3', L.metal);
  for (const [x, y, own] of S.at) { const f = frame([x, y], own ?? S.way), z = rise(x, y), t = tools(w, z), up = Z - z + h + .04, box = (a, b, c, d) => rect(f, a, b, c, d);
    t.slabOf(box(-2.6, 2.6, -.6, .6), -.5, .15, '#a9a59b', L.granite); if (S.foot) t.slabOf(box(-1.5, 1.5, -.42, .42), .1, .22, S.foot, L.smooth);
    for (const u of [-2, 2]) { t.slabOf(box(u - .13, u + .13, -.13, .13), 0, up, '#d5d8d7', L.metal); w.block.push([...f(u, 0), .3]); }
    for (const u of [-.85, .85]) { const q = box(u - .5, u + .5, -.3, .3); t.round(q, (k, i) => { k.wall([0, k.L, .1, 1.95], WHITE, L.smooth); k.box(-.01, k.L + .01, .15, .4, 0, .02, DARK, L.smooth); k.box(-.01, k.L + .01, 1.65, 1.95, 0, .02, band, L.smooth); if (i % 2 === 0) { k.rect(.15, k.L - .15, 1.2, 1.55, .012, DARK, L.smooth); [DARK, C('#3f7a46'), DARK].forEach((c, j) => k.box(.2 + j * .26, .3 + j * .26, .75, 1.08, 0, .1, c, L.smooth)); } }); t.slabOf(q, 1.88, 1.96, '#e6e7e4', L.smooth);
      for (const s of [-1, 1]) t.rod([...f(u + .3, s * .36), 1], [...f(u + .5, s * .4), .3], .018, '#26292a', 5); w.block.push([...f(u - .25, 0), .42], [...f(u + .25, 0), .42]); }
    t.slabOf(box(-.18, .18, -.18, .18), .15, .95, '#4a5052', L.metal); extra.lamps.push([x, y, Z + h - .2, .8]); }
  yield;
  { const [x, y, way] = S.board, f = frame([x, y], way), t = tools(w, rise(x, y)), H = S.tall, q = rect(f, -.2, .2, -.95, .95), rows = ['95    13,59', 'D     12,89']; t.round(q, k => { k.wall([0, k.L, -.6, H], S.edge === S.band ? band : WHITE, L.smooth); });
    t.round(q, k => { if (k.L < 1) return; k.rect(.05, k.L - .05, H - 1.5, H - .08, .012, band, L.smooth); t.text(k, 'TANK', k.L / 2, H - .8, .5, { ink: S.band === '#20344f' || S.band === '#c93a34' ? '#f1f1ec' : '#2b3032', o: .02, lamp: .6 }); rows.forEach((s, j) => { const m = H - 1.95 - j * .68; k.rect(.12, k.L - .12, m - .28, m + .28, .014, DARK, L.smooth); t.text(k, s, k.L / 2, m, .32, { ink: '#ffb23c', o: .024, lamp: 1.3 }); }); });
    t.slabOf(q, H - .05, H + .01, S.edge, L.smooth); t.slabOf(rect(f, -.4, .4, -1.2, 1.2), -.5, .12, '#a9a59b', L.granite); for (const v of [-.6, 0, .6]) w.block.push([...f(0, v), .35]); }
  yield;
  for (const p of S.masts || []) { const t = tools(w, rise(...p)); t.post(p, -.4, 9, .075, '#e9eae7', L.smooth, .045, 10); w.block.push([...p, .2]); }
  if (S.wash) { // a hall of grey corrugated sheet with two lanes straight through: a gate at either end, closed
    const q = S.wash, Z = Math.max(...q.map(p => rise(...p))), t = tools(w, Z), low = Math.min(...q.map(p => rise(...p))) - Z - .5, H = 5.5, SHEET = C('#8f9aa2'), RIB = C('#a7b1b7'), TRIM = C('#5d676d');
    t.round(q, (k, i) => { const ends = i % 2 === 0, gates = ends ? [k.L * .27, k.L * .73] : [];
      k.rect(0, k.L, low, H, 0, SHEET, L.metal); k.box(0, k.L, low, .25, 0, .03, TRIM, L.smooth);
      for (let v = .4; v < H - .3; v += .3) { let u = .05; for (const g of [...gates, null]) { const e = g === null ? k.L - .05 : g - 1.95; if (v > 3.5 || g === null) { if (v > 3.5) { k.box(.05, k.L - .05, v, v + .13, -.02, .035, RIB, L.metal); break; } } if (e - u > .1) k.box(u, e, v, v + .13, -.02, .035, RIB, L.metal); u = (g ?? 0) + 1.95; } }
      for (const u of [0, k.L]) k.box(u - .06, u + .06, low, H, -.05, .05, TRIM, L.metal);
      for (const g of gates) { k.box(g - 1.95, g + 1.95, 0, 3.5, -.02, .06, TRIM, L.smooth); // five sections: yellow at the foot and the top, panes between
        for (let j = 0; j < 5; j++) { const v = .08 + j * .66; if (j === 0 || j === 4) k.box(g - 1.75, g + 1.75, v, v + .62, .03, .1, band, L.smooth); else for (let m = 0; m < 3; m++) { const a = g - 1.75 + m * 1.18; k.box(a, a + 1.14, v, v + .62, .03, .09, band, L.smooth); k.rect(a + .09, a + 1.05, v + .09, v + .53, .102, C('#39464d'), L.smooth); } }
        if (i === 0) { k.box(g - 1.7, g + 1.7, 3.66, 4.3, .02, .14, band, L.smooth); t.text(k, 'BILVASK', g, 3.98, .4, { ink: '#2b3032', o: .155, lamp: .7 }); } }
      if (i === 1) { k.box(k.L - 2.6, k.L - 1.6, 0, 2.15, -.02, .07, C('#33393c'), L.smooth); k.box(k.L - 3.9, k.L - 3.2, 1.1, 2.0, 0, .08, band, L.smooth); k.box(k.L - 5, k.L - 4.5, .9, 1.5, 0, .18, C('#b8322b'), L.smooth); } });
    t.top(q, H, { col: '#6d7478', lay: L.metal, edge: .12, rim: '#5d676d' }); const c = [0, 1].map(j => (q[0][j] + q[1][j]) / 2); extra.lamps.push([c[0] - .9, c[1] - .5, Z + 4.4, .5]); }
  yield;
}
