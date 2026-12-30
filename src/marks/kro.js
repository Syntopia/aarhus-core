// Sjette Frederiks Kro at the edge of Riis Skov: a yellow house whose tiled roof sweeps down over a low end on either side, a half-timbered bay with a broad chimney, a porch before it, and a terrace with white columns to the garden.
// Outlines are OpenStreetMap's. The front and the garden side are judged from five pictures on Wikimedia Commons and one on Mapillary (RhinoMind, Villy Fink Isaksen, CC BY-SA). By rule: the wing at the back, the side towards the drive, how far the terrace reaches.
import { L, V, face, flat, frame, rect, tools, C, rise, rnd } from './kit.js';

const YELLOW = '#d9b566', OCHRE = '#b98a45', TILE = '#b2543a', TIMBER = '#5d463a', WHITE = '#ece9df', FOOT = '#6e6a64', ZINC = '#8f979a', SETT = '#4c4d50';
export default function* (w) {
  const f = frame([1384.4, 2349.4], .8763), z = Math.max(...[[0, 0], [2, -8], [26, -10], [6, 0], [26, 0]].map(p => rise(...f(...p)))) + .1, t = tools(w, z), Y = C(YELLOW), low = -2.5, K = (a, b, c, d) => t.kit(f(a, b), f(c, d));
  const small = (k, o) => t.rows(k, { floors: 1, y0: .5, h: 3, sill: .55, w: 1.1, wh: 1.5, bay: 2.4, cols: 2, rows: 4, frame: WHITE, deep: .12, bar: .045, ...o }), plinth = k => k.box(0, k.L, low, .35, 0, .08, C(FOOT), L.stone);
  // timbers stand where they are told to, clear of the windows: `at` are the middles of the posts, `rails` [from, to, height] the pieces between them. `cove` is the moulding under the eaves, no deeper than the roof's slope leaves room for
  const beams = (k, y0, y1, at, rails = []) => { for (const m of [.09, ...at, k.L - .09]) k.box(m - .08, m + .08, y0, y1, 0, .035, C(TIMBER), L.wood); for (const [a, b, y] of [[0, k.L, y0], [0, k.L, y1 - .16], ...rails]) k.box(a, b, y, y + .16, 0, .03, C(TIMBER), L.wood); }, cove = (k, y, a = 0, b = k.L) => k.box(a, b, y - .5, y - .27, 0, .17, C(OCHRE), L.plaster);
  // ---------- the main house: two storeys from u0 to u1; beyond them the roof runs on down to one storey, U0 and U1 ----------
  const U0 = .9, u0 = 3.9, u1 = 22.9, U1 = 26.05, B = -10.6, E = 6, TOP = 11.6, HIP = 6, EAVE = E - .5 * (TOP - E) / 5.3, fall = (TOP - EAVE) / (HIP + .5), under = u => EAVE - fall * u; // height of the sweep, u metres out from the upper eaves
  { const n = 7, c = 2.55, from = (u1 - u0 - n * c) / 2, r = rect(f, u0, u1, B, 0); t.round(r, (k, i) => {
      if (i === 0) { for (let j = 0; j < n; j++) { const m = from + c * (j + .5); k.win(m, 1.35, .75, 2.35, { cols: 4, rows: 3, frame: WHITE, deep: .14, bar: .05 }); k.win(m, 1.1, 3.85, 5.15, { cols: 2, rows: 3, frame: WHITE, deep: .1, bar: .06 }); }
        for (let j = 0; j <= n; j++) { const p = k.plan(from + c * j, .2); t.post(p, 0, 2.62, .15, WHITE, L.plaster, .125, 14); t.post(p, 0, .14, .21, WHITE, L.plaster); t.post(p, 2.5, 2.6, .19, WHITE, L.plaster); const m = from + c * j; k.box(m - .24, m + .24, 2.62, 2.74, 0, .42, C(WHITE), L.plaster); }
        k.box(0, k.L, 2.74, 3, 0, .3, Y, L.plaster); k.box(0, k.L, 3, 3.1, 0, .38, C(OCHRE), L.plaster); k.box(0, k.L, 3.1, 3.18, 0, .12, C(OCHRE), L.plaster); }
      if (i === 2) { small(k, { from: .5, to: k.L - 3.4 }); small(k, { y0: 3.3, wh: 1.2, sill: .6, from: .5, to: k.L - 1 }); }
      k.wall([0, k.L, low, i % 2 ? E - .2 : E], Y, L.plaster); plinth(k); if (i % 2 === 0) cove(k, E); });
    t.pitch(r, E, TOP, { col: TILE, over: .5, hip: HIP, trim: ZINC, ends: [0, 0] }); }
  // the two low ends. west lies beside the porch, so only its garden half shows
  for (const s of [0, 1]) { const a = s ? u1 : u0, b = s ? U1 : U0, d = s ? 1 : -1, v1 = s ? 0 : -5, o = .4, e = Math.abs(b - a) - .5, W = (u, v) => V(f(a + d * (u + .5), v), z + under(u)), k = s ? K(a, B, b, B) : K(b, B, a, B), h = under(e) - .1, L0 = Math.abs(b - a);
    if (s) { k.win(1.35, 1.3, .02, 2.25, { cols: 4, rows: 4, frame: WHITE, deep: .14 }); }
    k.wall(s ? [[0, low], [L0, low], [L0, h], [0, under(-.5) - .1]] : [[0, low], [L0, low], [L0, under(-.5) - .1], [0, h]], Y, L.plaster); plinth(k);
    { const q = s ? K(b, B, b, v1) : K(b, v1, b, B); q.wall([0, q.L, low, h], Y, L.plaster); plinth(q); q.box(0, q.L, h - .3, h - .16, 0, .14, C(OCHRE), L.plaster); }
    const p0 = W(0, B - .5), p1 = W(e + o, B - .5), p2 = W(e + o, v1), p3 = W(0, v1), R = C(TILE); if (s) face(w.pen, p1, p2, p3, p0, R, L.pantile); else face(w.pen, p2, p1, p0, p3, R, L.pantile);
    const dn = p => [p[0], p[1] - .14, p[2]], U = C('#b9b4a8'); if (s) { face(w.pen, dn(p2), dn(p1), dn(p0), dn(p3), U, L.smooth); face(w.pen, dn(p1), dn(p2), p2, p1, C(ZINC), L.metal); face(w.pen, dn(p0), dn(p1), p1, p0, C(OCHRE), L.wood); } else { face(w.pen, dn(p1), dn(p2), dn(p3), dn(p0), U, L.smooth); face(w.pen, dn(p2), dn(p1), p1, p2, C(ZINC), L.metal); face(w.pen, dn(p1), dn(p0), p0, p1, C(OCHRE), L.wood); } }
  // ---------- the timbered bay with its own roof, and the chimney ----------
  { const E = 5.9, a = -6.2, b = -.8, k = K(3, b, 3, a), m = k.L / 2; for (const s of [-1, 1]) k.win(m + s * .52, .74, 4.34, 5.36, { cols: 2, rows: 3, frame: WHITE, deep: .06, bar: .05 }); k.wall([0, k.L, low, E], Y, L.plaster); beams(k, 3, E - .42, [m - 1.04, m, m + 1.04], [[0, k.L, 4.12]]); cove(k, E - .06, -.1, k.L + .1);
    for (const k of [K(3, a, 4.6, a), K(4.6, b, 3, b)]) { k.wall([0, k.L, low, E], Y, L.plaster); beams(k, 3, E - .42, [k.L / 2], [[0, k.L, 4.12]]); cove(k, E - .06); }
    t.pitch(rect(f, 3, 7.6, a, b), E, 8.3, { col: TILE, over: .5, hips: [2.7, 0], bare: [0, 1], trim: ZINC }); t.stack(f(4.7, -1.5), 5, 11.6, { a: f.a, w: 1.3, d: 1.6, col: YELLOW, lay: L.plaster }); const c = rect(f, 4, 5.4, -2.35, -.65); t.slabOf(c, 11.55, 11.68, '#4a4542', L.stone); }
  // ---------- the porch: posts beside the white double door and in the middle of the fields ----------
  { const E = 2.82, k = K(-1.4, 0, -1.4, -7), m = k.L / 2; k.win(m, 1.9, .06, 2.3, { cols: 4, rows: 4, frame: WHITE, deep: .1, bar: .07 }); k.wall([0, k.L, low, E], Y, L.plaster); beams(k, .02, E - .24, [m - 2.1, m - 1.05, m + 1.05, m + 2.1]);
    for (const k of [K(-1.4, -7, U0, -7), K(u0, 0, -1.4, 0)]) { const long = k.L > 3, m = k.L / 2; if (long) k.win(m, 1.1, .95, 2.2, { cols: 2, rows: 3, frame: WHITE, deep: .1 }); k.wall([0, k.L, low, E], Y, L.plaster); beams(k, .02, E - .24, long ? [m - .65, m + .65] : [m], long ? [[m - .6, m + .6, .76]] : []); }
    const o = .55, e = 2.62, top = 4.3, P = (u, v, h) => V(f(u, v), z + h), c0 = P(-1.4 - o, o, e), c1 = P(-1.4 - o, -7 - o, e), s0 = P(4, o, e), s1 = P(4, -7 - o, e), a = P(3.05, -3.5, top), a1 = P(4, -3.5, top), R = C('#a3533c');
    face(w.pen, c0, c1, a, a, R, L.pantile); face(w.pen, c1, s1, a1, a, R, L.pantile); face(w.pen, s0, c0, a, a1, R, L.pantile);
    for (const [p, q] of [[[-1.4 - o, o], [-1.4 - o, -7 - o]], [[-1.4 - o, -7 - o], [4, -7 - o]], [[4, o], [-1.4 - o, o]]]) { const k = K(...p, ...q); k.box(0, k.L, e - .14, e + .01, -.06, .03, C(ZINC), L.metal); }
    flat(w.pen, rect(f, -1.4 - o, 4, -7 - o, o), z + e - .02, C(OCHRE), L.wood, { down: true }); }
  yield;
  // ---------- the wing at the back ----------
  { const t = tools(w, Math.max(rise(...f(39, 10)), rise(...f(44, 5)), z)), r = rect(f, 20.2, 39.4, 0, 10.3), E = 3.6; t.round(r, (k, i) => { if (i) small(k, { y0: .2 }); k.wall([0, k.L, low, E], Y, L.plaster); plinth(k); cove(k, E); }); t.pitch(r, E, 8.4, { col: TILE, over: .45, hip: 3, trim: ZINC }); const q = rect(f, 25.8, 44.4, .1, 5); t.round(q, (k, i) => { if (!i) small(k, { y0: .2, from: 2, to: 18 }); k.wall([0, k.L, low, 2.9], Y, L.plaster); }); t.top(q, 2.9, { edge: .2, rim: ZINC }); }
  // ---------- the terrace to the garden, of dark brick with steps in the middle, and the tables on it; two flags ----------
  { const a = 1.2, b = 25.6, v = -16.2, r = rect(f, a, b, v, B), foot = Math.min(...r.map(p => rise(...p))) - z - .3; t.slabOf(r, foot, -.02, '#77777a', L.clinker, SETT, L.brick); const g = rise(...f(13.5, v - 2)) - z, n = Math.max(1, Math.round(-g / .17)); for (let i = 1; i < n; i++) t.slabOf(rect(f, 12, 15, v - .32 * i, v - .32 * (i - 1)), foot, -.02 - i * -g / n, SETT, L.clinker, SETT, L.brick);
    const hedge = [[f(a + .4, v + .45), f(11.6, v + .45)], [f(15.4, v + .45), f(b - .4, v + .45)], [f(a + .4, v + .9), f(a + .4, B - .8)]]; t.hedges(hedge.map(([p, q]) => [p, q]), .95, -.05);
    for (let i = 0; i < 10; i++) { const p = f(4.2 + (i % 5) * 4.4 + (i > 4 ? .9 : 0), i > 4 ? -14.4 : -12.6), a = f.a + (rnd(i, 7) - .5) * .5, q = frame(p, a); t.post(p, -.02, .7, .04, '#2f4a3f'); t.slabOf(rect(q, -.5, .5, -.4, .4), .69, .73, '#3c5a4c', L.metal); for (const s of [-1, 1]) { const c = rect(q, -.2, .2, s * .85 - .2, s * .85 + .2); t.slabOf(c, .41, .45, '#3c5a4c', L.metal); for (const e of c) t.post(e, -.02, .41, .014, '#2f4a3f'); t.slabOf(rect(q, -.2, .2, s * 1.05 - .015, s * 1.05 + .015), .55, .88, '#3c5a4c', L.metal); } }
    t.round(r, (k, i) => { if (i !== 2) for (let u = 0; u <= k.L; u += .9) t.stop(...k.plan(u, -.3), .45); }); }
  t.flag(f(-6, 2.5), rise(...f(-6, 2.5)) - z + 9, { size: 1.5 });
}
