// The finished picture: the scene is drawn in high dynamic range, then ambient occlusion, temporal anti-aliasing (taa.js), bloom, tone mapping and grading go on top.
// Everything here can be changed live from the graphics panel (panel.js, key G).
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { temporal } from './taa.js';
import { focusing } from './focus.js';

export const CURVES = ['ACES filmic', 'AgX', 'Neutral', 'Reinhard', 'Cineon', 'Linear'];
// how much light each curve needs for the same mid grey as ACES, so that switching compares contrast and colour rather than brightness
const LEVEL = [1, .78, 1.35, 1.03, .91, .89];
export const flare = { value: 1 }; // how much brighter than white something must be before it glares, set by the weather
// what the picture should be like under this sky (main.js): key, the mean light the eye is used to there (0: indoors, where the rooms have their own)
export const mood = { key: { value: 0 } };
export const VIEWS = ['Finished picture', 'Ambient occlusion only', 'Surface directions', 'Distance', 'Bloom only'];
export const DEFAULTS = {
  curve: 0, exposure: 1.05, contrast: 1, saturation: 1.04, warmth: 0, vignette: .22, sharpen: .25, grain: .05, eye: true,
  ao: true, aoStrength: 1.15, aoRadius: 1.8, aoFar: 160, aoSlices: 3, aoSteps: 4, aoFull: false,
  bloom: true, bloomStrength: .07, bloomFrom: 1,
  dof: false, dofStrength: 1, dofFocus: 0, // depth of field (focus.js); 0 metres: what is followed, or the middle of the picture
  tilt: false, tiltStrength: 1, tiltAt: 40, tiltWidth: 20, // tilt-shift (focus.js), instead of depth of field: where the sharp band lies and how broad it is, in percent of the height from below
  taa: true, fine: true, packed: true, physics: true, characters: 1, autoScale: false, scale: 1.5, samples: 4, shadows: true, shadowSize: 3072, fov: 58, fog: 1, rooms: true, glass: 1, city: 1, relief: 1, spill: 1, sound: .7, camShake: 1, camSwing: 1, dolly: 0, view: 0, split: false,
};
const oldLow = { fine: false, taa: true, scale: 1, samples: 2, ao: true, aoSlices: 2, aoSteps: 3, aoFull: false, bloom: false, shadowSize: 2048 };
export const PRESETS = {
  Low: { grain: 0, eye: false, fine: false, autoScale: true, taa: false, scale: 1, samples: 0, ao: false, aoSlices: 2, aoSteps: 3, aoFull: false, bloom: false, shadows: false, shadowSize: 1024, rooms: false },
  Standard: { fine: true, autoScale: false, taa: true, scale: 1.5, samples: 4, ao: true, aoSlices: 3, aoSteps: 4, aoFull: false, bloom: true, shadows: true, shadowSize: 3072, rooms: true },
  High: { fine: true, autoScale: false, taa: true, scale: 2, samples: 4, ao: true, aoSlices: 4, aoSteps: 6, aoFull: true, bloom: true, shadows: true, shadowSize: 4096, rooms: true },
};
export const matchesPreset = (settings, preset) => Object.entries(preset).every(([key, value]) => settings[key] === value);
// Preset buttons also reset adjustments such as exposure and sharpen. Driving,
// camera motion and audio preferences are independent of picture quality.
const pictureKeys = Object.keys(DEFAULTS).filter(k => !['dof', 'dofStrength', 'dofFocus', 'tilt', 'tiltStrength', 'tiltAt', 'tiltWidth', 'physics', 'characters', 'camShake', 'camSwing', 'dolly', 'sound'].includes(k));
export const picture = settings => Object.fromEntries(pictureKeys.map(k => [k, settings[k] ?? DEFAULTS[k]]));
export const quality = settings => Object.keys(PRESETS).find(n => matchesPreset(settings, picture(PRESETS[n]))) || 'Custom';
// Upgrade only an exact match saved by the old panel. Keep unrelated choices (camera, sound, etc.).
export function upgradeLow(o) {
  if (!o.presetVersion && matchesPreset(o, oldLow)) Object.assign(o, PRESETS.Low);
  if (o.presetVersion === 2 && matchesPreset(o, { ...PRESETS.Low, scale: .75 })) o.scale = PRESETS.Low.scale;
  return o;
}
// Settings saved before the eye, the grain and the stronger vignette came (version 4): whoever has not touched a value gets the new one. Version 4 itself, never published, had paler colours, which the user rejected
const OLD = { vignette: .16, grain: 0, bloomStrength: .06 }, PALE = { curve: 6, exposure: [1.15, 1.08], contrast: 1.06, saturation: 1 };
export function regrade(o) {
  if (o.presetVersion >= 5 || !Object.keys(o).length) return o;
  const light = o.taa === false && o.shadows === false, to = { ...DEFAULTS, ...light ? PRESETS.Low : {} }, was = o.presetVersion === 4 || o.curve === 6 ? PALE : OLD;
  for (const k in was) if (o[k] === undefined || [was[k]].flat().includes(o[k])) o[k] = to[k];
  o.eye ??= to.eye; return o;
}
// Check a second at a time. Leave some headroom before going up, as resizing
// recreates the screen buffers. A single slow second should not change the picture.
// Up again as soon as the finer picture should still give 28 a second: a phone that never reaches 45 used to stay coarse after the slow first seconds.
export function resolution() {
  let slow = 0, fast = 0;
  return (fps, scale, limit) => {
    slow = fps > 0 && fps < (scale <= .75 ? 20 : 28) ? slow + 1 : 0;
    fast = fps > Math.min(45, 30 * (1 + .125 / scale) ** 2) ? fast + 1 : 0;
    if (slow < 2 && fast < 4) return scale;
    const next = slow ? Math.max(.5, scale - .125) : scale + .125;
    slow = fast = 0;
    return Math.min(limit, next);
  };
}
// the picture as it was before any of this
export const PLAIN = { curve: 0, exposure: 1, contrast: 1, saturation: 1, warmth: 0, vignette: 0, sharpen: 0, grain: 0, eye: false, ao: false, bloom: false, taa: false, dof: false, tilt: false };

const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
// uOff: how far the picture is moved to the side, as by the card of the city guide (setViewOffset)
const VIEWPOS = `uniform highp sampler2D tDepth;uniform vec4 uP;uniform vec2 uFull,uOff;
#ifdef USE_REVERSED_DEPTH_BUFFER
float zAt(vec2 u){return -uP.w/(max(textureLod(tDepth,u,0.).r,1e-7)+uP.z);}
#define VOID(d) (d<=0.)
#else
float zAt(vec2 u){return -uP.w/(textureLod(tDepth,u,0.).r*2.-1.+uP.z);}
#define VOID(d) (d>=1.)
#endif
vec3 posAt(vec2 u){u=(floor(u*uFull)+.5)/uFull;float z=zAt(u);return vec3((u*2.-1.+uOff)*-z/uP.xy,z);}
vec3 normalAt(vec2 u,vec3 p){vec2 e=1./uFull;vec3 l=p-posAt(u-vec2(e.x,0.)),r=posAt(u+vec2(e.x,0.))-p,d=p-posAt(u-vec2(0.,e.y)),t=posAt(u+vec2(0.,e.y))-p;return normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t));}`;
const pass = (fragmentShader, uniforms, more = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;\n' + fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...more }));

// The driver may still be compiling a pipeline or uploading textures after the
// CPU has submitted a new scene. Test completion without blocking the browser.
export function firstPicture(gl) {
  let requested = false, fence;
  function reset() {
    if (fence) gl.deleteSync(fence);
    requested = false; fence = undefined;
  }
  return {
    reset,
    // Do not queue more copies of the same view behind an expensive upload.
    get pending() { return !!fence; },
    ready() {
      if (!requested) { requested = true; return false; }
      if (fence === undefined) return false;
      // A failed sync allocation should not prevent the clip from playing.
      if (fence && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
      reset();
      return true;
    },
    drawn() {
      if (requested && fence === undefined) fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    }
  };
}

export function look(renderer, saved = {}, night = { value: 0 }) {
  const first = firstPicture(renderer.getContext());
  const paint = new THREE.Color(), s = { ...DEFAULTS, ...saved }, size = new THREE.Vector2(), V = v => ({ value: v }), half = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false; // tone mapping happens at the end, on the whole picture
  let wore = null /* the blur's settings last time: a new clip of the Tour finds its focus at once */, main, lit, over, aoA, aoB, chain = [], built = ''; const out = { rain: null, things: null, focus: null, lens: null }; // set by main.js: what is laid on top afterwards, what moves, and how far away what is followed is
  const shared = { tDepth: V(null), uP: V(new THREE.Vector4()), uFull: V(new THREE.Vector2()), uOff: V(new THREE.Vector2()) };

  // horizon based ambient occlusion: how much of the open sky each point can see, looked up along a few lines in the depth image
  const aoU = { ...shared, uR: V(1), uFar: V(1), uH: V(1) };
  const ao = pass(`${VIEWPOS}
uniform float uR,uFar,uH;
void main(){vec2 at=(floor(vUv*uFull+.25)+.5)/uFull;float d=textureLod(tDepth,at,0.).r;if(VOID(d)){gl_FragColor=vec4(1.,-9999.,0.,1.);return;}
vec3 P=posAt(at);float reach=min(uR*uP.y*.5*uH/-P.z,.22*uH);if(-P.z>uFar||reach<1.5){gl_FragColor=vec4(1.,P.z,0.,1.);return;}
vec3 N=normalAt(at,P),E=normalize(-P);P+=N*(.004-P.z*.0006);
ivec2 q=ivec2(gl_FragCoord.xy)&3;float n1=float((((q.x+q.y)&3)<<2)+(q.x&3))/16.,n2=float((q.y-q.x)&3)*.25+.125;
float sum=0.;vec2 px=vec2(uFull.y/uFull.x,1.)/uH;
for(int i=0;i<SLICES;i++){float a=(float(i)+n1)*3.14159265/float(SLICES);vec2 w=vec2(cos(a),sin(a));vec3 D=vec3(w,0.),O=D-dot(D,E)*E,X=normalize(cross(O,E)),M=N-X*dot(N,X);float ml=length(M),cn=clamp(dot(M,E)/max(ml,1e-4),-1.,1.),n=sign(dot(O,M))*acos(cn);
float l0=cos(n+1.5707963),l1=cos(n-1.5707963),h0=l0,h1=l1;
for(int j=0;j<STEPS;j++){float t=(float(j)+n2)/float(STEPS);t=t*t+1.3/reach;vec2 o=w*t*reach*px;
vec3 A=posAt(at+o)-P,B=posAt(at-o)-P;float la=length(A),lb=length(B);
h0=max(h0,mix(l0,dot(A/la,E),clamp(2.-2.*la/uR,0.,1.)));h1=max(h1,mix(l1,dot(B/lb,E),clamp(2.-2.*lb/uR,0.,1.)));}
float g0=-acos(clamp(h1,-1.,1.)),g1=acos(clamp(h0,-1.,1.));sum+=ml*((cn+2.*g0*sin(n)-cos(2.*g0-n))+(cn+2.*g1*sin(n)-cos(2.*g1-n)))*.25;}
float v=clamp(sum/float(SLICES),0.,1.);gl_FragColor=vec4(mix(v,1.,smoothstep(uFar*.5,uFar,-P.z)),P.z,0.,1.);}`, aoU, { defines: { SLICES: 3, STEPS: 4 } });
  // even out the 4 x 4 pattern without smearing across edges
  const blurU = { tAO: V(null), uPx: V(new THREE.Vector2()) };
  const blur = pass(`uniform sampler2D tAO;uniform vec2 uPx;void main(){vec2 c=textureLod(tAO,vUv,0.).rg;float s=0.,k=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 q=textureLod(tAO,vUv+vec2(x,y)*uPx,0.).rg;float w=exp(-abs(q.g-c.g)/(.06-.012*c.g))+1e-4;s+=q.r*w;k+=w;}gl_FragColor=vec4(s/k,c.g,0.,1.);}`, blurU);

  // bloom: what is brighter than white, spread over a chain of smaller images; in the dark, lamps and windows glare more easily
  const downU = { t: V(null), uPx: V(new THREE.Vector2()), uFrom: V(0), uFirst: V(0) };
  const down = pass(`uniform sampler2D t;uniform vec2 uPx;uniform float uFrom,uFirst;vec3 g(vec2 o){vec3 c=min(textureLod(t,vUv+o*uPx,0.).rgb,vec3(24.));if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=max(l-uFrom,0.)/max(l,1e-4);c/=1.+.22*l;}return c;}
void main(){gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.);}`, downU);
  const upU = { t: V(null), uPx: V(new THREE.Vector2()) };
  const up = pass(`uniform sampler2D t;uniform vec2 uPx;vec3 g(float x,float y){return textureLod(t,vUv+vec2(x,y)*uPx,0.).rgb;}
void main(){gl_FragColor=vec4((g(0.,0.)*4.+(g(1.,0.)+g(-1.,0.)+g(0.,1.)+g(0.,-1.))*2.+g(1.,1.)+g(-1.,1.)+g(1.,-1.)+g(-1.,-1.))/16.,1.);}`, upU, { blending: THREE.AdditiveBlending, transparent: true });

  // with temporal anti-aliasing the shading goes on first, so that it is evened out over time as well
  const SHADE = `float occ(){float z=zAt(vUv);vec2 g=vUv/uAoPx-.5,f=fract(g),b=(floor(g)+.5)*uAoPx;float s=0.,k=0.;for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1),q=textureLod(tAO,b+o*uAoPx,0.).rg,m=mix(1.-f,f,o);float w=m.x*m.y*exp(-abs(q.g-z)/(.05-.01*z))+1e-5;s+=q.r*w;k+=w;}return s/k;}
vec3 shaded(vec3 c,float a){float o=mix(1.,pow(occ(),uAo),min(a,1.)),l=dot(c,vec3(.2126,.7152,.0722))*toneMappingExposure;o=mix(o,1.,smoothstep(1.2,4.,l)); // lamps and glare are not shaded
vec3 al=clamp(c*toneMappingExposure,0.,.7),x=2.0404*al-.3324,y=-4.7951*al+.6417,z=2.7552*al+.6903;return c*max(vec3(o),((o*x+y)*o+z)*o);} // pale surfaces throw light back into their own corners`;
  const time = temporal(renderer, { pass, draw: (...a) => draw(...a), half, VIEWPOS, shared }), lens = focusing(renderer, { pass, draw: (...a) => draw(...a), half, VIEWPOS, shared }), stands = new THREE.Vector3(1e9, 0, 0), aoOn = { tAO: V(null), uAoPx: V(new THREE.Vector2()), toneMappingExposure: V(1) };
  const shadeU = { ...shared, ...aoOn, tScene: V(null), uAo: V(0) }, shade = pass(`${VIEWPOS}
uniform sampler2D tScene,tAO;uniform vec2 uAoPx;uniform float uAo,toneMappingExposure;
${SHADE}
void main(){vec4 c=textureLod(tScene,vUv,0.);gl_FragColor=vec4(shaded(c.rgb,c.a),c.a);}`, shadeU);
  // the eye: the mean brightness of the picture, its middle counting most, in a picture of one pixel that follows it, sooner into the light than into the dark. Nothing is read back from the graphics card
  const eyeU = { tScene: V(null), tWas: V(null), uEx: V(1), uDt: V(1) }, eye = pass(`uniform sampler2D tScene,tWas;uniform float uEx,uDt;
void main(){float s=0.,n=0.;for(int i=0;i<96;i++){vec2 u=(vec2(i%12,i/12)+.5)/vec2(12.,8.);float w=1.2-length((u-vec2(.5,.42))*vec2(1.,1.3)),l=clamp(dot(textureLod(tScene,u,0.).rgb,vec3(.2126,.7152,.0722))*uEx,.002,2.);s+=w*log(l);n+=w;}
float now=s/n,was=textureLod(tWas,vec2(.5),0.).r;gl_FragColor=vec4(mix(was,now,uDt>9.?1.:1.-exp(-uDt*(now>was?2.2:1.1))),0.,0.,1.);}`, eyeU);
  let eyes = null, seen = 0; const stood = new THREE.Vector3(1e9, 0, 0);
  const endU = { tEye: V(null), uKey: V(0), ...shared, ...aoOn, tRaw: V(null), tOver: V(null), uOver: V(0), tScene: V(null), tBloom: V(null), uAo: V(0), uBloom: V(0), uCurve: V(0), uGain: V(1), uGrade: V(new THREE.Vector4()), uVig: V(0), uSharp: V(0), uGrain: V(0), uT: V(0), uView: V(0), uSplit: V(0), uDrops: V(0), uWipe: V(0) };
  const end = pass(`${THREE.ShaderChunk.tonemapping_pars_fragment}
${VIEWPOS}
uniform float uDrops,uWipe,uOver;uniform sampler2D tRaw,tOver,tScene,tAO,tBloom; // tRaw is the scene as it was drawn. Its alpha says how much occlusion counts: leaves let light through and write less
uniform sampler2D tEye;uniform float uKey;uniform vec2 uAoPx;uniform float uAo,uBloom,uGain,uVig,uSharp,uGrain,uT,uSplit;uniform int uCurve,uView;uniform vec4 uGrade;
vec3 curve(vec3 c,int k){if(k==0)return ACESFilmicToneMapping(c);if(k==1)return AgXToneMapping(c);if(k==2)return NeutralToneMapping(c);if(k==3)return ReinhardToneMapping(c);if(k==4)return CineonToneMapping(c);return LinearToneMapping(c);}
${SHADE}
float rnd(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// rain on the windscreen, seen from the driver's seat: each drop is a small lens that shows the street upside down, until the next wipe
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
const float WT=1.45,LO=.05,HI=1.86,RA=1.04,RI=.33; // one sweep there and back in seconds, its two ends, and the blade's reach
vec2 pivot(int i,float a){return vec2(i==0?a*.13:a*.60,-.12);}
float wiped(vec2 p,float a){float s=9.;for(int i=0;i<2;i++){vec2 d=p-pivot(i,a);float f=(atan(d.y,d.x)-LO)/(HI-LO),r=length(d);if(f>0.&&f<1.&&r<RA&&r>RI){float h=acos(1.-2.*f)/6.28319*WT;s=min(s,min(mod(uWipe-h,WT),mod(uWipe+h,WT)));}}return s;}
vec3 drops(vec2 u,float a){vec2 p=vec2(u.x*a,u.y),o=vec2(0.);float dark=0.;for(int k=0;k<3;k++){float n=k==0?11.:k==1?23.:41.;vec2 q=p*n+float(k)*3.7,i=floor(q);float h=hs(i+float(k)*17.);if(h>.35+.5*uDrops)continue;float P=2.2+4.*hs(i+3.),age=fract(uWipe/P+hs(i+9.))*P;vec2 c=vec2(.5)+(vec2(hs(i+5.),hs(i+7.))-.5)*.45;if(wiped((i+c-float(k)*3.7)/n,a)<age)continue;
float r=(.14+.24*hs(i+13.))*smoothstep(0.,.07,age)*smoothstep(P,P-.4,age);vec2 d=(q-i-c)/max(r,.001);d.x*=1.+.12*sin(d.y*3.+h*20.);float l=length(d);if(l<1.){o=-d*r/n*(1.6+l);dark=.34*smoothstep(.62,1.,l)-.10*smoothstep(.5,0.,length(d-vec2(-.3,.4)));}}return vec3(o.x/a,o.y,dark);}
// what the rubber leaves behind for a moment: fine arcs of water, thinner with every tenth of a second, and a small wave that it pushes ahead
vec2 film(vec2 p,float a){float s=wiped(p,a);if(s>.5)return vec2(0.);for(int i=0;i<2;i++){vec2 d=p-pivot(i,a);float r=length(d);if(r>RI&&r<RA){float n=hs(vec2(floor(r*150.),float(i)))-.5,m=hs(vec2(floor(r*37.),float(i)+4.))-.5;return d/r*(n*.0045+m*.006)*exp(-s*7.);}}return vec2(0.);}
// arm and blade, a hand's breadth from the eye: soft at the edges, softer the faster they go. rgb: what they mirror, a: how much they cover
vec4 blade(vec2 p,float a,float px){float ph=uWipe/WT*6.28319,th=mix(LO,HI,.5-.5*cos(ph)),sp=(HI-LO)*.5*6.28319/WT*sin(ph);vec4 o=vec4(0.);
for(int i=0;i<2;i++){vec2 d=p-pivot(i,a),w=vec2(cos(th),sin(th)),v=vec2(-w.y,w.x);float t=dot(d,w),n=dot(d,v);if(t<-.05||t>RA+.05)continue;float soft=px*1.3+abs(sp)*max(t,.1)*.0045,m=(t-RI)/(RA-RI);
// the blade: a flat bow of rubber with a spoiler, slim at both ends
float bow=.012*(4.*(m-.5)*(m-.5)-.4),half_=.0105*smoothstep(0.,.10,m)*smoothstep(1.,.86,m)+.0032,y=n-bow,in_=smoothstep(-.012,.004,m)*smoothstep(1.012,.996,m);
float k=smoothstep(half_+soft,half_-soft,abs(y))*in_,sheen=smoothstep(.0045+soft,0.,abs(y-half_*.45))*.9+smoothstep(.0025+soft,0.,abs(y+half_*.55))*.25;o=mix(o,vec4(vec3(sheen),1.),k);
// the arm: broad by its hinge, and hooked on to the middle of the blade from below
float q=clamp(t/.69,0.,1.),c=n+.052*(1.-q)*(1.-q)+.004,h=mix(.021,.0085,smoothstep(0.,.8,q));k=smoothstep(h+soft,h-soft,abs(c))*smoothstep(.70+px,.70-px,t);sheen=smoothstep(h*.55+soft,0.,abs(c-h*.35));o=mix(o,vec4(vec3(sheen*.8),1.),k);
// the joint
vec2 b=abs(vec2(t-.69,n+.001))-vec2(.030,.0115);k=smoothstep(soft,-soft,length(max(b,0.))+min(max(b.x,b.y),0.)-.004);sheen=smoothstep(.006+soft,0.,abs(n-.006));o=mix(o,vec4(vec3(sheen*.7),1.),k);}return o;}
void main(){vec2 e=1./uFull;float asp=uFull.x/uFull.y,wd=0.,wb=0.;vec4 bl=vec4(0.);vec2 at=vUv;if(uDrops>.01){vec2 p=vec2(vUv.x*asp,vUv.y);vec3 w=drops(vUv,asp);vec2 f=film(p,asp)*min(1.,uDrops*2.);at+=w.xy+f*vec2(1./asp,1.);wd=w.z;bl=blade(p,asp,e.y);wb=bl.a;}vec3 c=textureLod(tScene,at,0.).rgb;bool plain=vUv.x<uSplit;vec4 ov=uOver>.5?textureLod(tOver,at,0.):vec4(0.);
if(plain){c=ACESFilmicToneMapping(c*(1.-ov.a)+ov.rgb);}
else{
if(uSharp>0.){vec3 a=textureLod(tScene,at+vec2(e.x,0.),0.).rgb,b=textureLod(tScene,at-vec2(e.x,0.),0.).rgb,d=textureLod(tScene,at+vec2(0.,e.y),0.).rgb,f=textureLod(tScene,at-vec2(0.,e.y),0.).rgb,lo=min(c,min(min(a,b),min(d,f))),hi=max(c,max(max(a,b),max(d,f)));c=clamp(c+(c*4.-a-b-d-f)*uSharp*.35,lo,hi);}
if(uAo>0.)c=shaded(c,textureLod(tRaw,at,0.).a);
c=c*(1.-ov.a)+ov.rgb;c*=1.-wd;if(wb>0.)c=mix(c,vec3(.010)+bl.rgb*(.012+.16*textureLod(tScene,vec2(vUv.x,min(.97,vUv.y+.3)),0.).rgb),wb);if(uBloom>0.)c+=textureLod(tBloom,vUv,0.).rgb*uBloom;
c*=uGain*(uKey>0.?clamp(pow(uKey/exp(textureLod(tEye,vec2(.5),0.).r),.42),.82,1.34):1.)*vec3(1.+uGrade.z*.12,1.,1.-uGrade.z*.12);vec2 q=vUv-.5;c*=1.-uVig*smoothstep(.12,.62,dot(q,q)*1.4);
c=curve(c,uCurve);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,uGrade.y),0.);c=clamp(pow(c/.18,vec3(uGrade.x))*.18,0.,1.);}
if(uView==1)c=vec3(pow(occ(),max(uAo,1.)));if(uView==2)c=!VOID(textureLod(tDepth,vUv,0.).r)?normalAt(vUv,posAt(vUv))*.5+.5:vec3(0.);if(uView==3)c=vec3(1.-exp(zAt(vUv)*.02));if(uView==4)c=textureLod(tBloom,vUv,0.).rgb*.3;
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
gl_FragColor.rgb+=(rnd(gl_FragCoord.xy+uT)-.5)*(1./255.+uGrain*.12);if(uSplit>0.&&abs(vUv.x-uSplit)<e.x)gl_FragColor.rgb=vec3(1.);}`, endU);

  function build(w, h) {
    const key = [w, h, s.samples, s.aoFull].join(); if (key === built) return; built = key; time.drop(); lens.drop(); lit?.dispose(); over?.dispose(); lit = over = null; for (const t of [main, aoA, aoB, ...chain]) { t?.depthTexture?.dispose(); t?.dispose(); }
    main = half(w, h, { depthBuffer: true, samples: s.samples }); main.depthTexture = new THREE.DepthTexture(w, h, renderer.capabilities.reversedDepthBuffer ? THREE.FloatType : THREE.UnsignedIntType);
    const a = s.aoFull ? 1 : 2, aw = Math.ceil(w / a), ah = Math.ceil(h / a), near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; aoA = half(aw, ah, near); aoB = half(aw, ah, near); chain = []; for (let i = 0, x = w, y = h; i < 6; i++) chain.push(half(x = Math.max(2, x >> 1), y = Math.max(2, y >> 1)));
  }
  const draw = (q, to, clear = true) => { renderer.setRenderTarget(to); renderer.autoClear = clear; q.render(renderer); };
  function setAO(o) {
    const d = ao.material.defines;
    if (d.SLICES !== o.aoSlices || d.STEPS !== o.aoSteps) { d.SLICES = o.aoSlices; d.STEPS = o.aoSteps; ao.material.needsUpdate = true; }
  }
  function render(scene, camera, plain) {
    if (!plain && first.pending) return;
    // plain: the unchanged picture, used for the views from above
    const o = plain ? { ...s, ...PLAIN, view: 0, split: false } : s; renderer.info.reset(); renderer.getDrawingBufferSize(size); build(size.x, size.y);
    const smooth = o.taa && camera.isPerspectiveCamera && (o.view === 0 || o.view === 4), rain = out.rain, falls = smooth && rain?.visible; if (!smooth && time.made) { time.drop(); lit?.dispose(); over?.dispose(); lit = over = null; }
    // rain falls too fast to be found again in the next picture and would be smoothed away, so it is laid on top afterwards
    if (falls) rain.visible = false; const back = smooth && time.shift(camera, size.x, size.y); renderer.autoClear = true; renderer.setRenderTarget(main); renderer.render(scene, camera); if (back) back(); if (falls) rain.visible = true;
    const p = camera.projectionMatrix.elements; shared.tDepth.value = main.depthTexture; shared.uP.value.set(p[0], p[5], p[10], p[14]); shared.uOff.value.set(p[8], p[9]); shared.uFull.value.copy(size);
    const wantAo = (o.ao || o.view === 1) && camera.isPerspectiveCamera, wantBloom = o.bloom || o.view === 4;
    if (wantAo) {
      setAO(o);
      aoU.uR.value = o.aoRadius; aoU.uFar.value = o.aoFar; aoU.uH.value = aoA.height; draw(ao, aoA); blurU.tAO.value = aoA.texture; blurU.uPx.value.set(1 / aoA.width, 1 / aoA.height); draw(blur, aoB);
    }
    aoOn.tAO.value = aoB.texture; aoOn.uAoPx.value.set(1 / aoB.width, 1 / aoB.height); aoOn.toneMappingExposure.value = renderer.toneMappingExposure; let scenery = main, shadedYet = false;
    const l = out.lens?.() || o /* the Tour has its own */, blurs = (l.dof || l.tilt) && !o.split && o.view === 0 && camera.isPerspectiveCamera; if (!blurs && lens.made) lens.drop();
    if (smooth || blurs) {
      if (o.ao && wantAo && !o.split) { lit ??= half(size.x, size.y); shadeU.tScene.value = main.texture; shadeU.uAo.value = o.aoStrength; draw(shade, lit); scenery = lit; shadedYet = true; }
      if (blurs) { scenery = lens.apply(scenery, l.tilt ? l.tiltStrength : l.dofStrength, l.dofFocus || out.focus?.() || 0, stands.distanceToSquared(camera.position) > 900 || l !== wore, !smooth, l.tilt ? [l.tiltAt, l.tiltWidth] : null); stands.copy(camera.position); wore = l; }
    }
    if (smooth) {
      scenery = time.resolve(scenery, camera, out.things?.());
      if (falls) { over ??= half(size.x, size.y, { samples: s.samples }); const u = rain.material.uniforms; u.tDepth.value = main.depthTexture; u.uP.value.copy(shared.uP.value); u.uFull.value.copy(size); u.uAlone.value = 1; renderer.getClearColor(paint); const a = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.autoClear = true; renderer.setRenderTarget(over); renderer.render(rain, camera); renderer.setClearColor(paint, a); u.uAlone.value = 0; u.tDepth.value = null; }
    }
    if (wantBloom) {
      let from = scenery; downU.uFrom.value = o.bloomFrom * flare.value * (1 - .3 * night.value) / renderer.toneMappingExposure; chain.forEach((t, i) => { downU.uFirst.value = i ? 0 : 1; downU.t.value = from.texture; downU.uPx.value.set(.5 / t.width, .5 / t.height); draw(down, t); from = t; });
      for (let i = chain.length - 1; i > 0; i--) { upU.t.value = chain[i].texture; upU.uPx.value.set(1 / chain[i].width, 1 / chain[i].height); draw(up, chain[i - 1], false); }
    }
    const E = endU; E.tScene.value = scenery.texture; E.tRaw.value = main.texture; E.uOver.value = falls ? 1 : 0; E.tOver.value = falls ? over.texture : null; E.tBloom.value = chain[0].texture; E.uKey.value = 0;
    if (o.eye && mood.key.value > 0 && camera.isPerspectiveCamera) { eyes ??= [half(1, 1), half(1, 1)]; const now = performance.now(), jump = stood.distanceToSquared(camera.position) > 900; stood.copy(camera.position); eyeU.tScene.value = scenery.texture; eyeU.tWas.value = eyes[0].texture; eyeU.uEx.value = renderer.toneMappingExposure; eyeU.uDt.value = !seen || jump ? 99 : Math.min(.1, Math.max(0, (now - seen) / 1000)); seen = now; draw(eye, eyes[1]); eyes.reverse(); E.tEye.value = eyes[0].texture; E.uKey.value = mood.key.value; } else seen = 0; E.uAo.value = o.ao && wantAo && !shadedYet ? o.aoStrength : 0; E.uBloom.value = o.bloom ? o.bloomStrength * (1 + .8 * night.value) : 0;
    E.uCurve.value = o.curve; E.uGain.value = o.exposure * LEVEL[o.curve]; E.uGrade.value.set(o.contrast, o.saturation, o.warmth, 0); E.uVig.value = o.vignette; E.uSharp.value = o.sharpen + (smooth && o.sharpen ? .2 : 0); /* blending over time softens a little */ E.uGrain.value = o.grain; E.uT.value = o.grain ? Math.random() * 500 : 0; E.uView.value = o.view; E.uSplit.value = o.split ? .5 : 0;
    draw(end, null); renderer.autoClear = true; first.drawn();
  }
  // prepare all materials for drawing into the high dynamic range image
  async function compile(scene, camera, batch = scene) {
    renderer.getDrawingBufferSize(size); build(size.x, size.y);
    // A large instanced group can pass the frustum test even when the group's
    // centre is kilometres away. Include its shaders, without drawing its geometry.
    return warm(batch, scene, camera);
  }
  // get something that joins later ready before it is seen, so the picture does not stop for it
  async function warm(o, scene, camera) { if (!main) return; // the first compile covers objects added before startup
    const previous = renderer.getRenderTarget();
    try { renderer.setRenderTarget(main); return renderer.compileAsync(o, camera, scene); }
    finally { renderer.setRenderTarget(previous); }
  }
  // Post-processing uses unlit fullscreen passes, without the city's lights or
  // fog. Prepare their actual materials before first use at the new quality.
  function compileEffects(camera) {
    renderer.getDrawingBufferSize(size); build(size.x, size.y);
    const effects = new THREE.Scene(), passes = [];
    const smooth = s.taa && (s.view === 0 || s.view === 4);
    if (s.ao || s.view === 1) {
      setAO(s); passes.push(ao, blur);
      if (smooth && s.ao && !s.split) passes.push(shade);
    }
    if (smooth) { effects.add(new THREE.Mesh(time.boxes.geometry, time.boxes.material)); passes.push(time.blend); }
    if (s.eye) passes.push(eye); if (s.dof || s.tilt) passes.push(...lens.passes);
    if (s.bloom || s.view === 4) passes.push(down, up);
    if (!passes.length) return;
    effects.add(new THREE.Mesh(undefined, passes.map(q => q.material)));
    return warm(effects, effects, camera);
  }
  // Three waits for linking in compileAsync but reads uniforms and the shader log
  // on first use. Finish those synchronous driver queries before a Low clip opens.
  function prepared() {
    const programs = renderer.info.programs;
    if (programs.some(p => !p.isReady())) return false;
    for (const p of programs) p.getUniforms();
    return true;
  }
  return { s, render, compile, compileEffects, warm, prepared, first, out, eyes: () => eyes, targets: () => [main, aoA, aoB, lit, over, ...eyes || [], ...chain, ...time.targets(), ...lens.targets()], forget: time.forget, screen: { drops: endU.uDrops, time: endU.uWipe } };
}
