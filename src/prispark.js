// The car park behind Prismet: its brick walls and the metal hatch over the ramp. The painted floor is in prispark-plan.js.
// Outlines are OpenStreetMap's, checked on the aerial photo; the look is judged from five pictures on Mapillary from 2016 (tryl, CC BY-SA). The filling station of those years has been pulled down; on the photo its ground is a building site, so here it lies bare. By rule: heights.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { rise } from './levels.js';
import { tools } from './marks/kit.js';
import { HATCH, WALLS } from './prispark-plan.js';

const BRICK = hex('#8d5140'), GREY = hex('#8f989b'), KERBS = hex('#a9a59b');
export function* build(city, mat, night) {
  const shop = workshop(city, night), { block } = shop, high = (...p) => Math.max(...p.map(q => rise(...q)));
  // brick walls about the height of a car, stepping down with the ground
  for (const w of WALLS) for (let i = 1; i < w.length; i++) { const a = w[i - 1], b = w[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 4), p = j => [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]; for (let j = 0; j < n; j++) { const e = p(j), f = p(j + 1), t = tools(shop, high(e, f)), k = t.kit(e, f); k.box(0, k.L, -.6, 1.05, -.15, .15, BRICK, L.brick); k.box(-.03, k.L + .03, 1.05, 1.16, -.19, .19, KERBS, L.stone); } for (let u = 0; u <= l; u += .45) block.push([a[0] + (b[0] - a[0]) * u / l, a[1] + (b[1] - a[1]) * u / l, .3]); }
  // the hatch over the ramp: panels of ribbed metal and frosted glass
  { const b = shop.B(HATCH), r = b.r[0], t = tools(shop, high(...r)), H = 3.3; t.round(r, k => { const n = Math.max(2, Math.round(k.L / 2)), c = k.L / n; k.wall([0, k.L, -1.2, H], hex('#aab4b6'), L.smooth); for (let i = 0; i <= n; i++) k.box(Math.max(0, c * i - .05), Math.min(k.L, c * i + .05), -1, H, 0, .06, GREY, L.metal); for (const y of [.1, 1.7, H - .1]) k.box(0, k.L, y - .05, y + .05, 0, .05, GREY, L.metal); }); t.top(r, H, { col: '#6d7679', lay: L.metal, edge: .06 }); }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
