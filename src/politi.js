// The main police station, Politigården, in Ridderstræde: blocks of brick without windows towards Sønder Allé with slits of glass between them, and long fronts of dark metal with rows of white windows towards the yards.
// The outline and five storeys are OpenStreetMap's. Which walls are brick, metal or glass, and all sizes, are judged from five pictures on Wikimedia Commons (RhinoMind, Carsten Wiehe, CC BY-SA) and five on Mapillary (peterleth, 2025, CC BY-SA 4.0). By rule: the yards in the west and what stands on the roof. The coat of arms over the door is left out.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { flat } from './shapes.js';
import { tools } from './marks/kit.js';

const BRICK = hex('#a65a43'), METAL = hex('#34383b'), RIB = hex('#25282a'), GLASS = hex('#1c1f21'), BROWN = hex('#3c332f'), CONCRETE = hex('#a09d94'), H = 17, S = 3.3;
// what each wall of the outline is, by its number: d dark metal, g glass, the rest brick
const KIND = { 1: 'd', 2: 'd', 3: 'd', 4: 'd', 5: 'd', 7: 'd', 8: 'd', 9: 'd', 15: 'g', 16: 'g', 17: 'g', 19: 'g', 20: 'g', 21: 'g', 25: 'g', 26: 'g', 27: 'g', 30: 'g', 31: 'd', 32: 'd', 33: 'd' };
export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen, B } = shop, t = tools(shop, 0), r = B(107363070).r[0];
  // rows of small windows with white frames, two rows of dark panels between them, ribs up and down. u0: where the brick stops
  const dark = (k, u0, u1) => { const n = Math.max(1, Math.round((u1 - u0) / 1.2)), w = (u1 - u0) / n; k.rect(u0, u1, 0, H, 0, METAL, L.metal);
    for (let f = 0; f < 5; f++) { const y = .55 + f * S; k.pane(u0, u1, y + .85, y + 2, .015, 1); for (const v of [y + .85, y + 2, y + 2.65]) k.box(u0, u1, v - .035, v + .035, 0, .09, RIB, L.metal); for (let i = 0; i < n; i++) { const a = u0 + i * w + .09, b = u0 + (i + 1) * w - .09, W = hex('#d9dad6'); for (const [p, q, c, d] of [[a, b, y + .89, y + .97], [a, b, y + 1.89, y + 1.97], [a, a + .08, y + .97, y + 1.89], [b - .08, b, y + .97, y + 1.89]]) k.rect(p, q, c, d, .05, W, L.smooth); } } for (let i = 0; i <= n; i++) k.box(u0 + i * w - .045, u0 + i * w + .045, 0, H, 0, .13, RIB, L.metal); k.box(u0, u1, 0, .55, 0, .06, BRICK, L.brick); k.box(u0, u1, H - .1, H + .18, -.2, .16, RIB, L.metal); };
  const slit = (k, from = 0) => { k.rect(0, k.L, from, H - .4, -.02, GLASS, L.smooth); if (k.L < .9) { k.rect(0, k.L, H - .4, H, 0, RIB, L.metal); return; } const n = Math.max(1, Math.round(k.L / 1.5)); for (let f = 0; f < 5; f++) for (let i = 0; i < n; i++) k.pane(k.L * i / n, k.L * (i + 1) / n, Math.max(from, f * S + .4), (f + 1) * S + .1, 0, 1); for (let i = 0; i <= n; i++) k.box(Math.max(0, k.L * i / n - .04), Math.min(k.L, k.L * i / n + .04), from, H, 0, .08, RIB, L.metal); for (let v = from + 1.1; v < H; v += 1.1) k.box(0, k.L, v - .03, v + .03, 0, .06, RIB, L.metal); k.box(0, k.L, H - .4, H + .1, -.1, .1, RIB, L.metal); };
  const top = H + .75, brick = (k, u0, u1, back = true) => { k.wall([u0, u1, 0, top], BRICK, L.brick); k.box(u0, u1, top - .02, top + .1, -.4, .04, RIB, L.metal); if (back) t.back(k, u0, u1, H - .1, top, -.38, BRICK, L.brick); };
  t.round(r, (k, i) => {
    if (i === 23 || i === 24) return; // the block with the door, below
    const kind = KIND[i]; if (kind === 'g') slit(k); else if (kind !== 'd') brick(k, 0, k.L); else if (i === 31) { dark(k, 4.6, k.L); brick(k, 0, 4.6); } else if (i === 32) { dark(k, 0, k.L - 3); brick(k, k.L - 3, k.L); } else dark(k, 0, k.L); });
  yield;
  // the way in from Sønder Allé: a long pane under a dark band with the name in it
  { const k = t.kit(r[23], r[25]), a = 3.4, b = 13.2, n = 7; const q = Math.min(b, k.L - .8), w = (q - a) / n; k.holes.push([[[a, 0], [q, 0], [q, 3.1], [a, 3.1]], .35]); for (let i = 0; i < n; i++) { shop.cafefront(k, a + i * w, a + (i + 1) * w, .1, 3.1, -.34, .35 + i * .03, 'bar'); k.box(a + i * w - .035, a + i * w + .035, 0, 3.1, -.34, -.2, BROWN, L.metal); } for (const i of [2, 3]) { k.box(a + i * w + .05, a + i * w + .13, .1, 2.5, -.34, -.24, BROWN, L.metal); k.box(a + (i + 1) * w - .13, a + (i + 1) * w - .05, .1, 2.5, -.34, -.24, BROWN, L.metal); k.box(a + i * w, a + (i + 1) * w, 2.45, 2.55, -.34, -.24, BROWN, L.metal); } brick(k, 0, k.L); k.box(a - .15, q + .15, 3.1, 3.95, -.1, .14, BROWN, L.metal); t.text(k, 'POLITIGÅRD', (a + q) / 2 - 1.2, 3.52, .5, { ink: '#83766c', font: '600 120px Georgia, serif', o: .15 });
    // the dark sign in the square in front
    const p = k.plan(a - 1.6, 6.5), s = t.kit(p, [p[0] + k.d[0] * 1.25, p[1] + k.d[1] * 1.25]), z = t.kit(s.plan(1.25, -.28), s.plan(0, -.28)), navy = hex('#1c2531'); s.box(0, 1.25, .05, 4, -.28, 0, navy, L.metal); for (const m of [s, z]) t.text(m, 'POLITI', .5, 3.55, .3, { ink: '#e8ebee', wide: 2.7, lamp: .9, o: m === s ? .03 : .03 }); for (const u of [.2, .62, 1.05]) t.stop(...s.plan(u, -.14), .35); }
  // the older way in, in Ridderstræde: a low porch of dark metal before the glass of the stair, behind a wall of concrete
  { const k = t.kit(r[30], r[31]), P = [k.plan(-.2, .02), k.plan(-.2, 3.4), k.plan(k.L + 1, 3.4), k.plan(k.L + 1, .02)]; t.fence(P[1], P[2]); t.round(P, (q, i) => { if (q.L > 3) { q.pane(.6, q.L - .6, .2, 2.7, .02, 1); for (let u = .6; u < q.L - .5; u += .9) q.box(u - .03, u + .03, .1, 2.75, .02, .08, BROWN, L.metal); } q.rect(0, q.L, 0, 2.85, 0, BROWN, L.metal); }); const c = P.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]), lid = P.map(p => [c[0] + (p[0] - c[0]) * 1.22, c[1] + (p[1] - c[1]) * 1.18]); t.slabOf(lid, 2.85, 3.35, '#3c332f', L.metal); t.under(lid, 2.85, '#6f665e', L.metal); }
  flat(pen, r, H - .02, hex('#6b6c6a'), L.plaster);
  for (const [x, y, a, w, d, h] of [[190, -326, -.366, 12, 5, 2.4], [221.8, -355.6, 1.2, 8, 5, 2.8], [198, -388, 1.2, 8, 5, 2.2]]) { const c = Math.cos(a), s = Math.sin(a), R = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + (c * u - s * v) / 2, y + (s * u + c * v) / 2]); t.slabOf(R, H, H + h, '#8a8d8d', L.metal); }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
