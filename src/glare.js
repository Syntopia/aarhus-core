// The glow round lamps that are meant to be seen: traffic lights and the blue lamps of ambulances and police cars. The lamps themselves keep their colour (much brighter ones only burn out to white);
// the light that spreads in the eye is a soft disc in front of each, turned to the camera, and bloom (look.js) works on top of that.
import * as THREE from 'three';
import { W } from './weather.js';
export function glare(n) {
  const g = new THREE.InstancedBufferGeometry(), inst = (k, name) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const at = inst(4, 'aAt'), col = inst(3, 'aCol'), way = inst(2, 'aWay'); // place and radius; colour; the way it shines (0, 0: all round)
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: W, vertexShader: `attribute vec4 aAt;attribute vec3 aCol;attribute vec2 aWay;varying vec3 vC;varying vec2 vQ;
void main(){vec3 to=cameraPosition-aAt.xyz;float D=length(to);to/=D;float f=dot(aWay,aWay)<.1?1.:smoothstep(.1,.75,dot(normalize(to.xz),aWay));vC=aCol*f*smoothstep(260.,120.,D);vQ=position.xy;
vec4 q=viewMatrix*vec4(aAt.xyz+to*min(.22,D*.3),1.);q.xy+=position.xy*aAt.w*(1.+D*.022);gl_Position=dot(vC,vec3(1.))<.004?vec4(2.,2.,2.,1.):projectionMatrix*q;}`,
    fragmentShader: `varying vec3 vC;varying vec2 vQ;uniform float wNight;
void main(){float l=length(vQ);if(l>1.)discard;float f=(.34*exp(-l*l*26.)+.17*exp(-l*l*5.)+.035/(l*7.+.35))*(1.-l*l)*(1.-l*l);gl_FragColor=vec4(vC*f*mix(1.,.62,wNight),0.);}` }));
  mesh.frustumCulled = false; mesh.renderOrder = 7; g.instanceCount = 0;
  return { mesh, at, col, way, set(i, x, y, z, r, a, b, c, dx = 0, dz = 0) { at.setXYZW(i, x, y, z, r); col.setXYZ(i, a, b, c); way.setXY(i, dx, dz); }, show(k) { g.instanceCount = k; at.needsUpdate = col.needsUpdate = way.needsUpdate = true; } };
}
