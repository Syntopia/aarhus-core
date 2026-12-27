// Every surface here is generated in code: no photos, no downloads.
import * as THREE from 'three';
import { free, halvedData, lean } from './lean.js';
export const TILE = 2.4; // metres covered by one repeat of a surface
export const LAYER = { brick: 0, plaster: 1, stone: 2, metal: 3, pantile: 4, slate: 5, wood: 6, smooth: 7, asphalt: 8, sett: 9, slab: 10, grass: 11, clinker: 12, granite: 13, cobble: 14, fan: 15 };
const N = 1024, M = N - 1;
export const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
function noiseField(freqs) { // tiling value noise, 0..1
  const out = new Float32Array(N * N); let sum = 0;
  for (const [f, amp] of freqs) {
    sum += amp; const g = new Float32Array(f * f).map((_, i) => hash(i, f)), s = f / N;
    for (let y = 0; y < N; y++) { const v = y * s, j = v | 0, b = v - j, B = b * b * (3 - 2 * b), j1 = (j + 1) % f;
      for (let x = 0; x < N; x++) { const u = x * s, i = u | 0, a = u - i, A = a * a * (3 - 2 * a), i1 = (i + 1) % f;
        const p = g[j * f + i], q = g[j * f + i1], r = g[j1 * f + i], t = g[j1 * f + i1]; out[y * N + x] += amp * (p + (q - p) * A + (r - p + (p - q - r + t) * A) * B); } }
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum; return out;
}
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// channels: R shade, G share of the second colour (mortar, joints), B roughness, A height
// the pictures as plain numbers; takes about a second, so a worker does it (build.js)
export function paintSurfaces() {
  const cloud = noiseField([[4, 1], [9, .7], [21, .4]]), grit = noiseField([[128, 1], [256, 1], [512, .8]]), mid = noiseField([[24, 1], [60, .7], [128, .4]]);
  const count = Object.keys(LAYER).length, data = new Uint8Array(N * N * 4 * count), nor = new Uint8Array(N * N * 4 * count), px = [0, 0, 0, 0];
  const blocks = (x, y, cols, rows, joint, bond, seed, out) => { // masonry pattern: edge distance + id
    const v = y / N * rows, r = v | 0, u = x / N * cols + (r % 2) * bond, c = Math.floor(u), fu = u - c, fv = v - r;
    out.e = Math.min(Math.min(fu, 1 - fu) / cols, Math.min(fv, 1 - fv) / rows) * TILE - joint / 2; out.id = hash((c + cols) % cols, r, seed); out.id2 = hash((c + cols) % cols, r, seed + 9);
  }, o = {};
  const f = {
    brick(x, y, i) { blocks(x, y, 10, 36, .012, .5, 1, o); const m = 1 - sm(-.002, .003, o.e + (mid[i] - .5) * .004); px[0] = (.86 + .24 * o.id + (o.id2 > .92 ? -.16 : 0)) * (.86 + .28 * grit[i]); px[1] = m; px[2] = .88; px[3] = (1 - m) * (.7 + .2 * o.id) + grit[i] * .12; },
    plaster(x, y, i) { px[0] = .86 + .16 * cloud[i] + .06 * (grit[i] - .5); px[1] = 0; px[2] = .92; px[3] = .5 + .22 * (mid[i] - .5) + .3 * (grit[i] - .5) * .5; },
    stone(x, y, i) { blocks(x, y, 3, 6, .012, .5, 2, o); const m = 1 - sm(0, .008, o.e); px[0] = (.84 + .16 * o.id) * (.9 + .2 * mid[i]); px[1] = m * .7; px[2] = .8; px[3] = (1 - m) * .8 + grit[i] * .06; },
    metal(x, y, i) { const u = (x / N * 4) % 1, s = 1 - sm(.012, .035, Math.min(u, 1 - u)); px[0] = .88 + .12 * cloud[i] + s * .08; px[1] = 0; px[2] = .42 + .2 * mid[i]; px[3] = .3 + s * .7; },
    pantile(x, y, i) { const u = x / N * 11, v = y / N * 8, c = u | 0, r = v | 0, a = u - c, b = v - r, id = hash(c, r, 5), wave = .5 + .5 * Math.sin((a + .1) * 6.283), lip = sm(0, .14, b); px[0] = (.66 + .34 * id) * (.6 + .4 * wave) * (.5 + .5 * lip) * (.9 + .2 * mid[i]); px[1] = 0; px[2] = .82; px[3] = wave * .7 + (1 - b) * .3; },
    slate(x, y, i) { blocks(x, y, 8, 12, .006, .5, 6, o); px[0] = (.78 + .3 * o.id) * (.5 + .5 * sm(-.002, .006, o.e)); px[1] = 0; px[2] = .72; px[3] = sm(0, .008, o.e) * .5 + (1 - (y / N * 12) % 1) * .4; },
    wood(x, y, i) { const u = x / N * 20, c = u | 0, a = u - c, j = 1 - sm(.02, .07, Math.min(a, 1 - a)); px[0] = (.72 + .3 * hash(c, 7)) * (.85 + .3 * mid[(y >> 3) * N + x & N * N - 1]) * (1 - .6 * j); px[1] = 0; px[2] = .78; px[3] = 1 - j; },
    smooth(x, y, i) { px[0] = .95 + .05 * cloud[i]; px[1] = 0; px[2] = .55; px[3] = .5; },
    asphalt(x, y, i) { const g = grit[i]; px[0] = .82 + .2 * (g - .5) + .16 * (cloud[i] - .5); px[1] = sm(.68, .8, g) * .18; px[2] = .9; px[3] = g; },
    sett(x, y, i) { blocks(x, y, 14, 20, .012, .5, 8, o); const h = sm(-.004, .03, o.e + (mid[i] - .5) * .012); px[0] = (.66 + .5 * o.id) * (.55 + .45 * h) * (.88 + .24 * grit[i]); px[1] = 1 - sm(-.004, .008, o.e); px[2] = .74; px[3] = h; },
    cobble(x, y, i) { // worn granite cobbles in courses across the street, domed, uneven, with sandy joints
      const wx = x + (mid[i] - .5) * 16, wy = y + (cloud[i] - .5) * 14, v = wy / N * 15, r = Math.floor(v), R = (r + 15) % 15, w = 8 + (R % 3 === 1 ? 1 : 0), u = wx / N * w + hash(R, 3) * .9, c = Math.floor(u), id = hash((c + w * 2) % w, R, 12), id2 = hash((c + w * 2) % w, R, 21), a = (u - c - .5) * 2, b = (v - r - .5) * 2, q = Math.pow(Math.abs(a), 4) * (1 + .5 * id) + Math.pow(Math.abs(b), 3.4) * (1 + .4 * id2), dome = Math.max(0, 1 - q), j = 1 - sm(.04, .22, dome); px[0] = (.62 + .42 * id) * (.6 + .4 * Math.sqrt(dome)) * (.86 + .28 * grit[i]); px[1] = j * .85; px[2] = .7 + .14 * j; px[3] = Math.pow(dome, .4) * (.8 + .2 * id2) + grit[i] * .06; },
    fan(x, y, i) { // small setts laid in arches
      const k = x / N * 2 % 1, bow = Math.sqrt(1 - Math.pow(k * 2 - 1, 2) * .72), v = y / N * 26 - bow * 6 + 26, r = Math.floor(v), R = r % 26, u = x / N * 24 + (R % 2) * .5 + (mid[i] - .5) * .3, c = Math.floor(u), id = hash((c + 24) % 24, R, 14), a = (u - c - .5) * 2, b = (v - r - .5) * 2, dome = Math.max(0, 1 - Math.pow(Math.abs(a), 4) - Math.pow(Math.abs(b), 4)), j = 1 - sm(.05, .3, dome); px[0] = (.64 + .46 * id) * (.66 + .34 * dome) * (.88 + .24 * grit[i]); px[1] = j * .8; px[2] = .82; px[3] = Math.pow(dome, .5) * .8 + grit[i] * .06; },
    slab(x, y, i) { // pavement slabs with rows of small setts between them, the usual Danish pavement
      const v = y / N * 3 % 1; if (v < .76) { const u = x / N * 3, c = u | 0, a = u - c, e = Math.min(Math.min(a, 1 - a) * .8, Math.min(v, .76 - v) * .8), id = hash(c, y / N * 3 | 0, 3); px[0] = (.9 + .13 * id) * (.9 + .2 * grit[i]) * (.95 + .1 * cloud[i]); px[1] = 1 - sm(.002, .008, e); px[2] = .86; px[3] = sm(0, .01, e) * .8 + grit[i] * .1; }
      else { const u = x / N * 24, w = (v - .76) / .24 * 2, r = w | 0, U = u + r * .5, c = Math.floor(U), a = U - c, b = w - r, e = Math.min(Math.min(a, 1 - a), Math.min(b, 1 - b)); px[0] = (.55 + .35 * hash(c % 24, r, y / N * 3 | 0)) * (.6 + .4 * sm(0, .25, e)); px[1] = 0; px[2] = .8; px[3] = sm(0, .25, e) * .8; } },
    grass(x, y, i) { px[0] = .55 + .6 * grit[i] * (.6 + .5 * mid[i]) + .2 * cloud[i]; px[1] = sm(.6, .85, cloud[i]) * .3; px[2] = 1; px[3] = grit[i]; },
    clinker(x, y, i) { blocks(x, y, 11, 22, .008, .5, 4, o); px[0] = (.78 + .3 * o.id) * (.9 + .2 * grit[i]); px[1] = 1 - sm(0, .006, o.e); px[2] = .85; px[3] = sm(0, .008, o.e); },
    granite(x, y, i) { const g = grit[i]; px[0] = .82 + .5 * (g - .5) + .12 * cloud[i]; px[1] = sm(.62, .7, g) * .3; px[2] = .7; px[3] = .5 + .2 * mid[i]; },
  };
  const bump = { brick: 1.6, plaster: .9, stone: 1.6, metal: 2, pantile: 5, slate: 2.2, wood: 1.6, smooth: 0, asphalt: .6, sett: 3, slab: 1.5, grass: 2.5, clinker: 1.5, granite: .6, cobble: 3.4, fan: 2.4 };
  for (const [name, L] of Object.entries(LAYER)) {
    const g = f[name], off = L * N * N * 4, k = bump[name] * .02;
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { g(x, y, i); const p = off + i * 4; for (let c = 0; c < 4; c++) data[p + c] = Math.max(0, Math.min(255, px[c] * (c ? 255 : 200))); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = off + (y * N + x) * 4, dx = data[off + (y * N + (x + 1 & M)) * 4 + 3] - data[off + (y * N + (x - 1 & M)) * 4 + 3], dy = data[off + ((y + 1 & M) * N + x) * 4 + 3] - data[off + ((y - 1 & M) * N + x) * 4 + 3], nx = -dx * k, ny = -dy * k, l = 1 / Math.hypot(nx, ny, 1); nor[p] = 128 + 127 * nx * l; nor[p + 1] = 128 + 127 * ny * l; nor[p + 2] = 255 * l; nor[p + 3] = 255; }
  }
  return { data: halvedData(data, N), nor: halvedData(nor, N) };
}
// the textures exist from the start and are filled when the numbers arrive
export function surfaces(renderer) {
  const count = Object.keys(LAYER).length, n = lean.on ? N / lean.k : N, mk = d => { const t = new THREE.DataArrayTexture(d, n, n, count); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.onUpdate = () => { if (t.image.data) { free(t.image.data); t.image.data = null; t.source.dataReady = false; } }; /* the copy in ordinary memory is let go; `again` in crew.js makes a new one */ return t; }, surf = mk(null), norm = mk(null);
  return { surf, norm, fill({ data, nor }) { surf.image.data = data; norm.image.data = nor; surf.source.dataReady = norm.source.dataReady = true; surf.needsUpdate = norm.needsUpdate = true; } };
}
