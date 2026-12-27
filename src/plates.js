// The low street signs on two legs, where no house stands near the corner (city.props.names). The plates on the walls are drawn with the houses (buildings.js).
import { workshop } from './workshop.js';
import { LETTERS } from './mesh.js';
import { LAYER as L } from './textures.js';
import { lift } from './levels.js';
import * as THREE from 'three';
import { MOVABLE } from './movable.js';
export const WHITE = [232, 233, 229], INK = 0;
export function signposts(city, letters, night) {
  const block = [], all = [], STEEL = [118, 122, 124];
  for (const [x, y, a, name] of city.props.names) {
    const q = letters.get('@' + name); if (!q) continue; const shop = workshop(city, night), { pen, kit } = shop; /* one mesh each, since they can be knocked over */
    const h = Math.min(.25, 1.9 / q.r), w = h * q.r, r = w / 2 + .07, c = Math.cos(a), s = Math.sin(a), z = lift(x, y) + .12, end = u => [x + c * u, y + s * u]; const item = { x, y, a, z, pieces: [{ shape: 'name', at: [0, 0, 0] }], refs: [], held: false, firm: true, own: { pose() {}, back() {} } }; MOVABLE.push(item); all.push([shop, item]); for (const u of [-r, 0, r]) block.push([...end(u), .12, undefined, item]);
    const k = kit(end(-r), end(r)), back = kit(end(r), end(-r)), W = 2 * r; for (const u of [0, W]) k.box(u - .025, u + .025, z - .3, z + .9, -.025, .025, STEEL, L.metal); k.box(-.025, W + .025, z + .9, z + .95, -.025, .025, STEEL, L.metal); k.box(.05, W - .05, z + .58, z + .6 + h, -.014, .014, WHITE, L.smooth);
    for (const f of [k, back]) pen.quad(f.at(.07, z + .59, .022), f.at(.07 + w, z + .59, .022), f.at(.07 + w, z + .59 + h, .022), f.at(.07, z + .59 + h, .022), f.N, [q.u0, q.v0, q.u1, q.v0, q.u1, q.v1, q.u0, q.v1], WHITE, LETTERS, 0, INK);
  }
  // the shape is made where it stands: what the physics says is turned into a move from there
  return { block, build: mat => { const group = new THREE.Group(), Y = new THREE.Vector3(0, 1, 0); for (const [shop, t] of all) { const g = shop.finish(mat, 220).group, home = new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.z, -t.y), new THREE.Quaternion().setFromAxisAngle(Y, t.a), new THREE.Vector3(1, 1, 1)).invert(), one = new THREE.Vector3(1, 1, 1);
    t.own = { pose(o, p, q) { g.matrixAutoUpdate = false; g.matrix.compose(new THREE.Vector3(...p), new THREE.Quaternion(...q), one).multiply(home); g.matrixWorldNeedsUpdate = true; }, back() { g.matrix.identity(); g.matrixWorldNeedsUpdate = true; } }; group.add(g); } return group; } };
}
