// Temporal anti-aliasing: every picture is drawn a fraction of a pixel beside the last one and blended with those before it,
// so thin lines, brick joints and distant windows are seen by many samples instead of a few.
// For that each point must be found again in the previous picture. For what stands still, the distance and the camera say where it was.
// Whatever moves is told by the page: a box round each car, person and bird, now and one picture ago (movers).
import * as THREE from 'three';
const MAX = 420, STEPS = 16, halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r - .5; };
const JITTER = Array.from({ length: STEPS }, (_, i) => [halton(i + 1, 2), halton(i + 1, 3)]);

export function temporal(renderer, { pass, draw, half, VIEWPOS, shared }) {
  let past = null, now = null, move = null, fresh = true, n = 0, last = null, off = [0, 0]; const V = v => ({ value: v }), before = new WeakMap();
  const nowTurn = new THREE.Matrix4(), pastPv = new THREE.Matrix4(), eye = new THREE.Vector3(), pastEye = new THREE.Vector3(), seen = new THREE.Vector3(), tint = new THREE.Color();
  // `turn` leads from the camera to directions in the world, `pastPv` from there into the previous picture. Both stay close to the camera, so no digits are lost far from the origin
  const where = { ...shared, uShift: V(new THREE.Vector2()), uTurn: V(nowTurn), uPast: V(pastPv), uStep: V(new THREE.Vector3()) };
  const POINT = `${VIEWPOS}
uniform vec2 uShift;uniform mat4 uTurn,uPast;uniform vec3 uStep;
vec3 worldAt(vec2 u){float z=zAt(u);return mat3(uTurn)*vec3(((u-uShift)*2.-1.+uOff)*-z/uP.xy,z);} // from the camera
vec3 was(vec3 r){vec4 q=uPast*vec4(r,1.);return q.w>0.?vec3(q.xy/q.w*.5+.5,q.w):vec3(-9.,-9.,1.);} // place in the previous picture, and how far away`;

  // ---------- where moving things came from: each box is drawn, and what lies inside it moves with it ----------
  const g = new THREE.InstancedBufferGeometry(), cube = new THREE.BoxGeometry(2, 2, 2); g.setAttribute('position', cube.attributes.position); g.setIndex(cube.index);
  const inst = (k, name) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; }, aNow = inst(4, 'aNow'), aWas = inst(4, 'aWas'), aSize = inst(4, 'aSize');
  const boxes = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms: { ...where, uPv: V(new THREE.Matrix4()) },
    vertexShader: `attribute vec4 aNow,aWas,aSize;uniform mat4 uPv;flat varying vec4 vNow,vWas,vSize;
void main(){vNow=aNow;vWas=aWas;vSize=aSize;vec3 p=vec3(position.x*aSize.x,(position.y*.5+.5)*aSize.y,position.z*aSize.z);float c=cos(aNow.w),s=sin(aNow.w);gl_Position=uPv*vec4(vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x)+aNow.xyz,1.);}`,
    fragmentShader: `flat varying vec4 vNow,vWas,vSize;${POINT}
void main(){vec2 u=gl_FragCoord.xy/uFull;vec3 r=worldAt(u),d=r-vNow.xyz;float c=cos(vNow.w),s=sin(vNow.w);vec3 l=vec3(c*d.x-s*d.z,d.y,s*d.x+c*d.z);
if(abs(l.x)>vSize.x||abs(l.z)>vSize.z||l.y<.03||l.y>vSize.y)discard;
c=cos(vWas.w);s=sin(vWas.w);vec3 q=was(vec3(c*l.x+s*l.z,l.y,c*l.z-s*l.x)+vWas.xyz);gl_FragColor=vec4(u-uShift-q.xy,1.+vSize.w,q.z);}` })); boxes.frustumCulled = false;

  // ---------- the blend ----------
  const U = { ...where, tNow: V(null), tPast: V(null), tMove: V(null), uFresh: V(1) };
  const blend = pass(`${POINT}
uniform sampler2D tNow,tPast,tMove;uniform float uFresh;
float lum(vec3 c){return dot(c,vec3(.25,.5,.25));}
vec3 soft(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 hard(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),1e-3);} // a lamp must not outweigh everything round it
vec3 toY(vec3 c){return vec3(lum(c),.5*(c.r-c.b),.5*c.g-.25*(c.r+c.b));}vec3 fromY(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
vec3 at(vec2 u){return toY(soft(textureLod(tNow,u,0.).rgb));}
// the previous picture read with a sharp filter, or it would blur a little more every time
vec3 old(vec2 u){vec2 p=u*uFull,c=floor(p-.5)+.5,f=p-c,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f),m=b+d,o=(c+d/m)/uFull,l=(c-1.)/uFull,r=(c+2.)/uFull;
vec3 s=textureLod(tPast,vec2(o.x,l.y),0.).rgb*m.x*a.y+textureLod(tPast,vec2(l.x,o.y),0.).rgb*a.x*m.y+textureLod(tPast,o,0.).rgb*m.x*m.y+textureLod(tPast,vec2(r.x,o.y),0.).rgb*e.x*m.y+textureLod(tPast,vec2(o.x,r.y),0.).rgb*m.x*e.y;
return s/(m.x*a.y+a.x*m.y+m.x*m.y+e.x*m.y+m.x*e.y);}
// how far away the farthest thing round a point was in the previous picture
float farthest(vec2 u){vec2 e=1./uFull;u=(floor(u*uFull)+.5)*e;float d=textureLod(tPast,u,0.).a;d=max(d,max(textureLod(tPast,u+vec2(e.x,0.),0.).a,textureLod(tPast,u-vec2(e.x,0.),0.).a));return max(d,max(textureLod(tPast,u+vec2(0.,e.y),0.).a,textureLod(tPast,u-vec2(0.,e.y),0.).a));}
void main(){vec2 e=1./uFull;vec3 c=at(vUv),s=vec3(0.),q=vec3(0.),lo=vec3(9.),hi=vec3(-9.);float own=-zAt(vUv),near=own*.93-.05;vec2 best=vUv;
for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 u=vUv+vec2(x,y)*e;vec3 k=at(u);s+=k;q+=k*k;lo=min(lo,k);hi=max(hi,k);float d=-zAt(u);if(d<near){near=d;best=u;}} // something nearer beside it decides, so that the edge of a car moves with the car
float keep=min(own,6e4);vec4 mv=textureLod(tMove,best,0.);vec3 p=was(worldAt(best));if(mv.b>.5)p=vec3(best-uShift-mv.rg,mv.a);vec2 v=best-uShift-p.xy,u=vUv-v;float px=length(v*uFull);
vec4 now=vec4(hard(fromY(c)),keep);if(any(isnan(now))||any(isinf(now)))now=vec4(0.,0.,0.,keep);
// nothing to go by: outside the previous picture, or hidden there behind something nearer
if(uFresh>.5||u.x<0.||u.y<0.||u.x>1.||u.y>1.||farthest(u)<min(p.z,6e4)*.9-.1){gl_FragColor=now;return;}
vec3 h=toY(soft(max(old(u),0.)));
// what was there before may only differ from the surroundings now as much as they differ among themselves: this is what stops trails
vec3 m=s/9.,w=sqrt(max(q/9.-m*m,0.))*mix(1.5,1.1,smoothstep(.1,4.,px))+.0008,a=max(lo,m-w),b=min(hi,m+w),mid=(a+b)*.5,ext=(b-a)*.5+1e-5,d=h-mid,t=abs(d/ext);float far=max(t.x,max(t.y,t.z));vec3 k=far>1.?mid+d/far:h;
// moving, a little more of the new picture, since every step to the side softens the old one. An alpha above 1 marks windows with a room behind:
// what is seen through them moves otherwise than the pane does, so they lean on the new picture more
float g=mix(.07,.2,smoothstep(.1,4.,px))+.3*clamp(textureLod(tNow,vUv,0.).a-1.,0.,1.)*smoothstep(.02,.4,px)+.25*clamp(mv.b-1.,0.,1.);
vec3 o=hard(fromY(mix(k,c,g)));gl_FragColor=any(isnan(o))||any(isinf(o))?now:vec4(max(o,0.),keep);}`, U);

  function size(w, h) { for (const t of [past, now, move]) t?.dispose(); past = half(w, h); now = half(w, h); move = half(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); fresh = true; }
  function drop() { for (const t of [past, now, move]) t?.dispose(); past = now = move = null; fresh = true; last = null; }
  // move the camera a fraction of a pixel to the side; returns what puts it back
  function shift(camera, w, h) {
    const e = camera.projectionMatrix.elements, i = camera.projectionMatrixInverse.elements, keep = [e[8], e[9], i[12], i[13]], j = JITTER[n++ % STEPS]; off = [j[0] / w, j[1] / h];
    e[8] -= off[0] * 2; e[9] -= off[1] * 2; i[12] = keep[2] - off[0] * 2 / e[0]; i[13] = keep[3] - off[1] * 2 / e[5]; return () => { e[8] = keep[0]; e[9] = keep[1]; i[12] = keep[2]; i[13] = keep[3]; };
  }
  // things: [key, x, height, north, heading, half length, half width, height of the box, 1 for a body whose arms, legs or wings move by themselves]
  function resolve(from, camera, things = []) {
    if (!now) size(from.width, from.height); eye.setFromMatrixPosition(camera.matrixWorld); if (last !== camera || eye.distanceTo(pastEye) > 25) fresh = true; if (fresh) pastEye.copy(eye);
    nowTurn.copy(camera.matrixWorld).setPosition(0, 0, 0); where.uShift.value.set(...off); const pv = boxes.material.uniforms.uPv.value.copy(nowTurn).invert().premultiply(camera.projectionMatrix), back = seen.subVectors(eye, pastEye);
    if (fresh) pastPv.copy(pv); else pastPv.multiply(new THREE.Matrix4().makeTranslation(back.x, back.y, back.z)); // held the last picture's view until here
    let k = 0; for (const [key, x, y, north, h, a, b, c, limbs = 0] of things) { const z = -north, o = before.get(key), p = o && Math.hypot(o[0] - x, o[1] - y, o[2] - z) < 4 && o[4] === n - 1 ? o : [x, y, z, h]; before.set(key, [x, y, z, h, n]); if (k >= MAX || Math.hypot(x - eye.x, z - eye.z) > 90) continue; aNow.setXYZW(k, x - eye.x, y - eye.y, z - eye.z, h); aWas.setXYZW(k, p[0] - eye.x, p[1] - eye.y, p[2] - eye.z, p[3]); aSize.setXYZW(k++, a, c, b, limbs); }
    renderer.getClearColor(tint); const alpha = renderer.getClearAlpha(); renderer.setRenderTarget(move); renderer.setClearColor(0, 0); renderer.autoClear = true; if (!k) aSize.setXYZW(k++, 0, 0, 0, 0); /* drawn even when empty, so that it is ready before the first car comes */ g.instanceCount = k; aNow.needsUpdate = aWas.needsUpdate = aSize.needsUpdate = true; renderer.render(boxes, camera);
    renderer.setClearColor(tint, alpha);
    U.tNow.value = from.texture; U.tPast.value = past.texture; U.tMove.value = move.texture; U.uFresh.value = fresh ? 1 : 0; draw(blend, now); const out = now; now = past; past = out;
    pastPv.copy(pv); pastEye.copy(eye); last = camera; fresh = false; return out;
  }
  return { shift, resolve, drop, boxes, blend, targets: () => [past, now, move], forget() { fresh = true; }, get made() { return !!now; } };
}
