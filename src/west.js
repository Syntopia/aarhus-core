// The special places of Den Gamle By and the botanical garden: the greenhouses, the round pavilion, the post mill, cars and flags of the 1970s, hedges and garden walls.
// Plans from OpenStreetMap, looks after the user's photos and the aerial photo. No picture is used. Built after the game has started: it lies far from where one begins.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAYER as L } from './textures.js';
import { hex, face } from './kit.js';
import { workshop } from './workshop.js';
import { mint, MINT_BLOCK } from './moentmester.js';
import { rise } from './levels.js';
import { reflect } from './cars.js';
import { C, box, cyl, rod, merge } from './props.js';
import { flag } from './wind.js';
import * as A from './art.js';
const rnd = i => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Cushions of foil or panes of glass between pale ribs. aC = which cell, counted along and across, and how much a cell bulges
function panes(night) {
  const m = reflect(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, side: THREE.DoubleSide }), .8);
  m.onBeforeCompile = s => { s.uniforms.uNight = night; s.vertexShader = 'attribute vec3 aC;varying vec3 vC;varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;vQ=position;');
    s.fragmentShader = 'varying vec3 vC;varying vec3 vQ;uniform float uNight;float gRib,gLeaf;float hh(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=0.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1);a+=hh(i+o)*mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y)*mix(1.-f.z,f.z,o.z);}return a;}\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec2 c=abs(fract(vC.xy)-.5),w=fwidth(vC.xy)+1e-5,k=smoothstep(.5-.035-w,.5-.035+w*.3,c)*(1.-smoothstep(.25,.9,w));gRib=max(k.x,k.y);
float l=nn(vQ*.55)*.6+nn(vQ*1.7)*.4;gLeaf=smoothstep(.3,.75,l);}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 px=-dFdx(vViewPosition),py=-dFdy(vViewPosition);vec2 ux=dFdx(vC.xy),uy=dFdy(vC.xy);float d=ux.x*uy.y-uy.x*ux.y;vec2 c=fract(vC.xy)-.5;vec3 T=(px*uy.y-py*ux.y)*sign(d),B=(py*ux.x-px*uy.x)*sign(d);normal=normalize(normal+vC.z*(1.-gRib)*(c.x*T/(length(T)+1e-9)+c.y*B/(length(B)+1e-9))*.55);
float up=clamp((vec4(normal,0.)*viewMatrix).y,0.,1.);diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.05,.085,.035),(.25+.75*gLeaf)*(.06+.62*pow(1.-up,1.3))),vec3(.70,.73,.74),gRib);}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(1.-gRib)*uNight*mix(vec3(.30,.22,.11),vec3(.035,.055,.012),gLeaf)*.17*(.35+.65*smoothstep(1.,.2,clamp((vec4(normal,0.)*viewMatrix).y,0.,1.)));'); };
  m.customProgramCacheKey = () => 'panes'; return m;
}
// a sheet of (nu + 1) × (nv + 1) points; f(s, t) gives place [x, height, z], cell [u, v], bulge and colour
function sheet(nu, nv, f) {
  const p = [], c = [], k = [], ix = [], col = new THREE.Color(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); p.push(...q[0]); c.push(...q[1], q[2]); col.set(q[3]); k.push(col.r, col.g, col.b); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b + 1, a, b + 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const DOME = { x: -879.9, y: 440.4, a: 22.7, b: 18.7, h: 17 }, PALM = { x: -868.1, y: 486.4, r: 20.1 };
// the long glass wing as pairs of points, [inner side, outer side], from its south end to the palm house
const WING = [[-838.17, 410.9, -828.85, 405.67], [-836.83, 413.33, -826.62, 409.31], [-835.82, 415.82, -825.4, 413.06], [-835.26, 418.33, -824.34, 416.83], [-835.01, 421.08, -824.04, 420.71], [-835.1, 423.96, -824.08, 424.82], [-835.44, 426.54, -824.61, 428.53], [-836.13, 429.05, -825.71, 432.26], [-837.09, 431.51, -827.37, 436.14], [-838.33, 433.81, -829.49, 439.52], [-839.87, 436.29, -831.02, 442.15], [-844.91, 444.13, -836.06, 449.76], [-848.49, 449.55, -838.85, 454.71], [-851.29, 455.39, -841.43, 459.75], [-853.66, 461.55, -843.21, 464.73], [-855.65, 471.22, -844.78, 473.35], [-857.12, 478.14, -846.07, 479.93], [-858.6, 487, -847.95, 488.5]];
function greenhouses(night) {
  const out = [], pale = '#c3cfd4', white = '#ccd2d2', dull = '#8f9a9c';
  { const { x, y, a, b, h } = DOME, z = Math.min(...[0, 1, 2, 3, 4, 5, 6, 7].map(i => rise(x + a * Math.cos(i * .785), y + b * Math.sin(i * .785)))) - .1; // arcs both ways, as if seen from a point under the floor
    out.push(sheet(72, 18, (s, t) => { const w = s * 6.28319, e = Math.cos(t * 1.5708), k = Math.sin(t * 1.5708), X = Math.cos(w) * e, Y = Math.sin(w) * e, d = k + .5; return [[x + a * X, z + .5 + h * k, -(y + b * Y)], [Math.atan2(X, d) * 4.6 + 20, Math.atan2(Y, d) * 3.8 + 20], 1, pale]; }));
    out.push(sheet(72, 1, (s, t) => [[x + (a + .1) * Math.cos(s * 6.28319), z - 1.5 + 2.2 * t, -(y + (b + .1) * Math.sin(s * 6.28319))], [.5, .5], 0, '#7d8385'])); }
  { const { x, y, r } = PALM, z = rise(x, y - r) - .1, ring = (r0, z0, r1, z1, n, rows, c, bulge = 0) => out.push(sheet(n, 1, (s, t) => { const w = s * 6.28319, q = r0 + (r1 - r0) * t; return [[x + q * Math.cos(w), z + z0 + (z1 - z0) * t, -(y + q * Math.sin(w))], [s * n, t * rows + .5], bulge, c]; }));
    ring(r, -2, r, .5, 64, 0, '#8b8b85'); ring(r, .5, r, 3.5, 64, 1, white); ring(r + .25, 3.45, 10.8, 7.2, 64, 4, white); ring(10.8, 7.2, 10.8, 8.7, 48, 1, dull); ring(11, 8.65, 6.6, 11.3, 48, 2, white); ring(6.6, 11.3, 2, 12.7, 24, 2, white); ring(2, 12.7, 2, 13.2, 12, 1, dull); ring(2.2, 13.2, .05, 13.9, 12, 1, white); }
  { const c = []; let u = 0; WING.forEach((p, i) => { const m = [(p[0] + p[2]) / 2, (p[1] + p[3]) / 2]; if (i) u += dist(m, c[i - 1].m); c.push({ p, m, u, z: rise(...m) - .05 }); }); const n = c.length - 1, P = [[1, -1.2], [1, 3], [.8, 3.6], [.55, 3.95], [.25, 3.8], [0, 3.3], [0, -1.2]], at = (s, [k, h]) => { const q = Math.min(n - 1e-6, s * n), i = Math.floor(q), f = q - i, l = (a, b) => a + (b - a) * f, a = c[i], b = c[i + 1]; const v = [0, 1, 2, 3].map(j => l(a.p[j], b.p[j])); return [v[0] + (v[2] - v[0]) * k, l(a.z, b.z) + h, -(v[1] + (v[3] - v[1]) * k)]; };
    for (let j = 0; j + 1 < P.length; j++) out.push(sheet(n * 2, 1, (s, t) => { const q = [0, 1].map(d => P[j][d] + (P[j + 1][d] - P[j][d]) * t), i = s * n; return [at(s, q), [c[Math.min(n, Math.round(i))].u / 1.25 + (i % 1 ? 1.2 : 0), t + (j && j < 5 ? 0 : .5)], 0, j && j < 5 ? i > 9 && i < 15 ? dull : white : white]; }));
    const e = P.slice(1, 6).map(q => at(0, q)), f = [at(0, P[0]), at(0, P[6])]; out.push(sheet(8, 1, (s, t) => { const i = Math.min(3, Math.floor(s * 4)), k = s * 4 - i, top = e[i].map((v, d) => v + (e[i + 1][d] - v) * k), low = f[0].map((v, d) => v + (f[1][d] - v) * s); return [low.map((v, d) => v + (top[d] - v) * t), [s * 7, t * 2 + .5], 0, white]; })); }
  for (const q of [[[-880, 470.6], [-876.4, 468.2], [-876.8, 456], [-880.6, 456.6]], [[-838.6, 436.6], [-857.6, 440.4], [-857.6, 436.6], [-838, 432.2]]]) { const z = q.map(p => rise(...p)), at = (i, h) => [q[i % 4][0], (z[i % 4] + z[(i + 1) % 4]) / 2 + h, -q[i % 4][1]]; // the links between them
    for (const i of [0, 1, 2, 3]) { const l = dist(q[i], q[(i + 1) % 4]); out.push(sheet(1, 1, (s, t) => { const a = at(i, 0), b = at(i + 1, 0); return [[a[0] + (b[0] - a[0]) * s, Math.min(a[1], b[1]) - 1 + 3.9 * t, a[2] + (b[2] - a[2]) * s], [s * l / 1.2, t + .5], 0, white]; })); }
    const y = Math.max(...z) + 2.85; out.push(sheet(1, 1, (s, t) => { const a = q[0].map((v, d) => v + (q[1][d] - v) * s), b = q[3].map((v, d) => v + (q[2][d] - v) * s), p = a.map((v, d) => v + (b[d] - v) * t); return [[p[0], y, -p[1]], [s * 3, t * 12], 0, dull]; })); }
  const m = new THREE.Mesh(mergeGeometries(out), panes(night)); m.castShadow = m.receiveShadow = true; return m;
}
// Something turned on a lathe: [radius, height] from below, in vertex colours
const lathe = (pts, c, x = 0, y = 0, z = 0, n = 20) => C(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n).translate(x, y, z), c), ball = (r, x, y, z, c) => C(new THREE.SphereGeometry(r, 12, 8).translate(x, y, z), c);
const moved = (g, x, y, a = 0, up = 0) => g.rotateY(a).translate(x, rise(x, y) + .12 + up, -y);

function pavilion() { // Blækhuset by Anton Rosen, 1909: white columns, a yellow hat with a dome of glass
  const Y = '#d3a848', W = '#e6e3d8', g = [cyl(7.3, 7.3, .3, 0, 0, 0, '#a5a196', 32), cyl(5.1, 5.1, 3.1, 0, .3, 0, '#d9b866', 24)];
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28319, c = Math.cos(a), s = Math.sin(a); g.push(cyl(.17, .15, 2.7, c * 6.7, .3, s * 6.7, W, 10), cyl(.25, .22, .14, c * 6.7, 3, s * 6.7, W, 10), box(.075, 1.9, 1.5, c * 5.12, 1.6, s * 5.12, i % 4 ? '#33413d' : '#5b3a26', -a), box(.1, .1, 1.7, c * 5.13, 2.6, s * 5.13, W, -a), box(.1, .1, 1.7, c * 5.13, .62, s * 5.13, W, -a), box(.1, 2, .1, c * 5.14, 1.6, s * 5.14, W, -a)); }
  g.push(lathe([[6.4, 3.1], [7.6, 3.1], [7.7, 3.2], [7.7, 3.75], [7.4, 3.85]], Y, 0, 0, 0, 36), lathe([[7.4, 3.85], [6, 4.45], [4.9, 5.25], [4.7, 5.5]], '#dfdccf', 0, 0, 0, 36), lathe([[4.8, 5.5], [4.8, 5.75], [4.6, 5.8]], Y, 0, 0, 0, 32), lathe([[4.6, 5.8], [4.1, 6.5], [3.1, 7.2], [1.6, 7.75], [.45, 7.95]], '#93a7a8', 0, 0, 0, 24), ball(.42, 0, 8.3, 0, Y), cyl(.05, .02, .8, 0, 8.6, 0, Y, 6));
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28319, p = (r, h) => [Math.cos(a) * r, h, Math.sin(a) * r]; g.push(rod(p(4.62, 5.8), p(4.12, 6.52), .05, Y, 4), rod(p(4.12, 6.52), p(3.12, 7.22), .05, Y, 4), rod(p(3.12, 7.22), p(1.6, 7.78), .05, Y, 4), rod(p(1.6, 7.78), p(.4, 7.98), .05, Y, 4)); }
  return moved(merge(g), -855, 241);
}
function kiosk() { const K = '#22211f', R = '#6a231d', G = '#c9a24a'; return moved(merge([cyl(1.5, 1.5, .5, 0, 0, 0, K, 8), cyl(1.4, 1.4, .8, 0, .5, 0, R, 8), cyl(1.36, 1.36, 1.2, 0, 1.3, 0, '#46565a', 8), ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.28319; return cyl(.06, .06, 2, Math.cos(a) * 1.42, .5, Math.sin(a) * 1.42, K, 6); }), cyl(1.5, 1.5, .4, 0, 2.5, 0, R, 8), cyl(1.53, 1.53, .06, 0, 2.62, 0, G, 8), lathe([[1.75, 2.88], [1.7, 3], [1.1, 3.25], [.95, 3.6], [.85, 3.9], [.45, 4.25], [.12, 4.5], [.06, 5]], '#6fa392', 0, 0, 0, 16), ball(.13, 0, 5, 0, G)]), -890.45, 306.2); }
function mill() { // a post mill: the whole house turns on one post
  const T = '#2a2622', W = '#4a3b2e', g = [box(5.6, .4, .4, 0, .4, 0, W, .78), box(5.6, .4, .4, 0, .4, 0, W, -.78), cyl(.42, .36, 2.2, 0, 0, 0, W, 10)]; for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.push(rod([s * 1.85, .5, t * 1.85], [s * .3, 2.2, t * .3], .15, W, 6));
  g.push(box(4.5, 5.4, 3.5, 0, 4.7, 0, T)); for (let i = 0; i < 15; i++) g.push(box(.05, 5.4, .03, -2.1 + i * .3, 4.7, 1.77, '#3a342e'), box(.05, 5.4, .03, -2.1 + i * .3, 4.7, -1.77, '#3a342e')); for (let i = 0; i < 11; i++) g.push(box(.03, 5.4, .05, 2.27, 4.7, -1.6 + i * .32, '#3a342e'));
  { const s = new THREE.Shape(); s.moveTo(-1.95, 0); s.bezierCurveTo(-1.8, 1.2, -.9, 1.9, 0, 2.35); s.bezierCurveTo(.9, 1.9, 1.8, 1.2, 1.95, 0); g.push(C(new THREE.ExtrudeGeometry(s, { depth: 4.9, bevelEnabled: false, curveSegments: 7 }).translate(0, 7.35, -2.45).rotateY(Math.PI / 2), '#4d4339')); }
  // +x is the front with the sails, set a little askew
  const hub = [2.75, 6.9, 0]; g.push(rod([0, 6.7, 0], [3.1, 6.95, 0], .24, W, 8)); for (let k = 0; k < 4; k++) { const a = .5 + k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), at = (r, w, o = 0) => [hub[0] + .2 + o, hub[1] + s * r + c * w, hub[2] + c * r - s * w]; g.push(rod(at(0, 0), at(7.4, 0), .1, W, 5)); for (const w of [-.35, .5, 1.25]) g.push(rod(at(1.5, w), at(7.3, w), .035, '#8a7a66', 4)); for (let r = 1.5; r < 7.4; r += .48) g.push(rod(at(r, -.35), at(r, 1.25), .03, '#8a7a66', 4)); }
  for (let i = 0; i < 10; i++) g.push(box(.3, .06, 1, -2.4 - i * .34, 2.1 - i * .21, 0, W)); g.push(rod([-2.3, 2, .5], [-5.7, 0, .5], .07, W, 5), rod([-2.3, 2, -.5], [-5.7, 0, -.5], .07, W, 5), rod([-2, 2.2, 0], [-8.2, .5, 0], .14, W, 6), box(1.1, 1.9, .05, -.3, 3.4, 1.79, '#4b4138')); return moved(merge(g), -864.1, 384.2, 3.95);
}
// Cars from before 1974: the outline from the side, drawn in towards the roof, with dark panes. L length, W width; low and top are [x, height] from tail to nose
const OLD = [
  { L: 4.4, W: 1.62, body: [[-2.2, .42], [-2.18, .78], [-1.3, .92], [1.0, .92], [2.1, .8], [2.2, .45]], cab: [[-1.45, .9], [-1.05, 1.42], [.35, 1.44], [.95, .9]], c: '#dcdad0' }, // a white saloon
  { L: 2.97, W: 1.32, body: [[-1.48, .4], [-1.46, .72], [-1.05, .88], [.75, .84], [1.35, .7], [1.48, .42]], cab: [[-1.1, .84], [-.75, 1.27], [.05, 1.32], [.62, .82]], c: '#d9a92c' }, // very small and yellow
  { L: 4.4, W: 1.63, body: [[-2.2, .42], [-2.2, .85], [-1.2, .93], [1.0, .92], [2.15, .84], [2.2, .45]], cab: [[-1.35, .9], [-.95, 1.43], [.35, 1.45], [1, .9]], c: '#3f9a97', roof: '#e2e0d6' },
  { L: 4.84, W: 1.8, body: [[-2.42, .38], [-2.36, .7], [-1.5, .92], [.95, .92], [1.95, .7], [2.42, .4]], cab: [[-1.75, .86], [-.7, 1.42], [.3, 1.46], [1.15, .9]], c: '#1c1d1f' }, // long and black, low towards the tail
  { L: 3.05, W: 1.41, body: [[-1.52, .36], [-1.5, .74], [-1.2, .86], [.8, .84], [1.45, .72], [1.52, .4]], cab: [[-1.42, .84], [-1.18, 1.31], [.2, 1.34], [.68, .84]], c: '#2c5a3c', roof: '#dedcd2' }];
function oldCar(t) {
  const out = [], W = t.W / 2, shell = (l, w, c) => { const p = [], q = [], N = 5, prof = [[0, 1], [.55, 1], [.85, .93], [.97, .8], [1, .0]]; const low = Math.min(...l.map(v => v[1])), P = l; // each outline is swept from side to side and rounded off
      for (let i = 0; i + 1 < P.length; i++) for (let k = -4; k < 4; k++) { const at = (a, j) => { const s = Math.sign(j), [y] = [Math.abs(j)], f = [1, .985, .95, .86, 0][y], z = [0, .45, .75, .93, 1][y] * w * s; return [a[0], low + (a[1] - low) * f, z]; }, a = at(P[i], k), b = at(P[i], k + 1), d = at(P[i + 1], k + 1), e = at(P[i + 1], k); p.push(...a, ...b, ...d, ...a, ...d, ...e); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return C(g, c); };
  out.push(shell([[t.body[0][0], .22], ...t.body, [t.body.at(-1)[0], .22]], W, t.c)); const cab = t.cab, up = (k, f = 1) => cab.map(([x, y]) => [x * f + (1 - f) * -.1, y + k]); out.push(shell([[cab[0][0], .8], ...cab, [cab[3][0], .8]], W * .86, t.roof || t.c));
  const [a, b, c, d] = cab, mid = (p, q, f) => p + (q - p) * f, pane = (p, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]], 3)); g.computeVertexNormals(); return C(g, '#1b2226'); };
  for (const s of [-1, 1]) { const y0 = .97, y1 = c[1] - .1, z = W * .862 * s, X = (p, q, y) => mid(p[0], q[0], (y - p[1]) / (q[1] - p[1])), m = (b[0] + c[0]) / 2, l = [[X(a, b, y0) + .1, y0], [m - .04, y0], [m - .04, y1], [X(a, b, y1) + .08, y1]], r = [[m + .04, y0], [X(d, c, y0) - .1, y0], [X(d, c, y1) - .08, y1], [m + .04, y1]]; for (const q of [l, r]) { const v = q.map(([x, y]) => [x, y, z + s * .004]); out.push(pane(s > 0 ? v : v.reverse())); } out.push(box(t.L * .92, .035, .02, 0, .56, (W + .005) * s, '#c3c6c7')); }
  for (const [p, q, s] of [[d, c, 1], [a, b, -1]]) { const v = [.14, .88].map(f => [mid(p[0], q[0], f) + .035 * s, mid(p[1], q[1], f) + .03]), w = W * .68, g = [[...v[0], w], [...v[0], -w], [...v[1], -w * .9], [...v[1], w * .9]]; out.push(pane(s > 0 ? g : g.reverse())); }
  for (const x of [-t.L / 2 + .72 - (t.L < 3.3 ? .12 : 0), t.L / 2 - .74 + (t.L < 3.3 ? .12 : 0)]) for (const s of [-1, 1]) { const w = (r, h, c, o) => C(new THREE.CylinderGeometry(r, r, h, 14).rotateX(Math.PI / 2).translate(x, .3, s * (W - .06 + o)), c); out.push(w(.3, .17, '#151617', 0), w(.17, .02, '#c0c3c4', .09)); }
  for (const s of [-1, 1]) { const h = t.L / 2, b = t.body.at(-1)[1]; out.push(ball(.095, h - .06, b + .2, s * W * .68, '#ece9d8'), box(.05, .1, .13, -h + .01, .64, s * W * .72, '#8e1c16')); } for (const s of [-1, 1]) out.push(box(.07, .09, t.W * .94, s * (t.L / 2 + .02), .42, 0, '#c6c9ca')); return merge(out);
}
const barrel = () => merge([lathe([[.26, 0], [.33, .3], [.35, .45], [.33, .6], [.26, .9], [0, .88]], '#7a5636', 0, 0, 0, 12), ...[.1, .32, .58, .8].map(y => cyl(.3 + .045 * Math.sin(y * 3.4), .3 + .045 * Math.sin(y * 3.4), .045, 0, y - .02, 0, '#3d3a37', 12))]);
const well = () => merge([cyl(1.05, 1, .85, 0, 0, 0, '#8b867a', 8), cyl(1.15, 1.15, .1, 0, .85, 0, '#a09a8c', 8), cyl(.8, .8, .02, 0, .95, 0, '#15181a', 8), box(.16, 2.3, .16, -.95, 1.9, 0, '#4a3527'), box(.16, 2.3, .16, .95, 1.9, 0, '#4a3527'), box(2.3, .16, .18, 0, 3, 0, '#4a3527'), rod([-.85, 2.2, 0], [.85, 2.2, 0], .1, '#6b4f38', 8), rod([0, 2.2, 0], [0, 1.2, 0], .015, '#b9a98a', 4), cyl(.15, .18, .28, 0, 1, 0, '#6b4f38', 10), box(2.6, .06, .9, 0, 3.32, .36, '#7a4a35', 0, 0), box(2.6, .06, .9, 0, 3.32, -.36, '#7a4a35', 0, 0)]);
// guild signs on iron arms; +x points out from the wall
const GOLD = '#d0a13c', IRON = '#1d1d1c', arm = l => [rod([0, .55, 0], [l, .55, 0], .02, IRON, 5), rod([0, .05, 0], [l * .7, .55, 0], .014, IRON, 5), C(new THREE.TorusGeometry(.13, .012, 4, 12).translate(.24, .37, 0), IRON)], hoop = (r, w, x, y, c, a = 6.28319, t = 0) => C(new THREE.TorusGeometry(r, w, 6, 18, a).rotateZ(t).translate(x, y, 0), c);
const SIGN = { pretzel: () => merge([...arm(1), hoop(.13, .035, .68, .2, GOLD), hoop(.13, .035, .9, .2, GOLD), hoop(.22, .035, .79, .16, GOLD, 3.3, 3.06), box(.3, .07, .05, .79, .42, 0, GOLD), ...[-.12, 0, .12].map(x => ball(.035, .79 + x, .49, 0, GOLD))]), clock: () => merge([...arm(.95), C(new THREE.CylinderGeometry(.34, .34, .12, 24).rotateX(Math.PI / 2).translate(.75, .16, 0), '#191919'), ...[-1, 1].flatMap(s => [C(new THREE.CylinderGeometry(.27, .27, .01, 24).rotateX(Math.PI / 2).translate(.75, .16, s * .065), '#e4dfcf'), box(.025, .2, .01, .75, .24, s * .075, '#191919'), box(.15, .025, .01, .81, .16, s * .075, '#191919')]), hoop(.32, .022, .75, .16, GOLD)]), wheel: () => merge([...arm(1.05), hoop(.36, .04, .7, .12, '#7a3a24'), cyl(.07, .07, .1, .7, .07, 0, '#7a3a24', 8), ...Array.from({ length: 8 }, (_, i) => rod([.7, .12, 0], [.7 + .35 * Math.cos(i * .785), .12 + .35 * Math.sin(i * .785), 0], .022, '#7a3a24', 5))]), boot: () => merge([...arm(.85), box(.17, .4, .13, .62, .2, 0, GOLD), box(.36, .14, .13, .71, .03, 0, GOLD), box(.2, .06, .15, .62, .42, 0, '#7a2a20')]) };
const dannebrog = () => A.canvas(185, 140, g => { g.fillStyle = '#c0182b'; g.fillRect(0, 0, 185, 140); g.fillStyle = '#f2f0ea'; g.fillRect(60, 0, 20, 140); g.fillRect(0, 60, 185, 20); });

// What one can bump into is known before the start; the rest comes when `build` is called
export function west(city, mat, night, world) {
  const block = [], line = (g, r, step = .9) => { for (let i = 1; i < g.length; i++) { const n = Math.max(1, Math.ceil(dist(g[i], g[i - 1]) / step)); for (let k = 0; k < n; k++) block.push([g[i - 1][0] + (g[i][0] - g[i - 1][0]) * k / n, g[i - 1][1] + (g[i][1] - g[i - 1][1]) * k / n, r]); } };
  const H = city.hedges || []; for (const [k, , g] of H) line(g, k === 0 ? .5 : .25); for (const l of MINT_BLOCK) line(l, .35, .5); block.push([-935.9, 356.9, 1.2], [-864.1, 384.2, 2.6], [-890.45, 306.2, 1.5]);
  // along the canal in the street of 1974, tails and noses in line
  const A0 = [-930.4, 264.6], A1 = [-900.5, 231.2], way = Math.atan2(A1[1] - A0[1], A1[0] - A0[0]), l = dist(A0, A1), at = (u, o = 0) => [A0[0] + Math.cos(way) * u - Math.sin(way) * o, A0[1] + Math.sin(way) * u + Math.cos(way) * o], cars = OLD.map((t, i) => [...at(5 + i * 6.6 + 1.5 * rnd(i), .2), way + (i % 3 === 1 ? Math.PI : 0), t]);
  for (const [x, y, a, t] of cars) for (const u of [-1, 0, 1]) block.push([x + Math.cos(a) * u * t.L * .33, y + Math.sin(a) * u * t.L * .33, .8]);
  // walls of the old houses, for what hangs on them or stands by them
  const walls = city.buildings.filter(b => b.look === 'museum' && b.a > 45).flatMap(b => b.w.filter(w => w[5] && !w[6] && w[4] < 1).map(w => ({ w, l: Math.hypot(w[2] - w[0], w[3] - w[1]) }))).filter(q => q.l > 4), out = q => Math.atan2(-(q.w[2] - q.w[0]), q.w[3] - q.w[1]), on = (q, u, o) => { const a = out(q); return [q.w[0] + (q.w[2] - q.w[0]) * u / q.l + Math.cos(a) * o, q.w[1] + (q.w[3] - q.w[1]) * u / q.l + Math.sin(a) * o]; };
  const casks = []; walls.forEach((q, i) => { if (rnd(i + 3) > .16) return; for (let k = 0; k < 1 + 3 * rnd(i + 9); k++) { const p = on(q, .7 + k * .78, .5 + .1 * rnd(i + k)); if (world.dist(...p) > .3) { casks.push([...p, rnd(i * 3 + k) * 6]); block.push([...p, .36]); } } });
  // in steps, so that no single picture has to wait for all of it
  function* build() {
    const shop = workshop(city, night), { group, put, kit, pen, decal } = shop, solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), shiny = reflect(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .1 }), .7), add = (g, m = solid) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); };
    group.add(greenhouses(night)); yield; mint(shop); yield; add(merge([pavilion(), kiosk(), mill(), moved(well(), -935.9, 356.9, .5)]));
    yield; add(merge(cars.map(([x, y, a, t]) => moved(oldCar(t), x, y, a))), shiny); put(barrel(), casks, { mat: solid });
    { const hang = [['pretzel', -966, 379], ['clock', -944, 357], ['wheel', -972, 346], ['boot', -925, 352]].flatMap(([k, x, y]) => { const best = walls.map((q, i) => { const p = on(q, q.l * .5, 0); return [dist(p, [x, y]) + (q.l < 6 ? 5 : 0), q]; }).sort((a, b) => a[0] - b[0])[0]; if (!best) return []; const p = on(best[1], best[1].l * .5 + .66, 0); return [moved(SIGN[k](), ...p, out(best[1]), 2.75)]; }); if (hang.length) add(merge(hang), shiny); }
    yield; // flags along the quay and at the entrance
    { const cloth = new THREE.MeshStandardMaterial({ map: dannebrog(), roughness: .8 }), poles = [...[4, 13.5, 23, 32.5].filter(u => u < l + 2).map(u => at(u, -1.6)), [-876, 199.5], [-884, 203]]; add(merge(poles.map(([x, y]) => moved(merge([cyl(.09, .045, 9, 0, 0, 0, '#e9e8e2', 8), ball(.12, 0, 9.05, 0, GOLD)]), x, y)))); for (const [x, y] of poles) flag([x, rise(x, y) + 9, -y], 1.85, 1.4, cloth, group); }
    { const k = kit([-896.43, 214.22], [-866.04, 201.6]), z = rise(-881, 208); decal(k, A.text('Den Gamle By', '#f2f0ea', '600 118px Georgia'), k.L * .5 - 4.2, k.L * .5 + 4.2, z + 4, z + 5.6, .12, { lamp: .9 }); }
    yield; // hedges are swept along their line and swell a little here and there; walls carry a row of tiles
    const LEAF = ['#51682f', '#5a6f36', '#486029'].map(hex), sweep = (g, prof, col, lay, wob, step) => { const pts = []; for (let i = 0; i < g.length; i++) { if (i) { const n = Math.max(1, Math.round(dist(g[i], g[i - 1]) / step)); for (let k = 1; k <= n; k++) pts.push([g[i - 1][0] + (g[i][0] - g[i - 1][0]) * k / n, g[i - 1][1] + (g[i][1] - g[i - 1][1]) * k / n]); } else pts.push(g[0]); }
      const st = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = dist(a, b) || 1, n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d], z = rise(...p) + .1, w = wob ? 1 + wob * (rnd(Math.round(p[0] * 7 + p[1] * 13)) - .5) : 1; return prof.map(([o, h]) => [p[0] + n[0] * o * w, z + h * (h > .1 ? w : 1), -(p[1] + n[1] * o * w)]); });
      for (let i = 0; i + 1 < st.length; i++) for (let j = 0; j + 1 < prof.length; j++) face(pen, st[i][j + 1], st[i + 1][j + 1], st[i + 1][j], st[i][j], Array.isArray(col[0]) ? col[Math.floor(rnd(i + j) * col.length)] : col, lay); for (const [s, f] of [[st[0], 1], [st.at(-1), -1]]) for (let j = 1; j + 1 < prof.length - 1; j += 2) f > 0 ? face(pen, s[0], s[j], s[j + 1], s[Math.min(j + 2, prof.length - 1)], Array.isArray(col[0]) ? col[0] : col, lay) : face(pen, s[Math.min(j + 2, prof.length - 1)], s[j + 1], s[j], s[0], Array.isArray(col[0]) ? col[0] : col, lay); };
    let left = 0; for (const [k, h, g] of H) { if (++left % 28 === 0) yield; if (k === 0) sweep(g, [[.42, -.3], [.5, h * .55], [.4, h * .93], [0, h], [-.4, h * .93], [-.5, h * .55], [-.42, -.3]], LEAF, L.grass, .22, 1.1);
      else if (k === 1) { const old = h >= 1.9, c = hex(old ? '#c79a55' : '#a9a498'); sweep(g, [[.15, -.6], [.15, h], [-.15, h], [-.15, -.6]], c, old ? L.brick : L.granite, 0, 4); if (old) sweep(g, [[.27, h - .04], [0, h + .16], [-.27, h - .04]], hex('#a9583c'), L.pantile, 0, 4); }
      else { const c = hex('#6f6354'); for (const o of [.25, .8]) sweep(g, [[.03, h * o], [.03, h * o + .09], [-.03, h * o + .09], [-.03, h * o]], c, L.wood, 0, 3); for (let i = 1; i < g.length; i++) { const n = Math.max(1, Math.round(dist(g[i], g[i - 1]) / 1.8)); for (let q = 0; q < n; q++) { const x = g[i - 1][0] + (g[i][0] - g[i - 1][0]) * q / n, y = g[i - 1][1] + (g[i][1] - g[i - 1][1]) * q / n; pen.box([x, rise(x, y) - .1, -y], [1, 0], [0, 1], .09, h + .2, .09, c, L.wood, 0); } } } }
    yield; const done = shop.finish(mat, 130); group.traverse(o => { if (o.isInstancedMesh) o.computeBoundingSphere(); });
    // everything here is hidden from afar, unless one is high up
    return { group, tick(cam) { done.tick(); const d = Math.hypot(cam.position.x + 900, cam.position.z + 400); group.visible = d < 620 || cam.position.y - rise(cam.position.x, -cam.position.z) > 22 && d < 1500; } };
  }
  return { block, build };
}
