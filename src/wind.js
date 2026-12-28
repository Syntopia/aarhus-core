// One wind for everything: trees, flags, bunting, awnings, water, loose leaves, rain, smoke and spray all ask it.
// It comes in from the harbour. Gusts are waves of stronger wind that travel over the town, so a tree by the quay bows before one further in.
import * as THREE from 'three';
import { W, WIND, HILL } from './weather.js';
import { far as further } from './lean.js';

const FROM = Math.atan2(.32, -.95), BASE = [.5, .85, .34, .42]; // blows towards this heading; strength for each weather (overcast, rain, clear, clear after rain)
// how hard it blows at a point (three.js x, z), about 0 to 1.3; the same sum stands in WIND (weather.js) for the shaders
export function gustAt(x, z) { const w = W.wWind.value, b = W.wBlow.value, X = x - b.x, Z = z - b.y, a = X * w.x + Z * w.y, c = -X * w.y + Z * w.x; return w.z * (.52 + .33 * Math.sin(a * .06 + 1.6 * Math.sin(c * .037)) + .2 * Math.sin(a * .151 + c * .07 + 2)) * (x > 600 ? 1.3 : x < -200 ? .85 : .85 + .45 * (x + 200) / 800); }
export const speed = () => 1.5 + 8 * W.wWind.value.z; // metres a second

const flags = [], WIND_V = 'uniform float wTime;' + WIND;
// a flag on a pole; at = [x, height of its top, z]. w along the wind, h down the pole
export function flag(at, w, h, mat, group) {
  const g = new THREE.PlaneGeometry(1, 1, 14, 6), m = new THREE.Mesh(g, mat); mat.side = THREE.DoubleSide; m.position.set(...at); m.castShadow = true; m.frustumCulled = false; m.userData = { w, h, rest: g.attributes.uv.array.slice(), k: flags.length * 1.7, p: 0 }; group.add(m); flags.push(m); return m;
}
let T = 0, turn = 0;
export function blow(dt, wx, cam) {
  T += dt; const w = W.wWind.value, want = BASE[wx] * (1 + .28 * Math.sin(T * .071) + .2 * Math.sin(T * .19 + 1)); w.z += (want - w.z) * Math.min(1, dt * .8); turn = FROM + .22 * Math.sin(T * .043) + .1 * Math.sin(T * .127); w.x = Math.cos(turn); w.y = Math.sin(turn); const s = speed(); W.wBlow.value.x += w.x * s * dt; W.wBlow.value.y += w.y * s * dt;
  for (const m of flags) { const d = m.userData, far = Math.hypot(m.position.x - cam.position.x, m.position.z - cam.position.z); if (!(m.visible = far < 420 * further)) continue; const q = Math.min(1.15, gustAt(m.position.x, m.position.z) * 1.7), P = m.geometry.attributes.position; d.p += dt * (3 + 6 * q);
    // in a light wind the cloth hangs down along the pole, in a strong one it stands straight out
    const sag = 1.25 * Math.exp(-q * 2.6), c = Math.cos(sag), n = Math.sin(sag); for (let i = 0; i < P.count; i++) { const u = d.rest[i * 2], v = 1 - d.rest[i * 2 + 1], x = u * d.w, wave = Math.sin(x * 3.1 - d.p + d.k + v * .8) * .5 + Math.sin(x * 5.3 - d.p * 1.6 + v * 2.1) * .22, a = u * (.12 + .10 * d.w) * (.35 + q); P.setXYZ(i, x * c * (1 - .05 * q), -v * d.h - x * n + wave * a * .25, wave * a); } P.needsUpdate = true; m.geometry.computeVertexNormals(); m.rotation.y = -turn + .12 * Math.sin(d.p * .11 + d.k); }
}
// cloth that is fixed at one side: the mesh carries aLoose, 0 where it is held, 1 at the free edge
export function flutter(m, how = .09) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, W); s.vertexShader = 'attribute float aLoose;' + WIND_V + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
{vec3 o=position;
#ifdef USE_INSTANCING
o=(instanceMatrix*vec4(position,1.)).xyz;
#endif
float g=gust(o.xz),f=wTime*(5.+how(o))+dot(o,vec3(2.3,1.1,1.9));transformed+=aLoose*g*${how.toFixed(3)}*vec3(wWind.x*(1.+.8*sin(f)),.55+.6*sin(f*1.3),wWind.y*(1.+.8*sin(f)));}`.replace('how(o)', 'sin(dot(floor(o*.5),vec3(1.,3.,7.)))')); };
  const id = 'flutter' + how; m.onBeforeCompile.toString = () => id; m.customProgramCacheKey = () => id; return m;
}
// a few leaves that the wind carries along the ground, always round the camera
export function drift(n = 420) {
  const g = new THREE.InstancedBufferGeometry(), r = new Float32Array(n * 4).map(() => Math.random()); g.setAttribute('position', new THREE.Float32BufferAttribute([-.7, 0, 0, 0, .12, .42, .75, .05, 0, 0, .02, -.42], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: W, vertexShader: `attribute vec4 aR;varying vec3 vC;uniform float wTime,wLit,wNight,wWet;uniform sampler2D wField;uniform vec4 wFrame;${HILL}${WIND}
void main(){float box=46.;vec2 p=aR.xy*box+wBlow*(.35+.4*aR.z);p=mod(p-cameraPosition.xz,box)-box*.5+cameraPosition.xz;float g=gust(p),t=wTime*(1.5+2.*aR.w)+aR.z*40.;p+=vec2(sin(t*.7),cos(t*.6))*.35;
float d=texture2D(wField,(p-wFrame.xy)/vec2(wFrame.z,-wFrame.w)).r*15.94-8.,e=length(p-cameraPosition.xz),up=max(0.,sin(t*.53+aR.x*6.))*g*g*(.5+1.6*aR.w*aR.w)*(1.-.75*wWet);
float s=(.05+.05*aR.w)*step(.25,d)*step(aR.z,.15+g*.9)*smoothstep(23.,15.,e),a=t*2.,b=t*1.3*min(1.,up*4.);vec3 q=position*s;q=vec3(q.x*cos(a)+q.z*sin(a),q.y,q.z*cos(a)-q.x*sin(a));q.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*q.yz;
vC=mix(vec3(.30,.19,.045),mix(vec3(.17,.08,.02),vec3(.36,.29,.07),aR.x),aR.y)*(.12+.88*wLit)*(1.-.35*wWet);gl_Position=projectionMatrix*viewMatrix*vec4(p.x+q.x,wG(p)+.14+up+q.y,p.y+q.z,1.);}`,
    fragmentShader: `varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = false; return m;
}
