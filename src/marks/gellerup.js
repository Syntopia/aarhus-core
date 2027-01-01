// Gellerupparken, after ten photos. Measured: the outlines of the blocks, the opening in block B4 and the pond. Judged: storeys of B4, the size of its golden frame, the depth of the balconies. By rule: which panes are clear, curtains, reeds.
// Every long wall is the same grid of white concrete, 3.7 m wide: fins and floors stand forward, glass and a light panel lie deep behind, with a grey rail in between.
import { L, tools, C, rise, ccw, len, mid, rnd, face, V, along, flat } from './kit.js';
const WHITE = '#dcd9d0', RAIL = '#7f898b', GOLD = '#c8962e', PANEL = '#c9c4b8', DARK = '#4b5052';
// a long wall between u0 and u1, from storey f0 up to f1; h: height of a storey, D: how deep the balconies are
function grid(t, k, u0, u1, f0, f1, h, D, foot = 0) {
  const n = Math.max(1, Math.round((u1 - u0) / 3.72)), c = (u1 - u0) / n, W = C(WHITE), top = foot + f1 * h, bottom = foot + f0 * h, seed = Math.round(k.a[0] * 3 + k.a[1]);
  k.rect(u0, u1, bottom, top, -D, C(PANEL), L.plaster);
  for (let j = 0; j <= n; j++) { const u = u0 + c * j; k.box(u - .1, u + .1, bottom, top + .02, -D, .02, W, L.plaster); }
  for (let f = f0; f <= f1; f++) k.box(u0, u1, foot + f * h - .24, foot + f * h, -D, -.03, W, L.plaster);
  for (let f = f0; f < f1; f++) { const y = foot + f * h; k.box(u0, u1, y + .16, y + .82, -.16, -.12, C(RAIL), L.metal); k.box(u0, u1, y + .98, y + 1.04, -.2, -.1, C(DARK), L.metal);
    for (let j = 0; j < n; j++) { const u = u0 + c * j + .1, w = c - .2, r = rnd(seed + j, f), flip = r > .5, a = flip ? u + .06 : u + w * .34, b = flip ? u + w * .66 : u + w - .06; k.pane(a, b, y + .08, y + h - .42, -D + .04, 1); for (const e of [a, (a + b) / 2, b]) k.box(e - .035, e + .035, y + .05, y + h - .38, -D + .02, -D + .1, C(DARK)); k.box(a, b, y + h - .44, y + h - .38, -D + .02, -D + .1, C(DARK));
      if (r > .3 && r < .46) k.rect(a + .05, a + (b - a) * .48, y + .1, y + h - .45, -D + .06, C(r > .4 ? '#d8d2c2' : '#a9b3b4'), L.smooth); if (r > .88) k.box(u + .5, u + 1.7, y + .5, y + .98, -.09, -.06, C(['#9c3a33', '#c7b04c', '#44688a'][Math.floor(r * 50) % 3])); } }
}
// a block of flats: four corners, storeys, how high the lowest floor stands above the ground
function block(t, r0, floors, h, { foot = .9, D = 1.35, end = WHITE, gap } = {}) {
  const r = ccw(r0), H = foot + floors * h; t.round(r, k => {
    if (k.L < 16) { k.rect(0, k.L, -3.5, H + .5, 0, C(end), L.plaster); for (let f = 1; f < floors; f += 2) k.box(0, k.L, foot + f * h - .02, foot + f * h + .02, 0, .015, C('#b9b6ac')); for (let u = 3; u < k.L; u += 3) k.box(u - .012, u + .012, 0, H, 0, .012, C('#b9b6ac')); return; }
    k.rect(0, k.L, -3.5, foot, -D + .1, C('#8b8a84'), L.plaster); const cut = gap?.(k); if (cut) { grid(t, k, 0, cut[0], 0, floors, h, D, foot); grid(t, k, cut[1], k.L, 0, floors, h, D, foot); grid(t, k, cut[0], cut[1], cut[2], floors, h, D, foot); } else grid(t, k, 0, k.L, 0, floors, h, D, foot);
    k.box(0, k.L, H, H + .5, -.3, .05, C(WHITE), L.plaster); });
  t.top(r, H + .42, { col: '#6b6d6c', edge: .1, rim: '#c9c6bd' }); return H + .5;
}
export default function* (w, extra) {
  // the ordinary blocks: four storeys, 110 m long
  const four = [[[-4217.2, 416.9], [-4204.6, 418.9], [-4186.6, 305.9], [-4199.2, 303.9]], [[-4215.6, 152.5], [-4202.8, 154.5], [-4185.4, 44.6], [-4198.2, 42.6]], [[-4218.6, 551.9], [-4206.1, 553.9], [-4188.1, 440.9], [-4200.6, 438.9]], [[-4388.1, 505.6], [-4386.2, 493.6], [-4305.5, 506.6], [-4307.5, 518.6]], [[-4480.4, 479], [-4400.1, 491.7], [-4401.9, 503.4], [-4482.3, 490.8]], [[-4574, 188.8], [-4587.2, 271.5], [-4575.1, 273.5], [-4561.9, 190.7]]];
  for (const id of [92199856, 92200035]) { const b = w.B(id); if (b) four.push(b.r[0]); }
  for (const r of four.map(ccw) /* or the lids below stand 6 m out in the air */) { const z = r.reduce((s, p) => s + rise(...p), 0) / r.length, hi = Math.max(...r.map(p => rise(...p))), t = tools(w, Math.max(z, hi - 1)); block(t, r, 4, 2.85, { foot: 1 }); // the stairs' lids on the roof and doors along one side
    const k = t.kit(...(len(r[0], r[1]) > 40 ? [r[0], r[1]] : [r[1], r[2]])); for (let u = 11; u < k.L - 5; u += 22.3) { const p = k.plan(u, -6); t.stack(p, 12, 14.4, { a: Math.atan2(k.d[1], k.d[0]), w: 3.4, d: 3, col: '#a9aaa6' }); } yield; }
  { // block B4: nine storeys, and the street goes through it under a golden frame
    const r = [[-4197.7, 173.2], [-4185.4, 175.1], [-4202.9, 286.2], [-4215.2, 284.3]], z = Math.max(rise(-4191, 174), rise(-4209, 285), rise(-4197, 210)), t = tools(w, z), h = 2.8, foot = .6, up = 6, G = [25.8, 45.8], H = block(t, r, 9, h, { foot, D: 1.4, gap: k => { const [, y] = k.plan(0); return y < 200 ? [G[0], G[1], up] : [k.L - G[1], k.L - G[0], up]; } }); yield;
    const east = t.kit(r[1], r[2]), D = 12.45, y = foot + up * h - .1, wall = C('#d5d2c8'), gold = C(GOLD); // the opening: its two sides, its ceiling and the frame on both faces
    for (const [u, s] of [[G[0], 1], [G[1], -1]]) { const a = east.plan(u, 0), b = east.plan(u, -D), k = s > 0 ? t.kit(a, b) : t.kit(b, a); k.rect(0, k.L, -3, y, .02, gold.map((v, i) => v * .55 + wall[i] * .45), L.smooth); for (let i = 1; i < 4; i++) k.box(k.L * i / 4 - .02, k.L * i / 4 + .02, 0, y, .02, .05, C('#8d6a22')); }
    t.under([east.plan(G[0], 0), east.plan(G[1], 0), east.plan(G[1], -D), east.plan(G[0], -D)], y - .02, '#c9ad68', L.smooth);
    for (const [k, g] of [[east, G], [t.kit(r[3], r[0]), [t.kit(r[3], r[0]).L - G[1], t.kit(r[3], r[0]).L - G[0]]]]) { k.box(g[0] - .5, g[0] + .35, -1, y + .55, -.6, .35, gold, L.metal); k.box(g[1] - .35, g[1] + .5, -1, y + .55, -.6, .35, gold, L.metal); k.box(g[0] - .5, g[1] + .5, y - .3, y + .55, -.6, .35, gold, L.metal); }
    // golden doors with the houses' numbers, a glass room on the roof over the opening, and lids over the other stairs
    for (const [n, c] of [['46', 13], ['42', 56], ['40', 78], ['38', 100]]) { east.box(c - 2.1, c + 2.1, -.6, 4.4, -.4, .3, gold, L.metal); east.pane(c - 1.7, c + 1.7, .05, 3, .33, 1); for (const e of [-1.7, 0, 1.7]) east.box(c + e - .05, c + e + .05, .05, 3, .33, .39, C('#3a3f42')); t.text(east, n, c, 3.7, 1.05, { ink: '#f3efe4', o: .36 }); const p = east.plan(c, -6.2); t.stack(p, H - .3, H + 2.6, { a: Math.atan2(east.d[1], east.d[0]), w: 9, d: 4, col: '#b9bab6' }); const a = east.plan(c - 1.8, 2.2), b = east.plan(c + 1.8, 2.2); t.slabOf([east.plan(c - 2, 2.4), east.plan(c + 2, 2.4), east.plan(c + 2, .3), east.plan(c - 2, .3)], -2, .06, '#a5a39b', L.slab); extra.lamps.push([...mid(a, b), 3.2]); }
    { const p = i => east.plan(...i), room = [[G[0] + 1, -2.4], [G[1] + 2, -2.4], [G[1] + 2, -9.8], [G[0] + 1, -9.8]].map(p); t.round(room, k => { k.pane(0, k.L, H + .1, H + 3.1, 0, 1); for (let u = 0; u <= k.L + .1; u += k.L / Math.round(k.L / 1.6)) k.box(u - .04, u + .04, H, H + 3.1, 0, .06, C('#dfe2e1')); k.box(-.1, k.L + .1, H + 3, H + 3.4, -.3, .3, C('#e6e7e4')); }); flat(w.pen, room, t.z + H + 3.39, C('#8f9290'), L.metal); }
    for (const u of [G[0] + 4, G[1] - 4]) extra.lamps.push([...east.plan(u, -D / 2), 6]); }
  yield; // the pond: reeds along most of its shore, stones at the open bit
  { const P = [[-4332, 221], [-4333, 229.5], [-4331, 234.5], [-4319.5, 241], [-4310.5, 249], [-4306, 251], [-4294, 248], [-4288.5, 252], [-4286, 272], [-4275, 282], [-4262.5, 286], [-4256, 281], [-4256, 272], [-4246, 262], [-4241.5, 250], [-4243, 239], [-4254, 234], [-4267, 232], [-4279, 234], [-4285, 225], [-4296, 230], [-4304, 222], [-4314, 217.5], [-4326, 217.5]], l = []; along(P, 1.15).forEach(({ p, n }, i) => { const [x, y] = p; if (y < 236 && x > -4300 && rnd(Math.floor(i / 9), 3) < .62) return; for (let j = 0; j < 3; j++) { const o = -.4 + j * .95 + .7 * rnd(i, j), s = .55 + .4 * rnd(j, i); l.push([x + n[0] * o, y + n[1] * o, rnd(i, j + 5) * 6.28, s]); } }); w.pen && tools(w, 0).reeds(l); const t = tools(w, 0); for (let i = 0; i < 26; i++) { const x = -4270 + 14 * rnd(i, 1), y = 232 + 2.6 * rnd(i, 2); t.rock(x, y, rise(x, y) + .1, .3 + .35 * rnd(i, 3), '#9a958b', i); } }
}
