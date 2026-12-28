// The small things on ordinary roofs: chimney pots, aerials, dishes, vent pipes, roof windows, and smoke from a few chimneys.
// buildings.js decides where they go, this file draws them as instances in cells, so only those near the camera cost anything.
import * as THREE from 'three';
import { C, box, cyl, rod, merge } from './props.js';
import { W, WIND } from './weather.js';
import { far as further } from './lean.js';

// each thing is [x, height, z, angle, tone]; hatches carry a whole matrix instead
const ZINC = '#8b9296', DARK = '#33383a', ALU = '#a9afb1';
const MODELS = {
  pot: () => merge([C(new THREE.CylinderGeometry(.10, .13, .42, 10, 1, true).translate(0, .21, 0), '#a5563c'), C(new THREE.CylinderGeometry(.125, .125, .05, 10).translate(0, .40, 0), '#a5563c'), C(new THREE.CircleGeometry(.09, 10).rotateX(-Math.PI / 2).translate(0, .435, 0), '#0d0c0b')]),
  // a television aerial on a pole, as they still stand all over the old town
  yagi: () => merge([cyl(.022, .022, 2.5, 0, 0, 0, ALU, 5), rod([-.55, 2.35, 0], [.55, 2.35, 0], .013, ALU, 4), ...[-.5, -.33, -.18, -.02, .14, .3, .46].map((x, i) => rod([x, 2.35, -.30 + i * .025], [x, 2.35, .30 - i * .025], .007, ALU, 3)), rod([0, 1.85, -.42], [0, 1.85, .42], .009, ALU, 3), rod([.18, 1.85, -.36], [.18, 1.85, .36], .009, ALU, 3), rod([-.03, 1.85, 0], [.2, 1.85, 0], .01, ALU, 3)]),
  dish: () => merge([cyl(.02, .02, .9, 0, 0, 0, ALU, 5), C(new THREE.SphereGeometry(.5, 12, 4, 0, 6.2832, 0, .72).scale(1, .55, 1).rotateZ(1.1).translate(-.30, .74, 0), '#c9ccca'), rod([.05, .72, 0], [.42, .98, 0], .01, ALU, 3), box(.1, .07, .07, .43, .98, 0, DARK)]),
  vent: () => merge([cyl(.055, .055, .55, 0, -.1, 0, ZINC, 7), cyl(.085, .085, .06, 0, .43, 0, ZINC, 7)]),
  cowl: () => merge([cyl(.16, .16, .6, 0, 0, 0, ZINC, 10), cyl(.26, .26, .08, 0, .62, 0, ZINC, 10), cyl(.02, .02, .1, .1, .56, 0, DARK, 4)]),
  hatch: () => merge([box(.86, .11, 1.22, 0, .05, 0, '#4b5154'), box(.70, .02, 1.04, 0, .112, .01, '#5f7681'), box(.98, .03, .16, 0, .02, .67, ZINC)]),
  mast: () => merge([cyl(.05, .035, 5.2, 0, 0, 0, ALU, 6), ...[0, 2.1, 4.2].map(a => box(.09, 1.3, .22, Math.cos(a) * .2, 4.2, Math.sin(a) * .2, '#c5c9c9', -a)), ...[0, 2.1, 4.2].map(a => rod([Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1], [0, 2.2, 0], .015, ALU, 4))]),
};
const FAR = { pot: 210, yagi: 260, dish: 230, vent: 130, cowl: 200, hatch: 280, mast: 520 };

export function skyline() {
  const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide }), seen = [], M = new THREE.Matrix4(); let wait = 0; const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), geos = {}, smokes = [];
  // the things of one tile of houses. Gives back what is new
  const add = bits => { const fresh = []; smokes.push(...bits.smoke); wait = 0; fresh.smoke = bits.smoke; for (const k in MODELS) { const l = bits[k], geo = geos[k] ||= MODELS[k](); if (!l.length) continue; { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((b, i) => { m.setMatrixAt(i, b.length === 16 ? M.fromArray(b) : M.compose(p.set(b[0], b[1], b[2]), q.setFromAxisAngle(Y, b[3]), s.setScalar(1))); m.setColorAt(i, c.setScalar(b.length === 16 ? 1 : b[4] ?? 1)); }); m.castShadow = k === 'mast'; m.receiveShadow = false; m.computeBoundingSphere(); seen.push([m, m.boundingSphere, FAR[k]]); group.add(m); fresh.push(m); } } return fresh; };
  // smoke: soft puffs that rise, drift with the wind and thin out. Only the chimneys nearest the camera give any
  const N = 26, PUFFS = 16, g = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(N * PUFFS * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aAt', at); g.setAttribute('aI', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N * PUFFS }, (_, i) => (i % PUFFS) / PUFFS), 1)); g.instanceCount = 0;
  const smoke = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: W, vertexShader: `attribute vec4 aAt;attribute float aI;varying vec2 vQ;varying float vA,vS;uniform float wTime;${WIND}
void main(){float life=7.,a=fract(wTime/life+aI+aAt.w),t=a*life,k=floor(wTime/life+aI+aAt.w)+aAt.w*9.;vec3 p=aAt.xyz;float g=wWind.z;p.xz+=wWind.xy*(.6+3.6*g)*t*(.45+.08*t)+vec2(sin(k*7.+t*.8),cos(k*5.+t*.7))*.09*t;p.y+=(1.15-.55*g)*t*(1.-.04*t);
float r=.16+.26*t;vQ=position.xy;vS=k;vA=smoothstep(0.,.05,a)*pow(1.-a,1.6)*smoothstep(330.,220.,distance(p,cameraPosition));vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*r;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 vQ;varying float vA,vS;uniform vec3 wTop,wLow;uniform float wTime,wNight;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float d=length(vQ),c=n(vQ*1.6+vS*3.7+wTime*.12)*.65+n(vQ*3.7-vS)*.35,a=smoothstep(1.,.15,d+(.5-c)*.9)*vA*.34;if(a<.004)discard;gl_FragColor=vec4(mix(wLow,wTop,.35)*(1.12-.25*c)+wNight*vec3(.02,.014,.008),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); smoke.frustumCulled = false; smoke.renderOrder = 4; group.add(smoke);
  // what add gave back, when its tile goes for good
  const remove = fresh => { for (const m of fresh) { group.remove(m); m.dispose(); const i = seen.findIndex(e => e[0] === m); if (i >= 0) seen.splice(i, 1); } for (const b of fresh.smoke) { const i = smokes.indexOf(b); if (i >= 0) smokes.splice(i, 1); } };
  return { group, add, remove, tick(cam) { if (wait-- > 0) return; wait = 15; const { x, z } = cam.position; for (const [m, b, far] of seen) m.visible = Math.hypot(b.center.x - x, b.center.z - z) - b.radius < far * further;
    const l = smokes.map(b => [Math.hypot(b[0] - x, b[2] - z), b]).filter(b => b[0] < 320).sort((a, b) => a[0] - b[0]).slice(0, N); l.forEach(([, b], i) => { for (let k = 0; k < PUFFS; k++) at.setXYZW(i * PUFFS + k, b[0], b[1], b[2], b[3]); }); at.needsUpdate = true; g.instanceCount = l.length * PUFFS; smoke.visible = l.length > 0; } };
}
