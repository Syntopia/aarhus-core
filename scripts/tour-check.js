// Development only: does a clip of the Tour hit anything? In the browser console on the dev server:
//   const c = await import('/scripts/tour-check.js'); await c.check(17)          the clip with that number in CLIPS
// It draws what lies within 2 m of the camera in six directions, without people and traffic, so trees, wires, bridges and hand-made houses count too.
//   await c.way([[2, -77], [-104, -264]], 4)      the clearest line along a street at 4 m, as points for a clip
import * as THREE from 'three';
import { CLIPS, shoot } from '/src/clips.js';
import { settle } from './settle.js';
// how much is drawn within far metres of each point [x, y, z]
export async function touch(points, far = 2) {
  const out = []; for (let i = 0; i < points.length;) { const [x, y] = points[i]; let j = i; while (j < points.length && Math.hypot(points[j][0] - x, points[j][1] - y) < 250) j++; await settle(x, y); out.push(...feel(points.slice(i, j), far)); i = j; } return out;
}
function feel(points, far) {
  const { renderer: r, scene, alive, letbane } = window.dev, cam = new THREE.PerspectiveCamera(90, 1, .05, far), N = 24, target = new THREE.WebGLRenderTarget(N, N), px = new Uint8Array(N * N * 4); r.setAnimationLoop(null);
  const flat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), bg = scene.background, off = [], hide = o => { if (o.visible) { off.push(o); o.visible = false; } }; hide(alive.group); for (const t of letbane.trams) t.cars.forEach(hide);
  scene.traverse(o => { if (o.isPoints || o.isLine || o.material?.transparent) hide(o); }); scene.background = null; scene.overrideMaterial = flat; const clear = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha(), auto = r.shadowMap.autoUpdate; r.setClearColor(0, 0); r.shadowMap.autoUpdate = false;
  const out = points.map(([x, y, z]) => { let n = 0; cam.position.set(x, z, -y); for (const [rx, ry] of [[0, 0], [0, 1.5708], [0, 3.1416], [0, -1.5708], [1.5708, 0], [-1.5708, 0]]) { cam.rotation.set(rx, ry, 0, 'YXZ'); cam.updateMatrixWorld(); r.setRenderTarget(target); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(target, 0, 0, N, N, px); for (let i = 3; i < px.length; i += 4) if (px[i]) n++; } return n; });
  r.setRenderTarget(null); r.setClearColor(clear, alpha); scene.overrideMaterial = null; scene.background = bg; r.shadowMap.autoUpdate = auto; for (const o of off) o.visible = true; target.dispose(); return out;
}
export async function check(i, { far = 2, every = .1 } = {}) {
  const c = CLIPS[i], o = shoot(c), P = []; if (c.how !== 'fly') return 'only clips that fly'; await settle(o.x[0], o.y[0]); const up = c.on ? dev.world.height(...c.on, true) : 0; for (let k = 0; k < o.n; k += Math.round(every / .02)) P.push([o.x[k], o.y[k], o.z[k] + up]);
  return { name: c.name, hits: (await touch(P, far)).map((n, k) => ({ s: +(k * every).toFixed(1), at: P[k].map(v => +v.toFixed(1)), n })).filter(h => h.n) };
}
// the way along a line that touches least and bends least: up to wide metres to the side
export async function way(line, z, { wide = 4, step = 3, side = .8, far = 1.8 } = {}) {
  const at = []; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / step)); for (let k = i > 1 ? 1 : 0; k <= n; k++) at.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, -(b[1] - a[1]) / l, (b[0] - a[0]) / l]); }
  const O = []; for (let o = -wide; o <= wide + .01; o += side) O.push(o); const n = await touch(at.flatMap(p => O.map(o => [p[0] + p[2] * o, p[1] + p[3] * o, z])), far), cost = at.map((_, i) => O.map((o, j) => Math.sqrt(n[i * O.length + j]) * 2 + Math.abs(o) * .05)), from = [];
  for (let i = 1; i < at.length; i++) { from[i] = []; const last = cost[i - 1]; cost[i] = cost[i].map((c, j) => { let best = 1e9; last.forEach((v, k) => { const d = Math.abs(j - k), q = v + d * d * .8; if (d < 3 && q < best) { best = q; from[i][j] = k; } }); return c + best; }); }
  let j = cost.at(-1).indexOf(Math.min(...cost.at(-1))); const out = []; for (let i = at.length - 1; i >= 0; i--) { out.unshift([+(at[i][0] + at[i][2] * O[j]).toFixed(1), +(at[i][1] + at[i][3] * O[j]).toFixed(1), z, n[i * O.length + j]]); j = from[i]?.[j]; } return out;
}
