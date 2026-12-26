// Street trees: a branching skeleton with leaves in clumps, so the crown has lumps, gaps and shade inside, and light comes through it.
// Leaves keep their real size: tall trees get more of them, not bigger ones. Forward is up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash } from './textures.js';
import { W, WIND } from './weather.js';
// w = width of the crown, up = how steeply branches rise, droop = hanging outer twigs, fill = leaves per twig, sprite = row of the leaf sheet
export const KINDS = [
  { name: 'lime', H: 9, w: .82, up: .34, droop: .1, fill: 5, sprite: 0, hue: .222, bark: '#5b5247', big: false },
  { name: 'maple', H: 9, w: 1.12, up: .2, droop: 0, fill: 5, sprite: 1, hue: .21, bark: '#655c50', big: false },
  { name: 'birch', H: 10, w: .62, up: .5, droop: .5, fill: 4, sprite: 2, hue: .205, bark: '#b9b6ac', big: false },
  { name: 'big lime', H: 16, w: .86, up: .32, droop: .12, fill: 9, sprite: 0, hue: .226, bark: '#5b5247', big: true },
  { name: 'plane', H: 16, w: 1.08, up: .16, droop: .05, fill: 8, sprite: 1, hue: .215, bark: '#7d7867', big: true },
];
export function leafSheet() { // four tiles: leafy twigs of lime, maple and birch, and one loose spray
  const N = 1024, T = N / 2, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  for (let t = 0; t < 4; t++) {
    g.save(); g.beginPath(); g.rect((t & 1) * T, (t >> 1) * T, T, T); g.clip(); g.translate((t & 1) * T + T / 2, (t >> 1) * T + T / 2); const size = [17, 21, 11, 15][t], twigs = [15, 13, 19, 13][t];
    for (let layer = 0; layer < 3; layer++) for (let i = 0; i < twigs; i++) {
      const id = t * 1000 + layer * 100 + i, a0 = (i + hash(id, 1)) / twigs * 6.283, len = T * (.24 + .2 * hash(id, 2)), bend = (hash(id, 3) - .5) * 1.1, start = T * .1 * hash(id, 4); let x = Math.cos(a0) * start, y = Math.sin(a0) * start, a = a0; const steps = Math.round(len / (size * .72));
      g.strokeStyle = t === 2 ? '#4a3b30' : '#4c4a2c'; g.lineWidth = 1.6; for (let k = 0; k < steps; k++) { const nx = x + Math.cos(a) * size * .72, ny = y + Math.sin(a) * size * .72; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += bend / steps + (hash(id, k, 5) - .5) * .25;
        for (const s of [-1, 1]) { if (hash(id, k, 6 + s) < .14 || Math.hypot(x, y) > T * .455) continue; const l = size * (.62 + .5 * hash(id, k, 8 + s)), b = a + s * (.75 + .6 * hash(id, k, 10 + s)), wide = l * (t === 1 ? .52 : t === 2 ? .42 : .44) * (.55 + .5 * hash(id, k, 12 + s)), light = 25 + layer * 6 + 11 * hash(id, k, 14 + s); g.save(); g.translate(x, y); g.rotate(b); g.fillStyle = `hsl(${78 + 17 * hash(id, k, 16 + s)} ${29 + 12 * hash(id, k, 18 + s)}% ${light}%)`; g.beginPath(); g.moveTo(0, 0);
          if (t === 1) { for (const [u, v] of [[.2, .55], [.42, .5], [.38, 1], [.62, .62], [.78, .66], [1.05, 0], [.78, -.66], [.62, -.62], [.38, -1], [.42, -.5], [.2, -.55]]) g.lineTo(u * l, v * wide); } else { g.quadraticCurveTo(l * .3, -wide * 1.25, l, 0); g.quadraticCurveTo(l * .3, wide * 1.25, 0, 0); }
          g.fill(); g.strokeStyle = `hsl(80 30% ${light + 12}% / .6)`; g.lineWidth = .8; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .9, 0); g.stroke(); g.restore(); } }
    }
    g.restore();
  }
  // under the transparent parts lies the same green, so edges do not turn dark in the distance
  const d = g.getImageData(0, 0, N, N); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) { d.data[i] = 88; d.data[i + 1] = 108; d.data[i + 2] = 42; } g.putImageData(d, 0, 0); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x;
}
export function treeModel(kind, seed) {
  const K = KINDS[kind], tubes = [], clumps = [], ends = [], R = (k, j = 0) => hash(seed, k, j); let q = 0, top = 0;
  const grow = (a, dir, len, r, lvl, clump) => { const D = new THREE.Vector3(...dir), b = a.map((v, i) => v + dir[i] * len * (i === 1 ? 1 : lvl ? K.w : 1)); tubes.push([a, b, r, lvl]); top = Math.max(top, b[1]);
    if (lvl === 2) { clump = clumps.length; clumps.push({ c: b, shade: .8 + .32 * R(q, 5) }); } if (lvl > 1) ends.push([b, clump, 1], [a.map((v, i) => (v + b[i]) / 2), clump, .7]); if (lvl === 3) return;
    const n = lvl ? 3 : 5; for (let i = 0; i < n; i++) { q++; const t = i / n * 6.28 + R(q) * 1.4 + lvl, e = (lvl ? .5 + .45 * R(q, 1) : .55 + .32 * R(q, 1)), d = new THREE.Vector3(D.x + Math.cos(t) * e, D.y * .8 + K.up - (lvl > 1 ? K.droop * 1.6 : 0), D.z + Math.sin(t) * e).normalize(); grow(b, d.toArray(), len * (lvl ? .68 : .62) * (.8 + .4 * R(q, 2)), r * .55, lvl + 1, clump); }
    if (!lvl) grow(b, [R(9) * .24 - .12, .98, R(8) * .24 - .12], len * (.7 + K.up * .5), r * .72, 1); };
  grow([0, -.1, 0], [0, 1, 0], 3, .17, 0);
  const k = K.H / (top + .5), up = new THREE.Vector3(0, 1, 0), limbs = l => mergeGeometries(l.map(([a, b, r, l]) => { const A = new THREE.Vector3(...a).multiplyScalar(k), B = new THREE.Vector3(...b).multiplyScalar(k), d = B.clone().sub(A), len = d.length(), g = new THREE.CylinderGeometry(r * .66 * k, r * k * (l ? 1 : 1.12), len * 1.02, [9, 6, 4, 3][l], 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())).translate(...A.add(B).multiplyScalar(.5).toArray()).toNonIndexed(), c = new THREE.Color(l > 1 && kind === 2 ? '#574c43' : K.bark), n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); return g; }));
  let lo = 1e9, hi = 0, wide = 0; for (const [e] of ends) { lo = Math.min(lo, e[1] * k); hi = Math.max(hi, e[1] * k); wide = Math.max(wide, Math.hypot(e[0], e[2]) * k); } const mid = new THREE.Vector3(0, lo + (hi - lo) * .42, 0), half = (hi - lo) / 2 + .6;
  const pos = [], nor = [], uv = [], col = [], tile = [[0, 1], [1, 1], [0, 0], [1, 0]], u = new THREE.Vector3(), w = new THREE.Vector3(), out = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3();
  ends.forEach(([e, m, much], i) => { const home = clumps[m], count = Math.round(K.fill * much * (.7 + .6 * hash(i, seed, 1))); for (let j = 0; j < count; j++) { const h = (a) => hash(i * 7 + a, j, seed), s = .42 + .3 * h(1), spread = K.big ? 1.25 : .72; c.set(e[0] * k + (h(2) - .5) * spread * 1.5, e[1] * k + (h(3) - .5) * spread - K.droop * .5 * h(9), e[2] * k + (h(4) - .5) * spread * 1.5);
    p.set(...home.c).multiplyScalar(k); out.copy(c).sub(mid); const deep = Math.min(1, Math.hypot(out.x / (wide + .3), out.y / half, out.z / (wide + .3))), low = Math.max(0, Math.min(1, (c.y - lo) / (hi - lo + .1))), shade = home.shade * (.42 + .58 * deep ** 1.5) * (.72 + .28 * low); out.normalize(); u.set(h(5) - .5, (h(6) - .5) * .8, h(7) - .5).normalize(); w.set(h(8) - .5, h(10) - .5 - K.droop, h(11) - .5).cross(u).normalize(); const [tx, ty] = tile[h(12) < .25 ? 3 : K.sprite];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const x = c.x + (u.x * a + w.x * b) * s, y = c.y + (u.y * a + w.y * b) * s, z = c.z + (u.z * a + w.z * b) * s; n.set(x, y, z).sub(p).normalize().multiplyScalar(.75).add(out).setY(n.y + .25).normalize(); pos.push(x, y, z); nor.push(n.x, n.y, n.z); uv.push((tx + a / 2 + .5) / 2, (ty + b / 2 + .5) / 2); col.push(shade, shade, shade); } } });
  const leaves = new THREE.BufferGeometry(); for (const [name, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) leaves.setAttribute(name, new THREE.Float32BufferAttribute(a, s)); leaves.computeBoundingBox(); // for the distance: no twigs, and half the leaves drawn larger
  const thin = (every, larger) => { const lite = new THREE.BufferGeometry(), keep = []; for (let i = 0; i < pos.length / 18; i += every) keep.push(i); for (const [name, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) { const b = keep.flatMap(i => a.slice(i * 6 * s, (i + 1) * 6 * s)); if (name === 'position') for (let i = 0; i < b.length; i += 18) for (let k = 0; k < 3; k++) { const m = (b[i + k] + b[i + 6 + k]) / 2; for (let j = 0; j < 6; j++) b[i + j * 3 + k] = m + (b[i + j * 3 + k] - m) * larger; } lite.setAttribute(name, new THREE.Float32BufferAttribute(b, s)); } return lite; };
  return { wood: limbs(tubes), woodLite: limbs(tubes.filter(t => t[3] < 2)), leaves, leavesLite: thin(2, 1.38), leavesFar: thin(5, 2.1), top: leaves.boundingBox.max.y, big: K.big, hue: K.hue };
}
export function barkMaterial(uTime) { // furrows on dark trunks, dashes across the pale birch
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  m.onBeforeCompile = s => { s.uniforms.uTime = uTime; Object.assign(s.uniforms, W); s.vertexShader = 'uniform float uTime;varying vec3 vB,vBn;\n' + WIND + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;vBn=normal;' + LEAN);
    s.fragmentShader = 'varying vec3 vB,vBn;float bh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bh(i),bh(i+vec2(1,0)),f.x),mix(bh(i+vec2(0,1)),bh(i+vec2(1,1)),f.x),f.y);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{float a=atan(vBn.z,vBn.x)*3.;if(vColor.r>.35){float d=smoothstep(.62,.74,bn(vec2(a*.9,vB.y*17.))*.7+bn(vec2(a*3.,vB.y*5.))*.3);diffuseColor.rgb*=mix(.92+.16*bn(vec2(a,vB.y*2.)),.16,d);diffuseColor.rgb*=mix(.35,1.,smoothstep(.1,1.1,vB.y+bn(vec2(a,2.))*.5));}
else{float f=bn(vec2(a*2.6+bn(vec2(a,vB.y*2.))*1.4,vB.y*2.2));diffuseColor.rgb*=.5+.85*f;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.085,.035),.4*smoothstep(.5,.75,bn(vec2(a*.8,vB.y*1.3)))*smoothstep(3.,.3,vB.y));}}`); }; return m;
}
// the whole tree leans with the gusts, trunk and leaves by the same amount
const LEAN = `vec3 o=instanceMatrix[3].xyz;float gu=gust(o.xz);{vec3 w=vec3(wWind.x,0.,wWind.y),d=vec3(dot(instanceMatrix[0].xyz,w),0.,dot(instanceMatrix[2].xyz,w));transformed+=normalize(d+1e-5)*gu*position.y*position.y*.0034*(1.+.35*sin(uTime*1.9+o.x*.7));}`;
export function leafMaterial(uTime) {
  const m = new THREE.MeshStandardMaterial({ map: leafSheet(), alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .62 });
  m.onBeforeCompile = s => { s.uniforms.uTime = uTime; Object.assign(s.uniforms, W);
    s.vertexShader = 'uniform float uTime;\n' + WIND + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
${LEAN}transformed+=vec3(sin(uTime*1.3+o.x+position.y*.8+position.x),.3*sin(uTime*2.1+position.z*2.),cos(uTime*1.1+o.z+position.x))*(.018+.10*gu)*smoothstep(2.,8.,position.y);transformed+=(.006+.026*gu)*sin(uTime*vec3(5.1,6.3,4.7)+position.zxy*9.+o.x);`);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{vec2 a=dFdx(vMapUv)*1024.,b=dFdy(vMapUv)*1024.;diffuseColor.a*=1.+.30*max(0.,.5*log2(max(dot(a,a),dot(b,b))+1e-6));}`) // small in the picture: keep the crown as dense as it is up close
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor*=.35;material.specularF90=.12;') // leaves are waxy, not glossy: no white glare against the sun
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{float open=smoothstep(.25,.95,vColor.r);vec3 thin=diffuseColor.rgb*vec3(1.25,1.35,.45);reflectedLight.indirectDiffuse+=reflectedLight.indirectDiffuse*vec3(.45,.60,.05)*open;reflectedLight.indirectSpecular*=.3;reflectedLight.directSpecular*=.4;
#if NUM_DIR_LIGHTS>0
vec3 L=directionalLights[0].direction;float through=.30*max(0.,dot(-normal,L))+.55*pow(max(0.,dot(-geometryViewDir,L)),4.);reflectedLight.directDiffuse+=thin*directionalLights[0].color*through*(.25+.75*open)*.30;
#endif
}`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a=.3;'); };
  return m;
}
