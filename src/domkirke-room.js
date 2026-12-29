// Makes the inside of the cathedral something to draw, from the arrays domkirke.js worked out. Its stone, wood, gold and light are all in one shader; the light comes from two small grids, one for the windows and one for the candles.
// In three.js here: x = u, y = z, z = −w (see domkirke-plan.js).
import * as THREE from 'three';
import { F } from './domkirke-plan.js';

const mesh = a => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aK', 1], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(a[k], n)); g.setIndex(new THREE.BufferAttribute(a.index, 1)); g.computeBoundingSphere(); return g; };

export function room(data) {
  const { seats, hung } = data, [NX, NY, NZ] = data.size;
  const grid = f => { const t = new THREE.Data3DTexture(f, NX, NY, NZ); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const u = { uDay: { value: grid(data.day) }, uLamp: { value: grid(data.glow) }, uDayC: { value: new THREE.Color() }, uLampC: { value: new THREE.Color() }, uPane: { value: new THREE.Color() }, uArt: { value: null }, uBox: { value: new THREE.Vector3(1 / 96, 1 / 18, 1 / 50) }, uFlick: { value: 0 } };
  const sheet = new THREE.Texture(data.art); sheet.flipY = false; sheet.generateMipmaps = true; sheet.minFilter = THREE.LinearMipmapLinearFilter; sheet.needsUpdate = true; sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 4; u.uArt.value = sheet;

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, shadowSide: THREE.DoubleSide }); mat.onBeforeCompile = q => { Object.assign(q.uniforms, u);
    q.vertexShader = 'attribute float aK;varying float vK;varying vec2 vQ;varying vec3 vL,vM;\n' + q.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vK=aK;vQ=uv;{vec4 p=vec4(position,1.);vec3 m=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;m=mat3(instanceMatrix)*m;
#endif
vL=p.xyz;vM=m;}`);
    q.fragmentShader = `precision highp sampler3D;uniform sampler3D uDay,uLamp;uniform sampler2D uArt;uniform vec3 uDayC,uLampC,uPane,uBox;uniform float uFlick;varying float vK;varying vec2 vQ;varying vec3 vL,vM;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float gMetal,gShine,gLine;vec3 gGlow;vec3 field(vec3 p,vec3 n){vec3 q=(p+n*.75+vec3(1.5,0.,25.))*uBox;vec4 d=textureLod(uDay,q,0.),l=textureLod(uLamp,q,0.);return max(d.a+dot(d.rgb,n),d.a*.25)*uDayC+max(l.a+dot(l.rgb,n),l.a*.25)*uLampC;}
` + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{int k=int(vK+.5);vec3 m=abs(vM);vec2 q=m.y>.75?vL.xz:m.x>.7?vL.zy:vL.xy;float px=length(fwidth(q))+1e-4,near=smoothstep(.03,.006,px);gMetal=0.;gShine=.03;gGlow=vec3(0.);gLine=0.;vec3 c=diffuseColor.rgb;
if(k==0||k==15){float a=n1(q*.7)*.6+n1(q*2.3)*.4;c*=.90+.12*a;if(m.y<.6&&k==0){vec2 b=vec2(q.x/.27,q.y/.095);b.x+=.5*mod(floor(b.y),2.);vec2 e=fract(b);float j=min(e.x*.27,min((1.-e.x)*.27,min(e.y*.095,(1.-e.y)*.095)));gLine=near*smoothstep(.012,.0,j);c*=1.-.09*gLine;c*=.97+.06*near*h1(floor(b));}c*=1.-.16*smoothstep(.8,.0,vL.y)*(1.-m.y);if(k==15){float r=length(vQ),t=atan(vQ.y,vQ.x),v=0.,g=0.;/* leaves and flowers painted round the middle of a vault */for(int i=0;i<2;i++){float s=i==0?1.:-1.,w=t*4.+3.1416+s*(1.02-r)*.55,l=abs(fract(w/6.2832*2.)-.5)*1.5708*r;v=max(v,smoothstep(.035,.015,l)*smoothstep(.42,.5,r)*smoothstep(1.75,1.5,r));}float p=abs(fract(t/6.2832*8.)-.5)*.7854*r;g=smoothstep(.10,.07,length(vec2(p*1.7,r-1.02)))+smoothstep(.075,.05,length(vec2(p*1.7,r-1.42)))+smoothstep(.03,.012,abs(r-.47));float wear=.55+.45*n1(vQ*9.);c=mix(c,vec3(.20,.24,.19),v*.72*wear);c=mix(c,vec3(.42,.12,.07),min(1.,g)*.85*wear);}}
else if(k==1){vec2 g=m.y>.6?vL.xz:vec2(vL.y,vL.x+vL.z);float a=n1(vec2(g.x*2.,g.y*26.))*.5+n1(vec2(g.x*7.,g.y*90.))*.5;c*=.62+.75*mix(.5,a,.35+.65*near);gShine=.10;}
else if(k==2){float a=n1(q*9.)*.5+n1(q*31.)*.5;c*=.75+.45*a;gMetal=.85;}
else if(k==3){vec2 b=vL.xz/vec2(.42,.28);b.x+=.5*mod(floor(b.y),2.);vec2 e=fract(b),i=floor(b);float j=min(min(e.x,1.-e.x)*.42,min(e.y,1.-e.y)*.28);float h=h1(i);c*=mix(vec3(.84,.82,.78),vec3(1.06,1.02,.94),h);c=mix(c,vec3(.60,.44,.27),.3*step(.88,h1(i+9.)));c*=.86+.24*n1(vL.xz*5.);c*=1.-.5*smoothstep(.007,.002,j)*smoothstep(.05,.01,px);gShine=.07+.05*h;}
else if(k==4){float b=vL.z/.16;c*=.7+.6*h1(vec2(floor(b),3.));c*=1.-.6*smoothstep(.06,.0,min(fract(b),1.-fract(b)));gShine=.13;}
else if(k==7){gMetal=.75;c*=.9;}
else if(k==9){vec4 t=texture2D(uArt,vQ);if(t.a<.45)discard;c*=t.rgb;gMetal=.55*smoothstep(.10,.30,t.r-t.b)*smoothstep(.05,.18,t.g-t.b);}
else if(k==16){vec2 b=vL.xz/vec2(.92,.64);b.x+=.5*mod(floor(b.y),2.)+.2*h1(vec2(floor(b.y),4.));vec2 e=fract(b),i=floor(b);float j=min(min(e.x,1.-e.x)*.92,min(e.y,1.-e.y)*.64),h=h1(i);c*=mix(vec3(.72,.74,.76),vec3(1.05,.98,.86),h);c*=.84+.2*n1(vL.xz*3.+h*9.)+.1*n1(vL.xz*19.);c*=1.-.45*smoothstep(.012,.003,j)*smoothstep(.08,.015,px);gShine=.06;}
else if(k==10){float x=vQ.y;vec3 r=vec3(.38,.11,.07),g=vec3(.17,.23,.21);float s=smoothstep(.0,.2,px*4.);c=c*vec3(.86,.84,.79);float b=fract(vQ.x*1.55+(x>0.?.5:0.)),e=smoothstep(.34,.42,abs(x))*(1.-smoothstep(.10,.16,px));c=mix(c,b<.32?r:b>.5&&b<.82?vec3(.07,.075,.07):c*1.12,e*.9);c=mix(c,mix(r,g,.5)*1.5,(1.-e)*step(.34,abs(x))*.5);}
else if(k==11){vec2 p=vec2(vQ.x,vQ.y);float w=sin(p.x*5.2)*.34,v=abs(p.y-w);float a=smoothstep(.07,.03,v);vec2 e=vec2(fract(p.x*.8276)-.5,p.y-(mod(floor(p.x*.8276*2.),2.)<.5?-.3:.3));a=max(a,smoothstep(.05,.0,abs(length(vec2(fract(p.x*1.6552)-.5,p.y*.7+(mod(floor(p.x*1.6552),2.)*2.-1.)*.22))-.2)));a=max(a,smoothstep(.05,.02,abs(abs(p.y)-.86)));c=mix(c*vec3(.9,.88,.84),vec3(.40,.31,.22),a*.62);}
else if(k==12){float a=n1(q*5.+n1(q*3.)*3.),b=abs(n1(q*4.+7.)*2.-1.);c*=.7+.6*a;c=mix(c,vec3(.72,.66,.58),smoothstep(.12,.0,b)*.8);gShine=.08;}
else if(k==13){gGlow=vec3(3.4,1.9,.75)*(uFlick*(.85+.15*n1(vL.xz*40.)));}
else if(k==14){c*=.94+.1*n1(q*24.);gMetal=.96;}
diffuseColor.rgb=c;}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{vec3 n=normalize(vM)*(gl_FrontFacing?1.:-1.);n=normalize(n);vec3 e=field(vL,n);vec3 v=normalize(cameraPosition-vWorld);reflectedLight.indirectDiffuse+=diffuseColor.rgb*e*(1.-gMetal*.72);vec3 nw=normalize((vec4(normal,0.)*viewMatrix).xyz),r=reflect(-v,nw);r=vec3(dot(r,uAx.xyz),r.y,dot(r,vec3(-uAx.z,0.,uAx.x)));
vec3 s=field(vL+r*2.5,r);float fr=pow(1.-max(dot(v,nw),0.),4.),bright=pow(max(0.,r.y*.35+.65),2.)*(.55+.9*n1(r.xz*4.+r.y*5.));reflectedLight.indirectSpecular+=mix(vec3(1.),diffuseColor.rgb*1.5,step(.1,gMetal))*s*bright*(gMetal*1.35+gShine+fr*gShine*5.);if(gMetal>.9){/* polished: the dark pews below, white walls, tall bright windows and the candles all round */float az=atan(r.z,r.x),up=r.y,win=smoothstep(.45,.8,sin(az*7.+.6))*smoothstep(.02,.14,up)*smoothstep(.72,.5,up),room=mix(.10,.80,smoothstep(-.16,.05,up))*(1.-.35*smoothstep(.55,.95,up))+.30*smoothstep(-.62,-.85,up)*smoothstep(.5,.3,abs(r.z))+win*2.3+.25*smoothstep(.9,1.,sin(az*16.))*smoothstep(.2,.0,abs(up+.05));reflectedLight.indirectSpecular=diffuseColor.rgb*2.05*(field(vL+r*2.5+vec3(0.,.4,0.),vec3(0.,.35,0.)))*room*(1.+fr*1.2);reflectedLight.indirectDiffuse*=.35;}reflectedLight.directSpecular*=gMetal>.1?.9:.35;}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gGlow;');
    q.uniforms.uAx = axis; q.vertexShader = 'varying vec3 vWorld;\n' + q.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
{vec4 p=vec4(transformed,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
vWorld=(modelMatrix*p).xyz;}`); q.fragmentShader = 'varying vec3 vWorld;uniform vec3 uAx;\n' + q.fragmentShader; }; mat.customProgramCacheKey = () => 'domkirke';
  const axis = { value: new THREE.Vector3(1, 0, 0) };
  // the panes shine with the sky behind them: lead lines in small panes, or the coloured glass of the great window
  const pane = new THREE.ShaderMaterial({ uniforms: { ...u }, vertexShader: `attribute float aK;varying float vK;varying vec2 vQ;void main(){vK=aK;vQ=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `uniform vec3 uPane,uLampC;varying float vK;varying vec2 vQ;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){float px=length(fwidth(vQ));if(vK<7.){vec2 g=vQ/vec2(.16,.22),e=abs(fract(g)-.5);float l=smoothstep(.5-.05-px*3.,.5,max(e.x,e.y))*smoothstep(.12,.02,px);gl_FragColor=vec4(uPane*(.86+.2*h(floor(g)))*(1.-.75*l)*mix(1.,.86,smoothstep(.02,.12,px)),1.);return;}
vec2 g=vQ/.17,i=floor(g),b=vec2(9.);float id=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 o=vec2(x,y),c=i+o+.5+.42*(vec2(h(i+o),h(i+o+7.))*2.-1.);float d=length(g-c);if(d<b.x){b.y=b.x;b.x=d;id=h(i+o+3.);}else if(d<b.y)b.y=d;}
vec3 c=id<.34?vec3(.05,.12,.55):id<.55?vec3(.62,.05,.05):id<.7?vec3(.85,.55,.10):id<.84?vec3(.08,.36,.16):id<.93?vec3(.35,.08,.42):vec3(.9,.86,.7);vec2 f=vQ;float y=vQ.y,man=smoothstep(.62,.5,length(vec2(vQ.x-2.3,(y-8.6)*.32)));c=mix(c,vec3(.95,.72,.35)*(.5+.7*id),man*.75);
float lead=smoothstep(.02,.10,b.y-b.x);gl_FragColor=vec4(uPane*c*(.15+.95*lead)*.9,1.);}` });
  const group = new THREE.Group(), body = new THREE.Mesh(mesh(data.body), mat), hood = new THREE.Mesh(mesh(data.dark), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false })); hood.castShadow = true; body.castShadow = body.receiveShadow = true; const light = new THREE.Mesh(mesh(data.panes), pane); pane.side = THREE.DoubleSide; const m4 = new THREE.Matrix4(), benches = new THREE.InstancedMesh(mesh(data.pew), mat, seats.length); seats.forEach(([p, q], i) => benches.setMatrixAt(i, m4.makeRotationY(q > 0 ? 0 : Math.PI).setPosition(p, F, 0))); benches.castShadow = benches.receiveShadow = true; const lit = new THREE.InstancedMesh(mesh(data.crown), mat, hung.length); hung.forEach(([p, w, z, k], i) => lit.setMatrixAt(i, m4.makeRotationY(i).scale(new THREE.Vector3(k, k, k)).setPosition(p, z, -w))); lit.castShadow = true; for (const m of [benches, lit]) m.computeBoundingSphere();
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.63), new THREE.ShaderMaterial({ uniforms: { uPane: u.uPane }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 uPane;varying vec2 q;void main(){gl_FragColor=vec4(uPane*mix(vec3(.16,.15,.14),vec3(.42,.45,.5),smoothstep(.2,.9,q.y)),1.);}' })); door.rotation.y = Math.PI / 2; door.position.set(.02, F + 1.315, 0); group.add(body, hood, light, benches, lit, door);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(group); const sun = new THREE.DirectionalLight(0xffffff, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 40, bottom: -40, near: 5, far: 190 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; sun.shadow.autoUpdate = false; scene.add(sun, sun.target);
  return { scene, group, door, sun, u, axis, mat, triangles: (data.body.index.length + data.pew.index.length * seats.length + data.crown.index.length * hung.length) / 3 };
}
