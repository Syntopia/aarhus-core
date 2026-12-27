// The river and the harbour: moving waves, houses and quays mirrored in them, murky water that shows most when you look straight down,
// calm film and gusts, leaves gathering along the walls, rings when it rains.
import * as THREE from 'three';
import { T } from './light.js';
import { NOISE, W, WET } from './weather.js';

const WAVES = `
uniform sampler2D uShine;
varying vec3 vWp;
// noise with its slope: value in x, slope in yz
vec3 vnd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);float a=h21(i),b=h21(i+vec2(1,0)),c=h21(i+vec2(0,1)),d=h21(i+vec2(1,1));return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
// slope of the surface; fine waves melt away before they get smaller than a pixel, what is lost comes back as rough
vec2 waves(vec2 p,float px,float amp,out float rough){vec2 s=vec2(0.);rough=0.;float k=.55,a=.125,t=wTime;mat2 m=mat2(.8,.6,-.6,.8);vec2 q=p,fl=vec2(.22,-.04)*t;float turn=0.;
for(int i=0;i<5;i++){float w=smoothstep(.55,.12,px*k);vec2 dr=(i%2==0?1.:-1.)*vec2(.35,.22)*t*sqrt(k);vec3 n=vnd((q-fl)*k+dr+float(i)*9.1+s*.35);s+=n.yz*a*k*w;rough+=a*a*k*k*(1.-w);q=p+s*.4;k*=2.15;a*=.53;}
rough=sqrt(rough)*amp;return s*amp;}
// the mirrored ray walks over the water to the quay, and on over the street until a house is tall enough to meet it
vec3 mirrorBanks(vec3 p,vec3 r){p.y-=wG(p.xz);float f=length(r.xz),k=r.y/max(f,.001);vec2 d=r.xz/max(f,.001);float up=max(r.y,0.);vec2 cp=d*f/(up+.16)*1.5+wTime*.006;float cl=smoothstep(.3,.75,vn(cp*.9)*.6+vn(cp*2.1+4.)*.4);
vec3 sky=mix(wLow,wTop,smoothstep(0.,.65,up))*mix(.82,1.22,cl);if(k>4.)return sky;float t=.35,wet=1.;
for(int i=0;i<16;i++){vec2 q=p.xz+d*t,u=wUv(q);if(!wIn(q)||t>130.)break;float s=texture2D(wField,u).r*15.94-8.,y=p.y+t*k;vec4 b=texture2D(wTown,u);
if(b.a>.02&&s<.3){if(b.a*64.>y){vec2 c=vec2((q.x*d.y-q.y*d.x)*.42+q.x*.1,y/3.3),g=abs(fract(c)-.5);float w=smoothstep(.27,.2,g.x)*smoothstep(.3,.24,g.y),h=h21(floor(c));vec3 a=pow(b.rgb,vec3(2.2))*wLit*.95;a=mix(a,wLow*.16,w*.75);
if(wNight>0.){vec3 sp=textureLod(uShine,wUv(q-d*2.),0.).rgb;a+=wNight*(vec3(1.,.66,.34)*w*step(.64,h)*2.+sp*(pow(b.rgb,vec3(2.2))*1.6*smoothstep(9.,1.5,y)+2.2*smoothstep(3.8,2.6,y)));}return mix(a,wLow,smoothstep(50.,160.,t)*.5);}t+=1.5;}
else{if(s>-.15&&wet>.5){wet=0.;if(y<.2){if(wG(q)>1.)return vec3(.045,.075,.022)*wLit*(.7+.6*h21(floor(q*3.)));float j=step(.93,fract(q.x*.5+q.y*.5))*.4+step(.9,fract(y*1.7))*.4;return vec3(.20,.19,.165)*wLit*(.55+.35*h21(floor(vec2((q.x+q.y)*.5,y*1.7)))-.3*j)*smoothstep(-2.4,-.6,y);}}t+=max(abs(s)*.95,.45+t*.03);}}
return sky;}
`;

export function waterMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .08, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, W, { uShine: T.uSpill }); s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = NOISE + 'uniform vec3 wWind;uniform vec2 wBlow;' + WET + WAVES + s.fragmentShader
      .replace('#include <normal_fragment_maps>', `vec3 wv=vWp-cameraPosition;float wl=length(wv);wv/=wl;float edge=wIn(vWp.xz)?clamp(8.-texture2D(wField,wUv(vWp.xz)).r*15.94,0.,8.):8.;
float gust=smoothstep(.34,.66,vn((vWp.xz-wBlow)*.045)*.65+vn((vWp.xz-wBlow*.8)*.13)*.35)*smoothstep(-.1,.6,wWind.z),amp=mix(.42,.9+.4*wWind.z,gust)*mix(.75,1.35,smoothstep(4.,8.,edge))*smoothstep(-.2,1.6,edge)+.05;amp*=1.+.35*wRain;if(wG(vWp.xz)>1.)amp*=.3; // the lakes in the park lie calm
float px=wl*fwidth(vUvW.x),lost;vec2 sl=waves(vWp.xz,max(length(fwidth(vWp.xz))*.6,.0001),amp,lost);if(wRain>0.&&wl<40.)sl+=ripples(vWp.xz)*wRain*.22*(1.-wl/40.);
vec3 wn=normalize(vec3(-sl.x,1.,-sl.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`.replace('float px=wl*fwidth(vUvW.x),lost;', 'float lost;'))
      .replace('#include <lights_physical_fragment>', `float open=wOpen(vWp),look=clamp(dot(-wv,wn),0.,1.),F=.065+.935*pow(1.-look,3.2);F=mix(F,min(F,.66),clamp(lost*2.,0.,1.));
float mud=vn(vWp.xz*.35+wTime*.04)*.6+vn(vWp.xz*1.3-wTime*.05)*.4,shore=smoothstep(2.6,.1,edge);vec3 deep=mix(vec3(.030,.055,.044),vec3(.062,.078,.047),mud);deep=mix(deep,vec3(.085,.080,.048),shore*.55);deep*=1.+3.2*max(0.,sl.x*.7+sl.y*.7)*amp;deep*=mix(.55,1.,smoothstep(0.,.9,edge));
vec2 lc=floor(vWp.xz*1.7-vec2(wTime*.12,0.)),lp=fract(vWp.xz*1.7-vec2(wTime*.12,0.))-.5-(vec2(h21(lc),h21(lc+3.))-.5)*.6;float an=h21(lc+5.)*6.28;lp=mat2(cos(an),sin(an),-sin(an),cos(an))*lp;
float leaf=step(1.-.05-.40*smoothstep(1.7,.2,edge)*step(.45,vn(vWp.xz*.3)),h21(lc+11.))*smoothstep(.075,.055,length(lp*vec2(1.,1.9)))*smoothstep(45.,18.,wl);
diffuseColor.rgb=mix(deep,mix(vec3(.30,.19,.06),vec3(.36,.30,.09),h21(lc+21.)),leaf);roughnessFactor=mix(clamp(.09+lost*1.1,.09,.5),.7,leaf);
vec3 rn=normalize(mix(vec3(0.,1.,0.),wn,.75));vec3 wr=reflect(wv,rn);wr.y=abs(wr.y)+.004;totalEmissiveRadiance+=mirrorBanks(vWp,wr)*F*(1.-leaf)*mix(.35,1.,open);
if(wNight>.01&&wIn(vWp.xz)){vec3 sh=vec3(0.);vec2 wd=normalize(wr.xz+1e-4),ws=vec2(-wd.y,wd.x);for(int i=1;i<7;i++){float t=float(i)*3.;for(int j=-1;j<2;j+=2)sh+=textureLod(uShine,wUv(vWp.xz+wd*t+ws*float(j)*t*.5+sl*7.),0.).rgb*exp(-t*.07);}
float gl=pow(smoothstep(.03,.24,dot(sl,wd)),2.);totalEmissiveRadiance+=sh*vec3(1.,.86,.66)*wNight*(gl*(.10+F*.5)+.006);} // lamps and shop windows drawn out into broken streaks
#include <lights_physical_fragment>`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectSpecular=vec3(0.);');
  };
  m.customProgramCacheKey = () => 'water'; return m;
}
