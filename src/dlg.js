// De Fem Søstre, the old DLG feed factory on the grain pier: the eight-cornered house at the end of the quay, five gabled warehouses in a row, the tower and the silo with the red letters, the grey silo behind and two tall chimneys.
// Outlines and the chimneys' places are OpenStreetMap's. Widths along the quay, heights and windows are judged from one photo taken on the quay, which the user gave, with the height data of 2006 as a check. By rule: everything on the northern side, and the rest of the house behind.
import { workshop } from './workshop.js';
import { hex, face as four } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, flat, column, beam, rnd } from './shapes.js';
import { canvas } from './art.js';
import { inside } from './levels.js';
import { DLG } from './sydhavn-plan.js';

const WHITE = hex('#ebe9e3'), WARM = hex('#dcd7cb'), PALE = hex('#f0eeea'), LINE = hex('#c4bfb3'), BLACK = hex('#33343a'), DARK = hex('#2b2d30'), DOOR = hex('#8f959b'), STEEL = hex('#a4a8a9'), SHED = hex('#a49d90'), BLUE = hex('#8fb3b8'), DEEP = hex('#2f6f92'), GREY = hex('#aaa396'), FRAME = '#3a3a38';
const { at, SISTERS: S0, TOWER: S1, SILO: S2, END } = DLG, WIDE = (S1 - S0) / 5, DEPTH = 27, COURSE = 6.3, EAVE = 17, RIDGE = 20.6;
// a gable: height above the ground and half its width, curved in like a scroll and ending in a small pediment
const GABLE = [[EAVE - 1, 4], [EAVE + .5, 3.95], [EAVE + 1.2, 3.6], [EAVE + 1.9, 3], [EAVE + 2.7, 2.6], [EAVE + 3.5, 2.42], [EAVE + 4.7, 2.42], [EAVE + 4.8, 2.62], [EAVE + 6.7, .05]];

export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen, kit, B, block, decal } = shop, own = B(DLG.sisters), back = B(DLG.behind); if (!own || !back) return;
  const quay = (a, b, t = 0) => kit(at(a, t), at(b, t)), box = (s0, s1, t0, t1, z0, z1, col, lay = L.plaster) => { const c = at((s0 + s1) / 2, (t0 + t1) / 2), e = DLG.e; pen.box(V(c, z0), [e[0], -e[1]], [e[1], e[0]], s1 - s0, z1 - z0, t1 - t0, col, lay, 0, 1); };
  const win = (k, u, w, z0, z1, cols = 1, rows = 1) => k.win(u, w, z0, z1, { cols, rows, frame: FRAME, deep: .16, bar: .06 });
  // flat pilasters below the course, small windows between them, doors of grey steel
  const footing = (k, seed) => { const n = Math.max(2, Math.round(k.L / 1.9)), w = k.L / n; for (let i = 0; i < n; i++) { const r = rnd(i, seed), u = (i + .5) * w; if (r < .7) win(k, u, .7, 4.6, 5.6); if (r > .3 && r < .6) win(k, u, .6, 2.6, 3.4); if (r > .8) { k.box(u - .6, u + .6, .1, 2.6, 0, .05, DOOR, L.metal); } k.box(i * w - .16, i * w + .16, 0, COURSE, 0, .1, PALE); } k.box(0, k.L, COURSE - .12, COURSE + .12, 0, .16, PALE); k.box(0, k.L, 0, .5, 0, .06, LINE); };
  const roof = (a, b, c, d) => { const [p, q, r, s] = [a, b, c, d]; face(pen, ...[p, q, r, s].map(v => V(v, v[2])), BLACK, L.asphalt); };
  const P = (s, t, z) => [...at(s, t), z];

  // ---------- the house at the end, eight-cornered, and the low part beside it ----------
  { const o = own.r[0], ring = [o[0], o[1], o[3], o[4], o[5], at(S0, 0), at(S0, DEPTH), o[10]], H = 9.5, A = [...at(8, 13.4), 13], C = [...at(S0, 13.4), 13];
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if (i === 5) return; const k = kit(p, q), n = Math.max(1, Math.round(k.L / 3.1)); for (let j = 0; j < n; j++) { const u = (j + .5) * k.L / n; win(k, u, .85, 7.3, 8.3); if (i === 4 && j === 1 || i === 3 && j === 2) k.box(u + .7, u + 1.9, 2.6, 5.4, 0, .06, DOOR, L.metal); } footing(k, i + 3); k.wall([0, k.L, 0, H], WHITE, L.plaster); k.box(0, k.L, H - .1, H + .1, -.1, .42, DARK, L.metal);
      const r = q => [q[0], q[1], H + .1], low = i === 4 || i === 6; if (low) i === 4 ? roof(r(p), r(q), C, A) : roof(r(p), r(q), A, C); else face(pen, V(p, H + .1), V(q, H + .1), V(A, A[2]), null, BLACK, L.asphalt); });
    for (const [s, t, z, r] of [[3, 20, 11, .55], [11, 15, 12.6, .6], [15, 7, 11, .4]]) { column(pen, at(s, t), z - .8, z + 1.5, r, DARK, L.metal, r, 10); } }
  yield;

  // ---------- the five sisters ----------
  { const k = quay(S0, S1); footing(k, 21);
    for (let j = 0; j < 5; j++) { const c = 4 + j * WIDE, g = j * WIDE, up = (s, t, z) => P(S0 + s, t, z);
      for (const z of [8.3, 10.9, 13.5]) for (const u of [c - 3.1, c + 3.1]) win(k, u, .6, z, z + .95); win(k, c + 3.1, .6, 15.6, 16.4);
      const u = g + 8 + (WIDE - 8) / 2; for (let f = 0; f < 4; f++) win(k, u, 2.1, 7.1 + f * 2.45, 9.1 + f * 2.45, 3, 2); // tall windows in the narrow part between two gables
      for (const o of [-1, 1]) k.box(u + o * 1.3 - .09, u + o * 1.3 + .09, COURSE, EAVE, 0, .1, PALE); k.box(u - 1.3, u + 1.3, COURSE + .5, COURSE + .66, 0, 1, LINE); for (let q = 0; q <= 10; q++) k.box(u - 1.28 + q * .256 - .015, u - 1.28 + q * .256 + .015, COURSE + .66, COURSE + 1.6, .94, .97, DARK, L.metal); k.box(u - 1.3, u + 1.3, COURSE + 1.58, COURSE + 1.64, .92, .99, DARK, L.metal);
      beam(pen, V2(k, c + .8, COURSE), V2(k, c + .8, EAVE + 1.4), .1, .1, STEEL, L.metal);
      // the gable stands free of the roof behind it
      for (let i = 1; i < GABLE.length; i++) { const [z0, a] = GABLE[i - 1], [z1, b] = GABLE[i], q = (u, z, o) => k.at(c + u, z, o);
        face(pen, q(-a, z0, .06), q(a, z0, .06), q(b, z1, .06), q(-b, z1, .06), WHITE, L.plaster); face(pen, q(a, z0, -.34), q(-a, z0, -.34), q(-b, z1, -.34), q(b, z1, -.34), WHITE, L.plaster);
        for (const m of [-1, 1]) { const w = [q(m * a, z0, .06), q(m * a, z0, -.34), q(m * b, z1, -.34), q(m * b, z1, .06)]; face(pen, ...m > 0 ? w : w.reverse(), LINE, L.plaster); } }
      const disc = Array.from({ length: 14 }, (_, i) => [Math.cos(i * Math.PI / 7) * .5, Math.sin(i * Math.PI / 7) * .5]); for (let i = 0; i < 14; i++) { const [a, b] = [disc[i], disc[(i + 1) % 14]]; face(pen, k.at(c, EAVE + 4.4, .08), k.at(c + a[0], EAVE + 4.4 + a[1], .08), k.at(c + b[0], EAVE + 4.4 + b[1], .08), null, DARK, L.smooth); }
      k.box(c - .45, c + .45, EAVE + .9, EAVE + 2.9, .06, .1, DARK, L.wood); k.box(c - .8, c + .8, EAVE + .7, EAVE + .85, .06, .9, LINE); k.box(c - .8, c + .8, EAVE + 1.72, EAVE + 1.78, .84, .9, DARK, L.metal); for (let q = 0; q <= 6; q++) k.box(c - .8 + q * .26, c - .77 + q * .26, EAVE + .85, EAVE + 1.74, .85, .88, DARK, L.metal);
      // the small house on the roof behind the gable, with two windows to each side
      { const a = c - 2.25, b = c + 2.25, t = 5, z0 = EAVE + 1, z1 = EAVE + 4.8, top = EAVE + 6.4; for (const w of [kit(at(S0 + a, t), at(S0 + a, .3)), kit(at(S0 + b, .3), at(S0 + b, t)), kit(at(S0 + b, t), at(S0 + a, t))]) { for (const f of [.3, .7]) win(w, w.L * f, .8, z1 - 1.7, z1 - .7); w.wall([0, w.L, z0, z1], PALE, L.plaster); }
        roof(up(a - .3, .2, z1 - .05), up(c, .2, top), up(c, t + .3, top), up(a - .3, t + .3, z1 - .05)); roof(up(c, .2, top), up(b + .3, .2, z1 - .05), up(b + .3, t + .3, z1 - .05), up(c, t + .3, top)); face(pen, V(at(S0 + b, t), z1), V(at(S0 + a, t), z1), V(at(S0 + c, t), top - .1), null, PALE, L.plaster); }
      // the long roof
      const l = j ? g - (WIDE - 8) / 2 : 0, r = j < 4 ? g + 8 + (WIDE - 8) / 2 : S1 - S0; roof(up(l, .2, EAVE + .05), up(c, .2, RIDGE), up(c, DEPTH, RIDGE), up(l, DEPTH, EAVE + .05)); roof(up(c, .2, RIDGE), up(r, .2, EAVE + .05), up(r, DEPTH, EAVE + .05), up(c, DEPTH, RIDGE)); face(pen, V(at(S0 + r, DEPTH), EAVE), V(at(S0 + l, DEPTH), EAVE), V(at(S0 + c, DEPTH), RIDGE), null, WHITE, L.plaster); face(pen, V(at(S0 + l, .22), EAVE), V(at(S0 + r, .22), EAVE), V(at(S0 + c, .22), RIDGE), null, WHITE, L.plaster);
      yield; }
    k.wall([0, k.L, 0, EAVE], WHITE, L.plaster);
    const w = kit(at(S0, DEPTH), at(S0, 0)); for (const [u, z] of [[8, 12.5], [22, 14], [24.5, 11]]) win(w, u, .9, z, z + 1.1); w.wall([0, w.L, 9, EAVE], WHITE, L.plaster); w.box(0, w.L, EAVE - .1, EAVE + .1, -.2, .3, DARK, L.metal); for (const u of [17.5, 19.6]) { column(pen, w.plan(u, .7), 9.6, 14.6, .32, STEEL, L.metal, .32, 10); beam(pen, V2(w, u, 14.5, .7), V2(w, u, 14.5, -.1), .6, .6, STEEL, L.metal); }
    const n = kit(at(S1, DEPTH), at(S0, DEPTH)); for (let i = 0; i < 14; i++) for (const z of [7.6, 10.4, 13.2]) win(n, (i + .5) * n.L / 14, .8, z, z + 1.1); footing(n, 77); n.wall([0, n.L, 0, EAVE], WHITE, L.plaster); box(S0 + 1, S0 + 7, 20, 26, EAVE, 25, SHED, L.metal); }
  yield;

  // ---------- the tower and the long silo ----------
  const logo = canvas(512, 512, (g, W) => { const u = W / 170; g.scale(u, u); g.strokeStyle = g.fillStyle = '#9a4140'; g.lineWidth = 17; g.translate(8, 0); const ring = (x, y) => { g.beginPath(); g.arc(x, y, 23, 0, 7); g.stroke(); }; ring(32, 73); g.fillRect(46, 1, 17, 103); g.fillRect(32, 88, 30, 16); g.fillRect(70, 1, 17, 103); ring(122, 61); ring(122, 138); g.fillRect(91, 107, 31, 16); g.fillRect(91, 107, 17, 31); });
  const block4 = (s0, s1, t0, t1, H, dress, col = WHITE) => { for (const [i, k] of [quay(s0, s1, t0), kit(at(s1, t0), at(s1, t1)), kit(at(s1, t1), at(s0, t1)), kit(at(s0, t1), at(s0, t0))].entries()) { dress(k, i); k.wall([0, k.L, 0, H], col, L.plaster); k.box(0, k.L, H - .25, H + .25, -.25, .06, LINE); } flat(pen, [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)], H, hex('#77756f'), L.asphalt); };
  block4(S1, S2, 0, 24, DLG.high, (k, i) => { if (i === 0) { for (let f = 0; f < 11; f++) { win(k, 2, .7, 6 + f * 3.2, 7 + f * 3.2); win(k, 7.6, 3, 5.6 + f * 3.2, 8 + f * 3.2, 4, 3); } k.box(4, 4.12, 0, DLG.high, 0, .07, LINE); footing(k, 5); } if (i === 3) decal(k, logo, 8, 17.5, 29, 38.5, .12, { cut: .5 }); });
  block4(S2, END, 0, 25, 36.5, (k, i) => { const n = Math.max(3, Math.round(k.L / 7.5)); for (let j = 0; j < n; j++) { const u = j * k.L / n; if (j) k.box(u - .1, u + .1, COURSE, 36.2, 0, .1, LINE); if (!(i % 2)) for (let q = 0; q < 3; q++) k.rect(u + 2 + q * 1.1, u + 2.8 + q * 1.1, 34.4, 35.4, .03, DARK, L.metal); if (!(i % 2) && j % 2) k.box(u + 2, u + 5.2, .1, 4.2, 0, .05, DOOR, L.metal); } k.box(0, k.L, COURSE - .15, COURSE + .15, 0, .2, PALE); if (!i) decal(k, logo, 12, 27, 18.5, 33.5, .14, { cut: .5 }); });
  box(S1 + 4, S1 + 8, 12, 17, DLG.high, DLG.high + 2.6, WARM); for (const [s, t, h] of [[S1 + 2, 3, 6], [S1 + 7.5, 4, 4.5], [S1 + 9, 9, 9]]) beam(pen, P(s, t, DLG.high), P(s, t, DLG.high + h), .08, .08, STEEL, L.metal);
  yield;

  // ---------- the grey silo and the rest behind ----------
  { const r = DLG.grey, H = DLG.greyHigh, disc = canvas(256, 512, (g, W, H) => { g.scale(1, 2); g.fillStyle = '#86bcd8'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.fillStyle = '#1f3558'; g.beginPath(); g.moveTo(100, 40); g.lineTo(156, 40); g.lineTo(206, 216); g.lineTo(158, 216); g.lineTo(128, 92); g.lineTo(98, 216); g.lineTo(50, 216); g.fill(); g.fillStyle = '#d98a45'; g.beginPath(); g.moveTo(128, 120); g.lineTo(170, 150); g.lineTo(128, 180); g.lineTo(86, 150); g.fill(); });
    r.forEach((p, i) => { const k = kit(p, r[(i + 1) % 4]), n = Math.round(k.L / 6); for (let j = 1; j < n; j++) k.box(j * k.L / n - .12, j * k.L / n + .12, 0, H - .3, 0, .12, LINE); k.wall([0, k.L, 0, H], WARM, L.plaster); k.box(0, k.L, H - .25, H + .3, -.25, .08, LINE); if (!i) { decal(k, disc, 11.5, 18, 26, 37, .16, { cut: .5 }); for (let z = 4; z < H - 6; z += 4) { beam(pen, V2(k, 2, z, .8), V2(k, 5, z + 4, .8), .1, .1, STEEL, L.metal); beam(pen, V2(k, 2, z, .8), V2(k, 5, z, .8), .1, .1, STEEL, L.metal); } for (const u of [2, 5]) beam(pen, V2(k, u, 0, .8), V2(k, u, H, .8), .14, .14, STEEL, L.metal); } });
    flat(pen, r, H, hex('#77756f'), L.asphalt); const k = kit(r[0], r[1]); { const c = k.plan(5, -6); pen.box(V(c, H), [k.d[0], -k.d[1]], [k.d[1], k.d[0]], 6, 3, 5, hex('#2f4a3c'), L.metal, 0, 1); }
    const q = back.r[0]; q.forEach((p, i) => { const e = q[(i + 1) % q.length], k = kit(p, e); if (k.L < 1 || inside(...k.plan(k.L / 2, -1.5), r)) return; const n = Math.max(1, Math.round(k.L / 5)); for (let j = 0; j < n; j++) { const u = (j + .5) * k.L / n; if (k.L > 4) { for (const z of [8, 12.5, 17]) if (rnd(i * 7 + j, z) < .45) win(k, u, 1, z, z + 1.3); } if (j) k.box(j * k.L / n - .14, j * k.L / n + .14, 0, back.H - .3, 0, .12, LINE); } k.wall([0, k.L, 0, back.H], WHITE, L.plaster); k.box(0, k.L, back.H - .2, back.H + .25, -.2, .1, LINE); }); flat(pen, q, back.H, hex('#6d6b67'), L.asphalt); }
  yield;

  // ---------- the chimneys: a blue-green one, darker below, and a grey one with rings to stand on ----------
  { const [[x, y], [u, v]] = DLG.stacks, ring = (p, z, r) => { column(pen, p, z, z + .12, r + .75, DARK, L.metal, r + .75, 16); column(pen, p, z + 1, z + 1.08, r + .75, DARK, L.metal, r + .75, 16); };
    column(pen, [x, y], 0, 48, 1.5, DEEP, L.metal, 1.45, 20); column(pen, [x, y], 48, 90, 1.45, BLUE, L.metal, 1.35, 20); column(pen, [x, y], 88, 91, 1.6, BLUE, L.metal, 1.6, 20); column(pen, [x, y], 91, 91.05, 1.4, DARK, L.metal, .1, 20); for (const z of [36, 56, 74]) column(pen, [x, y], z, z + .3, 1.6, DEEP, L.metal, 1.6, 20); beam(pen, [x + 1.75, y - .3, 25], [x + 1.65, y - .3, 90], .25, .06, DARK, L.metal);
    column(pen, [u, v], 0, 91, 1.4, GREY, L.plaster, 1.2, 20); for (const z of [54, 72, 88.5]) ring([u, v], z, 1.25); column(pen, [u, v], 91, 91.05, 1.2, DARK, L.metal, .1, 20); beam(pen, [u + 1.5, v, 40], [u + 1.35, v, 90], .25, .06, DARK, L.metal); }
  yield { ...shop.finish(mat, 64), block, lamps: [] };
}
// four corners, or three with null for the last
const face = (pen, a, b, c, d, col, lay) => four(pen, a, b, c, d || c.map((v, i) => v + (a[i] - c[i]) * .001), col, lay);
const V2 = (k, u, z, o = .12) => { const [x, y] = k.plan(u, o); return [x, y, z]; };
