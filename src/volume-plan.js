// Volume Village below the northern arches of Ringgadebroen: its own axes, and the coloured lamps that light the bridge there at night. Read by src/marks/volume.js and src/marks/ringgadebroen.js.
// s runs along the wooden house towards the city, n from its long front out over the yard. The house is OpenStreetMap's; which lamp has which colour is from the user's night pictures, their exact places are judged.
import { ARCHED } from './marks/plan.js';
const c = Math.cos(.632), d = Math.sin(.632);
export const AT = [-1446.05, -750.46], TURN = .632, site = (s, n = 0) => [AT[0] + c * s - d * n, AT[1] + d * s + c * n];
// the ground that volume.js lights itself; the rest below the bridge is ringgadebroen.js's
export const yard = (x, y) => { const s = c * (x - AT[0]) + d * (y - AT[1]), n = c * (y - AT[1]) - d * (x - AT[0]); return s > -41.6 && s < 67.2 && n > -35.2 && n < 41.6; };
export const RED = [1, .012, .008], WARM = [1, .56, .24], BLUE = [.16, .26, 1], VIOLET = [.5, .16, 1];
const lamp = (p, z, k, col, r) => [p[0], p[1], z, col[0] * k, col[1] * k, col[2] * k, r];
// g(x, y): the ground
export function floods(g) {
  const a = Math.cos(ARCHED.a), b = Math.sin(ARCHED.a), f = (u, v) => [ARCHED.at[0] + a * u - b * v, ARCHED.at[1] + b * u + a * v], out = [], shown = [];
  for (const u of [72.5, 97, 124]) for (const [i, v] of [-13.1, -7.4, -.9, 5.4, 10.9].entries()) for (const s of [-1, 1]) { if (u === 72.5 && s < 0 || u === 124 && s > 0 && i > 1) continue; const p = f(u + s * 2, v), z = g(...p); out.push(lamp(p, z + 1.9, i === 0 || i === 4 ? 1.7 : 2.1, RED, 20)); shown.push([...p, z + 1.9, RED]); }
  // the evening sky and the town's light on the outer face
  for (const u of [80, 100, 120]) { const p = f(u, -24); out.push(lamp(p, g(...p) + 13, 2.2, [.3, .42, .85], 30)); }
  return { lamps: out, shown };
}
