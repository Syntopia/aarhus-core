// Light that knows the city. Once, at the start, the graphics card works out for every square metre and four heights how much sky is
// left between the houses, on which side it is, and which colour the walls around throw back. A second map holds the light that shops
// and street lamps spill on the ground at night, and the shade under the trees. Nothing here moves, so it costs a few lookups per pixel.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { W, FLOOD, HILL, joinMaps } from './weather.js';
import { SHOPS } from './rooms.js';
import { fine } from './spill.js';
const HEIGHTS = [.7, 4, 9, 17], SKY = .8; // metres; pixels per metre
export const T = { uLight: { value: null }, uSpill: W.uSpill, uLF: W.wFrame, uCity: { value: 1 }, uGlowK: { value: 1 }, wNight: W.wNight, wFlood: W.wFlood, wFloodA: W.wFloodA, uFloodNear: W.uFloodNear, wHill: W.wHill, wHillF: W.wHillF };

export function bakeCity(renderer, city) {
  joinMaps(renderer);
  const w = Math.round(W.wFrame.value.z), h = Math.round(W.wFrame.value.w), rt = new THREE.WebGLArrayRenderTarget(Math.round(w * SKY), Math.round(h * SKY), 8, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const q = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { wTown: W.wTown, wField: W.wField, uF: W.wFrame, uH: { value: 0 }, uMode: { value: 0 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 vU;uniform sampler2D wTown,wField;uniform vec4 uF;uniform float uH;uniform int uMode;
vec2 U(vec2 p){return (p-uF.xy)/vec2(uF.z,-uF.w);}float S(vec2 p){return texture2D(wField,U(p)).r*15.94-8.;}
float R(vec2 p){return texture2D(wField,U(p)).g*16.;}float H(vec2 p){return R(p)>uH&&S(p)>0.?0.:texture2D(wTown,U(p)).a*64.;} // a street under a house is open below its ceiling
void main(){vec2 p=uF.xy+vU*vec2(uF.z,-uF.w);if(S(p)<-7.5&&H(p)<.3){gl_FragColor=uMode==0?vec4(1.,1.,.5,.5):vec4(0.,0.,0.,1.);return;}for(int i=0;i<4;i++){if(H(p)<uH+.3)break;vec2 g=vec2(S(p+vec2(1.,0.))-S(p-vec2(1.,0.)),S(p+vec2(0.,1.))-S(p-vec2(0.,1.)));p+=normalize(g+1e-4)*max(.7,.7-S(p));} // a wall asks for the light just outside it
float up=0.,c0=0.,r0=R(p),in0=step(uH,r0)*step(.5,r0);vec2 c1=vec2(0.);vec3 b=vec3(0.);for(int a=0;a<24;a++){float A=(float(a)+.5)/24.*6.28319;vec2 d=vec2(cos(A),sin(A));float s=0.,t=.6,lid=99.,un=in0;vec3 k=vec3(0.);for(int i=0;i<30;i++){vec2 u=U(p+d*t);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;vec4 m=texture2D(wTown,u);if(un>.5){float r=R(p+d*t);if(r>uH&&r>.5)lid=(r0-uH)/t;else un=0.;}float e=(H(p+d*t)-uH)/t;if(e>s){s=e;k=un>.5||in0>.5&&t<4.?vec3(.42,.41,.38):m.rgb;}t*=1.17;}
float an=atan(s),f=1.-.63662*(an+sin(an)*cos(an)),v=cos(an)*cos(an);if(in0>.5){float al=atan(lid),fl=1.-.63662*(al+sin(al)*cos(al)),vl=cos(al)*cos(al);f=max(0.,f-fl);v=max(0.,v-vl);if(s>lid)k=vec3(.36,.35,.32);k*=.62;}up+=v;c0+=f;c1+=d*f*2.;b+=pow(k,vec3(2.2))*(1.-.5*(v+f));}
b+=in0*24.*vec3(.17,.15,.12);gl_FragColor=uMode==0?vec4(up/24.,c0/24.,c1/24.*.4+.5):vec4(sqrt(b/24.),1.);}` })), old = renderer.getRenderTarget();
  HEIGHTS.forEach((y, i) => { for (const m of [0, 1]) { q.material.uniforms.uH.value = y; q.material.uniforms.uMode.value = m; renderer.setRenderTarget(rt, i + m * 4); q.render(renderer); } }); renderer.setRenderTarget(old); q.material.dispose(); T.uLight.value = rt.texture;

  // the cathedral: the box its floodlights fill, and what its walls throw back on the paving
  const nave = city.buildings.filter(b => /Aarhus Domkirke/.test(b.name || '')); if (nave.length) { const a = -15.4 * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), all = nave.flatMap(b => b.r[0].map(([x, y]) => [x * c + y * n, y * c - x * n])), [u0, u1, v0, v1] = [0, 1].flatMap(i => [Math.min(...all.map(p => p[i])), Math.max(...all.map(p => p[i]))]), u = (u0 + u1) / 2, v = (v0 + v1) / 2; W.wFlood.value.set(u * c - v * n, -(u * n + v * c), (u1 - u0) / 2 + .6, (v1 - v0) / 2 + .6); W.wFloodA.value.set(c, -n); }
}
// what drawSpill in spill.js needs, and what it gives
export const spillOf = (city, lamps) => ({ w: Math.round(W.wFrame.value.z), h: Math.round(W.wFrame.value.w), x0: W.wFrame.value.x, y1: -W.wFrame.value.y, shops: SHOPS, lamps: lamps.map(l => [l[0], l[1]]), nave: city.buildings.filter(b => /Aarhus Domkirke/.test(b.name || '')).map(b => ({ y: b.y, r: b.r })), trees: city.props.trees.map(t => [t[0], t[1], t[2]]) });
export function showSpill(data) {
  const w = Math.round(W.wFrame.value.z), h = Math.round(W.wFrame.value.w), t = new THREE.DataTexture(data, w * fine(), h * fine()); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; T.uSpill.value = t; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };
}

const CODE = `
uniform highp sampler2DArray uLight;uniform sampler2D uSpill;uniform vec4 uLF;uniform float uCity,uGlowK;varying vec3 vLp;
vec2 lUv(vec2 p){return (p-uLF.xy)/vec2(uLF.z,-uLF.w);}
vec4 lAt(vec2 u,float y,float k){float f=y<4.?(y-.7)/3.3:y<9.?1.+(y-4.)*.2:2.+(y-9.)*.125;f=clamp(f,0.,2.999);float i=floor(f);return mix(texture(uLight,vec3(u,i+k)),texture(uLight,vec3(u,i+1.+k)),f-i);}
// how much of the full skylight arrives at p on a surface facing n, and in which colour
vec3 cityLight(vec3 p,vec3 n){vec2 u=lUv(p.xz+n.xz*1.15);vec4 s=lAt(u,p.y,0.);vec3 b=lAt(u,p.y,4.).rgb;b*=b;vec2 d=(s.zw-.5)*2.5;float side=clamp(s.y+.785*dot(d,n.xz),0.,1.15),up=s.x;
float roof=smoothstep(.3,.6,n.y)*smoothstep(3.2,4.5,p.y);up=mix(up,1.,roof);b*=1.-.8*roof;float wall=sqrt(max(0.,1.-n.y*n.y));
float sky=n.y>0.?mix(up,.55*side+.45*up*.55,wall*wall):mix(.30*up,.55*side+.25*up,wall*wall);return vec3(sky)*1.22+b*1.5;}
`;
const seen = new WeakSet();
export function cityLit(m) {
  if (seen.has(m)) return; seen.add(m); const prev = m.onBeforeCompile, key = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = function (s, r) { prev?.call(m, s, r); Object.assign(s.uniforms, T);
    s.vertexShader = 'varying vec3 vLp;\n' + (/float wG\(/.test(s.vertexShader) ? '' : HILL) + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
{vec4 lq=vec4(transformed,1.);
#ifdef USE_INSTANCING
lq=instanceMatrix*lq;
#endif
vLp=(modelMatrix*lq).xyz;vLp.y-=wG(vLp.xz);}`);
    s.fragmentShader = (/uniform float wNight|,wNight/.test(s.fragmentShader) ? '' : 'uniform float wNight;') + (/floodAt\(/.test(s.fragmentShader) ? '' : FLOOD) + (/uSpill/.test(s.fragmentShader) ? CODE.replace('uniform sampler2D uSpill;', '') : CODE) + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{vec3 ln=normalize((vec4(normal,0.)*viewMatrix).xyz);vec4 sp=vLp.y<4.5?textureLod(uSpill,lUv(vLp.xz+ln.xz*.3),0.):vec4(0.);vec3 k=vec3(1.);if(uCity>0.)k=mix(k,cityLight(vLp,ln)*(1.-.42*sp.a*smoothstep(4.,2.,vLp.y)),uCity);reflectedLight.indirectDiffuse*=k;reflectedLight.indirectSpecular*=mix(vec3(1.),min(k,vec3(1.)),.55);
float wl=1.-abs(ln.y);vec3 far=wl>.3&&vLp.y<16.?textureLod(uSpill,lUv(vLp.xz+ln.xz*4.),0.).rgb:vec3(0.);
reflectedLight.indirectDiffuse+=diffuseColor.rgb*uGlowK*wNight*1.45*(sp.rgb*(ln.y>0.?.45+.55*ln.y:.45)*smoothstep(4.5,.6,vLp.y)+far*wl*.42*smoothstep(16.,1.,vLp.y)*(.35+.65*smoothstep(0.,3.5,vLp.y))+(ln.y<-.6&&vLp.y<7.?textureLod(uSpill,lUv(vLp.xz),0.).rgb*.5:vec3(0.)));
if(wNight>0.&&uFloodNear>0.)reflectedLight.indirectDiffuse+=diffuseColor.rgb*uGlowK*wNight*1.45*floodAt(vLp,ln);} // the lit pavement throws light up the fronts`); };
  m.customProgramCacheKey = () => key + 'city-lit'; m.needsUpdate = true;
}
export const lightAll = root => root.traverse(o => { for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial) cityLit(m); });
