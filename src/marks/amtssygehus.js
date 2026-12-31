// Aarhus Amtssygehus on Tage-Hansens Gade: the long front of red brick with yellow bands, two round pillars beside the tall stair window, and a passage through the house below its name.
// The outline is OpenStreetMap's, the height that of the city model. Judged from nine pictures in data/references/next20-3 (credits there): storeys, bands, windows, the middle, the ivy and the bicycle sheds behind. By rule: the two ends and how many windows there are.
import { L, tools, C, rise, frame, rect } from './kit.js';
import { bands } from '../masonry.js';
const RED = '#a5553d', YELLOW = '#cdb27a', STONE = '#a7a49b', DARK = '#3f3d3c', FRAME = '#8c8076', H = 15.1, F = 3.4, LOW = -1.6;
export default function* (w, extra) {
  const a = Math.atan2(71.7, 1.1), f = frame([-1404.7, 301], a), W = 71.7, D = -11.5, c = 34.6, z = 24.35, t = tools(w, z), R = C(RED), Y = C(YELLOW), S = C(STONE), K = C(DARK), wall = (p, q) => t.kit(f(...p), f(...q));
  const lines = []; for (let j = 0; j < 4; j++) { const s = 1.85 + j * F; lines.push(s - .3, s - .62, s + 1.92, s + 2.2); } lines.push(14.55); lines.sort((p, q) => p - q);
  const row = (k, u0, u1, floors = [0, 1, 2, 3]) => { const n = Math.max(1, Math.round((u1 - u0) / 2.35)), e = (u1 - u0) / n; for (const j of floors) for (let i = 0; i < n; i++) k.win(u0 + e * (i + .5) + (i % 2 ? -.13 : .13), 1.4, 1.85 + j * F, 3.55 + j * F, { cols: 2, rows: 2, frame: FRAME, trim: j ? undefined : '#6d3a2c', deep: .18, bar: .06, sill: undefined }); };
  const finish = (k, u0, u1, y0 = LOW) => { bands(k, lines.filter(y => y > y0), .11, .025, Y, L.brick, { from: u0, to: u1 }); k.wall([u0, u1, y0, H], R, L.brick); if (y0 < 0) k.box(u0, u1, LOW, .95, 0, .1, K, L.granite); };
  // ---------- the front ----------
  const R0 = 2.05, half = 2.45, e = half + R0, front = wall([W, 0], [0, 0]), m = W - c; // m: the middle, counted along the front from its northern end
  row(front, .6, m - e - .5); finish(front, 0, m - e); row(front, m + e + .5, W - .6); finish(front, m + e, W);
  for (let i = 0; i < 24; i++) { const u = 3 + i * 2.85; if (Math.abs(u - m) < e + 1) continue; front.box(u - .55, u + .55, .1, .72, .1, .12, C('#23282b'), L.smooth); }
  yield;
  // the round pillars: they bend in from the front to the stair window, striped all the way, and stand the same way beside the passage
  const bend = (s, v0, sign, y0, y1) => { const p = []; for (let i = 0; i <= 7; i++) { const g = i / 7 * Math.PI / 2; p.push(f(c + s * (half + R0 - R0 * Math.sin(g)), v0 - sign * (R0 - R0 * Math.cos(g)))); } if (s * sign < 0) p.reverse(); /* the outward side to the right */ for (let i = 0; i < 7; i++) { const k = t.kit(p[i], p[i + 1]); for (let y = Math.max(y0, .95) + .3; y < y1 - .2; y += .52) k.rect(0, k.L, y, y + .2, .012, Y, L.brick); k.wall([0, k.L, y0, y1], R, L.brick); if (y0 < 0) k.box(0, k.L, LOW, .95, 0, .08, K, L.granite); } };
  for (const s of [-1, 1]) { bend(s, 0, 1, 6.05, 14.45); bend(s, 0, 1, LOW, 4.3); bend(s, D, -1, LOW, 4.3); }
  { const k = wall([c + half + .02, -R0], [c - half - .02, -R0]); k.rect(0, k.L, 6.05, 14.45, 0, S, L.plaster); // the stair window: a frame of concrete, three fields one above the other
    for (const [y0, y1, r] of [[6.4, 8.35, 2], [8.75, 11.75, 4], [12.15, 14.1, 3]]) { k.pane(.35, k.L - .35, y0, y1, .02, 1); for (let i = 0; i <= 6; i++) k.box(.33 + (k.L - .66) * i / 6 - .035, .33 + (k.L - .66) * i / 6 + .035, y0, y1, 0, .09, C('#7c4a3a'), L.wood); for (let j = 0; j <= r; j++) k.box(.33, k.L - .33, y0 + (y1 - y0) * j / r - .03, y0 + (y1 - y0) * j / r + .03, 0, .08, C('#7c4a3a'), L.wood); }
    for (const [y0, y1] of [[6.05, 6.4], [8.35, 8.75], [11.75, 12.15], [14.1, 14.45]]) k.box(0, k.L, y0, y1, 0, .3, S, L.plaster); for (const u of [0, k.L - .33]) k.box(u, u + .33, 6.05, 14.45, 0, .3, S, L.plaster); }
  { const p = [f(c + e, 0), f(c - e, 0), f(c - e, -R0), f(c + e, -R0)]; t.under(p, 14.44, STONE); t.slabOf(p, 6, 6.06, STONE); // over the pillars, and the band with the name
    front.wall([m - e, m + e, 14.45, H], R, L.brick); front.box(m - e - .4, m + e + .4, 4.3, 6.1, 0, .16, R, L.brick); front.box(m - e - .4, m + e + .4, 4.12, 4.32, -.1, .3, S, L.plaster); front.box(m - e - .4, m + e + .4, 6.08, 6.2, -.1, .22, S, L.plaster); t.text(front, 'AARHUS AMTSSYGEHUS', m, 5.2, 1.35, { ink: '#dcc48d', font: '700 120px Futura, Avenir Next Condensed, sans-serif', o: .175 }); }
  // the passage
  for (const s of [-1, 1]) { const v = [[c + s * half, -R0], [c + s * half, D + R0]], k = s > 0 ? wall(v[0], v[1]) : wall(v[1], v[0]); k.wall([0, k.L, LOW, 4.3], R, L.brick); k.box(0, k.L, LOW, .95, 0, .06, K, L.granite); for (const u of [.2, k.L - .55]) k.box(u, u + .35, LOW, 4.3, 0, .16, S, L.plaster); t.fence(f(c + s * (half + .35), -R0), f(c + s * (half + .35), D + R0), .35); }
  t.under(rect(f, c - e, c + e, D, 0), 4.3, STONE); for (const v of [-3.4, -8]) { t.rod([...f(c, v), 4.3], [...f(c, v), 3.95], .03, DARK, 5); t.ball(f(c, v), 3.85, .16, '#f0ead8', L.smooth); extra.lamps.push([...f(c, v), z + 3.8]); }
  yield;
  // ---------- the back, and the ends ----------
  const back = wall([0, D], [W, D]); row(back, .6, c - e - .4); row(back, c + e + .4, W - .6); row(back, c - e - .4, c + e + .4, [1, 2, 3]); bands(back, lines.filter(y => y > 4.3), .11, .025, Y, L.brick); bands(back, lines.filter(y => y < 4.3), .11, .025, Y, L.brick, { to: c - e }); bands(back, lines.filter(y => y < 4.3), .11, .025, Y, L.brick, { from: c + e }); back.wall([[0, LOW], [c - e, LOW], [c - e, 4.3], [c + e, 4.3], [c + e, LOW], [W, LOW], [W, H], [0, H]], R, L.brick); back.box(c - e, c + e, 4.2, 4.5, -.1, .1, S, L.plaster); for (const [u0, u1] of [[0, c - e], [c + e, W]]) back.box(u0, u1, LOW, .95, 0, .1, K, L.granite);
  for (const [p, q] of [[[W, D], [W, 0]], [[0, 0], [0, D]]]) { const k = wall(p, q); row(k, 1.4, k.L - 1.4); finish(k, 0, k.L); }
  for (const u of [c - 8.4, c - 11.2, c - 6.2, c + 6.2, c + 8.6, c + 11.4, c + 17]) w.ivy(back, u - .75, u + .75, 0, 4.4 + (u * 7 % 3), (x, y) => .95 - y * .1, 8);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const u0 = c + s * (6.4 + i * 4.6), u1 = u0 + s * 4.4, A = Math.min(u0, u1), B = Math.max(u0, u1), r = rect(f, A, B, D - 2.5, D - .4); t.slabOf(r, 2.45, 2.55, '#33383a', L.metal); t.under(r, 2.45, '#5b6062', L.metal); for (const u of [A + .3, B - .3]) { const p = f(u, D - 2.2), y = rise(...p) - z; t.post(p, y - .1, 2.45, .05, '#8f9698'); t.stop(...p, .12); } }
  // ---------- the roof: low, dark and wide ----------
  t.pitch([f(W, 0), f(0, 0), f(0, D), f(W, D)], H - .02, 17.1, { col: '#4b4846', lay: L.slate, over: .95, hip: 5.6, trim: '#2f2c2b' }); front.box(0, W, H - .35, H, 0, .16, C('#2f2c2b'), L.wood); back.box(0, W, H - .35, H, 0, .16, C('#2f2c2b'), L.wood);
  for (const u of [14, 27, 44, 58]) t.stack(f(u, D / 2 - 1.2), 16, 18.3, { a, w: 1.3, d: .8, col: RED, lay: L.brick }); for (const u of [.6, W - .6, m - e - .8, m + e + .8]) front.box(u - .06, u + .06, .9, H - .3, .02, .14, C('#b9bab4'), L.metal);
}
