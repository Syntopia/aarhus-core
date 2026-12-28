// The headlights of the player's car: two lamps with a dipped beam each, and what they throw on the street.
// three.js gets one spot light, so it costs no more than one; the sum below makes two lamps of it. Its distance and decay carry how much the left and the right one give.
// By rule after how such lamps look: a bright middle, a wide weak spread, dark above an edge just below level that rises to the right, for signs and the kerb.
import * as THREE from 'three';
const head = 'void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {', whole = THREE.ShaderChunk.lights_pars_begin, at = whole.indexOf(head);
if (at < 0) console.warn('headlamps: three.js has changed its spot lights'); else THREE.ShaderChunk.lights_pars_begin = whole.slice(0, at) + `float dipped(vec3 l,float d,vec3 f,vec3 s,vec3 u,float toe){float z=dot(l,f)/d;if(z<.12)return 0.;float x=dot(l,s)/d/z-toe,y=dot(l,u)/d/z,top=-.012+clamp(x*.26,0.,.05),
hot=exp(-x*x/.0075-(y+.05)*(y+.05)/.0065),wide=exp(-x*x/.32)*exp(-y*y/.05);return (smoothstep(top+.022,top-.028,y)*(hot+.17*wide)+.012*exp(-x*x/.1-y*y/.1))*smoothstep(.12,.45,z)*(1.-smoothstep(38.,70.,d))/pow(max(d,1.),1.45);}
` + head + `light.color=vec3(0.);light.direction=vec3(0.,1.,0.);light.visible=false;if(spotLight.color.r<=0.)return;
vec3 f=-spotLight.direction,s=normalize(cross(f,viewMatrix[1].xyz)),u=cross(s,f),g=geometryPosition-spotLight.position,a=g+s*.64,b=g-s*.64;float p=length(a),q=length(b),m=spotLight.distance*dipped(a,p,f,s,u,-.05),n=spotLight.decay*dipped(b,q,f,s,u,.05);
if(m+n<=1e-6)return;light.color=spotLight.color*(m+n);light.direction=-normalize(a/p*m+b/q*n);light.visible=true;}
` + whole.slice(whole.indexOf('\n\t}', at) + 3);
const F = new THREE.Vector3();
export function headlamps(scene) {
  const l = new THREE.SpotLight(0xfff0d8, 0, 1, .5, .7, 1); scene.add(l, l.target);
  return { set power(v) { l.intensity = v; }, aim(me, half, dark) { F.set(Math.cos(me.h), me.pitch || 0, -Math.sin(me.h)).normalize(); l.position.set(me.x, me.z + .68, -me.y).addScaledVector(F, half - .1); l.target.position.copy(l.position).add(F); l.distance = dark & 2 ? .04 : 1; l.decay = dark & 1 ? .04 : 1; /* as in dents.js: 1 right, 2 left */ } };
}
