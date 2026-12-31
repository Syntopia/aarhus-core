// Endless Connection (Jeppe Hein, 2018), the fountain on Bassin 7's southern side: three oval rings laid through each other in the paving, and walls of thin jets that rise, sink and open, so that rooms of water come and go.
// Place, size and the way the ovals lie are read on the aerial photo; heights and spacing are judged from four pictures from the user. The order in which the walls rise is by rule. One can walk through it.
import * as THREE from 'three';
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, face, rnd, tools } from './marks/kit.js';

export const RINGS = [0, 1, 2].map(i => { const a = .35 + i * Math.PI / 3 * 2; return { c: [405 + 2.6 * Math.cos(a), 66 + 2.6 * Math.sin(a)], a: a + Math.PI / 2, x: 6, y: 4.7 }; });
const on = (r, s, d = 0) => { const c = Math.cos(s) * (r.x + d), q = Math.sin(s) * (r.y + d), C = Math.cos(r.a), S = Math.sin(r.a); return [r.c[0] + c * C - q * S, r.c[1] + c * S + q * C]; };
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), y = .13, jets = [], N = 72;
  t.slabOf(t.circle([405, 66], 10.4, 40), .1, y, '#34373a', L.asphalt);
  RINGS.forEach((r, j) => { for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, q = (p, h) => V(p, y + h), h = .006 + j * .004; face(shop.pen, q(on(r, a, .48), h), q(on(r, b, .48), h), q(on(r, b, -.48), h), q(on(r, a, -.48), h), hex(i % 6 ? '#74776f' : '#5d605a'), L.metal); face(shop.pen, q(on(r, a, .06), h + .014), q(on(r, b, .06), h + .014), q(on(r, b, -.06), h + .014), q(on(r, a, -.06), h + .014), hex('#d9d9d2'), L.smooth); }
    const m = 230; for (let i = 0; i < m; i++) { const s = i / m * Math.PI * 2; jets.push([...on(r, s), Math.floor(i / m * 6) + j * 6, rnd(i, j)]); } });
  // a jet: a thin column with a loose crown of drops; the shader sets its height
  const P = [], col = (x, z, w, y0, y1, q = .6) => { for (const [dx, dz] of [[w, 0], [0, w]]) P.push(x - dx, y0, z - dz, x + dx, y0, z + dz, x + dx * q, y1, z + dz * q, x - dx, y0, z - dz, x + dx * q, y1, z + dz * q, x - dx * q, y1, z - dz * q); }; col(0, 0, .013, 0, .5, 2.4); col(0, 0, .031, .5, .96, 1.7); for (let i = 0; i < 9; i++) { const h = .55 + .5 * rnd(i, 3); col((rnd(i, 1) - .5) * .16 * h, (rnd(i, 2) - .5) * .16 * h, .012 + .01 * rnd(i, 5), h, h + .035); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aJet', new THREE.InstancedBufferAttribute(new Float32Array(jets.flat()), 4)); g.instanceCount = jets.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(405, 1, -66), 12);
  const time = { value: 0 }, m = new THREE.ShaderMaterial({ uniforms: { t: time, dark: { value: 0 } }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec4 aJet; uniform float t; varying float h; varying float on; varying float r; varying float T; void main() { r = aJet.w; T = t; float s = aJet.z, w = sin(t * .32 + s * 1.05) * .75 + sin(t * .13 + floor(s / 6.) * 2.1) * .55; float H = mix(.35, 2.35, smoothstep(.25, .9, w)) * smoothstep(-.55, -.2, w); H *= .8 + .28 * aJet.w + .07 * sin(t * 7. + aJet.w * 40.); on = step(.05, H); vec3 p = position; p.xz *= .7 + H * .5; float up = p.y * H; if (p.y > .5) p.xz += .03 * vec2(sin(t * 13. + aJet.w * 70. + p.y * 9.), cos(t * 11. + aJet.w * 50.)); h = p.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(aJet.x + p.x, .14 + up, -aJet.y + p.z, 1.); }',
    fragmentShader: 'varying float h; varying float on; varying float r; varying float T; uniform float dark; void main() { if (on < .5) discard; vec3 c = mix(vec3(.93, .96, 1.), vec3(.42, .5, .6), dark); gl_FragColor = vec4(c * c, mix(.34, .62, smoothstep(.1, .8, h)) * (.55 + .45 * sin(h * 26. - T * 19. + r * 60.)) * (1. - .55 * smoothstep(.8, 1.05, h))); }' });
  const water = new THREE.Mesh(g, m); water.frustumCulled = true; water.name = 'jets'; shop.group.add(water);
  // the long white bench that winds beside it
  { const l = Array.from({ length: 15 }, (_, i) => { const s = i / 14; return [412.4 + s * 5.2 + Math.sin(s * 6.28) * .9, 77.4 - s * 7.2 + Math.sin(s * 6.28) * .9]; }); for (let i = 0; i < 14; i++) { const k = t.kit(l[i], l[i + 1]); k.box(-.02, k.L + .02, .42, .52, -.24, .24, hex('#e6e6e0'), L.smooth); if (i % 2 === 0) k.box(.1, .24, .1, .42, -.16, .16, hex('#c9c9c3'), L.smooth); t.stop(...l[i], .35); } }
  const done = shop.finish(mat, 64), tick = done.tick; yield { ...done, tick() { tick(); time.value = performance.now() / 1000 % 3600; m.uniforms.dark.value = night.value; }, lamps: [] };
}
