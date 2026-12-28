// Shop windows that are run into. A light knock leaves a web of cracks; a harder one breaks the pane: jagged pieces stay in the frame, the rest falls and lies on the ground.
// The shader of the panes (rooms.js) reads which ones are broken from a short list. What breaks a pane is judged, not measured. They are whole again once one is far away.
import * as THREE from 'three';
export const CRACK = 2.2, BREAK = 4.5, MOST = 12; // m/s; panes that can be broken at once
const FAR = 230, vec = () => Array.from({ length: MOST }, () => new THREE.Vector4());
export const broken = { uBrokeA: { value: vec() }, uBrokeB: { value: vec() }, uBrokeN: { value: 0 } }; // A: middle of the pane (x, z), half its width, how badly (above .5: glass is gone). B: where it was hit (along, up), a number of its own
// The pane at x, y in a list of shops ([x, y, x, y, normal, normal, room, raised]), or null: { x, y: its middle, hw: half its width, u: metres from the middle, n: normal }. A long front in one piece counts as bays of about 4.5 m
export function paneAt(shops, x, y) { let best = null, near = 1.7; /* some stand back behind pillars */ for (const s of shops) { if (s[7]) continue; const mx = (s[0] + s[2]) / 2, my = (s[1] + s[3]) / 2, d = Math.abs((x - mx) * s[4] + (y - my) * s[5]); if (d >= near) continue; const hw = Math.hypot(s[2] - s[0], s[3] - s[1]) / 2, u = (y - my) * s[4] - (x - mx) * s[5]; if (Math.abs(u) > hw + .1) continue; const n = Math.max(1, Math.round(hw / 2.25)), w = hw / n, k = Math.max(0, Math.min(n - 1, Math.floor((u + hw) / w / 2))), m = -hw + w * (2 * k + 1); near = d; best = { x: mx - s[5] * m, y: my + s[4] * m, hw: w, u: u - m, n: [s[4], s[5]] }; } return best; }
// The glass of a shelter, a bus stop's (p: where its hut stands and how it is turned) or a tram stop's: panes in the same form as above
export const PANES = []; // of the tram stops
export const hutPanes = p => { const c = Math.cos(p.a), s = Math.sin(p.a); return [{ x: p.x - .6 * c, y: p.y - .6 * s, hw: 1.825, n: [c, s] }, { x: p.x + .02 * c - 1.85 * s, y: p.y + .02 * s + 1.85 * c, hw: .6, n: [s, -c] }]; };
const across = (f, x, y) => (y - f.y) * f.n[0] - (x - f.x) * f.n[1], away = (f, x, y) => Math.abs((x - f.x) * f.n[0] + (y - f.y) * f.n[1]) + Math.max(0, Math.abs(across(f, x, y)) - f.hw);
export function shatter({ scene, world, shops, phone }) {
  const list = [], write = () => { list.forEach((b, i) => { broken.uBrokeA.value[i].set(b.x, -b.y, b.hw, b.bad); broken.uBrokeB.value[i].set(b.u, b.up, b.seed, 0); }); broken.uBrokeN.value = list.length; };
  // the pieces: one crowd, the oldest taken again first
  const ALL = phone ? 420 : 1300, EACH = phone ? 60 : 150, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, -.4, .55, 0, -.25, -.1, 0, .6], 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); geo.setIndex([0, 2, 1]);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#c4dcd3', roughness: .12, metalness: 0, transparent: true, opacity: .62, side: THREE.DoubleSide, depthWrite: false }), ALL); mesh.name = 'broken glass'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.count = 0; mesh.visible = false; scene.add(mesh);
  const bits = [], falling = new Set(); let next = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), rnd = Math.random;
  const put = (b, i) => { m4.compose(v.set(b.x, b.z, -b.y), q.setFromEuler(e.set(b.a, b.b, b.c)), s3.set(b.w, 1, b.l)); mesh.setMatrixAt(i, m4); };
  const spill = (p, n, u0, hw, v0) => { const t = [-n[1], n[0]], wide = Math.min(hw, 1.7); for (let k = 0; k < EACH; k++) { const u = Math.max(-hw, Math.min(hw, u0 + (rnd() + rnd() - 1) * wide)), big = rnd() ** 4, size = .018 + .16 * big, i = next, b = { u, x: p.x + t[0] * u + n[0] * .08, y: p.y + t[1] * u + n[1] * .08, z: p.g + .25 + 2.1 * rnd() ** .8, vx: 0, vy: 0, vz: -rnd(), a: rnd() * 6, b: rnd() * 6, c: rnd() * 6, w: size * (.6 + rnd()), l: size * (.6 + rnd() * 1.2), wait: rnd() ** 3 * .35, hop: 0, sa: (rnd() - .5) * 16, sc: (rnd() - .5) * 16 }; const out = (.25 + rnd() * 1.7) * (.7 + v0 * .05), along = (rnd() - .5) * 1.8; b.vx = n[0] * out + t[0] * along; b.vy = n[1] * out + t[1] * along; bits[i] = b; falling.add(i); put(b, i); next = (next + 1) % ALL; } mesh.count = bits.length; mesh.visible = true; mesh.instanceMatrix.needsUpdate = true; };
  // v m/s against the pane f, u metres from its middle, up metres above the ground
  const strike = (f, v0, u, up) => { const { x: mx, y: my, hw, n } = f; let b = list.find(b => Math.hypot(b.x - mx, b.y - my) < .3); const was = b?.bad || 0, bad = v0 > BREAK || was > .3 ? Math.min(1, .62 + v0 * .025) : .12 + (v0 - CRACK) * .12; if (was > .5 || bad <= was) return null;
    if (!b) { if (list.length === MOST) list.shift(); list.push(b = { x: mx, y: my, hw, g: world.height(mx + n[0] * 1.2, my + n[1] * 1.2), seed: rnd() * 50 }); } b.u = u; b.up = b.g + up; b.bad = bad; write(); if (bad < .5) return 'crack'; spill(b, n, u, hw, v0); return 'break'; };
  return { list, mesh,
    // a shelter is run into at x, y: the pane that is nearest takes it; down: the whole shelter is knocked over, and all its glass falls. Without a shelter, the tram stops are asked
    shelter(p, x, y, v0, down = false) {
      if (v0 < CRACK && !down) return null; const l = p ? hutPanes(p) : PANES.filter(f => away(f, x, y) < 1.8); if (!l.length) return null; l.sort((a, b) => away(a, x, y) - away(b, x, y)); let what = null;
      for (const f of down ? l : l.slice(0, 1)) what = strike(f, down ? Math.max(v0, BREAK + 1) : v0, Math.max(-f.hw, Math.min(f.hw, across(f, x, y))), .75) || what; return what; },
    // something hits the wall at x, y with v m/s. Gives back what became of the pane: 'crack', 'break' or nothing
    hit(x, y, v0, up = .75) {
      if (v0 < CRACK) return null; const f = paneAt(shops, x, y); if (!f) return null; return strike(f, v0, f.u, up); },
    tick(dt, me) {
      if (falling.size) { const h = Math.min(dt, .04); for (const i of falling) { const b = bits[i]; if ((b.wait -= h) > 0) continue; b.vz -= 9.8 * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.a += b.sa * h; b.c += b.sc * h; const g = world.height(b.x, b.y) + .006 + .012 * (i % 7) / 7; if (b.z < g && b.vz < 0) { b.z = g; if (!b.hop && b.vz < -2) { b.hop = 1; b.vz *= -.16; b.vx *= .45; b.vy *= .45; } else { b.a = (rnd() - .5) * .12; b.c = (rnd() - .5) * .12; falling.delete(i); } } put(b, i); } mesh.instanceMatrix.needsUpdate = true; }
      if (list.length && !falling.size) { const n = list.length; for (let i = n - 1; i >= 0; i--) if (Math.hypot(list[i].x - me.x, list[i].y - me.y) > FAR) list.splice(i, 1); if (list.length !== n) write(); if (!list.length) { bits.length = next = mesh.count = 0; mesh.visible = false; } } } };
}
// In the shader: x how far the glass is gone, y a bright edge or crack. o: metres from the lower left corner, z: the pane's size, fp: metres in a pixel. h11 is in weather.js
export const SMASHED = `uniform vec4 uBrokeA[${MOST}],uBrokeB[${MOST}];uniform int uBrokeN;
float zig(float x,float s){float i=floor(x),f=x-i;return mix(h11(i*1.7+s),h11(i*1.7+1.7+s),f);}
vec2 smashed(vec3 p,vec3 n,vec3 side,vec2 o,vec2 z,float fp){for(int i=0;i<uBrokeN;i++){vec4 A=uBrokeA[i],B=uBrokeB[i];vec2 c=p.xz-A.xy;float u=dot(c,side.xz);if(abs(dot(c,n.xz))>.35||abs(u)>A.z+.02)continue;
vec2 q=vec2(u-B.x,p.y-B.y);if(q.y>4.5)continue;float r=length(q)+1e-4,a=atan(q.y,q.x)/6.28318*17.+8.5,e=max(fp*.8,.0012),line=0.,gone=0.;bool open=A.w>.5;float reach=open?3.6:.5+3.2*A.w;
for(int j=-1;j<2;j++){float m=mod(floor(a)+float(j)+17.,17.),at=floor(a)+float(j)+.5+.6*(h11(m*3.1+B.z)-.5)+.12*(abs(fract(r*(1.3+h11(m+B.z))+h11(m*1.9))-.5)-.25),far=reach*(.4+.6*h11(m*5.3+B.z));line=max(line,smoothstep(e*1.6,e*.3,abs(a-at)/17.*6.28318*r)*smoothstep(far,far*.7,r)*min(1.,.0035/e+.22));}
float g=h11(floor(a)*2.3+B.z),ring=r*(open?2.6:6.5)+.8*g+.6*(fract(a)-.5)*(g-.5);line=max(line,smoothstep(e*(open?4.2:10.),0.,abs(fract(ring)-.5))*step(.4,h11(floor(ring)*3.7+floor(a)*1.3+B.z))*step(r,reach*.6)*min(1.,.0035/e+.15));
if(!open)line=max(line,.85*smoothstep(.09,.01,r));else{vec2 b=vec2(A.z-abs(u),min(o.y,z.y-o.y));float low=o.y<z.y*.5?1.:0.,t1=.03+(.06+.62*zig(o.y*1.7,B.z+3.))*zig(o.y*4.3,B.z),t2=.03+(low>.5?.5:1.)*zig(o.x*1.6,B.z+7.*low)*zig(o.x*3.9,B.z+low),R=(1.1+2.6*A.w)*(.62+.6*zig(a,B.z+11.));float d=min(min(b.x-t1,b.y-t2),(R-r)*.8);gone=smoothstep(-e,e,d);line=max(max(line,.10)*(1.-gone),smoothstep(e*1.5+.004,e*.5,abs(d))*.7);}
return vec2(gone,line);}return vec2(0.);}
`;
// Clear glass of shelters, drawn as flat boxes in a crowd; low and high: from where to where above the foot of the box's own shape
export const clearGlass = (low, high, opacity = .26) => { const m = new THREE.MeshStandardMaterial({ color: 0xa9c0c6, transparent: true, opacity, roughness: .05, depthWrite: false }); m.onBeforeCompile = s => { Object.assign(s.uniforms, broken, { uPaneSize: { value: new THREE.Vector2(low, high - low) } });
  s.vertexShader = 'uniform vec2 uPaneSize;varying vec3 vGp,vGn;varying vec2 vGo;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
{mat4 g=modelMatrix;
#ifdef USE_INSTANCING
g=g*instanceMatrix;
#endif
bool x=abs(normal.x)>.5;vGp=(g*vec4(position,1.)).xyz;vGn=normalize(mat3(g)*(x?vec3(1.,0.,0.):vec3(0.,0.,1.)));vGo=vec2((x?position.z:position.x)+3.,position.y-uPaneSize.x);}`);
  s.fragmentShader = 'uniform vec2 uPaneSize;varying vec3 vGp,vGn;varying vec2 vGo;float h11(float p){return fract(sin(p*127.1)*43758.5453);}\n' + SMASHED + s.fragmentShader.replace('#include <opaque_fragment>', `if(uBrokeN>0){vec3 n=normalize(vGn);vec2 k=smashed(vGp,n,vec3(n.z,0.,-n.x),vGo,vec2(6.,uPaneSize.y),length(fwidth(vGp)));if(k.x>.99)discard;outgoingLight=mix(outgoingLight,outgoingLight*2.+.25*ambientLightColor,k.y);diffuseColor.a=mix(diffuseColor.a,.85,k.y)*(1.-k.x);}
#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'shelter'; return m; };
