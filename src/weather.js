// Weather and wear, all worked out in code: a grey sky, rain, wet ground that mirrors the houses, dirt, and curtains.
// The city material (mesh.js), hand-made glass (workshop.js) and plain materials (weatherize) share the pieces below.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { deck, DECK, BEAM, rise } from './levels.js';
import { terrace, SOFFIT } from './dokk-plan.js';

const blank = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };
// wTown: wall colour and height of what stands on each square metre. wField: how far it is to the nearest wall (red), and the height of a roof one can stand under (green).
// the two that become wField: joined on the graphics card, since the facades have no place for one more picture
const two = {};
export function joinMaps(renderer) {
  const { cover, field } = two, rt = new THREE.WebGLRenderTarget(field.image.width, field.image.height, { format: THREE.RGFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }), old = renderer.getRenderTarget();
  const q = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { f: { value: field }, c: { value: cover } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D f,c;void main(){gl_FragColor=vec4(texture2D(f,u).r,texture2D(c,u).r,0.,1.);}' }));
  renderer.setRenderTarget(rt); q.render(renderer); renderer.setRenderTarget(old); q.material.dispose(); field.dispose(); cover.dispose(); W.wField.value.dispose(); W.wField.value = rt.texture;
}
export const W = { wWet: { value: 0 }, wRain: { value: 0 }, wTime: { value: 0 }, wTop: { value: new THREE.Vector3() }, wLow: { value: new THREE.Vector3() }, wLit: { value: 1 }, wTown: { value: blank() }, wField: { value: blank() }, wFrame: { value: new THREE.Vector4(0, 0, 1, 1) }, wNight: { value: 0 }, uSpill: { value: blank() }, wFlood: { value: new THREE.Vector4(0, 0, -1, -1) }, wFloodA: { value: new THREE.Vector2(1, 0) }, uFloodNear: { value: 0 }, wHill: { value: blank() }, wHillF: { value: new THREE.Vector4(0, 0, 1, 1) }, wWind: { value: new THREE.Vector3(-.95, .32, .5) }, wBlow: { value: new THREE.Vector2() } }; // uFloodNear: the camera can see the floodlit cathedral, else the sum is skipped // uSpill: light on the ground from shops and lamps (light.js)

export const NOISE = `
float h11(float p){return fract(sin(p*127.1)*43758.5453);}
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
// Floodlight on the cathedral: strong and in pools at the foot of the walls, weaker up the tower, a little on the roofs and the spire.
// wFlood: middle and half size of the box it fills, wFloodA: the way the nave points. x, z as in three.js.
export const FLOOD = `
uniform vec4 wFlood;uniform vec2 wFloodA;uniform float uFloodNear;
vec3 floodAt(vec3 p,vec3 n){vec2 q=p.xz-wFlood.xy;q=vec2(dot(q,wFloodA),dot(q,vec2(-wFloodA.y,wFloodA.x)));vec2 o=abs(q)-wFlood.zw;if(max(o.x,o.y)>0.||n.y>.9&&p.y<5.)return vec3(0.);
float y=max(p.y,0.),u=abs(dot(n.xz,wFloodA))>.7?q.y:q.x,c=.5+.5*cos(u*.785),pool=mix(.86,.3+1.1*c*c,exp(-y/8.));
float e=smoothstep(-.3,2.,y)*(.85*exp(-y/7.)+.36*smoothstep(78.,22.,y))*pool+.03;return vec3(1.,.63,.33)*e*.88*(n.y>.2?mix(1.,.16+.5*c*c*c*smoothstep(24.,8.,y),smoothstep(.2,.6,n.y)):1.);}
`;
// how high the ground lies at a point (x, z): the hills north of the old town, 0 elsewhere
export const HILL = `uniform sampler2D wHill;uniform vec4 wHillF;float wG(vec2 p){return texture2D(wHill,(p-wHillF.xy)/wHillF.zw).r;}
`;
// the wind (wind.js): wWind = where it blows (x, z) and how hard, wBlow = how far it has carried the air since the start
export const WIND = `uniform vec3 wWind;uniform vec2 wBlow;float gust(vec2 p){vec2 q=p-wBlow;float a=dot(q,wWind.xy),b=dot(q,vec2(-wWind.y,wWind.x));return wWind.z*(.52+.33*sin(a*.06+1.6*sin(b*.037))+.2*sin(a*.151+b*.07+2.))*mix(.85,1.3,clamp((p.x+200.)/800.,0.,1.));}
`;
export const WET = FLOOD + HILL + `
uniform sampler2D wTown,wField,uSpill;uniform vec4 wFrame;uniform vec3 wTop,wLow;uniform float wWet,wRain,wTime,wLit,wNight;
vec2 wUv(vec2 p){return (p-wFrame.xy)/vec2(wFrame.z,-wFrame.w);}
float wOpen(vec3 p){return 1.-.9*step(p.y-wG(p.xz)+.35,texture2D(wField,wUv(p.xz)).g*16.);} // 1 under open sky
float puddle(vec2 p){return smoothstep(.60,.70,vn(p*.23+3.7)*.52+vn(p*.71)*.30+vn(p*2.9)*.18);}
vec2 ripples(vec2 p){vec2 g=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?2.6:4.1)+float(k)*7.3,i=floor(q);float h=h21(i+float(k)*31.),t=fract(wTime*(.9+.5*h)+h*9.);vec2 d=fract(q)-.5-(vec2(h21(i+5.),h21(i+9.))-.5)*.5;float r=length(d),w=r-t*.42;g+=d/(r+.01)*sin(w*60.)*exp(-w*w*420.)*(1.-t);}return g;}
// what a wet street shows of the houses: walk along the mirrored ray through the distance map until a wall is tall enough to meet it
vec3 mirrorTown(vec3 p,vec3 r){p.y-=wG(p.xz);vec3 sky=mix(wLow,wTop,smoothstep(0.,.7,r.y));float f=length(r.xz),k=r.y/max(f,.001);if(p.y>4.||k>3.)return sky;vec2 d=r.xz/f;float t=.7;
for(int i=0;i<15;i++){vec2 q=p.xz+d*t,u=wUv(q);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.||t>95.)break;float s=texture2D(wField,u).r*15.94-8.;if(s<.2){vec4 b=texture2D(wTown,u);float y=p.y+t*k;if(b.a*64.>y+.2){
vec2 c=vec2((q.x*d.y-q.y*d.x)*.42+q.x*.1,y/3.3),g=abs(fract(c)-.5);float w=smoothstep(.27,.2,g.x)*smoothstep(.3,.24,g.y),h=h21(floor(c));vec3 a=pow(b.rgb,vec3(2.2))*wLit;a=mix(a,wLow*.18,w*.75);
vec3 sp=textureLod(uSpill,wUv(q-d*2.),0.).rgb;a+=wNight*(vec3(1.,.66,.34)*w*step(.68,h)*.7+sp*(pow(b.rgb,vec3(2.2))*1.6*smoothstep(9.,1.5,y)+.75*smoothstep(3.6,2.6,y)));if(wNight>0.&&uFloodNear>0.)a+=wNight*pow(b.rgb,vec3(2.2))*floodAt(vec3(q.x,y,q.y),vec3(-d.x,0.,-d.y));return mix(a,wLow,smoothstep(30.,110.,t)*.6);}t+=1.7;}else t+=max(s*.96,.5);}return sky;}
vec3 wetMirror(vec3 p,vec3 n,float film,float calm){vec3 v=p-cameraPosition;float l=length(v);v/=l;n=normalize(mix(vec3(0.,1.,0.),n,(1.-calm)*.22*exp(-l*.045)));if(wRain>0.&&l<26.){vec2 g=ripples(p.xz)*wRain*(1.-l/26.);n=normalize(n+vec3(g.x,0.,g.y)*(.10+.22*calm));}
float F=.02+.98*pow(1.-clamp(dot(-v,n),0.,1.),5.);vec3 r=reflect(v,n);r.y=abs(r.y)+.012;return mirrorTown(p,r)*F*film*.9;}
`;
// l = place in the window 0..1, z = its size in metres, returns colour and cover
export const CURTAIN = `
vec4 curtain(vec2 l,vec2 z,float sd){float t=h11(sd*1.73+.31),h=h11(sd*5.17+.7),j=h11(sd*9.7+.2);vec3 c=h<.62?mix(vec3(.74,.71,.63),vec3(.85,.85,.82),h*1.6):mix(vec3(.42),.45+.32*cos(6.283*(j+vec3(0.,.31,.6))),.55);
float x=l.x*z.x,pw=fwidth(x),pl=mix(.8,.62+.38*(.5+.5*sin(x*46.+2.5*vn(vec2(x*5.,l.y*1.5+sd)))),smoothstep(.05,.015,pw)),e=min(l.x,1.-l.x),a=0.;if(z.x>2.2)t=t<.5?.55+t*.4:.9;
if(t<.2){c=vec3(.82,.82,.79)*pl;a=.62*(j>.55?step(l.y,.5+.02*sin(x*20.)):1.);}
else if(t<.5){float w=(.15+.13*j)*(1.+.3*(1.-l.y)*sin(sd*3.));a=.97*smoothstep(w+.012,w,e);c*=pl*(.7+.3*smoothstep(w,w*.3,e));}
else if(t<.66){float b=1.-(.18+.62*j);a=.97*step(b,l.y);c*=.92+.08*step(b+.03,l.y);if(l.y<b+.03)c*=.6;}
else if(t<.76){float y=l.y*z.y*17.,q=fwidth(y);c=vec3(.72,.71,.67)*mix(.62,.35+.65*smoothstep(.1,.5,fract(y)),smoothstep(.7,.25,q));a=.95*step(h*.5,l.y);}
else if(t<.83){a=.97;c*=pl;if(abs(l.x-.5)<.006)c*=.5;}
return vec4(c*mix(.55,1.,smoothstep(1.,.75,l.y)),a);}
`;
// the hills as a small picture for the shaders, one pixel for ten metres
export function hillMap(city) {
  const { x, y, c, w, h } = city.hills, S = 2, W0 = w * S, H0 = h * S, d = new Uint16Array(W0 * H0), s = c / S; for (let j = 0; j < H0; j++) for (let i = 0; i < W0; i++) d[j * W0 + i] = THREE.DataUtils.toHalfFloat(rise(x + (i + .5) * s, y + (j + .5) * s));
  const t = new THREE.DataTexture(d, W0, H0, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; W.wHill.value = t; W.wHillF.value.set(x, -y, w * c, -h * c);
}
// a map of house heights and wall colours, one pixel per metre
export function townMap(city, walls, field) {
  const [x0, y0, x1, y1] = city.frame, w = Math.ceil(x1 - x0), h = Math.ceil(y1 - y0), layer = f => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.setTransform(w / (x1 - x0), 0, 0, h / (y1 - y0), -x0 * w / (x1 - x0), -y0 * h / (y1 - y0)); const fill = (rings, col) => { g.fillStyle = col; g.beginPath(); for (const r of rings) { r.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); } g.fill('evenodd'); }; f(fill); return g.getImageData(0, 0, w, h).data; };
  const list = city.buildings.filter(b => !b.open && b.y < 2.5).sort((a, b) => a.H - b.H), col = layer(f => list.forEach(b => f(b.r, `rgb(${(walls.get(b) || [150, 140, 130]).map(v => v | 0).join()})`))), up = layer(f => list.forEach(b => f(b.r, `rgb(${Math.min(255, b.H * 4) | 0},0,0)`)));
  const roof = layer(f => { const c = v => `rgb(${v * 16 | 0},0,0)`; f([terrace], c(SOFFIT)); f([deck], c(DECK - BEAM)); for (const u of city.under) f([u.r], c(u.h)); });
  for (let i = 0; i < col.length; i += 4) col[i + 3] = up[i]; const tex = d => { const t = new THREE.DataTexture(new Uint8Array(d.buffer), w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  W.wTown.value = tex(col); two.cover = tex(roof); two.field = field; W.wFrame.value.set(x0, -y0, city.grid[0] * city.grid[2], city.grid[1] * city.grid[2]);
}
// wetness and grime for the ordinary materials of props and hand-made buildings
const done = new WeakSet();
export function weatherize(m, ground = false) {
  if (done.has(m)) return m; done.add(m); const prev = m.onBeforeCompile, key = prev.toString() + m.customProgramCacheKey(); // both: the same code may be given different pieces of shader
  m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); Object.assign(s.uniforms, W);
    s.vertexShader = 'varying vec3 vWw;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
{vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
vWw=(modelMatrix*q).xyz;}`);
    s.fragmentShader = 'varying vec3 vWw;\n' + (/float h11\(/.test(s.fragmentShader) ? '' : NOISE) + WET + s.fragmentShader.replace('#include <lights_physical_fragment>', `{vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);float up=smoothstep(.45,.9,wn.y),ex=wOpen(vWw),wt=wWet*ex*up;
float d=vn(vec2((vWw.x+vWw.z)*1.9,vWw.y*.35))*.6+vn(vWw.xz*.8+vWw.y)*.4;diffuseColor.rgb*=1.-.15*smoothstep(.48,.78,d);
${ground ? `float pd=puddle(vWw.xz)*wt;vec2 cl=floor(vWw.xz*2.3);vec2 cp=fract(vWw.xz*2.3)-.5-(vec2(h21(cl),h21(cl+3.))-.5)*.7;diffuseColor.rgb*=1.-.45*step(.7,h21(cl+8.))*smoothstep(.055,.035,length(cp));diffuseColor.rgb*=.78+.3*vn(vWw.xz*.17);
diffuseColor.rgb*=mix(1.,.44,wt)*mix(1.,.5,pd);roughnessFactor=mix(roughnessFactor,.4,wt);roughnessFactor=mix(roughnessFactor,.3,pd);float fl=max(pd,wt*.42);if(fl>.01)totalEmissiveRadiance+=wetMirror(vWw,wn,fl,pd);`
      : 'diffuseColor.rgb*=mix(1.,.64,wt)*mix(1.,.9,wWet*ex);roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.22),wt);'}}
#include <lights_physical_fragment>`); };
  m.customProgramCacheKey = () => key + 'wear' + ground; m.needsUpdate = true; return m;
}
export function weatherizeAll(root, skip) { root.traverse(o => { for (const m of [o.material].flat()) if (m && m !== skip && m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.transparent && !m.alphaTest && m.roughness > .15) weatherize(m, m.userData.ground); }); }

// ---------- a low grey sky ----------
export function greySky() {
  const u = { top: W.wTop, low: W.wLow, wTime: W.wTime, veil: { value: 1 } }, m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);\n#ifdef USE_REVERSED_DEPTH_BUFFER\ngl_Position=vec4(q.xy,q.w*1e-7,q.w);\n#else\ngl_Position=vec4(q.xy,q.w*.999999,q.w);\n#endif\n}', // endlessly far away, wherever the camera is
    fragmentShader: `varying vec3 vD;uniform vec3 top,low;uniform float wTime,veil;${NOISE}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec2 p=d.xz/(y+.16)*1.5+wTime*.006;p+=vn(p*.7)*.8;float n=0.,a=.5;for(int i=0;i<5;i++){n+=a*vn(p);p=p*2.03+17.;a*=.5;}
float m=smoothstep(.25,.75,n);vec3 c=mix(low,top,smoothstep(0.,.65,y));c*=mix(1.,.72+.5*m,smoothstep(.02,.22,y));gl_FragColor=vec4(c,smoothstep(0.,1.,veil*1.5-.5*smoothstep(.3,.7,n)));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.scale.setScalar(2300); m.frustumCulled = false; m.renderOrder = 2; return m;
}
// ---------- a clear sky with drifting summer clouds; never much brighter than white, so nothing in the street is washed out ----------
export function blueSky() {
  const u = { top: { value: new THREE.Vector3() }, low: { value: new THREE.Vector3() }, glow: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector3(0, 1, 0) }, disc: { value: 1 }, night: { value: 0 }, wTime: W.wTime }, m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);\n#ifdef USE_REVERSED_DEPTH_BUFFER\ngl_Position=vec4(q.xy,q.w*1e-7,q.w);\n#else\ngl_Position=vec4(q.xy,q.w*.999999,q.w);\n#endif\n}', // endlessly far away, wherever the camera is
    fragmentShader: `varying vec3 vD;uniform vec3 top,low,glow,sun;uniform float wTime,disc,night;${NOISE}
float cloud(vec2 p){float n=0.,a=.5;for(int i=0;i<6;i++){n+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return n;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.),s=max(dot(d,sun),0.);vec3 c=mix(low,top,1.-exp(-y*3.4));c+=glow*(.22*pow(s,6.)+.45*pow(s,60.));
vec2 p=d.xz/(y+.12)*.85+wTime*.004,q=p+vec2(vn(p*1.7),vn(p*1.7+9.))*.35;float n=cloud(q*1.25),cov=smoothstep(.50,.72,n)*smoothstep(.015,.16,y),lit=clamp((n-cloud(q*1.25+normalize(sun.xz+.001)*.14))*4.+.62,0.,1.);
vec3 cl=mix(mix(low,top,.35)*.92,glow*1.02+low*.12,lit)*mix(1.,.90,smoothstep(.70,.9,n));c=mix(c,cl,cov*.92);c+=glow*disc*(1.-night)*(1.-cov*.95)*smoothstep(.99985,.99993,s)*14.;if(night>.02){vec2 g=vec2(atan(d.x,d.z)*70./max(.35,sqrt(1.-y*y)*1.),asin(y)*90.),gi=floor(g);float r=h21(gi);c+=vec3(.9,.95,1.)*disc*smoothstep(.3,1.,night)*step(.965,r)*smoothstep(.09,.02,length(fract(g)-.5-(vec2(h21(gi+3.),h21(gi+7.))-.5)*.7))*(.05+.5*pow(h21(gi+11.),6.))*(1.-cov)*smoothstep(.12,.5,y);}gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.scale.setScalar(2300); m.frustumCulled = false; m.renderOrder = 2; return m;
}
// ---------- falling rain: streaks in a box that follows the camera, none under a roof ----------
export function rainfall(n = 9000) {
  const g = new THREE.InstancedBufferGeometry(), r = new Float32Array(n * 4).map(() => Math.random()), colour = { value: new THREE.Vector3(1, 1, 1) }; g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...W, colour, tDepth: { value: null }, uP: { value: new THREE.Vector4() }, uFull: { value: new THREE.Vector2(1, 1) }, uAlone: { value: 0 } }, // uAlone: laid on top of the finished scene, so it looks up itself what stands in front
    vertexShader: `attribute vec4 aR;varying float vA;uniform float wTime;uniform sampler2D wField;uniform vec4 wFrame;${HILL}${WIND}
void main(){vec3 box=vec3(34.,15.,34.);float fall=8.+3.*aR.w,g=gust(cameraPosition.xz);vec3 v=vec3(wWind.x*5.5*g,-fall,wWind.y*5.5*g);vec3 p=mod(aR.xyz*box+vec3(wBlow.x*.45,-fall*wTime,wBlow.y*.45)-cameraPosition,box)-box*.5+cameraPosition;p.y+=2.;vec3 e=cameraPosition-p;float l=length(e);vec3 ax=normalize(v),sd=normalize(cross(ax,e));
float c=texture2D(wField,(p.xz-wFrame.xy)/vec2(wFrame.z,-wFrame.w)).g*16.;vA=(p.y-wG(p.xz)<c+.3?0.:1.)*smoothstep(.8,2.5,l)*smoothstep(18.,9.,l)*(.5+.5*aR.w);p+=sd*position.x*(.004+l*.0011)-ax*position.y*(.28+.22*aR.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying float vA;uniform vec3 colour;uniform float wRain;uniform highp sampler2D tDepth;uniform vec4 uP;uniform vec2 uFull;uniform float uAlone;void main(){if(vA<.01)discard;if(uAlone>.5){float d=textureLod(tDepth,gl_FragCoord.xy/uFull,0.).r;
#ifdef USE_REVERSED_DEPTH_BUFFER
if(gl_FragCoord.z<d)discard;
#else
if(gl_FragCoord.z>d)discard;
#endif
}gl_FragColor=vec4(colour,vA*.3*min(1.,wRain));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; m.userData.colour = colour; return m;
}
// ---------- fallen leaves and litter ----------
export function litter(city, world) {
  const R = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); }, spots = [], add = (x, y, s, c) => { if (world.dist(x, y) < .12) return; spots.push([x, y, s, c]); }, leaf = ['#b08a34', '#8a5c28', '#c4a044', '#76582e', '#98943f', '#b36a30'];
  city.props.trees.forEach(([x, y], i) => { for (let k = 0; k < 14; k++) { const a = R(i, k) * 6.283, d = .4 + 6 * R(i, k + 40) ** .8; add(x + Math.cos(a) * d, y + Math.sin(a) * d, .08 + .07 * R(k, i), leaf[R(k, i + 3) * 6 | 0]); } });
  let i = 0; for (const b of city.buildings) for (const [ax, ay, bx, by, base, street] of b.w) { if (!street || base > 1) continue; const l = Math.hypot(bx - ax, by - ay), nx = (by - ay) / l, ny = -(bx - ax) / l; for (let u = 2 * R(i++); u < l; u += 1.2 + 9 * R(i++)) { const c = 1 + (R(i, 7) * 5 | 0); for (let k = 0; k < c; k++) { const v = u + (R(i, k) - .5) * .9, o = .14 + .4 * R(k, i) ** 2, paper = R(i, k + 9) > .93; add(ax + (bx - ax) * v / l + nx * o, ay + (by - ay) * v / l + ny * o, paper ? .09 : .06 + .05 * R(k, i + 1), paper ? '#c9c6bc' : leaf[R(i, k + 5) * 6 | 0]); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.7, 0, 0, 0, .12, .42, .75, .05, 0, 0, .02, -.42], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const mat = weatherize(new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide })), group = new THREE.Group(), cells = new Map(); for (const s of spots) { const k = Math.floor(s[0] / 90) + ',' + Math.floor(s[1] / 90); cells.has(k) || cells.set(k, []); cells.get(k).push(s); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); for (const l of cells.values()) { const m = new THREE.InstancedMesh(g, mat, l.length); l.forEach(([x, y, s, col], i) => { m.setMatrixAt(i, M.compose(new THREE.Vector3(x, world.height(x, y) + .012, -y), q.setFromAxisAngle(Y, R(x, y) * 6.28), new THREE.Vector3(s, s, s))); m.setColorAt(i, c.set(col)); }); m.computeBoundingSphere(); m.receiveShadow = true; m.userData.near = m.boundingSphere; group.add(m); }
  return { group, tick(cam) { for (const m of group.children) m.visible = Math.hypot(m.userData.near.center.x - cam.position.x, m.userData.near.center.z - cam.position.z) < m.userData.near.radius + 45; } };
}
