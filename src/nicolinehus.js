// Nicolinehus by Bassin 7 (AART, 2023): two blocks of red-brown brick that climb a storey for every six metres, with boxes of pale concrete for balconies, a terrace on every step and a food hall behind an arcade on Strædet. Beside it the site with the row of containers across Johanne Bergs Gade.
// The outline and height of every storey are OpenStreetMap's; nicolinehus-plan.js says what was put right after the pictures. Judged from seven pictures by the user: brick, bands and ribs, two widths of window, where balconies start and stop, the ground floor, roofs and gardens from above, and where the containers stand.
// By rule: which window sits in which bay, which terrace has furniture, the outer fronts to the marina, all planting. No shop's name or logo; what serves food is told by what is inside.
import { workshop } from './workshop.js';
import { hex, face } from './kit.js';
import { LAYER as L } from './textures.js';
import { frame, rect, rnd, tools } from './marks/kit.js';
import { flat } from './shapes.js';
import { growth } from './hedge.js';
import { leafOf } from './trees.js';
import { planter, sofa, table } from './terraces.js';
import { clearRails } from './masonry.js';
import { COLUMNS, FRONT, FULL, G, GROUND, HUT, STOREY as H, YARD, site } from './nicolinehus-plan.js';

const BRICK = hex('#9a6351'), SOLDIER = hex('#9d6a58'), RIB = hex('#905a48'), PALE = hex('#d3d1ca'), UNDER = hex('#aeaca6'), BLACK = hex('#17191b'), STEEL = '#2a2d30', DECK = hex('#aaa197'), SLAT = hex('#8a6242'), CELL = hex('#1d2c44'), GRID = hex('#8d959c'), DARK = hex('#4a4c4e');
const FOOD = ['bar', 'restaurant', 'bakery', 'cafe', 'restaurant', 'bar', 'cafe'], SHOPS = ['food', 'food', 'beauty', 'flowers', 'cafe', 'food'];
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const inside = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
// an outline without points that lie on a straight line, and counter-clockwise
const clean = r => { let l = r, n; do { n = l.length; const i = l.findIndex((p, i) => { const a = l[(i + n - 1) % n], b = l[(i + 1) % n], d = len(a, b) || 1; return len(a, p) < .3 || Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / d < .35; }); if (i >= 0 && n > 3) l = l.filter((_, j) => j !== i); } while (l.length < n); const a = l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); return a < 0 ? [...l].reverse() : l; };

export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen, kit, B, block } = shop, t = tools(shop, 0), rails = [], green = [], beds = [], ringOf = id => B(1220511100 + id).r[0];
  // one storey's outline: every part that stands that high
  const south = j => j < 3 ? [ringOf(82), ringOf(86), FRONT] : j === 3 ? [ringOf(82), ringOf(86)] : [ringOf([83, 84, 85, 81, 80, 79, 78, 77, 76, 75, 74, 73, 72][j - 4])];
  const whole = [...GROUND.slice(0, 5), YARD[1], YARD[2], ...GROUND.slice(7)], north = j => j === 1 ? [GROUND] : j < 4 ? [whole] : j === 4 ? [ringOf(93), YARD] : [ringOf([94, 95, 96, 92, 91, 90, 89, 88][j - 5])];
  const BLOCKS = [{ at: south, n: 16, yard: [[894, 927.5], [942, 926.6], [948, 921.2], [910.7, 885.4], [881, 916], [888, 923]], seed: 3 }, { at: north, n: 12, yard: YARD, seed: 11 }];
  for (const b of BLOCKS) b.secs = Array.from({ length: b.n }, (_, i) => b.at(i + 1).map(clean));
  const topOf = j => G + H * (j - 1), roofAt = (x, y) => { let h = 0; for (const b of BLOCKS) b.secs.forEach((s, i) => { if (topOf(i + 1) > h && s.some(r => inside(x, y, r))) h = topOf(i + 1); }); return h; };

  // upright bricks in a band
  const soldier = (k, u0, u1, v0, v1, o = .014) => { const s = k.shift; pen.quad(k.at(u0, v0, o), k.at(u1, v0, o), k.at(u1, v1, o), k.at(u0, v1, o), k.N, [v0, s + u0, v0, s + u1, v1, s + u1, v1, s + u0], SOLDIER, L.brick, 0); };
  // bricks laid in and out: ribs that catch the light
  const ribs = (k, u0, u1, v0, v1) => { const o = .055; for (let v = v0; v < v1 - .05; v += .205) { k.rect(u0, u1, v, v + .1, o, RIB, L.brick); for (const [w, s] of [[v + .1, 1], [v, -1]]) { const p = [k.at(u0, w, 0), k.at(u1, w, 0), k.at(u1, w, o), k.at(u0, w, o)]; pen.quad(...(s > 0 ? [p[3], p[2], p[1], p[0]] : p), [0, s, 0], [0, 0, 1, 0, 1, o, 0, o], RIB, L.brick, 0); } } };
  const sheet = (k, u0, u1, v0, v1, o) => rails.push([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => k.at(u, v, o)));
  const window = (k, u, w, y) => { k.win(u, w, y + .32, y + 2.66, { cols: w > 1.4 ? 2 : 1, rows: 1, frame: STEEL, deep: .2, bar: .07 }); sheet(k, u - w / 2, u + w / 2, y + .36, y + 1.32, -.05); };
  // a box of pale concrete with a slot in its front, and glass on top. low: the slot sits to the left or the right
  const balcony = (k, u, y, w, q) => { const a = u - w / 2, b = u + w / 2, D = 1.75, y0 = y - .24, y1 = y + .62, s = q ? a + .55 : b - 2.05, e = [[s, y + .14], [s + 1.5, y + .14], [s + 1.5, y + .42], [s, y + .42]];
    k.ring(e, [[a, y0], [b, y0], [b, y1], [a, y1]], D - .14, D, PALE, L.plaster); t.back(k, a, b, y0, y + .14, D - .14, PALE, L.plaster); t.back(k, a, b, y + .42, y1, D - .14, PALE, L.plaster); t.back(k, a, s, y + .14, y + .42, D - .14, PALE, L.plaster); t.back(k, s + 1.5, b, y + .14, y + .42, D - .14, PALE, L.plaster);
    for (const x of [a, b - .13]) { t.side(k, x, y0, y1, 0, D - .14, PALE, L.plaster); t.side(k, x + .13, y0, y1, 0, D - .14, PALE, L.plaster); } const p = [k.at(a, y0, 0), k.at(b, y0, 0), k.at(b, y0, D - .14), k.at(a, y0, D - .14)]; pen.quad(...p, [0, -1, 0], [0, 0, w, 0, w, D, 0, D], UNDER, L.plaster, 0); const f = p.map(v => [v[0], y, v[2]]); pen.quad(f[3], f[2], f[1], f[0], [0, 1, 0], [0, 0, w, 0, w, D, 0, D], UNDER, L.plaster, 0);
    for (const x of [a, b - .13]) { const o = 0, g = [k.at(x, y1, o), k.at(x, y1, D - .14), k.at(x + .13, y1, D - .14), k.at(x + .13, y1, o)]; pen.quad(...g, [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], PALE, L.plaster, 0); }
    sheet(k, a, b, y1, y + 1.12, D - .07); for (const x of [a + .06, b - .06]) rails.push([k.at(x, y1, 0), k.at(x, y1, D - .07), k.at(x, y + 1.12, D - .07), k.at(x, y + 1.12, 0)]); };
  // the ground floor between two piers: dark glass below a black band, set back in the wall. kind: what is behind it
  const front = (k, u0, u1, kind, s, { door, o = -.4, top = 3.35 } = {}) => { const n = Math.max(1, Math.round((u1 - u0) / 2.5)), c = (u1 - u0) / n; for (let i = 0; i < n; i++) { const a = u0 + c * i; shop.cafefront(k, a, a + c, .12, top, o, s + i * .137, kind); } for (let i = 0; i <= n; i++) k.box(u0 + c * i - (i === n ? .07 : 0), u0 + c * i + (i ? 0 : .07), .02, top, o, o + .09, BLACK, L.metal); k.box(u0, u1, .02, .13, o, o + .1, BLACK, L.metal); k.box(u0, u1, top - .06, 3.98, o - .02, o + .1, BLACK, L.metal); if (door) { const a = u0 + c * Math.floor(n / 2); k.box(a + c / 2 - .03, a + c / 2 + .03, .13, 2.45, o + .02, o + .1, BLACK, L.metal); k.box(a, a + c, 2.42, 2.52, o + .01, o + .11, BLACK, L.metal); for (const e of [-.14, .11]) k.box(a + c / 2 + e, a + c / 2 + e + .03, .9, 1.7, o + .12, o + .15, hex('#8d9296'), L.metal); } };

  for (const b of BLOCKS) {
    // the walls that lie in one plane, storey by storey, so that windows stand above each other however far a storey reaches
    const lines = []; b.secs.forEach((rings, i) => rings.forEach((r, q) => r.forEach((p, n) => { const e = r[(n + 1) % r.length], l = len(p, e), d = [(e[0] - p[0]) / l, (e[1] - p[1]) / l], N = [d[1], -d[0]]; if (l < .5) return; const m = mix(p, e, .5), x = m[0] + N[0] * .4, y = m[1] + N[1] * .4; if (rings.some((o, w) => w !== q && inside(x, y, o))) return;
      let f = lines.find(o => o.d[0] * d[0] + o.d[1] * d[1] > .9995 && Math.abs((p[0] - o.base[0]) * o.N[0] + (p[1] - o.base[1]) * o.N[1]) < .45 && Math.abs(o.base[0] * d[0] + o.base[1] * d[1] - p[0] * d[0] - p[1] * d[1]) < 130); if (!f) lines.push(f = { d, N, base: p, cuts: [], segs: [] }); const s = v => (v[0] - f.base[0]) * f.d[0] + (v[1] - f.base[1]) * f.d[1], g = [s(p), s(e)]; f.segs.push([i + 1, ...g]); for (const v of g) if (!f.cuts.some(c => Math.abs(c - v) < .5)) f.cuts.push(v); })));
    for (const [li, f] of lines.entries()) {
      f.cuts.sort((p, q) => p - q); const s0 = f.cuts[0], P = s => [f.base[0] + f.d[0] * s, f.base[1] + f.d[1] * s], k = kit(P(s0), P(f.cuts.at(-1))), near = v => f.cuts.reduce((p, c) => Math.abs(c - v) < Math.abs(p - v) ? c : p), high = Math.max(...f.segs.map(s => s[0])); if (k.L < .6) continue; const mid = P((f.cuts[0] + f.cuts.at(-1)) / 2), court = inside(mid[0] + f.N[0] * 1.5, mid[1] + f.N[1] * 1.5, b.yard), strait = b.seed === 11 && Math.abs(f.N[1] + 1) < .05, lane = b.seed === 3 && f.N[1] > .98 && !court, water = f.N[0] > .6 && f.N[1] < -.6, gable = b.seed === 3 && f.N[0] > .6 && f.N[1] > .6 && f.cuts[0] < 20 && k.L < 16 && high > 14;
      // free parts of the line, in pieces of one step each
      const cells = f.cuts.slice(1).flatMap((c, i) => { const a = f.cuts[i], w = c - a, n = Math.max(1, Math.round(w / 6.4)); return Array.from({ length: n }, (_, m) => [a - s0 + w * m / n, a - s0 + w * (m + 1) / n]); });
      for (const [j, a0, b0] of f.segs) {
        const u0 = near(a0) - s0, u1 = near(b0) - s0, y0 = j === 1 ? 0 : topOf(j - 1), y1 = topOf(j); if (u1 - u0 < .3) continue;
        const mine = cells.map((c, i) => [...c, i]).filter(c => c[0] > u0 - .1 && c[1] < u1 + .1);
        if (j === 1) { ground(k, u0, u1, mine, { b, li, strait, lane, court, water, gable }); continue; }
        // the glass corner at the eastern end of the northern block: one tall field over three storeys
        const big = b.seed === 11 && water && k.L < 14 && j < 5; if (big) { if (j === 2) { const e = topOf(4) - .5; k.pane(u0 + 1, u1 - .8, y0 + .75, e, .03, .5); const n = 5, c = (u1 - u0 - 1.8) / n; for (let i = 0; i <= n; i++) k.box(u0 + 1 + c * i - .05, u0 + 1 + c * i + .05, y0 + .75, e, .02, .14, BLACK, L.metal); for (let i = 0; i <= 6; i++) { const v = y0 + .75 + (e - y0 - .75) * i / 6; k.box(u0 + .95, u1 - .75, v - .05, v + .05, .02, .13, BLACK, L.metal); } } k.wall([u0, u1, y0, y1], BRICK, L.brick); continue; }
        const panels = [];
        for (const [a, c, i] of mine) {
          const W = c - a, h = (q, z = 0) => rnd(li * 13.7 + i * 5.3 + b.seed + q, z + 1.9), top = Math.max(...f.segs.filter(s => near(s[1]) - s0 < a + .2 && near(s[2]) - s0 > c - .2).map(s => s[0])); if (W < 1.6) continue;
          const n = W > 4.4 ? 2 : 1, cw = W / n, out = P(s0 + (a + c) / 2), over = b.seed === 11 && court && j < 5;
          // balconies in most columns, moved to and fro storey by storey; none on the topmost storeys of a column
          const has = W > 4.1 && (!water || (cells.length - i) % 3 !== 2) && !gable && !strait && !(j === 2 && !water && !court) && j < top - (h(9) < .5 ? 0 : 1) && h(1) < (court ? .85 : water ? 1 : .55) && h(4, j) > .06 && !(court && (a < 3 || c > k.L - 3)) && !over, side = j % 2, w = Math.min(W - .5, h(3, j) < .16 ? 2.9 : 4.1), bu = (a + c) / 2 + (side ? .8 : -.8);
          if (has) balcony(k, Math.max(w / 2 + .05, Math.min(k.L - w / 2 - .05, bu)), y0 + .02, w, side); void out;
          // the tall window at the corner of the gable, two storeys high
          const corner = gable && i === cells.length - cells.length && j >= 15; if (corner && j === 16) { panels.push([a + 3.4, c - .3, y0]); }
          if (corner) { if (j === 15) k.win(a + 1.75, 2.7, y0 + .4, y1 + H - .7, { cols: 2, rows: 3, frame: STEEL, deep: .2, bar: .08 }); else k.holes.push([[[a + .4, y0], [a + 3.1, y0], [a + 3.1, y1 - .7], [a + .4, y1 - .7]], .2]); window(k, a + 4.6, .95, y0); continue; }
          for (let m = 0; m < n; m++) { const u = a + cw * (m + .5), t0 = h(m * 3 + 20), flip = h(m * 7 + 31, j) < .3, kind = has ? 'wide' : gable ? (m + i) % 2 ? 'wide' : 'two' : (t0 < .45) !== flip ? 'wide' : t0 < .8 ? 'slim' : 'two';
            if (cw < 2.3) window(k, u, .95, y0); else if (kind === 'wide') window(k, u, 1.95, y0); else if (kind === 'two') { window(k, u - .72, .95, y0); window(k, u + .72, .95, y0); } else { const e = h(m + 40) < .5 ? -1 : 1; window(k, u - e * .72, .95, y0); panels.push([u + e * .62 - .74, u + e * .62 + .74, y0]); } } }
        // the hole of the tall window reaches from one storey into the next: cut it at the joint
        if (gable && j === 15) for (const o of k.holes) if (o[0].some(p => p[1] > y1)) o[0] = o[0].map(([u, v]) => [u, Math.min(v, y1)]);
        k.wall([u0, u1, y0, y1], BRICK, L.brick); for (const [p, q, y] of panels) ribs(k, p, q, y + .4, y + 2.6);
        soldier(k, u0, u1, y0, y0 + (j === 2 ? .3 : .24)); if (j === 2) soldier(k, u0, u1, y0 - .001, y0 + .02, .013);
      }
      yield;
    }
  }

  function ground(k, u0, u1, mine, { b, li, strait, lane, court, water, gable }) {
    const top = G;
    // the food hall behind the arcade: glass from end to end, black above
    if (b.seed === 11 && Math.abs(k.N[2] - 1) < .05 && k.L > 40) { front(k, .1, k.L - .1, 'bar', .21, { o: .02 }); k.box(0, k.L, 3.98, top, 0, .12, BLACK, L.metal); t.text(k, 'MARKEDSHALLEN', k.L * .5, 3.66, .42, { ink: '#e9e4d8', o: .15, lamp: .8 }); t.text(k, 'MAD · DRIKKE · FÆLLESSKAB', k.L * .2, 3.66, .2, { ink: '#cfc8b8', o: .15, lamp: .6 }); return; }
    if (court) { for (const [a, c] of mine) if (c - a > 2) k.win((a + c) / 2, Math.min(2.2, c - a - .8), .5, 3, { cols: 2, rows: 1, frame: STEEL, deep: .2, bar: .07 }); k.wall([u0, u1, -.3, top], BRICK, L.brick); return; }
    void strait; const open = []; for (const [a, c, i] of mine) { const W = c - a, q = rnd(li * 7.1 + i * 3.7, b.seed); if (W < 1.8) continue; const p = lane ? .62 : .42, x = gable ? .15 : p; const way = water && !gable && i % 4 === 1; // every fourth bay by the water: a way in, a leaf of oak in a dark field
      open.push([a + x, c - x, i, q, way]); k.holes.push([[[a + x, 0], [c - x, 0], [c - x, 3.98], [a + x, 3.98]], .42]); }
    k.wall([u0, u1, 0, top], BRICK, L.brick); soldier(k, u0, u1, 4, top); k.box(u0, u1, 0, .12, 0, .03, hex('#6d6a66'), L.granite);
    for (const [a, c, i, q, way] of open) { if (way) { const m = (a + c) / 2; k.rect(a, c, .02, 3.98, -.36, DARK, L.metal); k.box(m - .1, m + 1.15, .04, 2.7, -.35, -.28, hex('#b9854c'), L.wood); shop.cafefront(k, a + .3, m - .3, .2, 3.2, -.33, q, 'office'); k.box(a, c, 3.25, 3.35, -.36, -.22, BLACK, L.metal); } else front(k, a, c, gable ? 'restaurant' : b.seed === 11 ? FOOD[Math.floor(q * 7)] : SHOPS[Math.floor(q * 6)], q, { door: q > .45 }); }
    // the black canopy round the foot of the tower
    if (gable) { k.box(-.9, k.L + .9, 3.98, 4.24, .02, 1.1, BLACK, L.metal); }
  }

  // ---------- the arcade: brick columns, a beam, a ceiling of slats with round lamps ----------
  { const e = t.kit(YARD[1], YARD[2]), d = 3.2, yb = 3.72; e.rect(0, e.L, yb, G, 0, BRICK, L.brick); soldier(e, 0, e.L, yb, G); const [a, c] = [GROUND[5], GROUND[6]], q = [YARD[1], YARD[2], c, a]; flat(pen, q, G - .08, BLACK, L.smooth, { down: true });
    const p = (s, r) => mix(mix(YARD[1], a, r), mix(YARD[2], c, r), s), n = Math.round(d / .16); for (let i = 0; i < n; i++) { const r = (i + .3) / n, r1 = r + .55 / n, l = [p(0, r), p(1, r), p(1, r1), p(0, r1)]; flat(pen, l, G - .16, SLAT, L.wood, { down: true }); for (const [x, y] of [[l[0], l[1]], [l[2], l[3]]]) { const g = t.kit(x, y); g.rect(0, g.L, G - .16, G - .08, 0, SLAT, L.wood); } }
    t.back(e, 0, e.L, yb, G, -.36, BRICK, L.brick); { const f = [e.at(0, yb, -.36), e.at(e.L, yb, -.36), e.at(e.L, yb, 0), e.at(0, yb, 0)]; pen.quad(...f, [0, -1, 0], [0, 0, e.L, 0, e.L, .36, 0, .36], SOLDIER, L.brick, 0); }
    for (const o of COLUMNS) { const f = frame(o, Math.atan2(e.d[1], e.d[0])); t.round(rect(f, -.55, .55, -.55, .55), g => g.rect(0, g.L, 0, yb, 0, BRICK, L.brick)); t.round(rect(f, -.6, .6, -.6, .6), g => g.box(0, g.L, 0, .1, -.05, 0, DARK, L.granite)); t.stop(...o, .74); } }
  yield;

  // ---------- roofs: a deck of grey boards on every step, a pale edge with glass on top, green along it ----------
  const steps = city.terraces.filter(o => { const m = o.r.reduce((s, p) => [s[0] + p[0] / o.r.length, s[1] + p[1] / o.r.length], [0, 0]); return m[0] > 866 && m[0] < 1000 && m[1] > 868 && m[1] < 1002; }), tops = [[72, 51.55], [88, 38.95], [86, 10.6]].map(([i, h]) => ({ h, r: ringOf(i), sun: 1 }));
  for (const [n, { h, r: r0, sun }] of [...steps, ...tops].entries()) {
    const r = clean(r0), yard = h > 13 && h < 14.5 && inside(950, 966, r), edges = r.map((p, i) => { const e = r[(i + 1) % r.length], l = len(p, e), N = [(e[1] - p[1]) / l, (p[0] - e[0]) / l], m = mix(p, e, .5), z = roofAt(m[0] + N[0] * .4, m[1] + N[1] * .4); return { p, e, l, z, free: z < h - .3 }; });
    for (const o of edges) if (o.free) { const k = kit(o.p, o.e); k.box(0, k.L, h - .28, h + .82, -.26, .045, PALE, L.plaster); if (!sun) { sheet(k, .05, k.L - .05, h + .84, h + 1.18, -.1); k.box(.05, k.L - .05, h + 1.17, h + 1.2, -.115, -.085, GRID, L.metal); } }
    if (sun) { // sun cells on the tops
      flat(pen, r, h + .02, hex('#3c3e40'), L.asphalt); const l = [...edges].sort((p, q) => q.l - p.l)[0], f = frame(l.p, Math.atan2(l.e[1] - l.p[1], l.e[0] - l.p[0])), depth = Math.max(...r.map(p => f.to(...p)[1])), nu = Math.floor((l.l - 1.6) / 1.75), nv = Math.floor((depth - 1.4) / 1.1); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (n % 3 === 1 && i > nu - 4 && j < 3) continue; const q = rect(f, .8 + i * 1.75, .8 + i * 1.75 + 1.68, .7 + j * 1.1, .7 + j * 1.1 + 1.02); if (q.every(p => inside(...p, r))) { flat(pen, q, h + .34 + (j % 2) * .05, CELL, L.metal); t.round(q, k => k.rect(0, k.L, h + .28 + (j % 2) * .05, h + .34 + (j % 2) * .05, 0, GRID, L.metal)); } }
      if (h > 30) { const c = edges.reduce((s, o) => [s[0] + o.p[0] / r.length, s[1] + o.p[1] / r.length], [0, 0]), q = rect(frame(c, f.a), 1.2, 4, -1.4, 1.4); t.slabOf(q, h, h + 2.3, STEEL, L.metal); } continue; }
    if (yard) { garden(r, h); continue; }
    flat(pen, r, h + .05, DECK.map(v => v * (.92 + .14 * rnd(n, 2))), L.wood); const s = q => rnd(n * 1.7 + 4, q), open = edges.filter(o => o.free && o.l > 5).sort((p, q) => p.z < q.z ? 1 : -1)[0]; if (!open) continue;
    const a = Math.atan2(open.e[1] - open.p[1], open.e[0] - open.p[0]), f = frame(open.p, a), W = open.l; planter(pen, green, f(.6, .52), f(W - .6, .52), h + .06, .42, .34, n); if (h < 8) { for (let u = 5.8; u < W - 3; u += 5.8) { const g = t.kit(f(u, .3), f(u, 3.9)); g.box(0, g.L, h, h + 1.5, -.08, .08, PALE, L.plaster); if (rnd(u, 5) < .5) table(pen, ...f(u - 2.8, 2.2), h + .06, a, rnd(u, 7)); } continue; }
    const D = Math.max(...r.map(p => f.to(...p)[1])); if (D < 4) continue; if (s(1) < .5) table(pen, ...f(W * (.25 + .4 * s(2)), 2.6 + s(3)), h + .06, a, s(4)); if (s(5) < .45) sofa(pen, ...f(W * (.55 + .2 * s(6)), D - 1.6), h + .06, a, s(7));
    if (s(8) < .3) for (const o of [0, 1.1]) { const q = rect(f, W * .2 + o, W * .2 + o + .65, 2.2, 4.1); t.slabOf(q, h + .28, h + .36, '#b08a5e', L.wood); }
    // the uppermost steps of the northern block have dark frames with sun cells above them
    if (n && h > 32 && r[0][1] > 960) { const q = rect(f, .5, W - .5, 1.1, D - .4); for (const p of q) t.post(p, h, h + 2.55, .06, STEEL); t.round(q, k => k.box(0, k.L, h + 2.45, h + 2.65, -.1, .02, BLACK, L.metal)); const m = Math.floor((W - 1.2) / 1.1); for (let i = 0; i < m; i++) { const c = rect(f, .6 + i * 1.1, .6 + i * 1.1 + 1.02, 1.2, D - .5); flat(pen, c, h + 2.6, CELL, L.metal); flat(pen, c, h + 2.54, BLACK, L.metal, { down: true }); } } }
  // the garden on top of the food hall: slabs along the houses, lawn, a slanting row of beds along Strædet and two roof lights
  function garden(r, h) { flat(pen, r, h + .04, hex('#b9b7b0'), L.slab); const c = [952.5, 965], q = r.map(p => mix(p, c, .24)), S = hex('#6f8250'); flat(pen, q, h + .1, S, L.grass); t.round(q, k => k.box(0, k.L, h, h + .12, -.06, .02, PALE, L.plaster)); const f = frame(YARD[1], Math.atan2(YARD[2][1] - YARD[1][1], YARD[2][0] - YARD[1][0]));
    for (let i = 0; i < 6; i++) { const g = frame(f(8 + i * 6.4, 3.6), f.a + .785), e = rect(g, -1.5, 1.5, -1.5, 1.5); if (i === 2 || i === 4) { t.round(e, k => k.rect(0, k.L, h, h + .5, 0, PALE, L.plaster)); flat(pen, e, h + .5, hex('#a9c0c6'), L.metal); for (const v of [-.5, .5]) t.bar([...g(-1.5, v), h + .53], [...g(1.5, v), h + .53], .07, .06, STEEL); } else { t.slabOf(e, h, h + .42, '#6a5b48', L.grass, '#cfcdc6', L.plaster); for (let j = 0; j < 9; j++) { const p = g(rnd(i, j) * 2.4 - 1.2, rnd(j, i) * 2.4 - 1.2); green.push([p[0], h + .45, p[1], .34 + .2 * rnd(i, j + 5), rnd(j, 3)]); } } }
    { const g = rect(frame([954, 970.5], f.a), -3, 3, -1.6, 1.6); t.round(g, k => k.rect(0, k.L, h, h + .7, 0, PALE, L.plaster)); flat(pen, g, h + .7, hex('#a9c0c6'), L.metal); const w = frame([954, 970.5], f.a); for (let i = 0; i <= 5; i++) t.bar([...w(-3 + i * 1.2, -1.6), h + .73], [...w(-3 + i * 1.2, 1.6), h + .73], .07, .06, STEEL); }
    for (let i = 0; i < 26; i++) { const p = mix(q[i % q.length], q[(i + 1) % q.length], rnd(i, 3)), o = mix(p, c, .12); green.push([o[0], h + .18, o[1], .4 + .3 * rnd(i, 1), rnd(i, 2)]); } }
  yield;

  // ---------- Strædet and the square: beds of concrete with a bench along them, the sign, a string of lamps ----------
  const bed = (o, a, w, d, bench) => { const f = frame(o, a), q = rect(f, -w / 2, w / 2, -d / 2, d / 2); t.round(q, k => { k.box(0, k.L, 0, .62, -.16, 0, PALE, L.plaster); t.back(k, .1, k.L - .1, .4, .62, -.16, PALE, L.plaster); }); flat(pen, q, .5, hex('#7b6b55'), L.grass); for (let i = 0, n = Math.round(w * d * 1.1); i < n; i++) { const p = f((rnd(i, o[0]) - .5) * (w - .8), (rnd(i, o[1]) - .5) * (d - .8)); beds.push([p[0], .5, p[1], .3 + .3 * rnd(i, 7), rnd(i, 9), .8 + .5 * rnd(i, 8)]); }
    if (bench) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) t.bar([...f(-1, s * (d / 2 + .1 + i * .115)), .46], [...f(1, s * (d / 2 + .1 + i * .115)), .46], .09, .05, '#8a6a4c', L.wood); for (let u = -w / 2 + d / 4; u <= w / 2 - d / 4 + .01; u += d / 3) t.stop(...f(u), d / 2 + .1); };
  for (const [x, y, w] of [[971, 946.9, 4.6], [958.5, 945.6, 4.6], [941, 945.9, 4.2], [926.5, 945.9, 4.2]]) bed([x, y], -.015, w, 2.1, 1);
  { const f = frame([977.6, 946.4], -.75), q = rect(f, -.65, .65, -.11, .11); t.slabOf(q, 0, 3.1, '#1f2327', L.metal); t.stop(...f(0), .6); for (const [a, c] of [[q[0], q[1]], [q[2], q[3]]]) { const k = t.kit(a, c); t.text(k, 'Nicolinehus', .65, 2.35, .24, { font: 'italic 500 120px "Snell Roundhand", Georgia, serif', o: .02 }); t.text(k, 'STRÆDET', .65, 1.6, .2, { o: .02 }); t.text(k, 'MARKEDSHALLEN', .65, 1, .13, { o: .02 }); [[-.24, .1], [-.12, .2], [0, .34], [.12, .26], [.24, .14]].forEach(([u, v]) => k.box(.65 + u, .65 + u + .1, 2.62, 2.62 + v, 0, .014, hex('#e8e6df'), L.smooth)); } }

  // ---------- the site with the containers ----------
  const box = (o, a, l, w, h, c, { white } = {}) => { const f = frame(o, a), C = hex(c), dim = C.map(v => v * .86); t.round(rect(f, -l / 2, l / 2, -w / 2, w / 2), (k, i) => { const m = Math.max(1, Math.round((k.L - .2) / .29)), s = (k.L - .2) / m, y0 = .26, y1 = h - .1; for (let j = 0; j < m; j++) { const u = .1 + j * s, P = [[0, 0], [.3, 0], [.45, -.045], [.85, -.045], [1, 0]]; for (let n = 0; n < 4; n++) { const [p, z] = P[n], [p2, z2] = P[n + 1]; face(pen, k.at(u + p * s, y0, z), k.at(u + p2 * s, y0, z2), k.at(u + p2 * s, y1, z2), k.at(u + p * s, y1, z), C, L.metal); } }
      k.box(.012, k.L - .012, .1, .27, -.07, .02, dim, L.metal); k.box(.012, k.L - .012, h - .12, h - .004, -.07, .02, dim, L.metal); for (const u of [0, k.L - .13]) k.box(u, u + .13, .1, h, -.08, .025, C, L.metal); if (i % 2 && !white) for (const u of [.2, .4, .6, .8]) k.box(k.L * u - .02, k.L * u + .02, .2, h - .08, .02, .06, hex('#6d7276'), L.metal);
      if (white && i === white - 1) { k.box(1, 1.9, .3, 2.3, .02, .06, hex('#8d9295'), L.metal); k.box(2.8, 4.6, 1.05, 2.2, .01, .05, hex(STEEL), L.metal); k.pane(2.87, 4.53, 1.12, 2.13, .06, 1); } }); flat(pen, rect(f, -l / 2, l / 2, -w / 2, w / 2), h - .015, C.map(v => v * .8), L.metal); for (let u = -l / 2 + 1; u <= l / 2 - .9; u += 1.6) t.stop(...f(u), w / 2 + .1); };
  const along = Math.atan2(-.714, .7), away = Math.atan2(-.7, -.714); // the street's heading, and away from it
  ['#8fb0c4', '#7fa3bd', '#8c4335', '#2f5d8c', '#6f9bbd', '#9a4a3a', '#a1513e', '#93463a'].forEach((c, i) => box(site(16.5 + i * 2.62, 16.4 - (i ? 0 : -.9)), away + (rnd(i, 4) - .5) * .03, 6.06, 2.44, 2.6, c)); box(site(40.6, 13.6), along, 6, 2.5, 2.75, '#c9cbc4', { white: 1 });
  // the brick hut, with a flat felt roof
  { const r = clean(B(HUT).r[0]), h = 3.3; t.round(r, (k, i) => { if (k.L > 3) { const n = Math.round(k.L / 2.6); for (let j = 0; j < n; j++) { const u = k.L * (j + .5) / n; if (j === 1 && i % 2) k.win(u, 1, .05, 2.2, { cols: 1, rows: 1, frame: '#54606a', lit: null }), k.rect(u - .5, u + .5, .05, 2.2, -.12, hex('#4f6470'), L.wood); else k.win(u, 1.3, 1, 2.2, { cols: 2, rows: 1, frame: '#e3e1da' }); } } k.wall([0, k.L, -.2, h], hex('#a65f45'), L.brick); k.box(-.3, k.L + .3, h - .02, h + .24, -.05, .3, hex('#e0ded6'), L.wood); }); flat(pen, r, h + .22, DARK, L.asphalt); }
  // skips, planks, a yellow fence, and wire along the street
  const skip = (o, a, c) => { const f = frame(o, a), C = hex(c), lo = rect(f, -1.5, 1.5, -.85, .85), hi = rect(f, -2.1, 2.1, -.9, .9), V = (p, y) => [p[0], y, -p[1]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(pen, V(lo[i], .15), V(lo[j], .15), V(hi[j], 1.35), V(hi[i], 1.35), C, L.metal); face(pen, V(lo[j], .15), V(lo[i], .15), V(hi[i], 1.35), V(hi[j], 1.35), C.map(v => v * .6), L.metal); } flat(pen, rect(f, -1.95, 1.95, -.82, .82), .95, hex('#6d655a'), L.asphalt); for (const u of [-1.2, 0, 1.2]) t.stop(...f(u), .95); };
  skip(site(47, 31), along + .2, '#4f8a4a'); skip(site(52, 30.4), along - .1, '#4f8a4a'); skip(site(12.2, 22.8), away, '#c9a227');
  for (let i = 0; i < 5; i++) { const f = frame(site(37.5 + (i % 3) * 1.5, 19.2 + (i > 2 ? 1.6 : 0)), along + .4 * rnd(i, 2)); for (let j = 0; j < 4; j++) t.slabOf(rect(f, -1.2, 1.2, -.5, .5), .1 + j * .12, .19 + j * .12, j % 2 ? '#a58a68' : '#8f7657', L.wood); t.stop(...f(0), .8); }
  const mesh = (p, q, col, h, panel) => { const l = len(p, q), n = Math.max(1, Math.round(l / 3)); for (let i = 0; i < n; i++) { const a = mix(p, q, i / n), b = mix(p, q, (i + 1) / n), k = t.kit(a, b); k.box(0, .05, 0, h, -.025, .025, hex(col), L.metal); if (panel) { k.box(.05, k.L, .15, h - .05, -.02, .02, hex(col), L.metal); t.back(k, .05, k.L, .15, h - .05, -.021, hex(col), L.metal); } else { for (const v of [.15, h * .5, h - .04]) k.box(.05, k.L, v - .015, v + .015, -.015, .015, hex(col), L.metal); for (let u = .3; u < k.L; u += .3) k.rect(u - .006, u + .006, .15, h, 0, hex(col), L.metal), t.back(k, u - .006, u + .006, .15, h, 0, hex(col), L.metal); } } t.fence(p, q, .2); };
  mesh([842.6, 854.2], [853.6, 845.2], '#d9b32a', 1.5, 1); mesh(site(12.4, 11), site(50, 11), '#7f8689', 2, 0);

  shop.group.add(...growth(green, leafOf()), ...growth(beds, leafOf(), true), clearRails(rails)); yield;
  // paper lamps in the arcade and a string of lamps over Strædet
  const lamps = [], extra = { night, lamps, moving: [], mat }, bulbs = []; for (let i = 0; i < 9; i++) { const p = mix(COLUMNS[i], COLUMNS[i + 1], .5); bulbs.push([p[0] + .05, p[1] + 1.9, 3.8]); }
  if (t.bulbs) t.bulbs(bulbs, shop, { r: .12, bright: 2.2, col: '#ffdba0' }); yield { ...shop.finish(mat, 90), lamps };
}
