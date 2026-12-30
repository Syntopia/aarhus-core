import * as THREE from 'three';
import { W, NOISE, WET, CURTAIN, HILL, WIND } from './weather.js';
import { lean } from './lean.js';
import { R, ROOMS } from './rooms.js';
export const relief = { uRelief: { value: 1 } };
// Growing vertex buffers for large merged meshes. Everything is quads and triangles with
// uv, tint and a data slot (surface layer or sheet, seed, second colour, extra).
export class Pen {
  // o: the pen's own zero point, [x, z]. Its corners are then kept exactly while it draws, and stored from that point, so that they stay exact however far the town reaches
  constructor(o = null, cap = 4096) { this.o = o; this.n = 0; this.cap = cap; this.P = new (o ? Float64Array : Float32Array)(this.cap * 3); this.N = new Int8Array(this.cap * 4); this.U = new Float32Array(this.cap * 2); this.T = new Uint8Array(this.cap * 4); this.D = new Float32Array(this.cap * 2); this.G = new Uint8Array(this.cap * 4); this.I = []; }
  // what was drawn is a shape now; whoever still holds the pen should not hold its numbers too
  clear() { Object.assign(this, new Pen(this.o, 4)); }
  v(x, y, z, nx, ny, nz, u, v, c, layer, seed, second = 0) {
    if (this.n === this.cap) { this.cap *= 2; for (const [k, s] of [['P', 3], ['N', 4], ['U', 2], ['T', 4], ['D', 2], ['G', 4]]) { const a = new this[k].constructor(this.cap * s); a.set(this[k]); this[k] = a; } }
    const i = this.n++, a = i * 3, b = i * 4, d = i * 2, { P, N, U, T, D } = this; P[a] = x; P[a + 1] = y; P[a + 2] = z; N[b] = nx * 127; N[b + 1] = ny * 127; N[b + 2] = nz * 127; N[b + 3] = 0; U[d] = u; U[d + 1] = v; T[b] = c[0]; T[b + 1] = c[1]; T[b + 2] = c[2]; T[b + 3] = second * 255; D[d] = layer; D[d + 1] = seed; return i;
  }
  // the quad just drawn: a window (for its curtains), or wall below a sill (for the streaks)
  loc(w, h) { const z = [Math.min(255, w * 40), Math.min(255, h * 40)]; [[0, 0], [255, 0], [255, 255], [0, 255]].forEach((p, i) => this.G.set([...p, ...z], (this.n - 4 + i) * 4)); }
  // the last quad is cloth: these of its corners hang free and move in the wind (a fraction on the layer number says so)
  loose(...k) { for (const i of k) this.D[(this.n - 4 + i) * 2] += .3; }
  drip() { this.G[(this.n - 2) * 4] = this.G[(this.n - 1) * 4] = 255; }
  // corners a b c d run counter-clockwise seen from the front; uv given per corner
  quad(a, b, c, d, n, uv, col, layer, seed, second) { const i = this.v(...a, ...n, uv[0], uv[1], col, layer, seed, second); this.v(...b, ...n, uv[2], uv[3], col, layer, seed, second); this.v(...c, ...n, uv[4], uv[5], col, layer, seed, second); this.v(...d, ...n, uv[6], uv[7], col, layer, seed, second); this.I.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  // boxes that meet or cross share planes, and then two faces fight for the same pixels. So each one is a hair (0 to 6 mm) larger than the last
  hair() { this.turn = ((this.turn ?? 0) + 1) % 11; return this.turn * .0006; }
  box(o, ax, az, w, h, d, col, layer, seed, bottom) { // o = centre of the base, ax/az = horizontal axes
    const e = this.hair(); w += 2 * e; d += 2 * e; h += 2 * e; o = [o[0], o[1] - e, o[2]];
    const p = (s, t, y) => [o[0] + ax[0] * s * w / 2 + az[0] * t * d / 2, o[1] + y, o[2] + ax[1] * s * w / 2 + az[1] * t * d / 2], A = [ax[0], 0, ax[1]], Z = [az[0], 0, az[1]], neg = v => v.map(q => -q);
    this.quad(p(-1, 1, 0), p(1, 1, 0), p(1, 1, h), p(-1, 1, h), Z, [0, 0, w, 0, w, h, 0, h], col, layer, seed); this.quad(p(1, -1, 0), p(-1, -1, 0), p(-1, -1, h), p(1, -1, h), neg(Z), [0, 0, w, 0, w, h, 0, h], col, layer, seed);
    this.quad(p(1, 1, 0), p(1, -1, 0), p(1, -1, h), p(1, 1, h), A, [0, 0, d, 0, d, h, 0, h], col, layer, seed); this.quad(p(-1, -1, 0), p(-1, 1, 0), p(-1, 1, h), p(-1, -1, h), neg(A), [0, 0, d, 0, d, h, 0, h], col, layer, seed);
    this.quad(p(-1, 1, h), p(1, 1, h), p(1, -1, h), p(-1, -1, h), [0, 1, 0], [0, 0, w, 0, w, d, 0, d], col, layer, seed); if (bottom) this.quad(p(-1, -1, 0), p(1, -1, 0), p(1, 1, 0), p(-1, 1, 0), [0, -1, 0], [0, 0, w, 0, w, d, 0, d], col, layer, seed);
  }
  // lay everything on uneven ground: hi(x, y) picks the level, rise(x, y, hi) its height. Long edges are split first, each by its
  // own length only, so neighbours stay joined.
  bend(rise, hi, fine = () => 3) { // fine(x, y): how long an edge may be there
    const q = this.I, X = i => this.P[i * 3], Y = i => -this.P[i * 3 + 2], seen = [new Edges(), new Edges()], mids = new Edges(); let out = new Uint32Array(Math.max(1024, q.length * 2)), no = 0;
    const put = (a, b, c) => { if (no + 3 > out.length) { const o = new Uint32Array(out.length * 2); o.set(out); out = o; } out[no++] = a; out[no++] = b; out[no++] = c; };
    // is this edge long, and is the ground under it uneven? Read from the same end every time, so that neighbours agree
    const long = (i, j, h) => { if (!(this.P[i * 3] < this.P[j * 3] || this.P[i * 3] === this.P[j * 3] && this.P[i * 3 + 2] < this.P[j * 3 + 2])) { const t = i; i = j; j = t; } const ax = X(i), ay = Y(i), bx = X(j), by = Y(j), l = Math.hypot(bx - ax, by - ay); if (l < fine((ax + bx) / 2, (ay + by) / 2)) return 0;
      const m = seen[h ? 1 : 0], k = m.at(i, j); if (m.val[k] < 0) { const n = Math.ceil(l / 6); let v = 0; for (let t = 0; t <= n && !v; t++) if (rise(ax + (bx - ax) * t / n, ay + (by - ay) * t / n, h) !== 0) v = 1; m.val[k] = v; return v; } return m.val[k]; };
    const col = [0, 0, 0], mid = (i, j) => { const k = mids.at(i, j); if (mids.val[k] >= 0) return mids.val[k]; const { P, N, U, T, G } = this, m = (A, s, c) => (A[i * s + c] + A[j * s + c]) / 2; col[0] = m(T, 4, 0); col[1] = m(T, 4, 1); col[2] = m(T, 4, 2); const g0 = m(G, 4, 0), g1 = m(G, 4, 1), g2 = m(G, 4, 2), g3 = m(G, 4, 3);
      const n = this.v(m(P, 3, 0), m(P, 3, 1), m(P, 3, 2), m(N, 4, 0) / 127, m(N, 4, 1) / 127, m(N, 4, 2) / 127, m(U, 2, 0), m(U, 2, 1), col, this.D[i * 2], this.D[i * 2 + 1], m(T, 4, 3) / 255); const w = this.G, b = n * 4; w[b] = g0; w[b + 1] = g1; w[b + 2] = g2; w[b + 3] = g3; mids.val[k] = n; return n; };
    const len = (i, j) => Math.hypot(X(i) - X(j), Y(i) - Y(j)), S = [], push = (a, b, c) => { S.push(a, b, c); }; let level = new Uint8Array(this.cap); const mark = (i, h) => { if (i >= level.length) { const l = new Uint8Array(this.cap); l.set(level); level = l; } level[i] = h ? 2 : 1; };
    for (let t = 0; t < q.length; t += 3) { const h = hi((X(q[t]) + X(q[t + 1]) + X(q[t + 2])) / 3, (Y(q[t]) + Y(q[t + 1]) + Y(q[t + 2])) / 3); push(q[t], q[t + 1], q[t + 2]);
      while (S.length) { const c = S.pop(), b = S.pop(), a = S.pop(), x = long(a, b, h), y = long(b, c, h), z = long(c, a, h), n = x + y + z;
        if (!n) { put(a, b, c); mark(a, h); mark(b, h); mark(c, h); continue; }
        // a flat edge much longer than the uneven ones is halved first, or slivers would fan out from its ends without end
        if (n < 3) { const lx = len(a, b), ly = len(b, c), lz = len(c, a), w = lx >= ly && lx >= lz ? 0 : ly >= lz ? 1 : 2, top = [lx, ly, lz][w]; if (![x, y, z][w] && top > 3 && top > 1.4 * Math.max(x ? lx : -Infinity, y ? ly : -Infinity, z ? lz : -Infinity)) { const [e, f, g] = w === 0 ? [a, b, c] : w === 1 ? [b, c, a] : [c, a, b], p = mid(e, f); push(e, p, g); push(p, f, g); continue; } }
        if (n === 3) { const p = mid(a, b), r = mid(b, c), s = mid(c, a); push(a, p, s); push(p, b, r); push(s, r, c); push(p, r, s); continue; }
        const [e, f, g, two] = n === 1 ? x ? [a, b, c] : y ? [b, c, a] : [c, a, b] : !x ? [b, c, a, 1] : !y ? [c, a, b, 1] : [a, b, c, 1], p = mid(e, f); if (!two) { push(e, p, g); push(p, f, g); } else { const r = mid(f, g); push(p, f, r); push(e, p, r); push(e, r, g); } } }
    this.I = out.subarray(0, no); const { P, N } = this; for (let i = 0; i < level.length; i++) { if (!level[i]) continue; const h = level[i] === 2, x = X(i), y = Y(i); P[i * 3 + 1] += rise(x, y, h); if (N[i * 4 + 1] > 120 && fine(x, y) > 3) { const a = rise(x + 2, y, h) - rise(x - 2, y, h), b = rise(x, y + 2, h) - rise(x, y - 2, h), l = Math.hypot(a, b, 4); N[i * 4] = -a / l * 127; N[i * 4 + 1] = 4 / l * 127; N[i * 4 + 2] = b / l * 127; } } // slopes catch the light as slopes
  }
  // the vertices as plain arrays, and the triangles sorted into tiles that share their corners; both can be made in a worker (see build.js)
  cut(size) {
    const by = new Map(), q = this.I, P = this.P, [ox, oz] = this.o || [0, 0]; for (let t = 0; t < q.length; t += 3) { const a = q[t] * 3, b = q[t + 1] * 3, c = q[t + 2] * 3, k = Math.floor(((P[a] + P[b] + P[c]) / 3 - ox) / size) * 65536 + Math.floor(((P[a + 2] + P[b + 2] + P[c + 2]) / 3 - oz) / size); let l = by.get(k); if (!l) by.set(k, l = []); l.push(q[t], q[t + 1], q[t + 2]); }
    const at = new Int32Array(this.n).fill(-1); return { tiles: [...by.values()].map(l => { // each tile takes its own corners along, so it goes to the graphics card only once it is seen
      const own = [], I = new Uint32Array(l.length), b = [1 / 0, 1 / 0, 1 / 0, -1 / 0, -1 / 0, -1 / 0]; l.forEach((i, k) => { if (at[i] < 0) { at[i] = own.length; own.push(i); for (let c = 0; c < 3; c++) { const v = P[i * 3 + c]; if (v < b[c]) b[c] = v; if (v > b[c + 3]) b[c + 3] = v; } } I[k] = at[i]; }); for (const i of own) at[i] = -1;
      const pick = (A, s) => { const o = new A.constructor(own.length * s); for (let k = 0, w = 0; k < own.length; k++) for (let c = 0, f = own[k] * s; c < s; c++) o[w++] = A[f + c]; return o; };
      return { ...squash({ n: own.length, P: pick(P, 3), N: pick(this.N, 4), U: pick(this.U, 2), T: pick(this.T, 4), D: pick(this.D, 2), G: pick(this.G, 4), I, o: this.o }), b }; }) };
  }
  // the same, cut into tiles, so what is behind the camera is skipped
  tiles(mat, size) { return this.n ? tilesOf(this.cut(size), mat) : []; }
  mesh(mat) { return this.n ? meshOf(this.whole(), mat) : null; }
  whole() { const n = this.n, c = (A, s) => A.slice(0, n * s); return squash({ n, P: c(this.P, 3), N: c(this.N, 4), U: this.U, T: c(this.T, 4), D: this.D, G: this.G, I: this.I, o: this.o }); }
}
// a table of edges: two corners in either order lead to one number, -1 at first. Quicker than a Map, which has to make a key for every question
class Edges {
  constructor(bits = 16) { this.size(bits); this.n = 0; }
  size(bits) { const c = 1 << bits; this.mask = c - 1; this.lo = new Int32Array(c).fill(-1); this.hi = new Int32Array(c); this.val = new Int32Array(c).fill(-1); }
  find(a, b) { let k = (Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b)); k = (k ^ k >>> 15) & this.mask; while (this.lo[k] !== -1 && (this.lo[k] !== a || this.hi[k] !== b)) k = k + 1 & this.mask; return k; }
  at(i, j) { const a = i < j ? i : j, b = i < j ? j : i; let k = this.find(a, b); if (this.lo[k] === -1) { if (++this.n * 2 > this.mask) { const { lo, hi, val } = this; this.size(32 - Math.clz32(this.mask) + 1); for (let q = 0; q < lo.length; q++) if (lo[q] !== -1) { const w = this.find(lo[q], hi[q]); this.lo[w] = lo[q]; this.hi[w] = hi[q]; this.val[w] = val[q]; } k = this.find(a, b); } this.lo[k] = a; this.hi[k] = b; } return k; }
}
// The Pen's 40 bytes a corner as 28 for the graphics card; UNPACK below is the way back.
// N.w: the kind of surface (0-15 layers, 16 letters, 17 rainbow, from 18 rooms), +64 cloth that hangs free, +128 packed uv. T.w: second colour (0-3), where in the window or wall (0-4 quarters, twice).
// S: seed in steps of 1/160 from -100; size, a byte each way. U: sheets 0 to 1; surfaces in steps of 1/512 m from -8 m, moved by whole repeats of the pattern. The place stays exact, since faces lie half a millimetre apart.
const SECOND = [0, 150, 178, 255], FAR = 108;
export function squash({ n, P, N, U, T, D, G, I, o }) {
  if (o) { const Q = new Float32Array(n * 3); for (let i = 0; i < n * 3; i += 3) { Q[i] = P[i] - o[0]; Q[i + 1] = P[i + 1]; Q[i + 2] = P[i + 2] - o[1]; } P = Q; }
  const S = new Uint16Array(n * 2), V = new Uint16Array(n * 2), reach = new Uint32Array(n), nt = I.length;
  // runs of corners that hang together, then as many runs in a row as fit in one stretch: only between stretches does the pattern of streaks jump
  for (let t = 0; t < nt; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2], lo = Math.min(a, b, c), hi = Math.max(a, b, c); if (hi > reach[lo]) reach[lo] = hi; }
  let fits = true, from = 0, g = [1 / 0, 1 / 0, -1 / 0, -1 / 0]; const move = (l, h) => l > -7.9 && h < 119 ? 0 : Math.floor(l / 12) * 12;
  const lay = to => { const mu = move(g[0], g[2]), mv = move(g[1], g[3]); for (let i = from; i < to; i++) { if (D[i * 2] < -.5) { V[i * 2] = Math.round(Math.min(1, Math.max(0, U[i * 2])) * 65535); V[i * 2 + 1] = Math.round(Math.min(1, Math.max(0, U[i * 2 + 1])) * 65535); } else { V[i * 2] = Math.round((U[i * 2] - mu + 8) * 512); V[i * 2 + 1] = Math.round((U[i * 2 + 1] - mv + 8) * 512); } } from = to; };
  for (let i = 0; i < n && fits;) { const r = [1 / 0, 1 / 0, -1 / 0, -1 / 0], start = i; for (let end = i; i <= end && i < n; i++) { if (reach[i] > end) end = reach[i]; if (D[i * 2] < -.5) continue; const u = U[i * 2], v = U[i * 2 + 1]; if (u < r[0]) r[0] = u; if (u > r[2]) r[2] = u; if (v < r[1]) r[1] = v; if (v > r[3]) r[3] = v; }
    if (r[2] - r[0] > FAR || r[3] - r[1] > FAR) { fits = false; break; } const a = Math.min(g[0], r[0]), b = Math.min(g[1], r[1]), c = Math.max(g[2], r[2]), d = Math.max(g[3], r[3]); if (c - a > FAR || d - b > FAR) { lay(start); g = r; } else g = [a, b, c, d]; }
  if (fits) lay(n);
  for (let i = 0; i < n; i++) { const l = D[i * 2], b = i * 4; let seed = D[i * 2 + 1]; if (seed > 309) seed %= 300;
    const kind = l < -2.5 ? 17 : l < -1.5 ? 16 : l < -.5 ? 18 + Math.round((l + 1) / .025) : Math.floor(l) + (l - Math.floor(l) > .2 ? 64 : 0); N[b + 3] = kind + (fits ? 128 : 0);
    const s = T[b + 3]; T[b + 3] = (s < 75 ? 0 : s < 164 ? 1 : s < 217 ? 2 : 3) + (Math.round(G[b] / 63.75) << 2) + (Math.round(G[b + 1] / 63.75) << 5); S[i * 2] = Math.max(0, Math.round((seed + 100) * 160)); S[i * 2 + 1] = G[b + 2] + G[b + 3] * 256; }
  return { n, o, P, N, U: fits ? V : U.length === n * 2 ? U : U.slice(0, n * 2), T, S, I: n > 65535 ? I instanceof Uint32Array ? I : new Uint32Array(I) : new Uint16Array(I) };
}
const UNPACK = `float kd=aL<0.?aL+256.:aL,pk=step(127.5,kd);kd-=pk*128.;float cl=step(63.5,kd);kd-=cl*64.;vec2 aD=vec2(kd<15.5?kd+cl*.3:kd<16.5?-2.:kd<17.5?-3.:-1.+(kd-18.)*.025,aS.x/160.-100.),uvw=pk<.5?uv:kd<15.5?uv/512.-8.:uv/65535.;
float fl=floor(aT.a*255.+.5),sc=mod(fl,4.);vec4 aG=vec4(mod(floor(fl/4.),8.)/4.,floor(fl/32.)/4.,mod(aS.y,256.)/255.,floor(aS.y/256.)/255.);`;
// from plain arrays to something to draw
const dress = (g, d) => { const set = (n, a, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, s, norm)), N = new THREE.InterleavedBuffer(d.N, 4); set('position', d.P, 3); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(N, 3, 0, true)); g.setAttribute('aL', new THREE.InterleavedBufferAttribute(N, 1, 3, false)); set('uv', d.U, 2); set('aT', d.T, 4, true); set('aS', d.S, 2); g.setIndex(new THREE.BufferAttribute(d.I, 1)); return g; };
const put = (m, o) => { if (o) { m.position.set(o[0], 0, o[1]); m.updateMatrix(); m.updateMatrixWorld(); } return m; };
export function meshOf(d, mat) { const g = dress(new THREE.BufferGeometry(), d); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return put(m, d.o); }
export function tilesOf(d, mat) { return d.tiles.map(t => { const h = dress(new THREE.BufferGeometry(), t), b = t.b, [x, z] = t.o || [0, 0]; h.boundingBox = new THREE.Box3(new THREE.Vector3(b[0] - x, b[1], b[2] - z), new THREE.Vector3(b[3] - x, b[4], b[5] - z)); h.boundingSphere = h.boundingBox.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(h, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; return put(m, t.o); }); }
export const PARTS = -1, LETTERS = -2, RAINBOW = -3; // sheets, beside the numbered surface layers

const RELIEF = `
// depth of the joints in metres, for each kind of surface
float deep(float l){return l<.5?.009:l<1.5?0.:l<2.5?.010:l<3.5?0.:l<4.5?.045:l<5.5?.012:l<6.5?.008:l<8.5?0.:l<9.5?.022:l<10.5?.009:l<11.5?0.:l<12.5?.008:l<13.5?0.:l<14.5?.045:.026;}
// follow the line of sight into the surface until it meets a stone, so that stones stand up and hide each other; then look towards the sun
// for their shadows. The loops have a fixed length and no way out: leaving early made the whole material a third slower.
bool sink(inout vec2 q,float l){float far=length(cameraPosition-vWp),D=deep(l)*uRelief*smoothstep(30.,14.,far);if(vWn.y>.9)D*=1.-puddle(vWp.xz)*wWet*wOpen(vWp);bool on=D>.001;
if(on){vec3 N=normalize(vWn),V=(cameraPosition-vWp)/far,px=dFdx(vWp),py=dFdy(vWp),a=cross(py,N),b=cross(N,px);vec2 ux=dFdx(vUvw),uy=dFdy(vUvw);vec3 T=normalize(a*ux.x+b*uy.x+1e-9),B=normalize(a*ux.y+b*uy.y+1e-9);
vec2 P=-vec2(dot(V,T),dot(V,B))/max(dot(V,N),.16)*D/2.4;float lod=max(0.,log2(sqrt(length(px)*length(py))*426.)),d=0.,g=1./14.;
for(int i=0;i<14;i++)d+=step(d,1.-textureLod(uSurf,vec3(q+P*d,l),lod).a)*g;
d=max(0.,d-g);for(int i=0;i<4;i++){g*=.5;d+=step(d+g,1.-textureLod(uSurf,vec3(q+P*(d+g),l),lod).a)*g;}
q+=P*min(d,1.);
#if NUM_DIR_LIGHTS>0
if(directionalLights[0].color.r>2.){vec3 L=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;float lz=dot(L,N),o=0.;vec2 G=vec2(dot(L,T),dot(L,B))/max(lz,.12)*D/2.4;for(int i=1;i<7;i++){float t=float(i)/6.*d;o=max(o,(textureLod(uSurf,vec3(q+G*t,l),lod).a-1.+d-t)*(1.-float(i)/9.));}gSun=1.-.85*smoothstep(.03,.22,o)*smoothstep(26.,14.,far)*step(.02,lz);}
#endif
}return on;}
`;
// Copper gone green (irgrøn): plates with dark joints, each with its own tone, clouds of teal and blue, olive and brown where water stands, salts that run down and pale specks close by.
const COPPER = `
vec3 copper(vec2 m,float px,out float ro){float cx=floor(m.x/.6),py=m.y/1.75+h11(cx*3.7)*.5;vec2 id=vec2(cx,floor(py)),e=vec2(fract(m.x/.6)*.6,fract(py)*1.75);float h=h21(id),k=h21(id+7.);vec2 q=m+vec2(h,k)*3.;
float near=smoothstep(.10,.015,px),big=vn(m*.33+3.)*.6+vn(m*.9)*.4,mid=vn(q*2.6)*.6+vn(q*6.3+9.)*.4,run=vn(vec2(m.x*5.+h*9.,m.y*.4))*.6+vn(vec2(m.x*13.,m.y*.9))*.4,fine=mix(.5,vn(q*21.)*.55+vn(q*47.)*.45,near);
vec3 c=mix(vec3(.115,.300,.215),vec3(.135,.345,.385),smoothstep(.40,.62,big*.6+mid*.3+h*.12));c=mix(c,vec3(.120,.165,.052),.85*smoothstep(.50,.72,mid*.6+run*.45-big*.1+k*.06));c=mix(c,vec3(.150,.100,.040),.7*smoothstep(.66,.84,mid*.55+fine*.4));
c=mix(c,vec3(.33,.58,.49),.55*smoothstep(.52,.80,run*.75+big*.25));c*=.78+.44*fine;c*=.88+.24*k;c+=vec3(.42,.52,.42)*near*step(.985-.035*mid,h21(floor(q*110.)))*smoothstep(.45,.6,mid);
vec2 g=min(e,vec2(.6,1.75)-e);float w=max(.006,px*.7),j=max(smoothstep(w*2.2,w*.6,g.x),smoothstep(w*2.2,w*.6,g.y)*.8)*min(1.,.012/w+.25);c*=1.-.6*j;c=mix(c,c*vec3(.62,.66,.5),.5*smoothstep(.16,.0,g.y)*vn(vec2(m.x*9.,id.y)));ro=.56+.26*fine;return c;}
`;
// One material draws the whole city. World-space tangents come from the uv derivatives.
export function cityMaterial({ surf, norm, sheet, mask, letters, night }) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  if (lean.on) m.defines.LIGHT_SURFACES = 1;
  // vD is a material id and a per-face seed. Perspective interpolation changes
  // the last bits of even a constant seed, which the pane hashes amplify into glitter.
  const u = { uSurf: { value: surf }, uNorm: { value: norm }, uSheet: { value: sheet }, uMask: { value: mask }, uLetters: { value: letters }, uNight: night, ...W, ...R, ...relief };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec4 aT;attribute float aL;attribute vec2 aS;varying vec4 vT,vG;flat varying vec2 vD;varying vec2 vUvw;varying vec3 vWp,vWn;varying float vUp;uniform float wTime;\n' + HILL + WIND + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + UNPACK + 'vWp=(modelMatrix*vec4(position,1.)).xyz;if(aD.x>0.&&aD.x-floor(aD.x)>.2){float f=wTime*5.+dot(vWp,vec3(2.1,0.,2.1));transformed+=gust(vWp.xz)*.10*vec3(wWind.x*(.5+sin(f)),.5+.7*sin(f*1.27+1.),wWind.y*(.5+sin(f)));}vT=vec4(aT.rgb,sc<.5?0.:sc<1.5?.588:sc<2.5?.698:1.);vG=aG;vD=aD;vUvw=uvw;vUp=vWp.y-wG(vWp.xz);vWn=normal;');
    s.fragmentShader = `precision highp sampler2DArray;uniform sampler2DArray uSurf,uNorm;uniform sampler2D uSheet,uMask,uLetters;uniform float uNight;
varying vec4 vT,vG;flat varying vec2 vD;varying vec2 vUvw;varying vec3 vWp,vWn;varying float vUp;float gRough,gNear,gFilm,gPud,gPane,gSun;uniform float uRelief;vec3 gGlow,gNor;
${NOISE}${WET}${CURTAIN}${ROOMS}${COPPER}
` + s.fragmentShader
      .replace('#include <lights_pars_begin>', '#include <lights_pars_begin>\n' + RELIEF)
      .replace('#include <color_fragment>', `
vec2 gStep=vec2(length(dFdx(vWp)),length(dFdy(vWp)));gPane=0.;gFilm=0.;gPud=0.;gGlow=vec3(0.);gNor=vec3(0.,0.,1.);vec3 tint=pow(vT.rgb,vec3(2.2));float lay=floor(vD.x+.5);vec3 col;
gSun=1.;
if(lay>-.5){
#ifdef LIGHT_SURFACES
  // One colour lookup and one normal lookup. Keep the same paving, wet roads and roof colours.
  vec3 uvw=vec3(vUvw/2.4,lay);vec4 s=texture(uSurf,uvw);s.r*=1.275;
  gNor.xy=texture(uNorm,uvw).xy*2.-1.;gNor.z=sqrt(max(0.,1.-dot(gNor.xy,gNor.xy)));
#else
  vec2 q=vUvw/2.4,gx=dFdx(q),gy=dFdy(q);vec4 s;if(sink(q,lay)){s=textureGrad(uSurf,vec3(q,lay),gx,gy);gNor.xy=textureGrad(uNorm,vec3(q,lay),gx,gy).xy*2.-1.;}else{s=texture(uSurf,vec3(q,lay));gNor.xy=texture(uNorm,vec3(q,lay)).xy*2.-1.;}gNor.z=sqrt(max(0.,1.-dot(gNor.xy,gNor.xy))); /* packed textures hold only two of the three */ s.r*=1.275;
#endif
  vec3 second=lay<.5?mix(vec3(.42,.39,.34),vec3(.16,.14,.12),vT.a):lay>7.5&&lay<8.5?vec3(.42):tint*(lay>9.5&&lay<10.5?.35:.5);
  col=mix(tint*s.r*s.r,second,s.g);gRough=s.b;
#ifdef LIGHT_SURFACES
  float wet=wWet*wOpen(vWp);
  if(vWn.y>.3 && abs(lay-11.)>.5){
    col*=mix(1.,.4,wet); gRough=mix(gRough,.42,wet);
    gFilm=wet*(.34+.36*smoothstep(.62,.2,s.a)); if(abs(lay-8.)<.5)gNor.xy*=.45;
  }else col*=1.-.18*wet;
#else
  if(lay>2.5&&lay<3.5&&tint.g>tint.r*1.35&&tint.g>tint.b*1.05)col=copper(vUvw,max(gStep.x,gStep.y),gRough)*(.55+1.1*tint.g);
  float open=wOpen(vWp),wet=wWet*open;
  if(abs(vWn.y)<.5){float d=vn(vec2((vWp.x+vWp.z)*.35,vUp*.16+vD.y*9.))*.7+vn(vec2((vWp.x-vWp.z)*2.2,vUp*.3))*.3;col*=.8+.34*d;col*=mix(.62,1.,smoothstep(-.1,1.5,vUp+d*.7));
    float big=vn(vec2((vWp.x+vWp.z)*.13+vD.y*3.,vUp*.11+vD.y));if(vD.y>-1.5){col*=mix(vec3(.90,.93,.97),vec3(1.08,1.05,.99),big);gRough=clamp(gRough+.22*(big-.5)+.16*(d-.5),.2,1.);} // broad soft differences, warmer and cooler, duller and smoother
    // rain streaks, soot under sills, pale salts on brick, green at the foot
    float u=vUvw.x,y=vUp,r=smoothstep(.5,.82,vn(vec2(u*2.7,y*.10+vD.y)))*(.4+.6*vn(vec2(u*8.,y*.35)));float hard=lay>2.5&&lay<3.5||lay>6.5?.45:1.;if(vD.y<-1.5){hard=.14;col*=.82+.36*vn(vec2(u*.11,y*1.7))*.6+.2*vn(vec2(u*.4,y*6.));}if(wG(vWp.xz)>1.)hard*=.4;hard*=mix(1.,.45,smoothstep(.62,.78,min(tint.r,tint.b)));/* the hills' houses are cleaner */col*=1.-.42*r*hard;
    float g=vG.x*smoothstep(.2,.75,vn(vec2(u*6.5,y*.25+vD.y)))*vG.x;col=mix(col,col*vec3(.40,.39,.365),.92*g);
    if(lay<.5)col=mix(col,vec3(.42,.40,.37),.13*smoothstep(.55,.85,vn(vec2(u*.9+vD.y,y*1.3))*.5+vn(vec2(u*4.1,y*5.3))*.5));
    if(y>-.2){float m=smoothstep(1.,0.,y+vn(vec2(u*1.4,vD.y))*1.1-.25)*smoothstep(.3,.7,vn(vec2(u*3.,y*4.)));col=mix(col,col*.35+vec3(.018,.022,.009),.72*m);col*=1.-.26*smoothstep(.55,.05,y+.35*vn(vec2(u*5.,vD.y))); /* splashed from the pavement */col*=1.-.38*wet*smoothstep(1.3,.1,y+.8*vn(vec2(u*2.,3.)));}
    col*=1.-wet*(.10+.18*vn(vec2(u*.5,y*.12+5.)));gRough=mix(gRough,min(gRough,.5),wet*.6);}
  else if(vWn.y>.3){
    if(lay>3.5&&lay<5.5){float m=vn(vWp.xz*.45)*.6+vn(vWp.xz*2.6)*.4;col=mix(col,vec3(.075,.085,.035),.34*smoothstep(.56,.8,m));col*=.72+.42*vn(vec2(vUvw.x*1.7,vUvw.y*.16));}
    else if(lay<7.5&&vWn.y>.9){col*=.86+.14*vn(vWp.xz*.5+3.)+.08*vn(vWp.xz*vec2(5.,.6));if(lay>.5&&lay<1.5)col*=1.-.22*smoothstep(.04,.01,abs(fract(vUvw.y+.5)-.5));} // felt, laid in strips
    if(abs(lay-11.)<.5)col*=mix(1.,.72,wet);
    else{gPud=vWn.y>.96?puddle(vWp.xz)*wet:0.;float low=smoothstep(.62,.2,s.a);col*=mix(1.,.40,wet);col=mix(col,col*.45,gPud);gRough=mix(gRough,.42,wet);gRough=mix(gRough,.3,gPud);if(lay<8.5&&lay>7.5)gNor.xy*=.45;gNor=normalize(mix(gNor,vec3(0.,0.,1.),gPud));gFilm=max(gPud,wet*(.34+.36*low));}}
  if(lay>7.5){float d=wIn(vWp.xz)?texture2D(wField,wUv(vWp.xz)).r*15.94-8.:4.;gNear=smoothstep(-.4,3.2,d);col*=mix(.5,1.,gNear);float b=vn(vWp.xz*.13)*.6+vn(vWp.xz*.7)*.4;col*=.9+.2*b;if(lay<8.5){col*=1.-.10*smoothstep(.62,.7,vn(vWp.xz*.31+7.));gRough-=.12*b*(1.-wet);
      {vec2 q=vWp.xz+vec2(vn(vWp.xz*3.1),vn(vWp.xz*3.1+9.))*.5+vec2(vn(vWp.xz*11.),vn(vWp.xz*11.+9.))*.12;col*=1.-.34*smoothstep(.012,.003,abs(vn(q*vec2(.21,.34))-.5))*smoothstep(.5,.66,vn(vWp.xz*.11+2.));} // cracks sealed with tar
      if(tint.r>.6)col=mix(col,vec3(.13),.6*smoothstep(.56,.72,vn(vWp.xz*.6)*.3+vn(vWp.xz*8.)*.35+vn(vWp.xz*27.)*.35)); // worn paint
      vec2 c=floor(vWp.xz*.31),o=fract(vWp.xz*.31)-.5-(vec2(h21(c),h21(c+4.))-.5)*.6;col*=1.-.5*step(.72,h21(c+9.))*smoothstep(.13,.02,length(o)*(1.+.5*vn(vWp.xz*7.)));} // oil
    else if(abs(lay-11.)>.5){vec2 c=floor(vWp.xz*2.4),o=fract(vWp.xz*2.4)-.5-(vec2(h21(c),h21(c+4.))-.5)*.7;col*=1.-.45*step(.66,h21(c+9.))*smoothstep(.06,.035,length(o)); // chewing gum
      col=mix(col,vec3(.05,.062,.022),s.g*.75*(1.-gNear*.62)*smoothstep(.35,.65,vn(vWp.xz*.6)));}
    if(vD.y<-9.5&&vWn.y>.5){float ty=floor((-vD.y-10.)/10.),tn=clamp((-vD.y-10.-ty*10.)/9.,0.,1.),px=max(gStep.x,gStep.y),more=0.;vec2 z=vG.zw*6.375,m=vG.xy*z,q=min(m,z-m),c=vG.xy*2.-1.;float e=min(q.x,q.y)+(vn(vWp.xz*2.3)-.5)*.05+(vn(vWp.xz*11.)-.5)*.03,r=1.-length(c)+(vn(vWp.xz*2.1)-.5)*.3;
      if(ty>4.5){float code=floor(tn*8.),deep=mod(code,2.),end=floor(code*.5),v=abs(c.y)*z.y*.5,along=vG.x*z.x; // worn by the traffic: two polished tracks, grease between them
        float f=smoothstep(z.y*.5,z.y*.5-.3,v)*(mod(end,2.)>.5?smoothstep(0.,7.,along):1.)*(end>1.5?smoothstep(0.,7.,z.x-along):1.)*(.62+.38*deep)*(.55+.75*vn(vWp.xz*.23));float t=smoothstep(.40,.10,abs(v-.76)+(vn(vWp.xz*1.9)-.5)*.14),o=smoothstep(.42,.04,v+(vn(vWp.xz*2.7)-.5)*.2);
        col*=1.-f*(.23*t+.34*o*(.6+.7*vn(vWp.xz*.9)));gRough-=f*(.22*t+.12*o)*(1.-wet);gNor.xy*=1.-.5*t*f;gFilm+=.16*f*t*wet;}
      else if(ty<1.5){float k=smoothstep(.02,.045,e),w=max(.022,px);col=mix(col,col*mix(.62,1.3,tn)*(.9+.2*vn(vWp.xz*17.))*(1.-.16*vn(vWp.xz*1.7)),k);col*=1.-.6*smoothstep(w*1.6,w*.5,abs(e-.05))*min(1.,.03/w);gRough+=.05*k*(1.-wet);more=ty>.5?.5*smoothstep(.12,.3,e)*smoothstep(.45,.7,vn(vWp.xz*.8)):0.;} // a patch or a trench, sealed round the edge
      else if(ty<2.5){float k=smoothstep(0.,.6,r);col*=1.-.24*k;col=mix(col,vec3(.055,.062,.028),.5*s.g*k);more=smoothstep(.22,.5,r);} // setts that have sunk: soil and moss in the joints, and water stands there
      else if(ty<3.5)col*=1.-.55*tn*smoothstep(1.,.45,abs(c.y))*smoothstep(-1.,-.3,c.x)*smoothstep(1.,.5,c.x)*(.55+.45*vn(vWp.xz*23.)); // rubber
      else{float k=smoothstep(.05,.2,r);col=mix(col,vec3(.115,.105,.092)*(.5+.9*vn(vWp.xz*38.)),k);col*=1.-.5*smoothstep(.12,.02,abs(r-.1));more=smoothstep(.2,.4,r);} // hole
      more*=wet;col=mix(col,col*.5,more);gRough=mix(gRough,.3,more);gNor=normalize(mix(gNor,vec3(0.,0.,1.),more));gPud=max(gPud,more);gFilm=max(gFilm,more);}}
#endif
}else if(lay>-1.5){vec4 s=texture2D(uSheet,vUvw),k=texture2D(uMask,vUvw);col=s.rgb*mix(vec3(1.),tint,k.r);gRough=mix(.6,.06,k.g);
  float on=step(vT.a>.5?.12:.56,h11(vD.y*7.31+.13));vec4 cu=vec4(0.);if(vG.z>.01&&vT.a<.5){cu=curtain(vG.xy,vG.zw*6.375,vD.y);cu.a*=k.g;}col=mix(col,cu.rgb*.42,cu.a);col+=k.g*(1.-cu.a)*.022*smoothstep(.35,.8,vn(vWp.xz*1.3+vUp*1.7));gRough+=k.g*.1*vn(vec2(vWp.x+vWp.z,vUp*.6)*3.);vec3 warm=mix(vec3(1.,.62,.28),vec3(1.,.84,.62),h11(vD.y*3.7));gGlow=mix(s.rgb*1.6+.10,cu.rgb*(.62+.25*vG.y),cu.a)*(vT.a>.5?1.:.28+.72*h11(vD.y*2.9+.6))*warm*k.g*on*uNight*(vT.a>.5?1.15:.95);
  if(vG.z>.01&&k.g>.02){gPane=k.g;gGlow=pane(vWp,normalize(vWn),vG.xy,vG.zw*6.375,int((vD.x+1.)/.025+.5),vD.y,vT.a>.5?1.:on,cu,sqrt(gStep.x*gStep.y))*k.g;col=mix(col,cu.rgb*.42*cu.a,k.g);}
}else if(lay>-2.5){float a=texture2D(uLetters,vUvw).r;vec3 ink=vT.a>.5?vec3(.9,.87,.8):vec3(.025);col=mix(tint,ink,a);gRough=.5;gGlow=mix(tint*.12,ink*1.3,a)*uNight*step(.85,vT.a);/* .7: light letters that are not lit */
}else{col=tint*tint*.8;gRough=.05;gGlow=tint*uNight*1.4+tint*.12;}
diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;')
      .replace('#include <normal_fragment_maps>', `if(vD.x>-.5){vec3 dp1=dFdx(vViewPosition),dp2=dFdy(vViewPosition);vec2 d1=dFdx(vUvw),d2=dFdy(vUvw);vec3 p2=cross(dp2,normal),p1=cross(normal,dp1);vec3 T=p2*d1.x+p1*d2.x,B=p2*d1.y+p1*d2.y;float iv=inversesqrt(max(dot(T,T),dot(B,B))+1e-20);normal=normalize(-T*iv*gNor.x-B*iv*gNor.y+normal*gNor.z);}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectSpecular*=1.-gPane;reflectedLight.directDiffuse*=gSun;reflectedLight.directSpecular*=gSun;') // panes work out their own reflection
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlow;if(gFilm>.01)totalEmissiveRadiance+=wetMirror(vWp,normalize((vec4(normal,0.)*viewMatrix).xyz),gFilm,gPud);');
  };
  return m;
}
