// Bunting over the lanes and the coloured banners over Søndergade: real cloth (cloth.js) on cords that sag and swing with the one wind of the town (wind.js).
// Working out every flag would cost too much: for each shape and each of eight directions a cord can run there are a few pieces of cloth, and all flags on such cords take turns with them. Only those near the player are worked out.
// They go to the graphics card as one small picture, a row for each piece; the shader hangs a flag's upper edge on its cord point by point, so no gap can show between them.
import * as THREE from 'three';
import { W, WIND } from './weather.js';
import { gustAt } from './wind.js';
import { N, POINTS, cloth } from './cloth.js';
import { far as further, lean } from './lean.js';

const TURNS = 8, KINDS = lean.on ? 2 : 3, FINE = 42, SEEN = 270, ALIVE = 130, SHAPES = [{ w: .46, h: .52, tip: .05 }, { w: 1.25, h: 1.35, tip: 1 }], ROWS = SHAPES.length * TURNS * KINDS;
const CORD = `attribute vec4 aA,aB,aT;uniform sampler2D tCloth;uniform float wTime;${WIND}
vec3 gE,gN;
vec3 cord(float t){vec3 p=mix(aA.xyz,aB.xyz,t);float b=4.*t*(1.-t),g=gust(p.xz)*.35+gust(mix(aA.xz,aB.xz,.5))*.65,s=dot(wWind.xy,gN.xz)*g*.75+.16*g*sin(wTime*(1.7+.5*sin(aT.w))+aT.w*3.);p+=gN*(b*aT.z*s);p.y-=b*aT.z*(1.-.22*s*s+.05*g*sin(wTime*2.9+aT.w));return p;}
void run(){gE=normalize(vec3(aB.x-aA.x,0.,aB.z-aA.z));gN=vec3(-gE.z,0.,gE.x);}
`, FLAG = `vec3 pt(ivec2 q){q=clamp(q,ivec2(0),ivec2(${N - 1}));return texelFetch(tCloth,ivec2(q.y*${N}+q.x,int(aT.y+.5)),0).xyz*vec3(aB.w,1.,1.);}
void hang(out vec3 p,out vec3 n){run();ivec2 q=ivec2(position.xy+.5);vec3 c=pt(q);float x=(position.x/${N - 1}.-.5)*aT.x*aB.w;p=cord(aA.w+x/length(aB.xz-aA.xz))+gE*(c.x-x)+vec3(0.,c.y,0.)+gN*c.z;
vec3 u=pt(q+ivec2(1,0))-pt(q-ivec2(1,0)),v=pt(q+ivec2(0,1))-pt(q-ivec2(0,1)),m=normalize(cross(v,u)+vec3(0.,0.,1e-5));n=normalize(gE*m.x+vec3(0.,m.y,0.)+gN*m.z);}
`, LINE = `void hang(out vec3 p,out vec3 n){run();float t=position.x;vec3 o=gN*position.y+vec3(0.,position.z,0.);n=normalize(o);p=cord(t)+o*aT.x;}
`;
const patch = (m, body, tex) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, W, { tCloth: tex, cLit: W.wLit }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CORD + body + 'varying vec2 vAt;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 hp,hn;hang(hp,hn);objectNormal=hn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 kp,kn;hang(kp,kn);transformed=kp;vAt=position.xy;');
  // thin cloth lets some of the daylight through, and has a hem
  if (m.isMeshStandardMaterial) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;uniform float cLit;').replace('#include <color_fragment>', body === FLAG ? `#include <color_fragment>\n{vec2 e=min(vAt,${N - 1}.-vAt);diffuseColor.rgb*=mix(.8,1.,smoothstep(.16,.24,min(e.x,e.y)));}` : '#include <color_fragment>').replace('#include <emissivemap_fragment>', body === FLAG ? '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.13*cLit;' : '#include <emissivemap_fragment>'); };
  const id = 'pennant' + (body === FLAG) + m.type; m.customProgramCacheKey = () => id; return m; };

// lines: { a, b: [x, height, z] as in three.js, sag, thick, col, shape, flags: [[place along the cord 0..1, wide as a share of its shape, colour]] }
export function pennants(lines) {
  const group = new THREE.Group(), data = new Float32Array(ROWS * POINTS * 4), tex = { value: new THREE.DataTexture(data, POINTS, ROWS, THREE.RGBAFormat, THREE.FloatType) }, pieces = Array(ROWS).fill(null), used = new Set(), all = [], c = new THREE.Color(); group.name = 'pennants';
  const heading = l => { const x = l.b[0] - l.a[0], z = l.b[2] - l.a[2], a = Math.round(Math.atan2(z, x) / (Math.PI * 2 / TURNS)); return (a % TURNS + TURNS) % TURNS; };
  lines.forEach((l, j) => { const turn = heading(l), len = Math.hypot(l.b[0] - l.a[0], l.b[2] - l.a[2]); l.flags.forEach(([t, wide, col], i) => { c.set(col); all.push({ x: l.a[0] + (l.b[0] - l.a[0]) * t, z: l.a[2] + (l.b[2] - l.a[2]) * t, row: (l.shape * TURNS + turn) * KINDS + (i * 3 + j) % KINDS, a: [...l.a, t], b: [...l.b, wide], t: [SHAPES[l.shape].w, 0, l.sag, j], c: [c.r, c.g, c.b], len }); }); });
  // the places of a flag's points, and of a cord's
  const sheet = step => { const g = new THREE.InstancedBufferGeometry(), p = [], I = [], n = (N - 1) / step + 1; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) p.push(k * step, r * step, 0); for (let r = 0; r + 1 < n; r++) for (let k = 0; k + 1 < n; k++) { const a = r * n + k; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); g.setIndex(I); return g; };
  const rope = () => { const g = new THREE.InstancedBufferGeometry(), p = [], I = [], M = 16; for (let i = 0; i <= M; i++) for (let k = 0; k < 3; k++) p.push(i / M, Math.cos(k * 2.0944), Math.sin(k * 2.0944)); for (let i = 0; i < M; i++) for (let k = 0; k < 3; k++) { const a = i * 3 + k, b = i * 3 + (k + 1) % 3; I.push(a, b, a + 3, b, b + 3, a + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map(() => 1), 3)); g.setIndex(I); return g; };
  const mesh = (g, n, body) => { for (const [k, s] of [['aA', 4], ['aB', 4], ['aT', 4], ['color', 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage)); const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .85 }), body, tex)); m.customDepthMaterial = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), body, tex); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.instanceCount = 0; group.add(m); return m; };
  const fine = mesh(sheet(1), all.length, FLAG), plain = mesh(sheet(2), all.length, FLAG), cords = mesh(rope(), lines.length, LINE);
  const fill = (m, l) => { const a = m.geometry.attributes; l.forEach((o, i) => { a.aA.array.set(o.a, i * 4); a.aB.array.set(o.b, i * 4); a.aT.array.set([o.t[0], o.row ?? 0, o.t[2], o.t[3]], i * 4); a.color.array.set(o.c, i * 3); }); for (const k of ['aA', 'aB', 'aT', 'color']) a[k].needsUpdate = true; m.geometry.instanceCount = l.length; m.visible = l.length > 0; };
  const ropes = lines.map((l, j) => { c.set(l.col); return { x: (l.a[0] + l.b[0]) / 2, z: (l.a[2] + l.b[2]) / 2, a: [...l.a, 0], b: [...l.b, 1], t: [l.thick, 0, l.sag, j], c: [c.r, c.g, c.b] }; });
  let X = 1e9, Z = 1e9; const angle = 2 * Math.PI / TURNS, put = r => { const p = pieces[r].at; for (let i = 0; i < POINTS; i++) { const o = (r * POINTS + i) * 4; data[o] = p[i * 3]; data[o + 1] = p[i * 3 + 1]; data[o + 2] = p[i * 3 + 2]; } };
  return { group, tick(dt, cam) {
    const x = cam.position.x, z = cam.position.z;
    if (Math.hypot(x - X, z - Z) > 7) { X = x; Z = z; const near = [], far = []; used.clear(); for (const o of all) { const d = Math.hypot(o.x - x, o.z - z); if (d > SEEN * further) continue; (d < FINE * further && !lean.on ? near : far).push(o); if (d < ALIVE * further || !pieces[o.row]) used.add(o.row); /* further off they keep the shape they have */ } fill(fine, near); fill(plain, far); fill(cords, ropes.filter(o => Math.hypot(o.x - x, o.z - z) < SEEN * further)); }
    if (!used.size) return; const w = W.wWind.value;
    for (const r of used) { const kind = r % KINDS, turn = (r / KINDS | 0) % TURNS, s = SHAPES[r / KINDS / TURNS | 0], fresh = !pieces[r], p = pieces[r] ||= cloth(s.w, s.h, s.tip, r * 1.37 + 1), v = .4 + 6.4 * gustAt(X + kind * 19, Z + kind * 31), a = turn * angle, ex = Math.cos(a), ez = Math.sin(a), wx = v * (w.x * ex + w.y * ez), wz = v * (-w.x * ez + w.y * ex); if (fresh) for (let i = 0; i < 40; i++) p.tick(1 / 60, wx, wz); /* not flat when first seen */ p.tick(dt, wx, wz); put(r); }
    tex.value.needsUpdate = true;
  } };
}
