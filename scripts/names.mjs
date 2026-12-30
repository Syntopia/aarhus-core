// The names one can search for on the map: every house and street with a name in OpenStreetMap, in the whole town. For public/data/names.bin, which src/search.js opens.
// { h: [[name, x, y, height], …], s: [[name, x, y], …] }: a house in its middle, a street half way along its longest piece. What carries the same name near by is one entry.
const middle = r => { const x = r.map(p => p[0]), y = r.map(p => p[1]); return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2]; }, long = g => g.reduce((s, p, i) => i ? s + Math.hypot(p[0] - g[i - 1][0], p[1] - g[i - 1][1]) : 0, 0);
const half = g => { let t = long(g) / 2; for (let i = 1; i < g.length; i++) { const d = Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); if (t <= d) { const u = t / (d || 1); return [g[i - 1][0] + (g[i][0] - g[i - 1][0]) * u, g[i - 1][1] + (g[i][1] - g[i - 1][1]) * u]; } t -= d; } return g.at(-1); };
// list: [name, size, x, y, …]. The largest first; smaller ones of the same name within `near` metres of one already there belong to it
const merge = (list, near) => { const seen = new Map(); for (const e of list.sort((a, b) => b[1] - a[1])) { const l = seen.get(e[0]) || seen.set(e[0], []).get(e[0]); if (!l.some(q => Math.hypot(q[2] - e[2], q[3] - e[3]) < near)) l.push(e); } return [...seen.values()].flat().map(([n, , x, y, ...z]) => [n, Math.round(x), Math.round(y), ...z]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]); };
const real = n => typeof n === 'string' && /\p{L}{2}/u.test(n); // not "A" or "24"
export const names = (buildings, roads) => ({
  h: merge(buildings.filter(b => real(b.name)).map(b => [b.name.trim(), b.a || 1, ...middle(b.r[0]), Math.round(b.H || 8)]), 150),
  s: merge(roads.filter(r => real(r.n)).map(r => [r.n.trim(), long(r.g), ...half(r.g)]), 1500) });
