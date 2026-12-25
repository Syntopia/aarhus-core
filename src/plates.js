// The low street signs on two legs, where no house stands near the corner (city.props.names). The plates on the walls are drawn with the houses (buildings.js).
import { workshop } from './workshop.js';
import { LETTERS } from './mesh.js';
import { LAYER as L } from './textures.js';
import { lift } from './levels.js';
export const WHITE = [232, 233, 229], INK = 0;
export function signposts(city, letters, night) {
  const shop = workshop(city, night), { pen, kit, block } = shop, STEEL = [118, 122, 124];
  for (const [x, y, a, name] of city.props.names) {
    const q = letters.get('@' + name); if (!q) continue; const h = Math.min(.25, 1.9 / q.r), w = h * q.r, r = w / 2 + .07, c = Math.cos(a), s = Math.sin(a), z = lift(x, y) + .12, end = u => [x + c * u, y + s * u]; for (const u of [-r, 0, r]) block.push([...end(u), .12]);
    const k = kit(end(-r), end(r)), back = kit(end(r), end(-r)), W = 2 * r; for (const u of [0, W]) k.box(u - .025, u + .025, z - .3, z + .9, -.025, .025, STEEL, L.metal); k.box(-.025, W + .025, z + .9, z + .95, -.025, .025, STEEL, L.metal); k.box(.05, W - .05, z + .58, z + .6 + h, -.014, .014, WHITE, L.smooth);
    for (const f of [k, back]) pen.quad(f.at(.07, z + .59, .022), f.at(.07 + w, z + .59, .022), f.at(.07 + w, z + .59 + h, .022), f.at(.07, z + .59 + h, .022), f.N, [q.u0, q.v0, q.u1, q.v0, q.u1, q.v1, q.u0, q.v1], WHITE, LETTERS, 0, INK);
  }
  return { block, build: mat => shop.finish(mat, 220).group };
}
