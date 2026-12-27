// Makes the inside of ARoS and the Dome something to draw, from the arrays aros-inside.js worked out. All surfaces are in one shader. The museum's light comes from two small grids (sky and lamps); below ground, in the corridors and the Dome, it is a formula, so that it can change colour from one moment to the next.
// In three.js here: x = s, y = z, z = −t (see aros-plan.js).
import * as THREE from 'three';
import { DOME, LOW, turn } from './aros-plan.js';

const mesh = a => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aK', 1], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(a[k], n)); g.setIndex(new THREE.BufferAttribute(a.index, 1)); g.computeBoundingSphere(); return g; }, f = v => v.toFixed(4);
const NOISE = 'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n';
// what the Dome and the corridors give: their colour, and where one is. d: metres from the Dome's middle
const DEEP = `uniform vec3 uDome,uRim,uOpen,uSunD,uSunC,uHallA,uHallB;const vec2 MID=vec2(${f(DOME.c[0])},${f(-DOME.c[1])});
vec3 hue(vec3 p){float d=distance(p.xz,MID),w=.5+.5*sin(p.z*.055+p.x*.03+uHallA.b*3.);vec3 c=mix(uHallA,uHallB,w);return mix(c,uDome*.8+uRim*.2,smoothstep(44.,25.,d)*smoothstep(1.,-3.,p.y)*.6);}
float spot(vec3 p){if(uSunD.y<.05)return 0.;vec2 q=p.xz+uSunD.xz*((${f(DOME.top)}-p.y)/uSunD.y)-MID;return smoothstep(${f(DOME.eye + .04)},${f(DOME.eye - .06)},length(q));}
`;

export function room(data) {
  const [NX, NY, NZ] = data.size, half = t => { t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }, grid = a => { const t = new THREE.Data3DTexture(a, NX, NY, NZ); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.unpackAlignment = 1; return half(t); };
  const V = (...a) => ({ value: new THREE.Vector3(...a) }), u = { uDay: { value: grid(data.day) }, uLamp: { value: grid(data.lamps) }, uDayC: V(), uLampC: V(), uLampOn: { value: 1 }, uArt: { value: null }, uBox: V(1 / data.span[0], 1 / data.span[1], 1 / data.span[2]), uAx: V(Math.cos(turn), 0, -Math.sin(turn)), uDome: V(1, .3, .05), uRim: V(1, .6, .2), uOpen: V(.5, .7, 1), uSunD: V(0, 1, 0), uSunC: V(), uHallA: V(.42, .10, .9), uHallB: V(.9, .16, .62), uGlass: V(1, 1, 1), uLid: { value: 0 }, uCloud: { value: 0 }, uTime: { value: 0 } };
  const sheet = new THREE.Texture(data.art); sheet.flipY = false; sheet.generateMipmaps = true; sheet.minFilter = THREE.LinearMipmapLinearFilter; sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 8; sheet.needsUpdate = true; u.uArt.value = sheet;

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, shadowSide: THREE.DoubleSide }); mat.onBeforeCompile = q => { Object.assign(q.uniforms, u);
    q.vertexShader = 'attribute float aK;varying float vK;varying vec2 vQ;varying vec3 vL,vM,vWorld;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK;vQ=uv;vL=position;vM=normal;vWorld=(modelMatrix*vec4(position,1.)).xyz;');
    q.fragmentShader = `precision highp sampler3D;uniform sampler3D uDay,uLamp;uniform sampler2D uArt;uniform vec3 uDayC,uLampC,uBox,uAx;uniform float uLampOn;varying float vK;varying vec2 vQ;varying vec3 vL,vM,vWorld;
${NOISE}${DEEP}float gMetal,gShine;vec3 gGlow;bool gDeep;
vec3 field(vec3 p,vec3 n){vec3 q=(p+n*.7+vec3(0.,5.,0.))*vec3(1.,1.,-1.)*uBox;vec4 d=textureLod(uDay,q,0.),l=textureLod(uLamp,q,0.);return max(d.a+dot(d.rgb,n),d.a*.2)*uDayC+max(l.a+dot(l.rgb,n),l.a*.2)*uLampC;}
` + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{int k=int(vK+.5);vec3 m=abs(vM);vec2 q=m.y>.75?vL.xz:m.x>.7?vL.zy:vL.xy;float px=length(fwidth(q))+1e-4,near=smoothstep(.03,.006,px);gMetal=0.;gShine=.015;gGlow=vec3(0.);gDeep=vL.z>-6.19&&(vL.y<4.4||distance(vL.xz,MID)<21.);vec3 c=diffuseColor.rgb;
if(k==0){c*=.965+.05*n1(q*1.3);}
else if(k==1){vec2 g=m.y>.6?vL.zx:vec2(vL.x+vL.z,vL.y);float b=g.y/.145,i=floor(b),l=(g.x+h1(vec2(i,3.))*5.)/2.4,a=n1(vec2(g.x*3.,g.y*42.)+i*7.)*.5+n1(vec2(g.x*9.,g.y*120.))*.5;c*=.86+.22*h1(vec2(i,floor(l)))+.16*(a-.5)*near;float e=min(min(fract(b),1.-fract(b))*.145,min(fract(l),1.-fract(l))*2.4);c*=1.-.45*smoothstep(.004,.001,e)*smoothstep(.02,.003,px);gShine=.05;}
else if(k==2){gMetal=.5;gShine=.05;}
else if(k==3){float a=h1(floor(q*140.)),v=n1(q*.5);c*=.94+.05*v+.08*(a-.5)*smoothstep(.012,.003,px);vec2 e=abs(fract(q/2.4)-.5)*2.4;c*=1.-.14*smoothstep(1.194,1.198,max(e.x,e.y))*near;gShine=.06;}
else if(k==4){c*=.7+.3*n1(q*3.);gGlow=c*vec3(.35,.75,.68)*(.35+.65*uLampOn);gShine=.12;}
else if(k==5){float a=n1(q*2.)*.5+n1(q*8.)*.3+n1(q*40.)*.2;c*=.82+.3*a;float e=abs(fract(vQ.x/2.35)-.5)*2.35;c*=1.-.5*smoothstep(1.166,1.171,e)*smoothstep(.04,.004,px);}
else if(k==6){float b=vQ.x/.115,i=floor(b);c*=.80+.24*h1(vec2(i,1.))+.16*(n1(vec2(vQ.x*30.,vQ.y*2.+i*9.))-.5)*near;c*=1.-.35*smoothstep(.07,.0,min(fract(b),1.-fract(b)))*smoothstep(.05,.008,px);}
else if(k==7){vec2 p=vL.xz-MID;float r=length(p),a=atan(p.y,p.x),i=floor(r/.082),n=max(8.,floor(6.2832*r/.27)),l=a/6.2832*n+.5*mod(i,2.);float e=min(min(fract(r/.082),1.-fract(r/.082))*.082,min(fract(l),1.-fract(l))*.27);c*=.84+.26*h1(vec2(i,floor(l)))*smoothstep(.12,.02,px)+.09*(1.-smoothstep(.12,.02,px))+.08*(n1(p*.8)-.5);c*=1.-.42*smoothstep(.009,.002,e)*smoothstep(.045,.008,px);}
else if(k==8){c*=texture2D(uArt,vQ).rgb;}
else if(k==9){gGlow=c*(gDeep?2.4:.35+2.6*uLampOn);}
else if(k==10){c*=.92+.12*n1(q*3.)+.05*n1(q*30.);}
else if(k==11){float y=vL.y-(${f(DOME.foot)}),up=exp(-max(y,0.)/1.5);vec3 b=mix(uDome,uRim,up*.85);c=vec3(0.);gGlow=b*(.60+.55*exp(-max(y,0.)/4.5)+.7*up)*(1.+.015*(n1(vQ*90.)-.5));gGlow+=uSunC*spot(vL)*1.6;}
else if(k==12){vec2 g=vL.xz*9.,i=floor(g),b=vec2(9.);float id=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 o=vec2(x,y),w=i+o+.5+.4*(vec2(h1(i+o),h1(i+o+7.))*2.-1.);float d=length(g-w);if(d<b.x){b.y=b.x;b.x=d;id=h1(i+o+3.);}else if(d<b.y)b.y=d;}c*=(.55+.75*id)*(.35+.65*smoothstep(.0,.35,b.y-b.x));}
else if(k==13){c*=.9+.2*n1(q*20.);gShine=.03;}
else if(k==14){c*=.96+.06*n1(q*2.);}
else if(k==15){vec3 p=vL;gGlow=(distance(p.xz,MID)<3.?uDome*1.1+uRim*.4:hue(p)*2.6+.25);c=vec3(0.);}
else if(k==16){c*=.88+.14*n1(q*1.7)+.08*n1(q*23.);gShine=.03;}
else if(k==17){c*=.8+.3*h1(floor(q*180.))*near+.1*(1.-near);}
diffuseColor.rgb=c;}`)
      // what falls on it: a formula below ground, the two grids in the museum. The sun only comes in through the glass above the hall
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{vec3 n=normalize(vM)*(gl_FrontFacing?1.:-1.),v=normalize(cameraPosition-vWorld),e;int k=int(vK+.5);
if(gDeep){reflectedLight.directDiffuse=vec3(0.);reflectedLight.directSpecular=vec3(0.);float d=distance(vL.xz,MID);
if(d<20.7){float in1=smoothstep(17.9,17.0,d),low=smoothstep(${f(DOME.foot)},${f(LOW)},vL.y);vec3 toMid=vec3(MID.x-vL.x,0.,MID.y-vL.z)/max(d,.1);e=(uDome*.8+uRim*.2)*(.50+.42*n.y+.12*dot(n,toMid))*mix(.42,1.,in1)*(1.-.22*low*(1.-abs(n.y)));e+=uRim*.35*(1.-in1)*max(0.,.5+.5*n.y)*(1.-low*.6);e+=uOpen*.10*max(0.,.45+.55*n.y)*in1;e+=uSunC*spot(vL)*max(0.,dot(n,uSunD))*1.6;if(k==12)e*=.6;}
else{float y=vQ.y;float s=exp(-y/.5)+exp(-max(3.05-y,0.)/.5);e=hue(vL)*(abs(n.y)>.7?(.24+.8*exp(-y/.9)):.22+.62*s);}
reflectedLight.indirectDiffuse=diffuseColor.rgb*e;reflectedLight.indirectSpecular=vec3(0.);}
else{e=field(vL,n);reflectedLight.indirectDiffuse=diffuseColor.rgb*e*(1.-gMetal*.6);vec3 nw=n.x*uAx+vec3(0.,n.y,0.)+n.z*vec3(-uAx.z,0.,uAx.x),r=reflect(-v,nw);r=vec3(dot(r,uAx),r.y,dot(r,vec3(-uAx.z,0.,uAx.x)));float fr=pow(1.-max(dot(v,nw),0.),4.);reflectedLight.indirectSpecular=field(vL+r*2.2,r)*(gMetal*.9*diffuseColor.rgb+gShine+fr*gShine*5.);reflectedLight.directSpecular*=.25;}}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gGlow;'); }; mat.customProgramCacheKey = () => 'aros';

  // the glass: the sky above the beams, and at both ends the town itself, drawn once when one comes in (aros-door.js)
  const views = [0, 1].map(() => { const t = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, samples: 2 }); t.texture.generateMipmaps = false; return t; }); Object.assign(u, { uN: { value: views[0].texture }, uS: { value: views[1].texture }, uMN: { value: new THREE.Matrix4() }, uMS: { value: new THREE.Matrix4() }, uSeen: { value: 0 } });
  const pane = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: 'attribute float aK;varying float vK;varying vec3 vW;void main(){vK=aK;vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', fragmentShader: `uniform sampler2D uN,uS;uniform mat4 uMN,uMS;uniform vec3 uGlass;uniform float uSeen;varying float vK;varying vec3 vW;
void main(){vec3 d=normalize(vW-cameraPosition),c=uGlass*(.8+.35*max(d.y,0.));if(vK>1.5&&vK<3.5&&uSeen>.5){bool s=vK<2.5;vec4 p=(s?uMS:uMN)*vec4(d,0.);if(p.w>0.){vec2 q=clamp(p.xy/p.w*.5+.5,.002,.998);c=(s?texture2D(uS,q):texture2D(uN,q)).rgb*.94;}}gl_FragColor=vec4(c,1.);}` });
  const clear = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: u, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'varying vec3 vW,vN;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', fragmentShader: 'uniform vec3 uDayC,uLampC;varying vec3 vW,vN;void main(){float f=pow(1.-abs(dot(normalize(cameraPosition-vW),normalize(vN))),3.);gl_FragColor=vec4((uDayC*.42+uLampC*.3)*vec3(.86,.97,.95),.10+.42*f);}' });
  // the round opening: sky, or a lid that shines when it rains
  const eye = new THREE.Mesh(new THREE.CircleGeometry(DOME.eye + .06, 64), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', fragmentShader: `${NOISE}uniform vec3 uOpen,uDome,uRim;uniform float uLid,uCloud,uTime;varying vec3 vW;
void main(){vec3 d=normalize(vW-cameraPosition);vec2 p=d.xz/max(d.y,.08)*2.2+uTime*.006;float n=n1(p)*.5+n1(p*2.1+3.)*.27+n1(p*4.3)*.15+n1(p*9.)*.08;float k=smoothstep(.62-.35*uCloud,.85-.3*uCloud,n);vec3 c=mix(uOpen,vec3(dot(uOpen,vec3(.3,.45,.45)))*1.5,k*.75);vec3 q=uDome/max(max(uDome.r,uDome.g),max(uDome.b,.01));c*=1.-.32*q;c=mix(c,uDome*1.35+uRim*.25,uLid);gl_FragColor=vec4(c,1.);}` })); eye.rotation.x = Math.PI / 2; eye.position.set(DOME.c[0], DOME.top - .004, -DOME.c[1]);

  const group = new THREE.Group(), body = new THREE.Mesh(mesh(data.body), mat), glass = new THREE.Mesh(mesh(data.glass), clear), panes = new THREE.Mesh(mesh(data.panes), pane), hood = new THREE.Mesh(mesh(data.dark), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false })); body.castShadow = body.receiveShadow = hood.castShadow = true; glass.renderOrder = 2;
  group.add(body, glass, panes, hood, eye);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(group); const sun = new THREE.DirectionalLight(0xffffff, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 40, bottom: -40, near: 5, far: 170 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.shadow.autoUpdate = false; const air = new THREE.HemisphereLight(0xffffff, 0x888888, 1); scene.add(sun, sun.target, air);
  return { scene, group, sun, air, u, mat, views, doors: [panes, panes], triangles: data.body.index.length / 3 };
}
