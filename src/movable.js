// The list of things that can be knocked over. They are drawn with the rest of the town until something hits them; physics.js then takes them out and moves them.
import { rise } from './levels.js';
export const MOVABLE = [], RACK = { rack: 1 }; // RACK marks the legs of bicycle racks: they stop the player, but not the loose bikes that stand in them (physics.js)
// one kind of loose piece: its shape in the physics, where it stands in the set (x along, z across, turn), and what to draw, made the first time it is needed: () => [[geometry, material, 1 when it takes the colour of its set]]
export const piece = (shape, draw, at = [0, 0, 0]) => ({ shape, at, draw });
// list: [x, y, angle]; placed: for each drawn part where it is, [mesh, number] in the order of the list
export function movable(list, pieces, placed, { base = (x, y) => .12 + rise(x, y), tint, near, firm } = {}) {
  list.forEach((p, i) => { const refs = placed.map(l => l[i]).filter(Boolean); if (!refs.length) return; p.item = { x: p[0], y: p[1], a: p[2] || 0, z: base(p[0], p[1]), pieces, refs, tint: tint?.(p, i), near, firm, held: false }; MOVABLE.push(p.item); if (p.stop) { p.stop[3] = undefined; p.stop[4] = p.item; } });
}
export const every = (m, n) => Array.from({ length: n }, (_, i) => [m, i]);
