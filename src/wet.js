// Driving on a wet road: fine drops flung from the tyres and a thin haze close to the ground, and lamps drawn out into long streaks on the asphalt.
// Both follow the cars nearest the camera; everything after that happens in the shaders.
import * as THREE from 'three';
import { W, WIND, HILL, NOISE, WET } from './weather.js';
import { lift, both } from './levels.js';
import { over } from './over.js';
// Where a car's wheels stand. Without its level one gets the ground below a raised street of the outer town, and the light lay hidden under the bridge. What lies on a bridge is drawn 12 to 14 cm above what lift() says.
export const roadUnder = c => c.z ?? lift(c.x, c.y, c.up) + (!c.up ? 0 : over(c.x, c.y) > .02 ? .14 : both(c.x, c.y) ? .12 : 0);
// The road from a lamp towards the eye where it is raised: [how far it goes on, how much higher it is half way to the eye, and at the eye]; null on the ground. Beyond the edge the slope goes on as it was
export function deckAhead(x, y, up, dx, dy, D) {
  if (!up || !(over(x, y) > .02)) return null; const h = t => lift(x + dx * t, y + dy * t, true), on = t => over(x + dx * t, y + dy * t) > .02, z = h(0); let end = 0; while (end < D && on(Math.min(D, end + 3))) end = Math.min(D, end + 3); if (end < D) for (let k = 1.5; k > .2; k /= 2) if (on(end + k)) end += k;
  const far = h(end) - z, half = D / 2, at = t => t <= end ? h(t) - z : end > .5 ? far * t / end : 0; return [end, at(half), at(D)];
}
const CARS = 14, PUFFS = 44, LAMPS = 40;

export function wetRoad(types, night) {
  const group = new THREE.Group(), inst = (g, n, k, name) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
  // ---------- spray ----------
  const g = new THREE.InstancedBufferGeometry(), N = CARS * 2 * PUFFS; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const aP = inst(g, N, 4, 'aP'), aV = inst(g, N, 3, 'aV'); g.setAttribute('aR', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N * 3 }, (_, i) => i % 3 ? Math.random() : (i / 3 % PUFFS) / PUFFS), 3));
  const spray = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: W, vertexShader: `attribute vec4 aP;attribute vec3 aV,aR;varying vec2 vQ;varying float vA,vS,vD;uniform float wTime;${WIND}
void main(){vD=step(.26,fract(aR.z*7.3));float life=mix(.5+.4*aR.y,.2+.24*aR.y,vD),a=fract(wTime/life+aR.x+aR.z*.3),t=a*life,k=floor(wTime/life+aR.x+aR.z*.3)*7.+aR.y*19.,h=fract(sin(k*12.9)*4375.5),e=fract(h*37.7+aR.z),v=aV.x,go=min(1.4,v/12.);vec2 d=vec2(cos(aP.w),-sin(aP.w)),s=vec2(-d.y,d.x);
float off=mix((h-.75)*.55*aV.z,(e-.5)*.2,vD);vec3 u=vec3(-d.x*v*(.66+.26*h),mix(.15,.5+2.1*e,vD)*go,-d.y*v*(.66+.26*h));u.xz+=s*(aV.z*(.2+.7*e)+(h-.5)*.9)*go*vD; // as seen from the car
vec3 p=aP.xyz;p.xz+=s*off;p+=u*t;p.y+=mix(.10,.05+.12*h,vD)-4.9*t*t*vD;p.xz+=wWind.xy*gust(p.xz)*3.*t*t;float D=distance(p,cameraPosition);
vQ=position.xy;vS=h*9.;vA=aV.y*smoothstep(0.,.12,a)*(1.-a)*smoothstep(80.,45.,D)*smoothstep(1.,2.6,D);vec4 q=viewMatrix*vec4(p,1.);
if(vD>.5){vec2 w=(viewMatrix*vec4(u-vec3(0.,9.8*t,0.),0.)).xy*.014;float l=length(w);vec2 n=l>1e-4?w/l:vec2(0.,1.);float r=max(.006+.009*e,D*.0009);q.xy+=n*position.y*(r+min(l,.16))+vec2(-n.y,n.x)*position.x*r;vA*=min(1.,(.006+.009*e)/r+.3)*step(aP.y,p.y);}
else q.xy+=position.xy*vec2(.42+1.3*t*go,.10+.34*t*go);gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying vec2 vQ;varying float vA,vS,vD;uniform vec3 wTop,wLow;uniform float wNight;${NOISE}
void main(){if(vA<.004)discard;float l=length(vQ),a;if(vD>.5)a=smoothstep(1.,.2,l)*vA;else{float c=vn(vQ*vec2(2.6,1.2)+vS)*.6+vn(vQ*vec2(9.,4.)-vS)*.4;a=exp(-l*l*3.)*smoothstep(1.,.6,l)*mix(.3,1.4,c)*vA*.17;}if(a<.002)discard;gl_FragColor=vec4(mix(wLow,wTop,.45)*(1.1+.25*vD)+wNight*vec3(.03,.022,.014),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); spray.frustumCulled = false; spray.renderOrder = 6; group.add(spray);
  // ---------- lamps on the wet asphalt ----------
  // Not a drawn stripe but a rough mirror: each point of the road shines as much as its tiny slopes happen to send the lamp's light to the eye. So a streak is narrow, runs out by itself at both ends and is short and clear in a puddle.
  const s = new THREE.InstancedBufferGeometry(), P = [], I = [], M = 12; for (let i = 0; i <= M; i++) P.push(-1, i / M, 0, 1, i / M, 0); for (let i = 0; i < M; i++) I.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); s.setIndex(I); const aL = inst(s, LAMPS, 4, 'aL'), aC = inst(s, LAMPS, 3, 'aC'), aB = inst(s, LAMPS, 2, 'aB'), aS = inst(s, LAMPS, 3, 'aS'); // aS: on a raised street 1, and how it climbs towards the eye
  const streak = new THREE.Mesh(s, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: W, vertexShader: `attribute vec4 aL;attribute vec3 aC;attribute vec2 aB;attribute vec3 aS;varying vec3 vC,vP,vL;varying vec2 vQ,vB;${HILL}
void main(){vec2 d=cameraPosition.xz-aL.xz;float D=max(length(d),.1);d/=D;float g=aL.y-aL.w,hc=max(.4,cameraPosition.y-g),a=aL.w/(.8+hc/D),b=D-hc/(.8+aL.w/D),t=mix(min(a,D*.3),max(b,D*.35),position.y),w=.34+.42*mix(aL.w,hc,t/D);vec2 p=aL.xz+d*t+vec2(-d.y,d.x)*position.x*w;
float e=t/D,rs=aS.x>.5?e*(4.*aS.y-aS.z)+2.*e*e*(aS.z-2.*aS.y):wG(p)-wG(aL.xz);vP=vec3(p.x,g+rs+.036,p.y);vL=aL.xyz;vC=aC*smoothstep(90.,50.,D);vQ=vec2(position.x*w,t);vB=aB;vec4 q=viewMatrix*vec4(vP,1.);q.xyz*=1.-min(.012,.22/max(1.,-q.z));/* a hair nearer, or it sinks into a road on a slope */gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying vec3 vC,vP,vL;varying vec2 vQ,vB;${NOISE}${WET}
void main(){vec3 V=cameraPosition-vP,L=vL-vP;float l=length(L);V=normalize(V);L/=l;float pd=puddle(vP.xz),n=vn(vP.xz*7.)-.5,m=vn(vP.xz*vec2(23.,23.))-.5;vec3 H=V+L;vec2 k=H.xz/H.y,side=normalize(V.xz+1e-5),q=vec2(dot(k,side),dot(k,vec2(-side.y,side.x)));q+=vec2(n*.10+m*.05,n*.07+m*.06)*(1.-pd);
float r=mix(.15,.055,pd),wide=r+.05/(l+.4),f=exp(-q.x*q.x/(r*r)-q.y*q.y/(wide*wide)),fr=.12+.88*pow(1.-V.y,4.);
float in2=mix(smoothstep(vB.x,vB.x-.5,vQ.y),smoothstep(vB.y,vB.y-.5,vQ.y),smoothstep(-.25,.25,vQ.x)); // light that a car stands in the way of
f*=fr*in2*mix(.62*(.55+.9*vn(vP.xz*13.)),1.,pd)/(1.+.012*l*l)*wWet*wOpen(vP+vec3(0.,.1,0.));if(f<.002)discard;gl_FragColor=vec4(vC*f,0.);}` })); streak.frustumCulled = false; streak.renderOrder = 3; group.add(streak);

  const tail = [1, .035, .02], head = [1, .92, .76];
  // how far a lamp's light gets along the road towards the eye before another car stands in its way
  const reach = (near, self, x, y, dx, dy, D) => { let best = 999; for (const [, c] of near) { if (c === self) continue; const rx = c.x - x, ry = c.y - y, on = rx * dx + ry * dy; if (on < -7 || on > D + 7 || Math.abs(rx * dy - ry * dx) > 7) continue; const t = types[c.type].t, C = Math.cos(c.h), S = Math.sin(c.h), a = -(rx * C + ry * S), b = rx * S - ry * C, u = dx * C + dy * S, v = dy * C - dx * S, l = t.L / 2, w = t.W / 2; let t0 = 0, t1 = D;
    for (const [p, q, h] of [[a, u, l], [b, v, w]]) { if (Math.abs(q) < 1e-5) { if (Math.abs(p) > h) t1 = -1; continue; } const m = (-h - p) / q, n = (h - p) / q; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n)); } if (t0 < t1) best = Math.min(best, t0 + .4); } return best; };
  return { group, tick(cars, camera) { // cars: { x, y, z, h, v, stop, type, dark: broken lamps }
    const wet = W.wWet.value, on = wet > .05; group.visible = on; if (!on) return; const cx = camera.position.x, cy = -camera.position.z, near = cars.map(c => [Math.hypot(c.x - cx, c.y - cy), c]).filter(c => c[0] < 90).sort((a, b) => a[0] - b[0]); let n = 0, l = 0; const nt = night.value;
    for (const [d, c] of near) { const t = types[c.type].t, C = Math.cos(c.h), S = Math.sin(c.h), v = Math.abs(c.v), z = roadUnder(c), amount = wet * Math.min(1, Math.max(0, (v - 4) / 11)) * (c.dry ? 0 : 1);
      if (n < N && amount > 0 && d < 80) for (const s of [1, -1]) { const x = c.x + C * (t.b - .2) - S * s * t.W * .4, y = c.y + S * (t.b - .2) + C * s * t.W * .4; for (let k = 0; k < PUFFS; k++, n++) { aP.setXYZW(n, x, z, -y, c.h); aV.setXYZ(n, v, amount, -s); } }
      // tail lamps seen from behind, headlamps from the front, and only after dark
      const back = -(C * (cx - c.x) + S * (cy - c.y)) / Math.max(1, d), rear = back > .1, k = rear ? Math.min(1, back * 1.6) * ((c.stop ? .5 + .9 * nt : 0) + .6 * nt) : Math.min(1, -back * 1.6) * 1.15 * nt; if (k < .02 || back > -.1 && back < .1) continue;
      const u = (rear ? -1 : 1) * (t.L / 2 - .12), hL = rear ? .82 : .66, col = rear ? tail : head; for (const s of [1, -1]) { if (l >= LAMPS) break; if (c.dark & (s > 0 ? 2 : 1) * (rear ? 4 : 1)) continue; /* broken */ const q = s * t.W * .37; const x = c.x + C * u - S * q, y = c.y + S * u + C * q, D = Math.max(.1, Math.hypot(cx - x, cy - y)), dx = (cx - x) / D, dy = (cy - y) / D; const deck = deckAhead(x, y, c.up, dx, dy, D), end = deck ? deck[0] : 999; aS.setXYZ(l, deck ? 1 : 0, deck ? deck[1] : 0, deck ? deck[2] : 0); aL.setXYZW(l, x, z + hL, -y, hL); aB.setXY(l, Math.min(end, reach(near, c, x + dy * .25, y - dx * .25, dx, dy, D)), Math.min(end, reach(near, c, x - dy * .25, y + dx * .25, dx, dy, D))); aC.setXYZ(l++, col[0] * k, col[1] * k, col[2] * k); } }
    g.instanceCount = n; spray.visible = n > 0; s.instanceCount = l; streak.visible = l > 0; aP.needsUpdate = aV.needsUpdate = aL.needsUpdate = aC.needsUpdate = aB.needsUpdate = aS.needsUpdate = true;
  } };
}
