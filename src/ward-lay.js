// In the worker: one tile of the outer town (scripts/outer.mjs), worked out with the same code as the inner town's (ground.js, distant.js) and handed over in several pieces, so that the page never has to take much at once.
import { layGround, layWater } from './ground.js';
import { repairs } from './repairs.js';
import { layDistant } from './distant.js';
import { wallColour } from './buildings.js';
import { Pen } from './mesh.js';
import { face } from './kit.js';
import { LAYER as L } from './textures.js';
import { rise } from './levels.js';
// two rails and their sleepers along a line
const STEEL = [150, 146, 140], WOOD = [92, 84, 76], rails = (pen, g) => { let t = 0; for (let i = 1; i < g.length; i++) { const [a, b] = [g[i - 1], g[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .1) continue; const c = (b[0] - a[0]) / l, s = (b[1] - a[1]) / l, h = rise(...a), H = rise(...b), at = (u, o, z) => [a[0] + c * u - s * o, h + (H - h) * u / l + z, -(a[1] + s * u + c * o)], strip = (u, U, o, O, z, col, lay) => face(pen, at(u, o, z), at(U, o, z), at(U, O, z), at(u, O, z), col, lay);
  for (const o of [-.72, .72]) { strip(-.05, l + .05, o - .035, o + .035, .3, STEEL, L.smooth); for (const k of [-1, 1]) { const e = o + .035 * k, [p, q, r, v] = [at(-.05, e, .12), at(l + .05, e, .12), at(l + .05, e, .3), at(-.05, e, .3)]; face(pen, ...k < 0 ? [p, q, r, v] : [q, p, v, r], [112, 84, 64], L.smooth); } } for (; t < l; t += 1.3) strip(t - .13, t + .13, -1.25, 1.25, .165, WOOD, L.plaster); t -= l; } };
const NONE = { lanes: [], rails: [], tracks: [], seats: [], sea: [], back: [], concrete: [], wood: [] };
// city: the tile as it came; list: its houses at their numbers, the first is base; box: its corner; core: the inner town, for the outlines
export function layWard({ city, list }, { k, base, box: [x, y] }, core, send) {
  const ring = [[x, y], [x + 512, y], [x + 512, y + 512], [x, y + 512]], mini = { ...NONE, ...city, ground: { water: [], ...city.ground }, frame: [x, y, x + 512, y + 512], area: [...core.whole.area, ...core.area, ring] /* no kerbs on these lines */ };
  // what the page must know of a house: where it stands, how high it is and its colour
  send({ k, part: 'plan', base, buildings: city.buildings.map((b, i) => ({ id: b.id, H: b.H, y: b.y, g: b.g, c: b.c, r: b.r, open: b.open, gone: b.gone, roof: { flat: b.roof.flat }, tone: wallColour(b, base + i) })) });
  const holes = repairs(mini); send({ k, part: 'streets', roads: city.roads, junctions: city.junctions, holes, covers: city.props.covers });
  send({ k, part: 'soil', land: layGround(mini, holes, (a, b) => a > x - .02 && a < x + 512.02 && b > y - .02 && b < y + 512.02, [Math.round(x), -Math.round(y + 512)]), water: mini.ground.water.length ? layWater(mini) : null });
  { const p = new Pen([Math.round(x), -Math.round(y + 512)]); for (const g of city.steel || []) rails(p, g); if (p.n) send({ k, part: 'steel', d: p.cut(256) }); }
  send({ k, part: 'distant', list: layDistant({ buildings: list }) });
  send({ k, part: 'props', props: city.props, strip: city.strip, last: true });
}
