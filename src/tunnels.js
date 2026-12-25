// Streets that run under houses between the river and Busgaden. Used by the map builder and by the game. Metres, x = east, y = north.
const mitre = (l, d) => l.map((p, i) => { const n = (a, b) => { const m = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / m, (b[0] - a[0]) / m]; }, u = n(l[Math.max(0, i - 1)], l[Math.max(1, i)]), v = n(l[Math.min(l.length - 2, i)], l[Math.min(l.length - 1, i + 1)]), k = d / (1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; });
// from the bridge in Emil Vetts Passage to Telefontorvet; seen from the river its mouth lies 2.4 to 11 m from the corner of Aarhusgaarden
export const LINE = [[-127.76, 33.37], [-121.4, 25.1], [-114.4, 17.2], [-106, 11.2], [-96.9, 4.9], [-77.9, -8.9]];
export const RIVER = [[-121.55, 35.85], [-142.58, 27.44], [-157.6, 20.98]]; // the brick house with the gates, then the bank
const on = (u, [a, b] = RIVER) => { const m = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) / m * u, a[1] + (b[1] - a[1]) / m * u]; };
export const LEFT = mitre(LINE, 4.4), RIGHT = mitre(LINE, -4.4); LEFT[0] = on(2.4); RIGHT[0] = on(11); LEFT[5] = [-75.25, -5.38]; RIGHT[5] = [-80.62, -12.47];
export const LONG = { id: 1444010730, h: 4.2, r: [...RIGHT, ...[...LEFT].reverse()] };
// under Busgadehuset, two lanes with an island between them
export const EAST = [[-69.46, -34.65], [-82.6, -68.05]], WEST = [[-81, -27.97], [-94.3, -61.42]];
export const WIDE = { id: 110802538, h: 4.4, r: [EAST[0], WEST[0], WEST[1], EAST[1]] };
// Every other passage through a house: a strip along the way, a little longer than the house is deep.
export const strip = (l, w, more) => { const g = l.map(p => p.slice()), out = (a, b) => { const m = Math.hypot(a[0] - b[0], a[1] - b[1]); return [a[0] + (a[0] - b[0]) / m * more, a[1] + (a[1] - b[1]) / m * more]; }, n = g.length, a = out(l[0], l[1]), b = out(l[n - 1], l[n - 2]); g[0] = a; g[n - 1] = b; return [...mitre(g, -w / 2), ...mitre(g, w / 2).reverse()]; };
export const within = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
// the stretches of a wall from a to b that stand in the way: [from, to, height of the opening]
export function gapsIn(a, b, passages) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], out = [];
  for (const p of passages) { if (!p.q) p.q = strip(p.c, p.w, 1); const m = p.c[0], n = p.c.at(-1); if (Math.hypot(m[0] - a[0] - d[0] * Math.max(0, Math.min(L, (m[0] - a[0]) * d[0] + (m[1] - a[1]) * d[1])), m[1] - a[1] - d[1] * Math.max(0, Math.min(L, (m[0] - a[0]) * d[0] + (m[1] - a[1]) * d[1]))) > 30 && Math.hypot(n[0] - a[0], n[1] - a[1]) > L + 30) continue;
    const cut = [0, L]; p.q.forEach((s, i) => { const t = p.q[(i + 1) % p.q.length], e = [t[0] - s[0], t[1] - s[1]], k = d[0] * e[1] - d[1] * e[0]; if (Math.abs(k) < 1e-6) return; const u = ((s[0] - a[0]) * e[1] - (s[1] - a[1]) * e[0]) / k, v = ((s[0] - a[0]) * d[1] - (s[1] - a[1]) * d[0]) / k; if (u > 0 && u < L && v >= 0 && v <= 1) cut.push(u); }); cut.sort((x, y) => x - y);
    for (let i = 1; i < cut.length; i++) { const u = (cut[i - 1] + cut[i]) / 2; if (cut[i] - cut[i - 1] > .02 && within([a[0] + d[0] * u, a[1] + d[1] * u], p.q)) out.push([cut[i - 1], cut[i], p.h]); } }
  return out.sort((x, y) => x[0] - y[0]);
}
