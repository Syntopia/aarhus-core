// Measures eaves, ridge and roof type of a footprint from the 2006 city model (CC0, Aarhus Kommune).
import fs from 'node:fs';
export function faces(file = 'data/model2006/faces.f32') { if (!fs.existsSync(file)) return null; const b = fs.readFileSync(file); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); }
export function model(x0, y0, x1, y1, C = .5, F = faces()) {
  if (!F) return null;
  const M = 30, X = x0 - M, Y = y0 - M, W = Math.ceil((x1 - x0 + 2 * M) / C), H = Math.ceil((y1 - y0 + 2 * M) / C);
  const top = new Float32Array(W * H).fill(-99), slope = new Float32Array(W * H), low = new Float32Array(W * H).fill(999);
  const idx = (x, y) => { const i = Math.floor((x - X) / C), j = Math.floor((y - Y) / C); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
  for (let q = 0; q < F.length; q += 13) {
    const p = [0, 1, 2, 3].map(k => [F[q + 1 + k * 3], F[q + 2 + k * 3], F[q + 3 + k * 3]]);
    if (F[q] === 0) { // main walls: their feet give the ground level
      const s = [...p].sort((a, b) => a[2] - b[2]);
      for (let t = 0; t <= 1; t += .1) { const i = idx(s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t), z = s[0][2] + (s[1][2] - s[0][2]) * t; if (i >= 0 && z < low[i]) low[i] = z; }
    }
    if (F[q] !== 1) continue; // main roofs only: no dormers, chimneys or lift housings
    for (const [a, b, c] of [[p[0], p[1], p[2]], [p[0], p[2], p[3]]]) {
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-4) continue;
      const gx = ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])), gy = ((c[2] - a[2]) * (b[0] - a[0]) - (b[2] - a[2]) * (c[0] - a[0])), g = Math.hypot(gx, gy) / Math.abs(d);
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0], c[0]) - X) / C)), i1 = Math.min(W - 1, Math.floor((Math.max(a[0], b[0], c[0]) - X) / C)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1], c[1]) - Y) / C)), j1 = Math.min(H - 1, Math.floor((Math.max(a[1], b[1], c[1]) - Y) / C));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = X + (i + .5) * C, y = Y + (j + .5) * C, u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
        if (u < -.01 || v < -.01 || u + v > 1.01) continue;
        const z = u * a[2] + v * b[2] + (1 - u - v) * c[2], k = j * W + i; if (z > top[k]) { top[k] = z; slope[k] = g; }
      }
    }
  }
  const pct = (l, f) => l.length ? l.sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * f))] : NaN;
  const at = (x, y) => { const i = idx(x, y); return i < 0 ? -99 : top[i]; };
  return r => {
    const inside = (x, y) => { let c = false; for (const g of r) for (let i = 0, k = g.length - 1; i < g.length; k = i++) if ((g[i][1] > y) !== (g[k][1] > y) && x < (g[k][0] - g[i][0]) * (y - g[i][1]) / (g[k][1] - g[i][1]) + g[i][0]) c = !c; return c; };
    const xs = r[0].map(p => p[0]), ys = r[0].map(p => p[1]), zs = [], st = [], gr = []; let cells = 0;
    for (let y = Math.min(...ys) - .75; y < Math.max(...ys) + .75; y += C) for (let x = Math.min(...xs) - .75; x < Math.max(...xs) + .75; x += C) {
      const i = idx(x, y); if (i < 0) continue; if (low[i] < 900) gr.push(low[i]);
      if (!inside(x, y)) continue; cells++; if (top[i] > -90) { zs.push(top[i]); st.push(slope[i]); }
    }
    if (cells < 12 || zs.length < cells * .7 || gr.length < 4) return null;
    const ground = pct(gr, .15), ridge = pct([...zs], .97), edge = [];
    for (const g of r) for (let i = 0; i < g.length; i++) {
      const a = g[i], b = g[(i + 1) % g.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1.5) continue;
      const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
      for (let u = .75; u < L - .5; u += .5) {
        const x = a[0] + (b[0] - a[0]) * u / L, y = a[1] + (b[1] - a[1]) * u / L, s = inside(x + nx * .8, y + ny * .8) ? 1 : -1, p = at(x + nx * s * .8, y + ny * s * .8), q = at(x + nx * s * 1.8, y + ny * s * 1.8);
        if (p > -90 && q > -90) edge.push(p - .8 * Math.max(0, Math.min(2.5, q - p)));
      }
    }
    if (edge.length < 4) return null;
    const steep = st.filter(s => s > .22).length / st.length, eaves = pct(edge, .3), flat = steep < .4 || ridge - eaves < 1.2;
    return { ground, H: (flat ? pct([...zs], .5) : eaves) - ground, top: ridge - ground, flat, steep, cover: zs.length / cells };
  };
}
