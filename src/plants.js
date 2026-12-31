// Small plants for tubs, boxes and beds: single leaves standing out from a dark heart, and flowers with petals. Until 31 December 2026 they were lumps with flat faces, which the user found too much like Minecraft.
// Everything is by rule. A leaf faces outwards, so it needs no back; the heart hides what would show between them.
import * as THREE from 'three';
import { hash } from './textures.js';

const lin = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; }, norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const GREENS = ['#4a7a3a', '#5f8f42', '#3c6833', '#74a04c'];
// A mound R wide and `high` tall whose foot lies at height h. n leaves of about `size` metres, `slim` their width as a share of it, `up` how steeply they stand (0 lying, 1 upright).
// blooms: how many flowers, in `cols`, with heads `head` metres across. The shape has place, normal and colour only, as merge() in props.js wants it
export function potted(R, h, { high = R * .8, n = 90, size = .11, slim = .5, up = .35, greens = GREENS, blooms = 0, cols = ['#d8607c'], head = .06, seed = 1, long = 1, heart = '#2c4620' } = {}) {
  n = Math.round(n * 1.45); const P = [], S = [], K = [], G = greens.map(lin), F = cols.map(lin), r = (i, j) => hash(i + seed * 131, j), tri = (a, b, c, na, nb, nc, ka, kb, kc) => { const f = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]), s = [na[0] + nb[0] + nc[0], na[1] + nb[1] + nc[1], na[2] + nb[2] + nc[2]]; if (dot(f, s) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; [kb, kc] = [kc, kb]; } P.push(...a, ...b, ...c); S.push(...na, ...nb, ...nc); K.push(...ka, ...kb, ...kc); };
  // a place on the mound: i of m, spread evenly, and the way out from it
  const spot = (i, m, k) => { const a = i * 2.39996 + seed, y = 1 - (i + .5) / m, q = Math.sqrt(1 - y * y); return [[Math.cos(a) * q * R * long * k, h + y * high * k, Math.sin(a) * q * R * k], norm([Math.cos(a) * q / long, y * R / high + .15, Math.sin(a) * q])]; };
  { const M = 7, T = 3, dark = lin(heart), at = (i, j) => { const a = i / M * 6.2832, b = j / T * 1.5708, c = Math.cos(b), d = [Math.cos(a) * c, Math.sin(b), Math.sin(a) * c]; return [[d[0] * R * long * .74, h + d[1] * high * .74, d[2] * R * .74], d]; }; for (let j = 0; j < T; j++) for (let i = 0; i < M; i++) { const [a, na] = at(i, j), [b, nb] = at(i + 1, j), [c, nc] = at(i + 1, j + 1), [d, nd] = at(i, j + 1); tri(a, b, c, na, nb, nc, dark, dark, dark); if (j < T - 1) tri(a, c, d, na, nc, nd, dark, dark, dark); } }
  for (let i = 0; i < n; i++) {
    const [b, o] = spot(i, n, .8 + .16 * r(i, 1)), t = r(i, 2) * 6.283, side0 = norm(cross(o, [Math.cos(t), .3, Math.sin(t)])), along = cross(side0, o), l = size * (.7 + .6 * r(i, 3)), w = l * slim * .5, k = up * (.6 + .8 * r(i, 4)), dir = norm([along[0] * (1 - k) + o[0] * k, along[1] * (1 - k) + o[1] * k + .25 * up, along[2] * (1 - k) + o[2] * k]), out = norm([o[0] - dir[0] * dot(o, dir) + dir[0] * .1, o[1] - dir[1] * dot(o, dir) + .05, o[2] - dir[2] * dot(o, dir) + dir[2] * .1]), side = cross(dir, out);
    const at = (u, v, e) => [0, 1, 2].map(j => b[j] + dir[j] * l * u + side[j] * w * v + out[j] * l * e), foot = at(0, 0, 0), L = at(.45, -1, .07), Q = at(.45, 1, .07), M = at(.5, 0, .15), tip = at(1, 0, .02), nl = norm([0, 1, 2].map(j => o[j] + out[j] * .6 - side[j] * .5)), nr = norm([0, 1, 2].map(j => o[j] + out[j] * .6 + side[j] * .5)), g = G[r(i, 5) * G.length | 0], s = .72 + .5 * r(i, 6), dark = g.map(v => v * s * .42), mid = g.map(v => v * s), pale = g.map(v => v * s * 1.22);
    tri(foot, L, M, nl, nl, o, dark, mid, mid); tri(foot, M, Q, nr, o, nr, dark, mid, mid); tri(L, tip, M, nl, o, o, mid, pale, mid); tri(M, tip, Q, o, o, nr, mid, pale, mid);
  }
  for (let i = 0; i < blooms; i++) { // five petals round a yellow eye, a little cupped
    const [b, o] = spot(i + .3 * r(i, 11), blooms + 1, 1.02 + .1 * r(i, 12)), a = norm(cross(o, [r(i, 13) - .5, .4, r(i, 14) - .5])), c = cross(o, a), q = head * (.4 + .2 * r(i, 15)), col = F[r(i, 16) * F.length | 0], deep = col.map(v => v * .62), at = (g, d, e) => [0, 1, 2].map(j => b[j] + (a[j] * Math.cos(g) + c[j] * Math.sin(g)) * q * d + o[j] * q * e), eye = at(0, 0, 0);
    for (let k = 0; k < 5; k++) { const g = k * 1.2566, A = at(g - .52, .72, .22), B = at(g + .52, .72, .22), T = at(g, 1.08, .3); tri(eye, A, B, o, o, o, deep, col, col); tri(A, T, B, o, o, o, col, col, col); } const y = lin('#e3b83a'); tri(at(0, .24, .12), at(2.094, .24, .12), at(4.189, .24, .12), o, o, o, y, y, y);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}
