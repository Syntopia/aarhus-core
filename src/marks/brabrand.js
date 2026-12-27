// Brabrand Sø, the north-eastern shore, after nine photos. Measured: the shoreline, the double path, the bird tower's place. Judged: the width of the reed bed, the tower. By rule: every tuft, the islets of reed, benches, the upturned boats, hawthorn in the meadow is left to the map's woods.
import { L, tools, C, frame, rect, rise, V, rnd, along, len, mid, face } from './kit.js';
import { SHORE, benchAt, upturned } from './shore.js';
export default function* (w, extra) {
  const t = tools(w, 0), l = []; for (let i = 0; i + 1 < SHORE.length; i++) { const a = SHORE[i], b = SHORE[i + 1], d = len(a, b), n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; if (b[0] < -4860) continue; for (let u = 0; u < d; u += 1.5) { const p = mid(a, b, u / d), k = i * 97 + u, deep = 4 + 2.4 * Math.sin((p[0] + p[1]) * .021) + 1.4 * Math.sin(p[0] * .09); for (let j = 0; j < deep; j++) { const o = -2.6 + j * 1.55 + 1.1 * rnd(k, j); l.push([p[0] + n[0] * o + rnd(j, k), p[1] + n[1] * o, rnd(k, j + 9) * 6.28, .8 + .35 * rnd(j, k + 3)]); } } }
  // small islets out on the water
  for (const [x, y, r] of [[-4660, -1262, 3], [-4648, -1270, 2], [-4622, -1300, 4], [-4590, -1310, 2.4], [-4700, -1225, 2.2], [-4760, -1190, 3.4], [-4520, -1352, 3], [-4470, -1392, 2.4], [-4545, -1345, 1.6], [-4800, -1160, 3]]) for (let i = 0; i < r * r * 2.6; i++) { const a = rnd(i, x) * 6.28, q = r * Math.sqrt(rnd(i, y)); l.push([x + 2 * q * Math.cos(a), y + q * Math.sin(a), a, .75 + .3 * rnd(i, 4)]); }
  l.sort((a, b) => a[0] - b[0]); t.reeds(l, -.1, 420); yield;
  { const p = [-4313.1, -1352.8], h = tools(w, rise(...p)); h.lookout(p, 2.4, 5.4); }
  // benches along the path, looking over the lake
  for (const [x, y, a] of [[-4697, -1032, -2.3], [-4640, -1108, -2.6], [-4585, -1203, -2.4], [-4480, -1263, -2.1], [-4375, -1322, -2.3]]) benchAt(w, [x, y], a);
  // boats turned upside down under the trees by the water
  for (const [x, y, a, c] of [[-4597, -1246, .4, '#b3312b'], [-4600, -1249.5, .7, '#dfe2df'], [-4593, -1244.5, .2, '#3f6b4b'], [-4604, -1246, 1.1, '#c9b48b']]) upturned(w, [x, y], a, c);
}
