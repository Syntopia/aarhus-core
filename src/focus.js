// Depth of field: like a camera, only what lies at one distance is sharp. Off unless somebody turns it on in the graphics panel (S.dof); then nothing here is made or drawn before that.
// It goes on before the temporal blend, which evens it out. Three steps: the distance in focus (one pixel that follows slowly), a picture of half the size blurred by a disc of samples, and the blend of the two.
// By rule: how strong it is. It follows a real lens, where the blur grows with the difference between 1/distance and 1/focus, but no particular one.
import * as THREE from 'three';
export const LIMIT = .018; // the widest blur, as a share of the picture's height
const SHARP = .0011, WIDE = .04; // what is too little blur to be seen counts as sharp, as on a real picture
export const radius = (focus, z, strength, height, lens = 1.8) => Math.min(LIMIT, Math.max(0, WIDE * strength * lens / 1.8 * Math.abs(1 / focus - 1 / z) - SHARP)) * height; // in pixels; the shader has the same sum (coc)

// Tilt-shift, as on pictures that make a town look like a model: what counts is the height in the picture, not the distance. at and width in percent of the height, from below
export const tilted = (v, strength, height, at, width) => { const d = v - at / 100; return Math.sign(d) * Math.min(LIMIT, Math.max(0, Math.abs(d) - width / 200) * TILT * strength) * height; }; // the shader has the same sum
const TILT = .05;

export function focusing(renderer, { pass, draw, half, VIEWPOS, shared }) {
  const V = v => ({ value: v }), COC = `uniform sampler2D tFocus;uniform float uK;uniform vec3 uTilt;
float coc(vec2 u){if(uTilt.z>0.){float d=u.y-uTilt.x;return sign(d)*min(max(abs(d)-uTilt.y,0.)*uTilt.z,${LIMIT})*uFull.y;}float z=-zAt(u),f=textureLod(tFocus,vec2(.5),0.).r;float c=uK*uP.y/1.8*(f-1./z);return sign(c)*min(max(abs(c)-${SHARP},0.),${LIMIT})*uFull.y;} // in pixels: below 0 nearer than the focus, above 0 further away`;
  // A pixel that is no number would be spread to a white disc. Asked by its bits, since a compiler may leave out a test like c!=c
  const SOUND = `bool sound(vec3 c){return all(notEqual(floatBitsToUint(c)&0x7f800000u,uvec3(0x7f800000u)));}`;
  let at = null, small = null, disc = null, out = null, was = 0, n = 0; const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  const aimU = { ...shared, tWas: V(null), uAim: V(0), uDt: V(99) }, aim = pass(`${VIEWPOS}
uniform sampler2D tWas;uniform float uAim,uDt;
void main(){float s=0.,k=0.;if(uAim>0.){s=1./uAim;k=1.;}else for(int i=0;i<25;i++){vec2 o=(vec2(i%5,i/5)-2.)/2.;float w=exp(-dot(o,o)*1.2);s+=w/clamp(-zAt(vec2(.5,.47)+o*vec2(.035*uFull.y/uFull.x,.035)),.4,2000.);k+=w;}
float now=s/k,old=textureLod(tWas,vec2(.5),0.).r;gl_FragColor=vec4(mix(old,now,uDt>9.?1.:1.-exp(-uDt*6.)),0.,0.,1.);}`, aimU);
  const both = { ...shared, tFocus: V(null), uK: V(0), uTilt: V(new THREE.Vector3()) /* middle of the sharp band, half its width, how fast the blur grows; 0: depth of field */ }, cutU = { ...both, tScene: V(null) }, cut = pass(`${VIEWPOS}
${COC}
${SOUND}
uniform sampler2D tScene;
void main(){vec2 e=1./uFull;vec4 s[4];bool ok[4];float c=1e9;for(int i=0;i<4;i++){vec2 u=vUv+(vec2(i&1,i>>1)-.5)*e;vec3 q=textureLod(tScene,u,0.).rgb;ok[i]=sound(q);s[i]=vec4(ok[i]?min(q,vec3(24.)):vec3(0.),coc(u));c=min(c,s[i].a);}
vec3 t=vec3(0.);float k=0.;for(int i=0;i<4;i++){float w=!ok[i]?1e-6:abs(s[i].a-c)<1.5?1.:.001;t+=s[i].rgb*w;k+=w;}gl_FragColor=vec4(t/k,c);}`, cutU);
  // rgb: the blurred picture, alpha: how much of it comes from something nearer that is out of focus and spreads over its surroundings
  const discU = { tSmall: V(null), uPx: V(new THREE.Vector2()), uMax: V(1), uTurn: V(0) }, spread = pass(`uniform sampler2D tSmall;uniform vec2 uPx;uniform float uMax,uTurn;
void main(){vec4 c=textureLod(tSmall,vUv,0.);float own=abs(c.a)*.5,R=own;for(int i=0;i<12;i++){float a=float(i)*2.39996,r=uMax*(float(i)+1.)/12.,k=-textureLod(tSmall,vUv+vec2(cos(a),sin(a))*r*uPx,0.).a*.5;if(k>r-1.)R=max(R,k);}
if(R<.4){gl_FragColor=vec4(c.rgb,0.);return;}R=min(R+.5,uMax);
vec3 s=c.rgb;float n=1.,over=0.,turn=6.28319*fract(52.9829189*fract(dot(gl_FragCoord.xy+uTurn,vec2(.06711056,.00583715))));
for(int i=0;i<48;i++){float r=sqrt((float(i)+.5)/48.)*R,a=float(i)*2.39996+turn;vec4 q=textureLod(tSmall,vUv+vec2(cos(a),sin(a))*r*uPx,0.);float w=abs(q.a)*.5;if(q.a>c.a+.5)w=min(w,own*1.5); // what lies behind does not spread over what is sharp before it
float m=smoothstep(r-.6,r+.6,w);s+=mix(s/n,q.rgb,m);n+=1.;if(q.a<-1.&&q.a<c.a-1.)over+=m;}
gl_FragColor=vec4(s/n,clamp(over/48.*1.6,0.,1.));}`, discU);
  const joinU = { ...both, tScene: V(null), tSmall: V(null), tDisc: V(null), uPx: V(new THREE.Vector2()) }, join = pass(`${VIEWPOS}
${COC}
${SOUND}
uniform sampler2D tScene,tSmall,tDisc;uniform vec2 uPx;
void main(){vec4 c=textureLod(tScene,vUv,0.);float own=coc(vUv);vec2 g=vUv/uPx-.5,f=fract(g),b=(floor(g)+.5)*uPx;vec4 s=vec4(0.);float k=0.;
for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1),m=mix(1.-f,f,o),u=b+o*uPx;float w=m.x*m.y/(1.+abs(textureLod(tSmall,u,0.).a-own))+1e-5;s+=textureLod(tDisc,u,0.)*w;k+=w;}s/=k;if(!sound(c.rgb))c.rgb=s.rgb;
gl_FragColor=vec4(mix(c.rgb,s.rgb,max(smoothstep(.6,2.4,abs(own)),s.a)),c.a);}`, joinU); // alpha goes on unchanged: taa.js reads it
  function drop() { for (const t of [...at || [], small, disc, out]) t?.dispose(); at = small = disc = out = null; was = 0; }
  function apply(from, strength, distance, jump, steady, tilt) { // steady: no blend over time follows, so the grain must stand still; distance: metres to what should be sharp, 0: whatever is in the middle; tilt: [at, width] for tilt-shift instead
    const w = from.width, h = from.height; if (out && (out.width !== w || out.height !== h)) drop();
    if (!out) { const a = Math.ceil(w / 2), b = Math.ceil(h / 2); at = [half(1, 1, near), half(1, 1, near)]; small = half(a, b, near); disc = half(a, b, near); out = half(w, h); }
    const now = performance.now(); aimU.tWas.value = at[0].texture; aimU.uAim.value = distance; aimU.uDt.value = !was || jump ? 99 : Math.min(.1, Math.max(0, (now - was) / 1000)); was = now; draw(aim, at[1]); at.reverse();
    both.tFocus.value = at[0].texture; both.uK.value = WIDE * strength; if (tilt) both.uTilt.value.set(tilt[0] / 100, tilt[1] / 200, TILT * strength); else both.uTilt.value.z = 0; cutU.tScene.value = joinU.tScene.value = from.texture; draw(cut, small);
    discU.tSmall.value = joinU.tSmall.value = small.texture; discU.uPx.value.set(1 / small.width, 1 / small.height); joinU.uPx.value.copy(discU.uPx.value); discU.uMax.value = LIMIT * h / 2; discU.uTurn.value = steady ? 0 : 5.588238 * (n++ % 16); draw(spread, disc);
    joinU.tDisc.value = disc.texture; draw(join, out); return out;
  }
  return { apply, drop, passes: [aim, cut, spread, join], targets: () => [...at || [], small, disc, out], get made() { return !!out; } };
}
