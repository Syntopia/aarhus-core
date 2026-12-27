// Mindet 6 on the southern harbour (C.F. Møller): the white tower of three blocks pushed a little against each other, the old eight-cornered house with its new green roof, the low wing with a garden on top, and the bridge over the street to the warehouse.
// Outlines and total height are OpenStreetMap's. Storeys, blocks, fins and the two faces of glass are judged from two pictures by the architects, which the user gave; by rule: the west and south-west faces, which no picture shows, and what grows on the wing.
import { workshop } from './workshop.js';
import { hex, face } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, flat, beam, rnd } from './shapes.js';
import { table } from './terraces.js';
import { growth } from './hedge.js';
import { leafOf } from './trees.js';
import { MINDET } from './sydhavn-plan.js';

const WHITE = hex('#eef0f1'), SHADE = hex('#dfe2e4'), SPAN = hex('#a3abb1'), BAR = hex('#3a4145'), SLAB = hex('#8f989d'), PLASTER = hex('#e9e9e5'), SEDUM = hex('#a7a448'), PAVE = hex('#cfcdc6'), HEDGE = hex('#7f8f45'), STEEL = hex('#5a6266'), FRAME = '#2c3235';
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// an outline with some of its sides moved out by so many metres
const push = (r, by) => { const n = r.length, S = r.map((p, i) => { const q = r[(i + 1) % n], l = len(p, q), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], o = by[i] || 0; return { p: [p[0] + d[1] * o, p[1] - d[0] * o], d }; }); return r.map((_, i) => { const a = S[(i + n - 1) % n], b = S[i], k = a.d[0] * b.d[1] - a.d[1] * b.d[0]; if (Math.abs(k) < 1e-6) return b.p; const t = ((b.p[0] - a.p[0]) * b.d[1] - (b.p[1] - a.p[1]) * b.d[0]) / k; return [a.p[0] + a.d[0] * t, a.p[1] + a.d[1] * t]; }); };

export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen, kit, B } = shop, green = [];
  // west, south-west, south-east, east, north
  const P = [[463.1, -536.7], [465.7, -568.49], [483.73, -580.43], [498.5, -556.89], [496.19, -534.28]], H = B(MINDET.tower)?.H || 145.38, BAY = [3.1, 3.1, 3.1, 5.6, 3.1];

  // ---------- the tower ----------
  // a face with fins between z0 and z1, in tiers of so many storeys. In each bay a white wedge stands out from the wall, slanted in plan and deeper towards the top of its tier, so that every tier ends in a jagged line
  const ribs = (k, z0, z1, tiers, bay, seed) => {
    const all = tiers.reduce((a, b) => a + b), fh = (z1 - z0) / all, e = .55, n = Math.max(2, Math.round((k.L - 2 * e) / bay)), w = (k.L - 2 * e) / n, wide = bay > 4 ? .4 : .5; let i = 0;
    for (const [t, m] of tiers.entries()) { const a = z0 + i * fh, b = a + m * fh, deep = .72 + .14 * m;
      for (let j = 0; j < n; j++) { const u0 = e + j * w, u1 = u0 + w * wide, u2 = u0 + w, lo = .14, hi = deep * (bay > 4 ? 1.25 : 1), at = (u, z, o) => k.at(u, z, o);
        face(pen, at(u0, a, 0), at(u1, a, lo), at(u1, b, hi), at(u0, b, 0), WHITE, L.smooth); face(pen, at(u1, a, lo), at(u1, a, -.2), at(u1, b, -.2), at(u1, b, hi), SHADE, L.smooth); face(pen, at(u2, a, -.2), at(u2, a, 0), at(u2, b, 0), at(u2, b, -.2), SHADE, L.smooth);
        face(pen, at(u0, b, 0), at(u1, b, hi), at(u1, b, -.2), at(u0, b, -.2), WHITE, L.smooth); face(pen, at(u0, a, -.2), at(u1, a, -.2), at(u1, a, lo), at(u0, a, 0), SHADE, L.smooth);
        const panes = bay > 4 ? 2 : 1, pw = (u2 - u1) / panes; for (let f = 0; f < m; f++) { const z = a + f * fh; k.rect(u1, u2, z, z + .75, -.1, SPAN, L.smooth); face(pen, at(u1, z + .75, -.1), at(u2, z + .75, -.1), at(u2, z + .75, -.2), at(u1, z + .75, -.2), SPAN, L.smooth); for (let q = 0; q < panes; q++) k.pane(u1 + q * pw, u1 + (q + 1) * pw, z + .75, z + fh, -.18, 1); if (panes > 1) k.rect(u1 + pw - .16, u1 + pw + .16, z + .75, z + fh, -.1, rnd(j + seed, i + f) < .3 ? SHADE : SPAN, L.smooth); }
      }
      i += m; }
    for (const [a, b] of [[0, e], [k.L - e, k.L]]) k.box(a, b, z0, z1, -.4, .2, WHITE);
  };
  // a face of glass in a white frame: thin dark bars, a grey line at each floor, rooms behind
  const curtain = (k, z0, z1, n) => { const e = .95, fh = (z1 - z0 - 1.4) / n, m = Math.round((k.L - 2 * e) / 1.55), w = (k.L - 2 * e) / m; for (const r of [[0, e, z0, z1], [k.L - e, k.L, z0, z1], [e, k.L - e, z0, z0 + .6], [e, k.L - e, z1 - .8, z1]]) k.box(...r, -.5, .12, WHITE);
    for (let f = 0; f < n; f++) { const z = z0 + .6 + f * fh; for (let j = 0; j < m; j += 2) k.pane(e + j * w, e + Math.min(m, j + 2) * w, z + .28, z + fh, -.18, 1); k.box(e, k.L - e, z, z + .28, -.2, -.1, SLAB, L.metal); } for (let j = 1; j < m; j++) k.box(e + j * w - .035, e + j * w + .035, z0 + .6, z1 - .8, -.19, -.04, BAR, L.metal); };
  const block = (r, z0, z1, tiers, glass, band) => { const n = tiers.reduce((a, b) => a + b); r.forEach((p, i) => { const k = kit(p, r[(i + 1) % r.length]); if (i === glass) curtain(k, z0, z1, n); else { ribs(k, z0 + .45, z1 - band, tiers, BAY[i], i * 7); k.box(0, k.L, z0, z0 + .45, -.4, .16, WHITE); k.box(0, k.L, z1 - band, z1, -.4, .22, WHITE); } }); flat(pen, r, z1 + .01, WHITE, L.smooth); flat(pen, r, z0 - .01, SHADE, L.smooth, { down: true }); };
  const low = push(P, [0, 0, 1.7, 0, 0]), mid = push(P, [0, 0, 0, 0, 1.6]);
  // the foot: tall white columns, and glass well behind them
  { const Z = 14, back = push(P, [-2.4, -2.4, -2.4, -2.4, -2.4]); P.forEach((p, i) => { const k = kit(p, P[(i + 1) % 5]), g = kit(back[i], back[(i + 1) % 5]), n = Math.round(k.L / 3.7), w = k.L / n; for (let j = 0; j <= n; j++) { const u = Math.min(k.L - .5, Math.max(.5, j * w)); k.box(u - .5, u + .5, .1, Z, -1, 0, WHITE); }
      const m = Math.round(g.L / 1.9); for (const [a, b] of [[.12, 6.6], [7.1, Z]]) for (let j = 0; j < m; j++) g.pane(j * g.L / m, (j + 1) * g.L / m, a, b, 0, 1); for (let j = 0; j <= m; j++) g.box(Math.max(0, j * g.L / m - .05), Math.min(g.L, j * g.L / m + .05), .1, Z, 0, .1, BAR, L.metal); g.box(0, g.L, 6.6, 7.1, -.2, .14, WHITE); g.box(0, g.L, 3.2, 3.32, 0, .09, BAR, L.metal); g.box(0, g.L, 10.4, 10.52, 0, .09, BAR, L.metal); }); flat(pen, P, .135, PAVE, L.slab); }
  yield; block(low, 14, 54.5, [2, 2, 3, 3], 2, .9); yield; block(mid, 54.5, 100.2, [2, 2, 3, 4], 4, .9); yield; block(P, 100.2, H, [2, 3, 6], -1, 1.1);
  { const c = [479, -553], b = (x, y, w, d, h) => pen.box([x, H, -y], [.98, .18], [-.18, .98], w, h, d, WHITE, L.smooth, 0); b(...c, 15, 11, 1.7); b(c[0] + 3, c[1] + 2, 6, 5, 2.6); }
  yield;

  // ---------- the eight-cornered house ----------
  const knee = B(MINDET.knee), T = 9.7; if (knee) { const r = knee.r[0], n = r.length, c = [495.6, -521.6];
    r.forEach((p, i) => { const k = kit(p, r[(i + 1) % n]); if (k.L < 1) { k.wall([0, k.L, 0, T], PLASTER, L.plaster); return; } const free = p[1] > -533.8 || r[(i + 1) % n][1] > -530, m = Math.max(1, Math.round(k.L / 3.1)), w = k.L / m; if (free && k.L > 2.2) for (let j = 0; j < m; j++) for (const [a, b] of [[.75, 2.75], [4, 5.9], [7.05, 8.75]]) k.win(w * (j + .5), Math.min(1.75, w - .7), a, b, { cols: 3, rows: 3, frame: FRAME, deep: .22, sill: '#d6d6d1' }); k.wall([0, k.L, 0, T], PLASTER, L.plaster);
      k.box(0, k.L, 0, .55, 0, .06, hex('#c9c9c4')); k.box(0, k.L, 3.35, 3.5, 0, .09, WHITE); k.box(0, k.L, T - .5, T - .28, 0, .16, WHITE); k.box(0, k.L, T - .28, T, -.3, .34, WHITE); });
    flat(pen, r, T - .02, PAVE, L.slab);
    const ring = (s, z) => r.map(p => V([c[0] + (p[0] - c[0]) * s, c[1] + (p[1] - c[1]) * s], z)), inner = r.map(p => [c[0] + (p[0] - c[0]) * .93, c[1] + (p[1] - c[1]) * .93]);
    inner.forEach((p, i) => { const k = kit(p, inner[(i + 1) % n]), m = Math.max(1, Math.round(k.L / 1.3)); for (let j = 0; j < m; j++) { k.pane(j * k.L / m, (j + 1) * k.L / m, T, T + 1.5, 0, 1); k.box(j * k.L / m - .03, j * k.L / m + .03, T, T + 1.5, 0, .06, BAR, L.metal); } });
    const E = T + 1.5, dome = [[1.05, E + .3], [.97, E + .75], [.82, E + 1.35], [.62, E + 1.85], [.38, E + 2.2], [.02, E + 2.4]]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (let s = 1; s < dome.length; s++) { const a = ring(...dome[s - 1]), b = ring(...dome[s]); const Q = [a[i], a[j], b[j], b[i]], u = (p, q) => p.map((v, m) => v - q[m]), [e, f] = [u(Q[2], Q[0]), u(Q[3], Q[1])], N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...N); pen.quad(...Q, N.map(v => v / l), Q.flatMap(p => [p[0], -p[2]]), SEDUM, L.grass, 0); } const a = ring(1.05, E), b = ring(1.05, E + .3), d = ring(.9, E); face(pen, a[i], a[j], b[j], b[i], STEEL, L.metal); face(pen, d[i], d[j], a[j], a[i], WHITE, L.smooth); } }
  yield;

  // ---------- the wing with its garden ----------
  const wing = B(MINDET.wing); if (wing) { const r = wing.r[0], n = r.length, D = 8.4, TOP = 9.35; r.forEach((p, i) => { const q = r[(i + 1) % n]; if (i > 7 && i < n - 1) return; const k = kit(p, q), m = Math.max(1, Math.round(k.L / 3.05)), w = k.L / m; if (k.L > 2.4) for (let j = 0; j < m; j++) { k.win(w * (j + .5), Math.min(1.7, w - .7), .7, 3, { cols: 3, rows: 3, frame: FRAME, deep: .24 }); k.win(w * (j + .5), Math.min(1.7, w - .7), 5, 7, { cols: 3, rows: 3, frame: FRAME, deep: .24, sill: '#d6d6d1' }); }
      k.wall([0, k.L, 0, TOP], PLASTER, L.plaster); k.box(0, k.L, 0, .5, 0, .06, hex('#c9c9c4')); k.box(0, k.L, 4.05, 4.2, 0, .08, WHITE); k.box(0, k.L, 7.9, 8.1, 0, .14, WHITE); k.box(0, k.L, TOP, TOP + .1, -.34, .12, WHITE); k.rect(0, k.L, D, TOP, -.33, PLASTER, L.plaster);
      const b = kit(q, p); if (k.L > 4) { k.box(.4, k.L - .4, D, D + .75, -2.7, -.35, HEDGE, L.grass); for (let u = .8; u < k.L - .8; u += .75) { const [x, y] = k.plan(u, -1.5 + 1.5 * (rnd(u, i) - .5)); green.push([x, D + .8, y, .45 + .6 * rnd(u * 3, i + 2), rnd(i, u * 7)]); } } });
    flat(pen, r, D, PAVE, L.slab);
    // beds, tables, and the glass roof along the tower
    for (const [x, y, w, d, a] of [[456, -524, 9, 3, .1], [471, -521, 11, 3.2, -.05], [455, -546, 3.4, 12, .1], [457, -566, 4, 9, .1], [477, -526.5, 7, 2, 0]]) { pen.box([x, D, -y], [Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)], w, .55, d, HEDGE, L.grass, 0); for (let i = 0; i < w * d * .7; i++) { const s = rnd(i, x), t = rnd(i, y); green.push([x + (s - .5) * (w - .8), D + .55, y + (t - .5) * (d - .8), .5 + 1.1 * rnd(i, x + y), rnd(i, 3)]); } }
    for (let i = 0; i < 9; i++) table(pen, 451 + (i % 3) * 4.4 + (i > 5 ? 14 : 0), (i > 5 ? -516.4 : -530) - Math.floor(i / 3) % 2 * 5, D, .1 + .3 * rnd(i, 1), rnd(i, 2));
    const k = kit([489.6, -533.9], [463.6, -536.2]), z = D + 3.1; for (let j = 0; j <= 8; j++) { const u = j * k.L / 8; beam(pen, [...k.plan(u, 4.6), D], [...k.plan(u, 4.6), z], .14, .14, STEEL, L.metal); beam(pen, [...k.plan(u, 0), z + 1], [...k.plan(u, 4.9), z], .12, .2, STEEL, L.metal); if (j < 8) for (let q = 0; q < 3; q++) { const a = u + q * k.L / 24, b = u + (q + 1) * k.L / 24; k.pane(a + .05, b - .05, D, z, 1.2, 1); face(pen, k.at(a, z + .14, 4.9), k.at(b - .1, z + .14, 4.9), k.at(b - .1, z + 1.14, 0), k.at(a, z + 1.14, 0), hex('#8fa3ab'), L.metal); face(pen, k.at(b - .1, z + .08, 4.9), k.at(a, z + .08, 4.9), k.at(a, z + 1.08, 0), k.at(b - .1, z + 1.08, 0), hex('#9fb0b6'), L.smooth); } } }
  yield;

  // ---------- the bridge to the warehouse ----------
  const way = B(MINDET.bridge); if (way) { const r = way.r[0], z0 = way.y, z1 = way.H; r.forEach((p, i) => { const q = r[(i + 1) % r.length], k = kit(p, q); if (k.L > 9) for (let j = 0; j < 5; j++) k.win(k.L * (j + .5) / 5, 1.1, z0 + 1.7, z0 + 2.9, { cols: 2, rows: 1, frame: FRAME, deep: .1 }); k.wall([0, k.L, z0, z1], SHADE, L.metal); k.box(0, k.L, z0, z0 + .22, 0, .08, SPAN, L.metal); k.box(0, k.L, z1 - .2, z1 + .04, 0, .1, SPAN, L.metal); }); flat(pen, r, z1 + .02, SPAN, L.metal); flat(pen, r, z0, SPAN, L.metal, { down: true }); }
  shop.group.add(...growth(green, leafOf()));
  yield { ...shop.finish(mat, 64), lamps: [] };
}
