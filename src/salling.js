// Salling in Søndergade: pale yellow glass in a fine grid of steel over a dark, glazed storey that stands back, a broad brown canopy, shop windows, an open corner, and to the north a bay of glass beside a part clad in upright brown strips. The eaves reach far out.
// Outline and height are OpenStreetMap's. Storeys, grid, windows, the northern part and flags are judged from nine open pictures. By rule: the back. The lettering is plain, not the shop's own. The roof is rooftop.js; its walk passes over the eaves, and the lift's front stands by the wall at 22.6 m.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat, tools } from './marks/kit.js';

const YELLOW = hex('#dccf86'), RIB = hex('#8f8c74'), DARK = hex('#23272a'), EAVE = hex('#3c3a39'), BROWN = hex('#45322b'), CLAD = hex('#85644f'), RENDER = hex('#c9c3b4');
const H = 20.18, LOW = 9.1, HIGH = 19.55, BAND = [4.35, 5.25], O = [[-61.1, -202.1], [-7, -222.4], [-2, -209.7], [19.2, -152.5], [7, -145.5], [-21.5, -130]];
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), S = t.kit(O[5], O[0]), E = t.kit(O[0], O[1]), OUT = .4, IN = 5.6;
  // the yellow field: a kit of its own, a little in front of the wall
  const field = (k, u0, u1) => { const y = t.kit(k.plan(u0, OUT), k.plan(u1, OUT)), n = Math.round(y.L / 1.32), c = y.L / n, rows = [LOW, 10.55, 12.9, 14.35, 15.55, 17.9, HIGH]; const R = [[10.55, 12.9], [15.55, 17.9]];
    for (const [a, b] of R) for (let i = 1; i + 2 < n; i += 3) y.win(c * (i + 1), c * 2, a, b, { cols: 4, rows: 1, frame: '#c9c8bb', deep: .1, bar: .055 }); y.wall([0, y.L, LOW, HIGH], YELLOW, L.smooth);
    const seen = (i, a, b) => R.some(q => a > q[0] - .1 && b < q[1] + .1) && (i % 3 === 2) && i < n - 1; for (let i = 0; i <= n; i++) for (let j = 0; j + 1 < rows.length; j++) if (!seen(i, rows[j], rows[j + 1])) y.box(Math.max(0, c * i - .025), Math.min(y.L, c * i + .025), rows[j], rows[j + 1], 0, .06, RIB, L.metal);
    for (const v of [LOW + .03, 9.85, 10.55, 12.9, 13.6, 14.35, 15.55, 17.9, 18.7, HIGH - .03]) y.box(0, y.L, v - .025, v + .025, 0, .05, RIB, L.metal); t.under([k.plan(u0, OUT), k.plan(u0, -1), k.plan(u1, -1), k.plan(u1, OUT)], LOW, '#4a4540', L.smooth); return y; };
  // the storey below it: dark glass, .7 m further in than the yellow
  const dusk = (k, u0, u1) => { const n = Math.round((u1 - u0) / 2.6), c = (u1 - u0) / n; k.rect(u0, u1, BAND[1], LOW, -.42, DARK, L.smooth); for (let i = 0; i < n; i++) k.pane(u0 + c * i + .04, u0 + c * (i + 1) - .04, 6.3, LOW - .1, -.36, .75); for (let i = 0; i <= n; i++) k.box(Math.max(u0, u0 + c * i - .05), Math.min(u1, u0 + c * i + .05), BAND[1], LOW, -.4, -.28, DARK, L.metal); for (let v = 5.4; v < 6.3; v += .17) k.box(u0, u1, v, v + .06, -.4, -.3, DARK.map(q => q * 1.35), L.metal); };
  const canopy = (k, u0, u1, out = 1.5) => { k.box(u0, u1, BAND[0], BAND[1], -.45, out, BROWN, L.metal); };
  const shops = (k, u0, u1, w0 = 5.2) => { const n = Math.max(1, Math.round((u1 - u0) / w0)), c = (u1 - u0) / n; for (let i = 0; i < n; i++) { const u = u0 + c * (i + .5), w = c - .5; k.win(u, w, .35, 4.05, { lit: null, cols: 3, rows: 1, frame: '#26292a', deep: .25, bar: .06 }); shop.shopfront(k, u - w / 2 - .1, u + w / 2 + .1, .3, 4.1, -.27, (i * .137 + u0 * .01) % 1); } k.wall([u0, u1, 0, BAND[0] + .1], hex('#3a3634'), L.metal); k.box(u0, u1, .02, .3, 0, .05, hex('#55534f'), L.granite); };
  // ---------- Søndergade, from the north: brown strips, the tall glass, then the yellow ----------
  { shops(S, 0, 6.2, 6); S.box(0, 6.2, BAND[0], H, -.5, .3, CLAD, L.metal); const n = 26; for (let i = 0; i < n; i++) S.box(6.2 * i / n + .02, 6.2 * (i + .72) / n, BAND[0] + .02, H - .02, .3, .34 + .03 * (i % 3), CLAD.map(v => v * (.88 + .08 * (i * 7 % 4))), L.wood);
    const a = 6.2, b = 21.2, m = 7, c = (b - a) / m; S.rect(a, b, BAND[1], HIGH, -.2, DARK, L.smooth); for (let i = 0; i < m; i++) for (const [p, q] of [[5.3, 8.4], [8.4, 11.6], [11.6, 14.8], [14.8, HIGH]]) S.pane(a + c * i + .03, a + c * (i + 1) - .03, p + .03, q - .03, -.1, .8); for (let i = 0; i <= m; i++) S.box(a + c * i - .04, a + c * i + .04, BAND[1], HIGH, -.12, .06, DARK, L.metal); for (const v of [8.4, 11.6, 14.8]) S.box(a, b, v - .09, v + .09, -.12, .04, DARK, L.metal); S.rect(a, b, HIGH, H, -.1, EAVE, L.metal);
    shops(S, a, b, 5); canopy(S, 0, b, .5); S.box(a, 19.6, 3.55, 3.72, .3, 3.4, hex('#e4e6e3'), L.smooth); for (let i = 0; i < 4; i++) { const u = a + .3 + i * 4.35; t.bar([...S.plan(u, .3), 4.6], [...S.plan(u, 3.3), 3.75], .05, .05, '#d9dcd9'); } }
  yield;
  shops(S, 21.2, S.L - 6); dusk(S, 21.2, S.L); canopy(S, 21.2, S.L + .2, 1.2); field(S, 21.2, S.L + OUT);
  shops(E, 7, E.L); dusk(E, 0, E.L); canopy(E, -.2, E.L, 1.2); field(E, -OUT, E.L); for (const k of [S, E]) { const a = k === S ? 21.2 : 0, b = k.L; k.rect(a, b, HIGH - .1, H, 0, EAVE, L.metal); }
  for (let u = 9; u < E.L - 4; u += 6.1) shop.awning(E, u, u + 5.6, 4.2, hex('#a9c4bd'), null, 2);
  yield;
  // ---------- the open corner ----------  doors across it, a post at its tip, a lit ceiling
  { const a = S.plan(S.L - 6, 0), b = E.plan(7, 0), k = t.kit(a, b); k.win(k.L / 2, k.L - .6, .12, 3.9, { lit: null, cols: 4, rows: 1, frame: '#26292a', deep: .2, bar: .08 }); shop.shopfront(k, .2, k.L - .2, .1, 4, -.22, .31, 'beauty'); k.wall([0, k.L, 0, BAND[0] + .1], hex('#c9b48f'), L.metal); flat(shop.pen, [O[0], b, a], .135, hex('#8f8c86'), L.slab); t.under([O[0], b, a], BAND[0] - .02, '#e3b878', L.smooth); const p = [O[0][0] + S.N[0] * 0 + (a[0] + b[0] - 2 * O[0][0]) * .09, O[0][1] + (a[1] + b[1] - 2 * O[0][1]) * .09]; t.post(p, 0, BAND[0], .34, '#2f2b29', L.metal, .34, 12); }
  // ---------- eaves, signs, flags ----------
  S.box(0, S.L + 1.7, HIGH, H + .1, -.6, 1.7, EAVE, L.metal); E.box(-1.7, E.L, HIGH + .012, H + .112, -.6, 1.7, EAVE, L.metal);
  for (const [k, u, h] of [[S, S.L - 5.4, 3.1], [E, 5.4, 3.1], [S, 24.5, 2.2], [E, E.L - 6, 2.2]]) t.text(k, 'Salling', u, 6.9, h, { ink: '#f4f2ea', font: 'italic 800 150px Georgia, serif', o: k === S || k === E ? .55 : 0, lamp: 1.6, day: .12 });
  for (const [k, us] of [[S, [S.L - 2, S.L - 7, S.L - 12, S.L - 17]], [E, [2, 7, 12, 17]]]) for (const u of us) { const p = k.plan(u, 1.1); t.post(p, H + .1, H + 4.2, .06, '#d8d9d6'); k.box(u + .04, u + 1.5, H + 3.1, H + 4.1, 1.08, 1.11, hex('#1e2126'), L.smooth); }
  // the back: plain render with a few windows, by rule
  for (const [a, b] of [[1, 2], [2, 3], [3, 4], [4, 5]]) { const k = t.kit(O[a], O[b]); if (a === 2) t.rows(k, { floors: 5, first: 1, y0: 0, h: 3.9, sill: 1.2, bay: 6, w: 2.4, wh: 1.5, cols: 2, rows: 1, frame: '#4a4e50', deep: .15 }); k.wall([0, k.L, 0, H], RENDER, L.plaster); }
  flat(shop.pen, O, H - .03, hex('#5f6162'), L.plaster);
  yield { ...shop.finish(mat, 64), lamps: [] };
}
