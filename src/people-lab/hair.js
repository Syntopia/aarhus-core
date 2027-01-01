import { crop, cropped } from './short.js';
import { vec, color, clamp } from './mesh.js';
import { flowing } from './flowing.js';
import { drapeWeight, gathered, temple, knot } from './layered.js';

// UV tiles in the head material select the combed, tied or curled fibres.
export function hairstyle(m,o){
  const style=o.hairstyle;
  if(o.hat)return knot(m,o);
  if(style==='bald')return;
  if(style==='crop'){
    if(!o.portrait)crop(m,o);
    return;
  }
  if(style==='bun'&&(!m.light||o.body.f)){
    if(m.light){
      gathered(m,o);
      temple(m,o);
    }else tendrils(m,o);
  }
  if(['pony','low','braid'].includes(o.cutName))return tail(m,o);
  if(o.cutName==='surfer')return cropped(m,o);
  if(style==='sweep'){
    if(o.cutName==='back'||o.cutName==='quiff')return gathered(m,o);
    return cropped(m,o);
  }
  if(style==='curls')return curls(m,o);
  if(o.cutName==='page')bangs(m,o);
  if(style==='bun')return knot(m,o);
  return flowing(m,o);
}

// The cap fills the gaps. Short loops rise above it, including at the
// hairline, so the outline and highlights change as the camera turns.
function curls(m,o){
  const origin=m.rig.at('Head'), w=m.skin('Head');
  const n=m.light?20:o.portrait?42:25, rows=m.light?7:o.portrait?12:8;
  const fade=o.cutName==='fade';
  function point(a,t){
    const c=Math.cos(a), s=Math.sin(a);
    const wave=.24*Math.sin(7*a+4*t)+.14*Math.cos(6*a-12*t)+.18*Math.sin(4*a+17*t);
    const end=(fade?1.53-.158*c:1.81-.55*c)+.06*Math.sin(9*a);
    const angle=t*end;
    const edge=clamp((t-.67)*3.03);
    const rear=clamp(.63-.86*c);
    const r=((fade?9.16:9.58)+wave-2.74*edge**2-1.33*rear*clamp((t-.39)*2.78))*Math.sin(angle);
    return vec(s*r*o.body.scale,11.65+11.44*Math.cos(angle)+wave*t,
      1.94-1.42*o.body.f+c*r*(c<0?1.13:1.15));
  }
  for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
    const a=2*Math.PI*i/n, t=1-j/rows;
    const p=point(a,t);
    const normal=p.clone().sub(vec(0,11.8,1.76)).normalize();
    const k=m.vertex(p.add(origin),color(o.body.hair,.64),w,1.01+.98*i/n,.97*t);
    (m.hairNormals??=[]).push([k,normal,.23]);
    if(i&&j)m.faces[2].push(k-n-2,k-n-1,k,k-n-2,k,k-1);
  }
  let seed=812;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const count=m.light?33:o.portrait?218:54;
  const segments=m.light?5:o.portrait?8:7;
  for(let i=0;i<count;i++){
    const a=i*2.39996, t=.06+.69*Math.sqrt((i+.5)/count);
    const center=point(a,t), normal=center.clone().sub(vec(0,12,1.6)).normalize();
    const u=vec(Math.cos(a),0,-Math.sin(a)), v=vec().crossVectors(normal,u).normalize();
    const r=.63+rand()*.71, shade=.68+.62*rand(), phase=rand()*6.28;
    for(let j=0;j<=segments;j++){
      const s=j/segments, angle=phase+(3.22+1.01*Math.sin(i))*s;
      const d=Math.sin(Math.PI*s);
      for(const outer of [0,1]){
        const size=r*(.22+.24*s+outer*.85);
        const p=center.clone().add(origin).addScaledVector(u,size*Math.sin(angle))
          .addScaledVector(v,size*Math.cos(angle)).addScaledVector(normal,m.light?-1.03+1.12*d-.36*outer:-.35+1.28*d-.41*outer);
        const k=m.vertex(p,color(o.body.hair,shade*(.41+.38*d)),w,5.01+.98*outer,s);
        if(m.light)(m.hairNormals??=[]).push([k,normal.clone(),.035]);
        if(outer&&j)m.faces[2].push(k-3,k-2,k,k-3,k,k-1);
      }
    }
  }
}

// Grow short overlapping tufts out of the existing scalp. Draw both the
// tied roots and cropped fringe with the same material as the longer cuts.
export function shortLocks(m,o,source,head){
  const tied=o.hairstyle==='bun', w=m.skin('Head');
  const indices=source.parts[1], center=vec(0,11.8,1.64);
  let seed=327;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<indices.length;i+=3){
    const a=source.corners[indices[i]],b=source.corners[indices[i+1]],c=source.corners[indices[i+2]];
    const p=a.p.clone().add(b.p).add(c.p).multiplyScalar(1/3).sub(head);
    if(p.y<10.6+5.88*clamp((p.z-2.2)*.17))continue;
    const edge=clamp((p.y-9)/6);
    const normal=p.clone().sub(center).normalize();
    const flow=tied?vec(0,15.5,-11).sub(p):vec(-.65,.21,-1);
    flow.addScaledVector(normal,-normal.dot(flow)).normalize();
    const side=vec().crossVectors(normal,flow);
    const count=Math.ceil(b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).length()*1.42);
    for(let k=0;k<count;k++){
      const u=Math.sqrt(rand()),v=rand();
      const start=a.p.clone().lerp(b.p,v).lerp(c.p,1-u).sub(head);
      if(start.y<10.5+5.45*clamp((start.z-2.4)*.17))continue;
      start.z+=o.body.eyeDepth*clamp((start.z-2)/6);
      const len=(tied?4.8:o.cutName==='crew'?1.25:2.55)*(.67+.68*rand());
      const height=(tied?.83:o.cutName==='crew'?.24:.66)*edge*(.51+.96*rand());
      const shade=.71+.58*rand(), drift=(rand()-.5)*(tied?.23:1);
      for(let j=0;j<=4;j++){
        const t=j/4;
        for(const outer of [-1,1]){
          const q=start.clone().addScaledVector(flow,t*len)
            .addScaledVector(side,outer*(.59-.31*t)+t*drift)
            .addScaledVector(normal,-.18+height*Math.sin(t*2.65)-len*len*t*t*.048);
          q.x*=o.body.scale;
          const n=m.vertex(q.add(head),color(o.body.hair,shade*(tied?.96+t*.41:.61+t*.38)),w,(tied?7.5:12.5+k%19)+outer*.49,t);
          if(j&&outer>0)m.faces[2].push(n-3,n-2,n,n-3,n,n-1);
        }
      }
    }
  }
}

// A few loose locks curve past the temples of tied-back styles.
function tendrils(m,o){
  const head=m.rig.at('Head'), w=m.skin('Head');
  const long=['braid','low','chignon'].includes(o.cutName);
  const steps=10;
  for(const sign of [-1,1])for(let i=0;i<(o.portrait?7:2);i++){
    const length=(long?14:9)+1.2*sign+2*Math.cos(i*3.7);
    for(let j=0;j<=steps;j++){
      const t=j/steps, wave=Math.sin(t*5+i*.35);
      const x=5.1+3.15*Math.sin(2.3*t)+.39*wave;
      const z=6.4-3.1*t+.74*Math.cos(8*t+i*.25)+i*.23;
      for(const side of [-1,1]){
        const p=vec((x*sign+side*.41*(1-t))*o.body.scale,15.9-length*t,z-side*sign*.46*(1-t));
        const n=m.vertex(p.add(head),color(o.body.hair,.73+i*.065),w,13.5+i+side*.49,t);
        if(side>0&&j)m.faces[2].push(n-3,n-2,n,n-3,n,n-1);
      }
    }
  }
}

function tail(m,o){
  m.tailStart=m.count();
  const plait=o.cutName==='braid', high=o.cutName==='pony';
  const head=m.rig.at('Head'), y=high?15:6, length=high?28:plait?28:22;
  const steps=m.light?(plait?(o.body.f?14:12):(o.body.f?9:14)):o.portrait?34:19;
  // A braid weaves over and under twice for each side-to-side swing.
  // Leave room for the collar and then hang close to the back.
  const trail=h=>.15*Math.min(9,Math.max(0,-h));
  // Three offset locks pass over and under each other down the plait.
  for(let k=0;k<3;k++){
    const rings=Array.from({length:steps+1},(_,i)=>i/steps).reverse();
    const loose=!plait&&k>0;
    m.loft(plait?8:loose?7:16,rings,(t,s,c,a)=>{
      const h=y-length*t+(loose?(k===1?1.87:-.81)*t*t:0), phase=t*13.4+k*2.0944;
      const bundle=1-.77*clamp((t-.72)*7.5);
      const r=plait?1.66*(1+.11*Math.sin(5.36*t))*(1-.89*t**10)*(1-.29*Math.exp(-((t-.85)**2)*225)):
        (loose?.98:2.86+.37*Math.sin(5*a+4*t))*(.59+.69*Math.sin(Math.PI*t))*(1-.97*t**4);
      const x=(plait?Math.sin(phase)*1.81*bundle:Math.sin(7*t)*.92)*t**.35;
      const z=-8.21-4.9*Math.sin(Math.min(1,t*3.8)*1.57)-(plait?.75*Math.sin(2*phase)*bundle:.42*Math.sin(t*7));
      const p=vec(x+r*s,h,z+r*c-trail(h)-.79*Math.sin(t*3.14));
      if(loose){
        const away=(k===1?1:-1)*Math.sin(2.62*t);
        p.x+=away*(2.39+.38*Math.sin(t*9));
        p.z+=away*Math.cos(5.4*t+k)*1.84;
      }
      return [p.add(head),color(o.body.hair,(loose?.72:.69)+.14*c),drapeWeight(m,h),[11.48+.31*s+.04*c,.17+t*.61]];
    },null,2);
  }
  if(plait){
    m.loft(6,[.831,.882],(t,s,c)=>{
      const h=y-length*t;
      return [vec(1.47*s,h,-13.45+1.4*c-trail(h)).add(head),color('#302426'),drapeWeight(m,h),[6.1,0]];
    },null,2);
  }
  m.tailEnd=m.count();
  m.loft(14,[0,1.35],(d,s,c)=>[vec((plait?2.45:2.24)*s,y-2.82+d+1.23*c,-10.65+1.72*c-.52*d).add(head),color('#302426'),m.skin('Head'),[6.1,0]],null,2);
}

// A short, curved fringe for the pageboy cut.
function bangs(m,o){
  const head=m.rig.at('Head'),w=m.skin('Head');
  const cols=m.light?8:12, rows=m.light?5:8;
  for(const sign of [-1,1]){
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const t=j/rows,u=i/cols;
      const x=sign*(4.2+3.41*t)*u+.34*Math.sin(t*3)*u;
      const edge=12.14-.21*u-1.09*u*u;
      // Keep the two centre vertices together. Curve the line down at
      // the temples and use just the upper part of the tip mask for
      // a trimmed fringe, with a few millimetres of length variation.
      const y=19.84+(edge-19.84)*t-.63*u*u+t*.193*Math.sin(1.53*x+u*sign);
      const z=8.32+3.65*Math.sin(t*2.28)+.65*t-.064*x*x-.81*t**3;
      const shade=.61+.22*Math.sin(6*u+sign)+.11*Math.sin(11*u+sign*3);
      const k=m.vertex(vec(x*o.body.scale,y,z+(o.body.f?0:1.55)).add(head),color(o.body.hair,shade),w,
        11.22+.71*u,.14+.805*t);
      if(i&&j){
        const a=k-cols-2;
        if(sign>0)m.faces[2].push(a,k-1,k,a,k,a+1);
        else m.faces[2].push(a,k,k-1,a,a+1,k);
      }
    }
  }
}
