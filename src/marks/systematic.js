// The glass tower on Søren Frichs Vej and its low wing (2021). Outlines are OpenStreetMap's; 58 m is the builder's figure. Judged from nine pictures from the user: the storeys that are joined in groups, the round corners,
// the fins of bronze, the recessed foot and which fields are dark. By rule: which field is dark, the plant on the roof. The firm's name is left out, as elsewhere.
import { L, tools, C, rise, frame, rect, grow, fillet, ccw, rnd } from './kit.js';
import { clearRails } from '../masonry.js';
const BRONZE = '#4a3830', DARK = '#2e2320', FOOT = 10.2, BELLY = 12.4, H = 4.02, GROUPS = [1, 2, 3, 2, 3];
export default function* (w, extra) {
  const at = [-1873.4, -511.9], z = rise(...at), t = tools(w, z), f = frame(at, -.958), B = C(BRONZE), D = C(DARK), P = [[-1886.9, -510.9], [-1883.7, -504.5], [-1872.6, -497.3], [-1860.1, -512], [-1859.1, -514], [-1872.7, -525.4], [-1876.2, -526.1]].map(p => f.to(...p)), lo = i => Math.min(...P.map(p => p[i])), hi = i => Math.max(...P.map(p => p[i]));
  const r = fillet(rect(f, lo(0), hi(0), lo(1), hi(1)), 3.4), low = fillet(ccw([[-1872.7, -525.4], [-1860.8, -542.1], [-1855.4, -518.6], [-1862, -509.6], [-1871, -512]]), [0, 3.1, 0, 0, 0], .8);
  // ---------- the tower: a skin of glass and dark fields behind fins ----------
  const tops = []; let y = BELLY; for (const g of GROUPS) { tops.push([y, y + g * H, g]); y += g * H; } const top = y;
  t.round(r, (k, i) => { const round = k.L < 3, n = round ? 1 : Math.round(k.L / 1.36), c = k.L / n; tops.forEach(([a, b, g], q) => { for (let e = 0; e < n; e++) { const dark = !round && rnd(e * 3.1 + i, q * 7.7) < .27; for (let j = 0; j < g; j++) { const y0 = a + j * H; if (dark) k.rect(c * e, c * (e + 1), y0, y0 + H, 0, rnd(e, j + q * 5) < .4 ? C('#23211f') : B, L.metal); else k.pane(c * e, c * (e + 1), y0, y0 + H, 0, 1); } }
      if (!round) for (let e = 0; e <= n; e++) k.box(Math.max(0, c * e - .05), Math.min(k.L, c * e + .05), a, b, 0, .34, B, L.metal); else if (i % 3 === 1) k.box(-.03, .04, a, b, 0, .08, B, L.metal); for (let j = 1; j < g; j++) k.box(0, k.L, a + j * H - .13, a + j * H + .1, 0, .09, D, L.metal); }); });
  for (const [a] of tops.slice(1)) t.belt(r, a - .22, a + .2, .42, BRONZE); t.belt(r, top, 58, .3, BRONZE); yield;
  t.round(r, k => k.rect(0, k.L, FOOT, BELLY, .3, B, L.metal)); t.belt(r, FOOT, BELLY + .1, .32, BRONZE); t.under(grow(r, .3), FOOT + .03, '#5b463c', L.metal); t.top(r, top + .6, { col: '#4a4c4c', edge: 0 }); t.round([...grow(r, -.35)].reverse(), k => k.rect(0, k.L, top + .5, 58, 0, B, L.metal)); t.belt(grow(r, -.35), 57.9, 58, .6, BRONZE);
  t.slabOf(rect(f, -5.5, 4.5, -3.2, 3.2), top + .6, top + 1.5, '#8b8f8f', L.metal);
  // the foot: two storeys of glass, set back, with columns in front
  t.round(grow(r, -1.5), (k, i) => { const n = Math.max(1, Math.round(k.L / 1.7)), c = k.L / n; for (let e = 0; e < n; e++) { k.pane(c * e, c * (e + 1), .1, 4.9, 0, 1); k.pane(c * e, c * (e + 1), 5.3, FOOT, 0, 1); } k.box(0, k.L, 4.85, 5.35, 0, .1, D, L.metal); k.rect(0, k.L, -3, .12, .01, D, L.metal); if (k.L > 3) for (let e = 0; e <= n; e++) k.box(c * e - .04, c * e + .04, 0, FOOT, 0, .16, B, L.metal); }); yield;
  // ---------- the low wing: two tall storeys, half glass and half bronze, a high edge ----------
  const TOP = 11.2, EDGE = 9.5; t.round(low, (k, i) => { const p = k.plan(k.L / 2, .4), q = f.to(...p); if (q[0] > lo(0) && q[0] < hi(0) - 1.4 && q[1] > lo(1) + 1.4 && q[1] < hi(1) - 1.4) return; const round = k.L < 2, n = round ? 1 : Math.round(k.L / 1.85), c = k.L / n; for (let e = 0; e < n; e++) for (const [a, b] of [[.12, 4.6], [5.1, EDGE]]) { if (!round && e < n * .42 && i !== 1) k.rect(c * e, c * (e + 1), a, b, 0, C('#3b2a26'), L.metal); else k.pane(c * e, c * (e + 1), a, b, 0, 1); }
    k.box(0, k.L, 4.55, 5.15, 0, .06, D, L.metal); k.rect(0, k.L, -3, .14, .01, D, L.metal); if (!round) for (let e = 0; e <= n; e++) k.box(Math.max(0, c * e - .05), Math.min(k.L, c * e + .05), 0, EDGE, 0, .3, B, L.metal); k.rect(0, k.L, EDGE, TOP, .33, B, L.metal); });
  t.belt(low, EDGE, TOP, .34, BRONZE); t.top(low, TOP - .1, { col: '#6b6d6a', edge: 0 }); { const g = grow(low, -1.2), rails = []; g.forEach((p, i) => { const q = g[(i + 1) % g.length], u = f.to(...p); if (u[0] < hi(0) && u[1] < hi(1) && u[1] > lo(1) && u[0] > lo(0)) return; rails.push([[p[0], z + TOP, -p[1]], [q[0], z + TOP, -q[1]], [q[0], z + TOP + 1.1, -q[1]], [p[0], z + TOP + 1.1, -p[1]]]); }); w.group.add(clearRails(rails)); }
  for (const p of [f(hi(0) + 3, 8), f(-14, -11), f(6, -12)]) extra.lamps.push([...p, 4]);
  yield;
}
