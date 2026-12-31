// The newspaper house in Mediebyen (Henning Larsen): four storeys of glass behind tall fins of rusty steel in a frame of concrete, standing on round columns over an open ground floor; the other sides are concrete with windows and narrow slots.
// The outline is OpenStreetMap's, the roof with its glass court, decks and solar cells from the aerial photo. Judged from seven open pictures: storeys, fins, windows, boards in the concrete, ramp. By rule: which window sits where on the sides seen only in part. The newspaper's name is left out.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, face, flat, grow, mid, rnd, tools } from './marks/kit.js';
import { rail } from './masonry.js';
const CON = hex('#a9aaa7'), BOARD = hex('#97958d'), RUST = hex('#6e4a37'), DARK = '#33302d', G = 4.1, H = 16.9, F = 3.05;
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), { pen } = shop; shop.own([701044930], () => true);
  const A = [297.2, -653.7], B = [332.9, -704.7], C = [352.2, -661.9], D = [303.3, -640.3], r = [A, B, C, D], y = j => 4.75 + j * F, lights = [];
  // ---------- the glass front ----------
  { const k = t.kit(B, C), u0 = .55, u1 = k.L - .55, n = 34, w = (u1 - u0) / n; k.holes.push([[[u0, 4.75], [u1, 4.75], [u1, H - .55], [u0, H - .55]], .75, '#6e4a37']); k.wall([0, k.L, G, H], CON, L.plaster); for (let j = 0; j < 4; j++) for (let i = 0; i < n; i += 2) k.pane(u0 + i * w, u0 + (i + 2) * w, y(j), y(j + 1) - .35, -.74, .4 + .6 * rnd(i, j)); for (let j = 0; j <= 4; j++) k.box(u0, u1, Math.min(y(j), H - .55) - (j ? .36 : 0), Math.min(y(j), H - .55) + (j ? .04 : .1), -.76, -.6, hex('#3d3029'), L.metal); for (let i = 0; i <= n; i++) k.box(u0 + i * w - .035, u0 + i * w + .035, 4.75, H - .55, -.74, -.62, hex('#40342d'), L.metal);
    // the fins change place from storey to storey
    for (let j = 0; j < 4; j++) for (let i = 0; i < n / 2; i++) { const s = (i * 2 + (j % 2 ? 1 : 0) + (rnd(i, j + 3) < .3 ? 1 : 0)) * w + u0; if (s < u1 && rnd(i, j + 9) < .72) k.box(s - .05, s + .05, y(j) - .1, Math.min(H - .6, y(j) + F * (rnd(i, j) < .35 && j < 3 ? 1.5 : 1)), -.7, .18, RUST, L.metal); } for (const [p, q] of [[u0, u0 + .03], [u1 - .03, u1]]) k.box(p, q, 4.75, H - .55, -.74, -.02, RUST, L.metal); }
  yield;
  // ---------- the open ground floor: glass far back, columns under the edge ----------
  { const g = t.kit([327.5, -697], [346.7, -659.5]); for (let i = 0; i < 14; i++) { const w = g.L / 14; g.pane(w * i + .06, w * (i + 1) - .06, .15, 3.7, 0, .7 + .3 * rnd(i, 2)); g.box(w * i - .05, w * i + .05, 0, G, -.02, .06, hex(DARK), L.metal); } g.box(0, g.L, 0, .16, -.02, .08, hex(DARK), L.metal); g.box(0, g.L, 3.7, G, -.05, .08, hex(DARK), L.metal); g.box(g.L * .42, g.L * .42 + 2.6, .1, 2.9, .02, 1.2, hex('#8a5a3a'), L.wood); g.pane(g.L * .42 + .15, g.L * .42 + 2.45, .2, 2.7, 1.23, .9);
    const under = [B, C, [346.7, -659.5], [327.5, -697]]; t.under(under, G + .02, CON, L.plaster); const k = t.kit(B, C); for (let i = 0; i < 8; i++) { const p = k.plan(1.4 + (k.L - 2.8) * i / 7, -.95); t.post(p, 0, G + .05, .42, '#b4b4af', L.plaster, .42, 16); t.stop(...p, .5); } for (let i = 0; i < 12; i++) lights.push([...k.plan(3 + i * 3.8, -2.6 - (i % 2) * 1.6), G - .03]); }
  t.bulbs(lights, undefined, { r: .09, bright: 4 });
  // ---------- the three sides of concrete ----------
  const side = (k, i) => { const n = Math.round(k.L / 3.05), c = k.L / n, skip = i === 2 ? 1 : 0; for (let j = 0; j < 4; j++) for (let m = skip; m < n; m++) { if (i === 2 && m < 2) continue; const u = c * (m + .5) + (j % 2 ? .22 : -.22), s = (m + j) % 2 ? 1 : -1; k.win(u, 1.35, y(j) + .75, y(j) + 2.45, { cols: 1, rows: 1, frame: DARK, deep: .32, bar: .09 }); if (rnd(m, j + i * 7) < .62) k.win(u + s * 1.08, .3, y(j) + .75, y(j) + 2.45, { cols: 1, rows: 1, frame: DARK, deep: .32, bar: .07 }); }
    k.wall([0, k.L, G + .5, H], CON, L.plaster); for (let m = skip; m < n; m++) { if (i === 2 && m < 3) continue; const q = rnd(m, i + 20), u = c * (m + .5); if (q < .22) continue; if (q > .92) { k.win(u, 2.2, .1, 2.9, { lit: null, cols: 0, rows: 0, deep: .2 }); k.box(u - 1.1, u + 1.1, .1, 2.9, -.2, -.14, hex('#4a4039'), L.metal); continue; } k.win(u, 1.4, 1.1, 3.75, { cols: 1, rows: 1, frame: DARK, deep: .35, bar: .1 }); if (q > .5) k.win(u + 1.05, .28, 1.1, 3.75, { cols: 1, rows: 1, frame: DARK, deep: .35, bar: .07 }); }
    if (i === 2) { k.pane(0, 5.8, .15, 3.75, -.02, .9); k.box(0, 5.8, 3.75, G, -.05, .02, hex(DARK), L.metal); for (const u of [0, 1.45, 2.9, 4.35, 5.8]) k.box(u - .05, u + .05, 0, G, -.05, .04, hex(DARK), L.metal); k.wall([5.8, k.L, -.3, G + .5], BOARD, L.plaster); k.box(0, 5.8, G, G + .5, -.2, 0, CON, L.plaster); } else k.wall([0, k.L, -.3, G + .5], BOARD, L.plaster);
    // the joints between the slabs
    for (let j = 1; j <= 4; j++) k.box(0, k.L, y(j) - .04, y(j) - .02, 0, .006, hex('#7f807d')); for (let u = 6.1; u < k.L - 2; u += 6.1) k.box(u - .01, u + .01, G + .5, H, 0, .006, hex('#7f807d')); k.box(0, k.L, G + .48, G + .52, 0, .008, hex('#767671')); };
  t.round(r, (k, i) => { if (i !== 1) side(k, i); }); yield;
  // the ramp along the northern side
  { const k = t.kit(C, D); k.box(16, 46, 0, .55, .3, 2.1, hex('#b3b2ac'), L.plaster); rail(t, [[...k.plan(16.2, 2), .55], [...k.plan(45.8, 2), .55]], { col: '#3b3431', bars: 2, step: 2.4 }); for (let i = 0; i < 6; i++) t.stop(...k.plan(18 + i * 5, 1.3), 1.4); }
  // ---------- the roof ----------
  t.top(r, H, { col: '#8a8579', lay: L.wood, edge: .12, rim: '#a9aaa7' }); { const inner = grow(r, -.6), deck = grow(r, -2.1); flat(pen, inner, H + .02, hex('#7d8553'), L.grass, { holes: [deck] }); }
  const house = (q, h, col) => { t.round(q, k => { k.rect(0, k.L, H, H + h, 0, hex('#4d4f50'), L.metal); }); t.top(q, H + h, { col, edge: .15, rim: '#5c5f60' }); }, south = [[321.3, -686.4], [328.8, -697.6], [342.5, -665.1], [335, -662]], west = [[302.9, -654.5], [315, -669.5], [320.6, -651.4], [305.8, -646]]; house(south, 3, '#5f6467'); house(west, 2.6, '#54585b');
  { const q = [[319.4, -658.3], [313.8, -670.1], [323.1, -682.6], [333.1, -664.5]], P = (a, b) => { const p = mid(mid(q[0], q[3], a), mid(q[1], q[2], a), b); return V(p, H + .6 + 1.4 * (1 - Math.abs(a - .5) * 1.2)); }; t.round(q, k => k.box(0, k.L, H, H + .85, -.2, 0, hex('#c9ccca'), L.metal)); for (let i = 0; i < 2; i++) face(pen, P(i / 2, 0), P(i / 2, 1), P((i + 1) / 2, 1), P((i + 1) / 2, 0), hex('#7fa3a3'), L.smooth); for (let i = 0; i <= 9; i++) for (const [a, b] of [[0, .5], [.5, 1]]) { const p = P(a, i / 9), z = P(b, i / 9); t.bar([p[0], -p[2], p[1] + .05], [z[0], -z[2], z[1] + .05], .09, .12, '#dfe1de'); } }
  { const [a, b, c, d] = south, R = (s, v) => mid(mid(a, b, s), mid(d, c, s), v); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const s = .06 + i * .1, v = .12 + j * .2; if (i === 4 || i === 3 && j > 1) continue; const q = [R(s, v), R(s + .085, v), R(s + .085, v + .17), R(s, v + .17)]; t.slabOf(q, H + 3.12, H + 3.2, '#2d3a4c', L.smooth); } }
  yield { ...shop.finish(mat, 48), lamps: [] };
}
