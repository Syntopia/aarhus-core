// Street trees: a stem that runs on through the crown, branches all the way up it, and leaves in clumps at their ends, so the crown has lumps, gaps and shade inside, and light comes through it.
// Leaves keep their real size: tall trees get more of them, not bigger ones. Forward is up. Shapes are from general knowledge of the kinds, by rule.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash } from './textures.js';
import { W, WIND } from './weather.js';
// w = radius of the crown and base = where it begins, both as a share of the height; full = how broad it stays towards the top (small: broad), rise = how steeply the branches go, droop = hanging outer twigs, limbs = branches on the stem, fill = leaves per twig, sprite = tile of the leaf sheet
export const KINDS = [
  { name: 'lime', H: 9.4, w: .33, base: .42, full: .62, rise: [.35, 1.15], droop: .16, limbs: 14, fill: 7.4, sprite: 0, hue: .222, bark: '#5f574c', big: false },
  { name: 'maple', H: 9.2, w: .42, base: .43, full: .42, rise: [.3, 1.0], droop: .05, limbs: 13, fill: 8, sprite: 1, hue: .21, bark: '#6b6255', big: false },
  { name: 'birch', H: 10.2, w: .25, base: .40, full: .6, rise: [.7, 1.25], droop: .5, limbs: 15, fill: 5.6, sprite: 2, hue: .205, bark: '#b9b6ac', big: false },
  { name: 'big lime', H: 16.3, w: .34, base: .35, full: .55, rise: [.3, 1.15], droop: .16, limbs: 17, fill: 11, sprite: 0, hue: .226, bark: '#5f574c', big: true },
  { name: 'plane', H: 16.4, w: .42, base: .35, full: .4, rise: [.3, 1.0], droop: .08, limbs: 15, fill: 11, sprite: 1, hue: .215, bark: '#7d7867', big: true },
];
export function leafSheet() { // four tiles: loose bunches of lime, maple and birch leaves, and one thin one. The lower leaves are darker, the upper ones catch the light
  const N = 1024, T = N / 2, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  for (let t = 0; t < 4; t++) {
    g.save(); g.beginPath(); g.rect((t & 1) * T, (t >> 1) * T, T, T); g.clip(); g.translate((t & 1) * T + T / 2, (t >> 1) * T + T / 2); const size = [40, 46, 27, 36][t], many = [215, 165, 400, 125][t], H = (i, j) => hash(t * 1000 + i, j);
    // seven small bunches round the middle, on twigs
    const heart = Array.from({ length: 8 }, (_, i) => { const a = i * 2.4 + H(i, 1), d = i ? T * (.13 + .19 * H(i, 2)) : 0; return [Math.cos(a) * d, Math.sin(a) * d, T * (.085 + .06 * H(i, 3))]; }); g.strokeStyle = t === 2 ? '#4a3b30' : '#55503a'; for (const [x, y] of heart) { g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(x * .6 - y * .2, y * .6 + x * .2, x * 1.25, y * 1.25); g.stroke(); }
    for (let i = 0; i < many; i++) { const front = i / many, [hx, hy, hr] = heart[Math.floor(H(i, 4) * 8)], a = H(i, 5) * 6.283, d = hr * Math.sqrt(H(i, 6)) * 1.35, x = hx + Math.cos(a) * d, y = hy + Math.sin(a) * d; if (Math.hypot(x, y) > T * .43) continue;
      const l = size * (.72 + .5 * H(i, 7)), b = Math.atan2(y - hy * .6, x - hx * .6) + (H(i, 8) - .5) * 1.9, wide = l * (t === 1 ? .5 : t === 2 ? .4 : .47) * (.5 + .55 * H(i, 9)), light = 21 + 21 * front + 13 * H(i, 10) * front; g.save(); g.translate(x, y); g.rotate(b); g.fillStyle = `hsl(${74 + 20 * H(i, 11) - 6 * front} ${36 + 14 * H(i, 12)}% ${light}%)`; g.beginPath(); g.moveTo(0, 0);
      if (t === 1) { for (const [u, v] of [[.2, .55], [.42, .5], [.38, 1], [.62, .62], [.78, .66], [1.05, 0], [.78, -.66], [.62, -.62], [.38, -1], [.42, -.5], [.2, -.55]]) g.lineTo(u * l, v * wide); } else { g.bezierCurveTo(l * .05, -wide * 1.1, l * .55, -wide, l, 0); g.bezierCurveTo(l * .55, wide, l * .05, wide * 1.1, 0, 0); }
      g.fill(); g.strokeStyle = `hsl(72 34% ${light + 11}% / .55)`; g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .9, 0); g.stroke(); g.restore(); }
    g.restore();
  }
  // under the transparent parts lies the same green, so edges do not turn dark in the distance
  const d = g.getImageData(0, 0, N, N); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) { d.data[i] = 92; d.data[i + 1] = 110; d.data[i + 2] = 40; } g.putImageData(d, 0, 0); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x;
}
export function treeModel(kind, seed) {
  const K = KINDS[kind], clumps = [], ends = [], fine = [], coarse = [], R = (k, j = 0) => hash(seed, k, j), h0 = K.base * K.H, high = K.H * .95, thick = K.H * .0155;
  // the stem: a little crooked, thinner upwards
  const lean = [(R(1) - .5) * .5, (R(2) - .5) * .5], stem = y => { const t = Math.max(0, y) / K.H; return [lean[0] * t * 2 * K.w + .09 * Math.sin(t * 9 + seed) * t * K.H * .12, y, lean[1] * t * 2 * K.w + .09 * Math.cos(t * 8 + seed * 2) * t * K.H * .12]; }, girth = y => thick * (1 - .9 * Math.max(0, y) / K.H) + (y < .5 ? thick * .35 * (1 - Math.max(0, y) / .5) : 0);
  const steps = [-.1, .45, h0 * .8, h0 + (high - h0) * .3, h0 + (high - h0) * .62, high]; for (let i = 0; i + 1 < steps.length; i++) fine.push([stem(steps[i]), stem(steps[i + 1]), girth(steps[i]), girth(steps[i + 1]), 8 - i]); for (const [a, b] of [[-.1, h0], [h0, high]]) coarse.push([stem(a), stem(b), girth(a + .3), girth(b), 5]);
  const go = (a, az, el, l) => [a[0] + Math.cos(az) * Math.cos(el) * l, a[1] + Math.sin(el) * l, a[2] + Math.sin(az) * Math.cos(el) * l], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (let i = 0; i < K.limbs; i++) { const t = (i + .6 * R(i, 1)) / K.limbs, az = i * 2.4 + (R(i, 2) - .5) * .9, el = K.rise[0] + (K.rise[1] - K.rise[0]) * t ** 1.3 + (R(i, 3) - .5) * .25, far = K.w * K.H * (1 - t) ** K.full * Math.min(1, (t + .3) / .45) ** .6 * (.72 + .42 * R(i, 4)), a = stem(h0 * .86 + (high - h0 * .86) * t * .9), l = Math.min(far / Math.max(.45, Math.cos(el)), (K.H * .97 - a[1]) / Math.sin(el)), m = go(a, az, el, l * .5), b = go(m, az + (R(i, 5) - .5) * .5, el * .75 - K.droop, l * .5), g = girth(a[1]) * (.42 + .2 * R(i, 6));
    fine.push([a, m, g, g * .62, 4], [m, b, g * .62, g * .2, 3]); coarse.push([a, mix(m, b, .7), g, g * .3, 3]); const own = clumps.length; clumps.push({ c: b, shade: .84 + .3 * R(i, 7) }); ends.push([b, own, 1]);
    for (let j = 0; j < 3; j++) { const s = j < 2 ? mix(m, b, .15 + .5 * j) : mix(a, m, .72), turn = (j % 2 ? 1 : -1) * (.65 + .5 * R(i, 10 + j)), z = l * (.34 + .16 * R(i, 14 + j)), e = go(s, az + turn, el * .6 + (R(i, 18 + j) - .4) * .7 - K.droop * .7, z), k = clumps.length; clumps.push({ c: e, shade: .8 + .34 * R(i, 22 + j) }); fine.push([s, e, g * .36, g * .12, 3]); ends.push([e, k, 1], [mix(s, e, .55), k, .55]); } }
  { const e = stem(high), k = clumps.length; clumps.push({ c: e, shade: 1.05 }); ends.push([e, k, 1.1], [stem(high - .06 * K.H), k, .8]); }
  const k = 1, up = new THREE.Vector3(0, 1, 0), limbs = l => mergeGeometries(l.map(([a, b, r0, r1, sides]) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length(), g = new THREE.CylinderGeometry(r1, r0, len * 1.03, sides, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())).translate(...A.add(B).multiplyScalar(.5).toArray()).toNonIndexed(), c = new THREE.Color(r0 < .05 && kind === 2 ? '#574c43' : K.bark), n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); return g; }));
  let lo = 1e9, hi = 0, wide = 0; for (const [e] of ends) { lo = Math.min(lo, e[1]); hi = Math.max(hi, e[1]); wide = Math.max(wide, Math.hypot(e[0], e[2])); } const mid = new THREE.Vector3(0, lo + (hi - lo) * .42, 0), half = (hi - lo) / 2 + .6;
  const pos = [], nor = [], uv = [], col = [], tile = [[0, 1], [1, 1], [0, 0], [1, 0]], u = new THREE.Vector3(), w = new THREE.Vector3(), out = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3();
  ends.forEach(([e, m, much], i) => { const home = clumps[m], count = Math.round(K.fill * much * (.7 + .6 * hash(i, seed, 1))); for (let j = 0; j < count; j++) { const h = (a) => hash(i * 7 + a, j, seed), s = .42 + .3 * h(1), spread = K.big ? 1.15 : .7; c.set(e[0] * k + (h(2) - .5) * spread * 1.5, e[1] * k + (h(3) - .5) * spread - K.droop * .5 * h(9), e[2] * k + (h(4) - .5) * spread * 1.5);
    p.set(...home.c).multiplyScalar(k); out.copy(c).sub(mid); const deep = Math.min(1, Math.hypot(out.x / (wide + .3), out.y / half, out.z / (wide + .3))), low = Math.max(0, Math.min(1, (c.y - lo) / (hi - lo + .1))), shade = home.shade * (.46 + .54 * deep ** 1.4) * (.74 + .26 * low); out.normalize(); u.set(h(5) - .5, (h(6) - .5) * .8, h(7) - .5).normalize(); w.set(h(8) - .5, h(10) - .5 - K.droop, h(11) - .5).cross(u).normalize(); const [tx, ty] = tile[h(12) < .25 ? 3 : K.sprite];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const x = c.x + (u.x * a + w.x * b) * s, y = c.y + (u.y * a + w.y * b) * s, z = c.z + (u.z * a + w.z * b) * s; n.set(x, y, z).sub(p).normalize().multiplyScalar(.75).add(out).setY(n.y + .25).normalize(); pos.push(x, y, z); nor.push(n.x, n.y, n.z); uv.push((tx + a / 2 + .5) / 2, (ty + b / 2 + .5) / 2); col.push(shade, shade, shade); } } });
  const leaves = new THREE.BufferGeometry(); for (const [name, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) leaves.setAttribute(name, new THREE.Float32BufferAttribute(a, s)); leaves.computeBoundingBox(); // for the distance: no twigs, and half the leaves drawn larger
  const thin = (every, larger) => { const lite = new THREE.BufferGeometry(), keep = []; for (let i = 0; i < pos.length / 18; i += every) keep.push(i); for (const [name, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) { const b = keep.flatMap(i => a.slice(i * 6 * s, (i + 1) * 6 * s)); if (name === 'position') for (let i = 0; i < b.length; i += 18) for (let k = 0; k < 3; k++) { const m = (b[i + k] + b[i + 6 + k]) / 2; for (let j = 0; j < 6; j++) b[i + j * 3 + k] = m + (b[i + j * 3 + k] - m) * larger; } lite.setAttribute(name, new THREE.Float32BufferAttribute(b, s)); } return lite; };
  return { wood: limbs(fine), woodLite: limbs(coarse), leaves, leavesLite: thin(2, 1.38), leavesFar: thin(5, 2.1), top: leaves.boundingBox.max.y, big: K.big, hue: K.hue };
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
let last = null; export const leafOf = () => last; // the one the town's trees use, for others who want leaves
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
  m.userData.shared = true; last = m; return m;
}
