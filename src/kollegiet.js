// Godsbanekollegiet at the corner of Søren Frichs Vej and Carl Blochs Gade: a tower of fourteen storeys in brown brick on round columns, with panes round its corner and its name in white letters, a lower half of redder brick beside it, and wings of four and five storeys in brown, red and pale grey brick round a yard, joined by stairs behind blue glass.
// Outlines, heights and the colours of the wings are OpenStreetMap's. Windows, columns, letters and the passage are judged from four pictures. By rule: which of the two widths a window has, the sides to the yard, what grows there. The passage is only a deep niche: one cannot walk through.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { frame, grow, rect, rise, rnd, tools } from './marks/kit.js';
import { clearRails, stacked } from './masonry.js';
import { growth } from './hedge.js';
import { leafOf } from './trees.js';
import { NAMED } from './named-plan.js';
const BROWN = hex('#74463a'), RED = hex('#a3583f'), PALE = hex('#aaa197'), GLASS = hex('#33566b'), FR = '#23272a', S = 3.1;
export function* build(city, mat, night) {
  const shop = workshop(city, night), ids = NAMED.kollegiet.ids, t = tools(shop, rise(-1105, -480) + .1), { B } = shop, green = [], lamps = []; shop.own(ids, () => true); const DEEP = -1;
  const id = n => 1225688500 + n, tint = b => b.id === 1225418538 || b.id === id(9) || b.id === id(10) || b.id === id(11) || b.id === id(21) ? BROWN : b.id === 1225418539 || b.id === id(16) || b.id === id(17) ? RED : PALE, stair = b => [12, 15, 18, 22].some(n => b.id === id(n)), high = b => b.y > 1;
  const parts = ids.map(B).filter(Boolean).map(b => ({ b, r: b.r[0], y0: b.y || 0, y1: b.H })), work = []; stacked(t, parts, (k, p, y, i) => work.push([k, p, y, i])); let c = 0;
  const T = parts.find(p => p.b.id === 1225418538), corner = [-1108.09, -434.79], near = (q, p) => Math.hypot(q[0] - p[0], q[1] - p[1]) < .4;
  for (const [k, p, y0, side] of work) {
    if (c++ % 10 === 9) yield; const { b } = p, H = p.y1, tower = b.id === 1225418538 || b.id === 1225418539;
    if (stair(b) || high(b)) { if (high(b)) { k.rect(0, k.L, y0, H, 0, hex('#6b7072'), L.metal); k.box(0, k.L, H - .2, H + .05, 0, .06, hex('#3b3f41')); continue; } const n = Math.max(1, Math.round(k.L / 1.3)); k.rect(0, k.L, DEEP, H, -.05, GLASS, L.smooth); for (let f = 0; f * S < H - .5; f++) { const a = Math.max(y0, f * S), e = Math.min(H, f * S + S); if (e - a > .3) k.pane(.05, k.L - .05, a + .06, e - .06, 0, 1); k.box(0, k.L, f * S - .06, f * S + .06, 0, .07, hex(FR)); } for (let j = 0; j <= n; j++) { const u = Math.min(k.L - .03, Math.max(.03, k.L * j / n)); k.box(u - .035, u + .035, Math.max(y0, 0), H, 0, .09, hex(FR)); } k.box(0, k.L, H - .25, H, -.1, .1, hex(FR)); continue; }
    if (b.id === id(8)) { for (let u = 1.4; u < k.L - 1; u += 2.1) k.win(u, .8, .5, 3.6, { cols: 1, rows: 2, frame: FR, deep: .2 }); k.wall([0, k.L, DEEP, H], hex('#7d8487'), L.metal); continue; }
    const wall = tint(b), F = Math.floor((H - .4) / S), main = b.id === 1225418538 && y0 < 1, lift = main && [10, 9, 0].includes(side), a = k.plan(0), e = k.plan(k.L), end0 = near(a, corner), end1 = near(e, corner), n = Math.max(1, Math.round((k.L - (end0 || end1 ? 3 : 0)) / 1.95)), from = end0 ? 3 : 0, w = (k.L - (end0 || end1 ? 3 : 0)) / n;
    const pass = b.id === id(17) && k.L > 18; for (let f = lift ? 1 : 0; f < F; f++) { const y = f * S; if (y + 2.4 < y0) continue; if (k.L > 1.7) for (let j = 0; j < n; j++) { const u = from + w * (j + .5), q = Math.floor(rnd(j + side * 3, f + b.id % 97) * 5); if (q === 4 && tower || pass && f === 0 && u < 9) continue; const wide = q < 2; k.win(u + (q === 1 ? .2 : 0), wide ? 1.25 : .55, y + (lift && f === 1 ? 1 : .65), y + 2.55, { cols: wide ? 2 : 1, rows: 1, frame: FR, deep: .2, bar: .06 }); }
      if ((end0 || end1) && f) { const u = end0 ? 1.3 : k.L - 1.3; k.win(u, 2.55, y + (f === 1 ? 1.05 : .75), y + 2.65, { cols: 2, rows: 1, frame: FR, deep: .12, bar: .07 }); } }
    if (pass) { k.holes.push([[[1, .02], [8, .02], [8, 3.2], [1, 3.2]], 5, '#77716a']); k.rect(1, 8, 0, 3.2, -5, hex('#17191a'), L.smooth); for (const u of [2.6, 6.4]) t.post(k.plan(u, -.5), 0, 3.2, .28, '#a9a7a1', L.plaster, .28, 14); }
    const lo = lift ? S + .5 : y0 ? y0 - .1 : DEEP; k.wall([0, k.L, lo, H], wall, L.brick); k.box(0, k.L, H - .12, H + .12, -.2, .05, hex('#35393b'), L.metal);
    if (tower) for (let f = 1; f < F; f++) k.box(0, k.L, f * S + .3, f * S + .38, 0, .02, wall.map(v => v * .72), L.brick);
    if (lift && side === 9) t.text(k, 'GODSBANEKOLLEGIET', k.L * .43, S + 1.05, .98, { ink: '#f3f4f2', o: .16, lamp: .7, font: '800 130px "Avenir Next",Helvetica,sans-serif' });
  } yield;
  // the tower's foot: glass set back behind round columns
  { const r = grow(T.r, -2.2), y = S + .5; t.round(r, k => { if (k.L < .5) return; const n = Math.max(1, Math.round(k.L / 2)); for (let j = 0; j < n; j++) k.pane(k.L * j / n + .05, k.L * (j + 1) / n - .05, .15, 3.3, .02, 1); k.rect(0, k.L, DEEP, y, 0, hex('#2b2f31'), L.smooth); for (let j = 0; j <= n; j++) k.box(k.L * j / n - .04, k.L * j / n + .04, 0, y, 0, .08, hex(FR)); }); t.under(T.r, y, '#4c4a47'); for (const i of [9, 10, 0]) { const k = t.kit(T.r[i], T.r[(i + 1) % 11]), n = Math.round(k.L / 3.3); for (let j = 0; j < n; j++) { const q = k.plan(k.L * (j + .12) / n + .3, -.55); t.post(q, -.6, y, .32, '#a9a7a1', L.plaster, .32, 14); t.stop(...q, .35); } } lamps.push([...t.kit(T.r[9], T.r[10]).plan(8, .6), 3.2]); }
  for (const p of parts) t.top(p.r, p.y1, { col: stair(p.b) ? '#4c5559' : '#5a5e60', edge: .2, rim: '#3a3e40' });
  // terraces with rails of glass on the four-storey wings
  { const rails = []; for (const p of parts) if (p.b.id === id(13) || p.b.id === id(19)) { const r = grow(p.r, -.5), y = t.z + p.y1; r.forEach((q, i) => { const s = r[(i + 1) % r.length]; if (Math.hypot(q[0] - s[0], q[1] - s[1]) > 1) rails.push([[q[0], y + .1, -q[1]], [s[0], y + .1, -s[1]], [s[0], y + 1.15, -s[1]], [q[0], y + 1.15, -q[1]]]); }); } shop.group.add(clearRails(rails)); }
  // the yard: beds edged with rusty steel, bushes and slabs
  for (const [x, y, a, l, w] of [[-1108, -478, .75, 12, 3.4], [-1096, -473, .75, 7, 2.6], [-1118, -487, .75, 6, 3], [-1101, -487, -.8, 6, 2.6]]) { const f = frame([x, y], a), r = rect(f, -l / 2, l / 2, -w / 2, w / 2), g = rise(x, y) + .1 - t.z; t.belt(r, g - .3, g + .5, .06, '#8a4a2c'); t.slabOf(r, g, g + .42, '#5b4f3c', L.grass); for (let i = 0; i < l * 1.3; i++) { const p = f((rnd(i, x) - .5) * (l - 1), (rnd(i, y) - .5) * (w - 1)); green.push([...[p[0], t.z + g + .4, p[1]], .38 + .3 * rnd(i, 4), rnd(i, 7), 1 + rnd(i, 2) * 1.4]); } for (let u = -l / 2; u <= l / 2; u += 1.2) t.stop(...f(u), w / 2); }
  shop.group.add(...growth(green, leafOf(), true)); yield { ...shop.finish(mat, 60), lamps };
}
