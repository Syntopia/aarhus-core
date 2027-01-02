import { vec, clamp, color } from './mesh.js';

// The outer locks and underlying volume must deform together when
// the head turns. The ends rest on the shoulders.
export function drapeWeight(m,y){
  return y<-8?m.skin('Neck','Spine2',clamp((-y-8)/12)):m.skin('Head','Neck',clamp((6-y)/14));
}

export function sample(path,t){
  const i=Math.floor(t),u=t-i;
  const end=path.length-1;
  const a=path[Math.max(0,i-1)], b=path[i], c=path[Math.min(end,i+1)], d=path[Math.min(end,i+2)];
  const at=k=>b[k]+.5*u*(c[k]-a[k]+u*(2*a[k]-5*b[k]+4*c[k]-d[k]+u*(3*(b[k]-c[k])+d[k]-a[k])));
  return vec(at(0),at(1),at(2));
}

// A swept crown for tied styles. Each row crosses half the scalp,
// from the temple to the middle. Both halves gather at the same tie.
const pulled=[
  [[6.2,12.2,5.3],[5.3,14.4,6.8],[4.4,15.2,8.2],[3.3,15.7,9],[2.2,15.8,9.5],[1,15.9,9.7],[0,16,9.8]],
  [[7,11.3,4.2],[6.79,14.4,6.1],[5.9,16.3,7.63],[4.54,17.4,8.65],[3.22,17.9,9.45],[1.76,18.3,9.6],[0,18.3,9.76]],
  [[7.57,10.6,2.4],[7.92,14.6,3.8],[7.24,17,5.1],[6,18.84,5.92],[4.24,20.05,6.32],[2.4,20.6,6.9],[0,20.85,7]],
  [[7.76,10.5,0],[8.46,14.5,.51],[7.79,17.43,1.3],[6.39,19.5,1.89],[4.76,21.13,2.8],[2.51,22,3.32],[0,22.26,3.7]],
  [[7.67,10.1,-3],[8.18,13.2,-2.8],[7.57,16.6,-2.7],[6.53,19.1,-2.4],[4.75,20.8,-1.7],[2.62,21.94,-1.2],[0,22.23,-.81]],
  [[7,9,-5.7],[7.37,12,-6.15],[6.98,15.15,-6.76],[5.9,17.3,-6.71],[4.85,18.86,-6.32],[2.48,20,-5.98],[0,20.43,-5.59]],
  [[5.47,7.3,-8],[5.26,9.7,-8.65],[4.86,12.4,-9.41],[4.21,14.37,-9.83],[3.02,16,-9.68],[1.89,17.12,-9.51],[0,17.41,-9.34]],
  [[3.48,5.4,-8.23],[3.68,7.4,-9.56],[3.06,9.45,-10.51],[2.55,11.14,-11],[1.94,12.42,-11.2],[1,13.68,-11.26],[0,14.39,-11]],
  [[1.52,4.5,-7.3],[2.2,5,-8.14],[1.9,5.7,-9],[1.38,6.11,-9.63],[1,6.41,-10.09],[.45,6.9,-10.42],[0,7.2,-10.57]]
];

const sweepPaths=pulled[0].map((_,i)=>pulled.map(row=>row[i]));

export function gathered(m,o){
  const high=o.cutName==='bun'||o.cutName==='pony';
  const swept=o.hairstyle==='sweep', raised=o.cutName==='quiff';
  const low=o.cutName==='chignon'||o.cutName==='low';
  const z0=swept&&!o.body.f?1.84:0;
  const close=swept&&!o.body.f;
  const volume=.5+.5*Math.sin(5.2*o.shape-3.1*o.tilt+1.6*o.asymmetry);
  const w=m.skin('Head'),head=m.rig.at('Head');
  for(const sign of [-1,1]){
    const rows=12, start=m.count(), grid=[];
    for(let row=0;row<=rows;row++)for(let i=0;i<=6;i++){
      const t=row/rows,j=t*8,side=clamp(6-i);
      const p=sample(sweepPaths[i],j);
      const ridge=.18*Math.sin(i*3.47+sign+t*2)*side+.08*Math.sin(i*4.4+t*6);
      if(high){
        // Gather at the crown by moving the sides up over the ear.
        // Leave the upper contour round as the rows converge on the tie.
        const lift=clamp((j-4)*.25)**1.85;
        p.y+=lift*7.7;
        p.z-=lift*.84;
      }
      p.x*=sign*o.body.scale;
      // Sink the start into the existing soft hairline. Keep a little
      // asymmetry in the roots before both sides join at the back.
      if(j<2){
        const inset=1-j*.5;
        p.z+=(-1.4+.84*Math.sin(inset*3.14))*inset*clamp(i*.33);
        p.y+=.49*inset*Math.sin(i*.94+side*sign);
        p.z+=.26*inset*clamp(i-1);
        p.x*=1-.05*inset;
      }
      // Turn the lowest edge behind the ear, into the nape, so a strip
      // of the scalp does not cut across the swept strands in profile.
      if(i===0){
        const ear=clamp(1-Math.abs(j-3.1)*.86);
        p.y+=.46+.84*ear+.54*clamp((j-4)*.7);
        p.x*=.83-.12*clamp((j-4)*.95);
        p.z+=clamp((j-4)*.95)*1.12;
      }
      const radius=Math.hypot(p.x/(8.21*o.body.scale),(p.y-11.45)/10.88,(p.z-.14)/10.79);
      const n=vec(p.x,p.y-11.45,p.z-.14).normalize();
      p.addScaledVector(n,(10*(1-radius)*.84+.24)*clamp(.19+i)*clamp(j*.48)*clamp((8-j)*.66));
      p.addScaledVector(n,ridge*clamp(j*2)*clamp(8-j));
      const arch=clamp(1-Math.abs(j-2)*.34);
      const roll=(low?1.32:.67)*Math.sin(j*1.72-.04)*clamp((4-j)*.55);
      const shift=(.74*o.shape-.78+.39*o.asymmetry-roll)*arch;
      p.x+=shift*clamp((i-2)*.33);
      p.y+=arch*clamp(i-1)*(.27*Math.sin(i+sign*side*.75)-.21*shift*sign*side);
      p.y-=.27*clamp(i-4)*arch*clamp((4-j)*.76);
      if(low){
        p.y+=.39*arch*clamp(i-1)*Math.sin(i*1.41+sign*side*.8-j*1.36);
        p.z+=.43*arch*clamp(i-2)*clamp((3-j)*.63);
      }
      p.z-=.62*clamp(2-j)*clamp(4-i)*clamp(i);
      if(swept){
        const lift=clamp((i-1)*.34);
        const quiff=raised?clamp(1.34-Math.abs(j-1.85)*.61):0;
        p.x*=1+.04*clamp(z0)-.048*side*clamp(j*.43);
        p.x+=quiff*lift*(1.12+.92*o.asymmetry);
        p.z+=z0+(.83+.92*clamp(j-6))*clamp((j-4)*.5)*clamp(z0);
        p.y+=lift*(arch*.59+quiff*(close?.52+.31*volume:1.48)+clamp(2-j)*o.body.old*(close?.26:.67));
        p.y-=clamp(z0)*clamp(i-1)*clamp(2.45-j)*.76;
        p.z+=lift*(quiff*.43+.23*arch);
        p.z-=lift*clamp(1.62-Math.abs(j-1.6))*.45;
        p.y-=.53*lift*clamp(2-j);
        p.x*=1-.052*clamp(3-i)*clamp(1.77-j);
        p.z-=.84*clamp(2-j)*clamp(z0);
        p.z+=.58*clamp(1.46-j)*clamp(z0)*clamp(i-1);
        if(close){
          // Lay the front rows forward over the hairline, then follow
          // the skull behind the crest. The lower edge stays above the ear.
          const front=clamp((3.3-j)*.62), crown=clamp((p.y-12)*.15);
          p.y-=crown*(1.34-.43*volume)+front*clamp(i*.5)*(.57+.27*sign*side*o.tilt);
          p.z+=front*lift*(.71-.22*volume)*clamp(j-.34);
          p.x+=front*lift*(.67*o.asymmetry-.28)*clamp(j*1.46);
          p.x+=sign*.32*side*clamp(i)*crown;
        }
      }
      // Keep a round silhouette from the front even when the guide
      // changes direction sharply above the ear.
      (grid[row]??=[]).push(p);
    }
    for(let row=0;row<=rows;row++)for(let i=0;i<=6;i++){
      const t=row/rows,side=clamp(6-i);
      const points=grid[row], p=points[i].clone();
      if(i&&i<6)p.lerp(points[i-1].clone().lerp(points[i+1],.5),.38);
      const n=vec(p.x,p.y-11.45,p.z-.14-z0).normalize();
      const ridge=.23*Math.sin(i*3.47+sign+t*2)*side+.08*Math.sin(i*4.4+t*6);
      const shade=(.76+.66*ridge+.03*side)*(.61+.45*Math.sin(t*3.14));
      const k=m.vertex(p.add(head),color(o.body.hair,shade),w,11.081+i*.148,-.135-.693*t);
      (m.hairNormals??=[]).push([k,n,.07]);
      if(!i||!row)continue;
      if(sign<0)m.faces[2].push(k-8,k-7,k,k-8,k,k-1);
      else m.faces[2].push(k-8,k,k-7,k-8,k-1,k);
    }
    m.smoothLocks(start,7,1);
    // Overlap the two halves at the crown. Each lock rises and sinks
    // into the same surface, with finer hairs bridging the changes of slope.
    for(const [i,lane] of [.82,1.83,2.76,3.98,5.13,1.56,3.9,5.61].entries()){
      const fine=i>=5, phase=i*2.39+sign+o.shape;
      const path=[];
      for(let j=0;j<=10;j++){
        const t=j/10, arch=Math.sin(t*Math.PI);
        const u=Math.min(5.999,lane+.37*arch*Math.sin(t*7+phase));
        const k=Math.floor(u),line=grid[j];
        const p=line[k].clone().lerp(line[k+1],u-k);
        const n=vec(p.x,p.y-11,p.z-z0).normalize();
        const rise=(fine?.8:.52)+.129*Math.sin(phase+t*9)-(close?.23:swept?0:.19);
        p.addScaledVector(n,Math.sin(t*Math.PI)**.58*rise-.63);
        p.y-=.46*clamp(4-j)*clamp(lane-4);
        p.x+=sign*.22*Math.sin(4*t+phase);
        p.x*=1-.077*clamp(1.9-lane)*arch;
        p.y-=.24*clamp(3-lane)*arch;
        p.z-=(swept?1.16:.62)*clamp((3-j)*.5);
        if(swept)p.y+=(close?.12:.62)*clamp((3-j)*.54);
        path.push(p.toArray());
      }
      lock(m,o,path,(fine?32:12)+i+sign+1,fine?1.35:2.86,.66+.24*Math.cos(phase),fine?8:9);
    }
    if(swept)continue;
    const x=sign*o.body.scale;
    if(high){
      lock(m,o,[[5.87*x,8.8,-2.49],[6.43*x,9.1,-3.96],[5.87*x,9.61,-5.84],
        [4.2*x,11.02,-7.14],[0,16.3,-9.6]],26+sign,2.88,.62,8);
      lock(m,o,[[2*x,4.2,-6.61],[3.31*x,6.53,-7.68],[3.78*x,8.97,-7.85],
        [2.67*x,12.32,-7.41],[0,16.48,-7.67]],29+sign,3.91,.63,8);
    }
    lock(m,o,[[.27*x,15.87,8.54],[1.38*x,17.32,8.52],[2.62*x,19.09,7.32],
      [3.41*x,20.27,5.46],[4.12*x,20.75,2.61],[3.32*x,20.72,-1.62]],34+sign,1.52,.88,9);
  }
}

// A strip follows a guide rather than a fixed plane. With width measured
// across the tangent it stays smooth through the turn behind the ears.
export function lock(m,o,path,tile,width,tone,rows){
  const head=m.rig.at('Head'), w=m.skin('Head');
  const start=m.count(),end=path.length-1, col=color(m.fibreTint?0xffffff:o.body.hair,tone);
  for(let j=0;j<=rows;j++){
    const t=j/rows, a=t*end;
    const p=sample(path,a);
    const n=vec(p.x,p.y-11,p.z).normalize();
    const d=sample(path,Math.min(end,a+.1)).sub(sample(path,Math.max(0,a-.1)));
    const across=d.cross(n).normalize().multiplyScalar(width*(.51-.25*t**3));
    for(let i=0;i<2;i++){
      const point=p.clone().addScaledVector(across,i?1:-1);
      const k=m.vertex(point.add(head),col,w,tile+.015+i*.97,m.fibreTint?2+t:t);
      (m.hairNormals??=[]).push([k,n.clone(),.04]);
      if(i&&j)m.faces[2].push(k-3,k-2,k,k-3,k,k-1);
    }
  }
  if(m.fibreTint)m.comb(start,2,1);
}

// Follow the curve above the ear. Tuck the fine ends back into the
// sideburn so a single thin lock cannot draw a line down the cheek.
export function temple(m,o){
  for(const s of [-1,1]){
    const drift=.32*Math.sin(o.asymmetry*4+s);
    const x=s*o.body.scale;
    lock(m,o,[[5.1*x,15.2,6.1],[6.35*x,14.1,6.04],[6.84*x,12.4,5.48],
      [7.12*x,10.5,4.12],[6.74*x,8.48,2.85]],15+s,1.19,.67,7);
    lock(m,o,[[5.78*x,14.3,5.6],[6.61*x,13.43,6.04],[7.19*x,11.67,4.88],
      [7.32*x,10.4,3.91],[(7.16+drift)*x,8.91,3.63],[6.86*x,7.41+drift,3.33]],36+s,.77,.78,7);
    lock(m,o,[[5.1*x,14.2,6.48],[6.43*x,13.2,5.54],[7.24*x,11.38,3.79],
      [7.22*x,10.68,1.27],[7.18*x,10.72,-1.47],[6.19*x,9.73,-4.95]],19+s,1.31,.69,8);
  }
}

// Roll the hair under itself with overlapping diagonal folds. Its ends
// disappear into the nape, so no pole or concentric rings face the camera.
export function knot(m,o){
  const hat=o.hat, high=!hat&&o.cutName==='bun';
  const base=vec(0,hat?3.91:high?16.83:3.34,hat?-8.07:high?-10.36:-9.29);
  const head=m.rig.at('Head'),w=m.skin('Head');
  const radius=hat?.78:high?.97:.96;
  const rows=m.light?11:16, n=m.light?13:16;
  const start=m.count();
  const paths=[[],[],[]];
  for(let j=0;j<=rows;j++){
    const t=j/rows, a=(t-.5)*Math.PI;
    const c=Math.cos(a), s=Math.sin(a);
    function roll(b,offset=0){
      const u=Math.cos(b),v=Math.sin(b);
      const turn=.64*s+1.08*v+o.asymmetry;
      const crease=Math.cos(5*a+turn)+.51*Math.sin(11*a+.97*u);
      const r=(4.12+.48*crease+offset)*c**.79;
      const x=s*(high?4.69:5.21)+(1.16*v+.39*turn)*c;
      const z=3.12*s*s+r*v;
      const y=r*u*(hat?.73:high?1:.86)+.23*x+.28*Math.sin(6*a);
      return {p:vec(x,y,z).multiplyScalar(radius).add(base),u,v,crease};
    }
    for(let i=0;i<n;i++){
      const {p,u,v,crease}=roll(i/n*Math.PI*2);
      const normal=vec(s,c*u,c*v).normalize();
      const tone=(.65+.114*crease+.14*u)*(hat?.8:1);
      const k=m.vertex(p.add(head),color(o.body.hair,tone),w,
        11.16+.78*t+.04*u,.48-.24*u+.047*s);
      (m.hairNormals??=[]).push([k,normal,.09]);
      if(j){
        const next=k+(i===n-1?1-n:1);
        m.faces[2].push(k-n,next-n,k,next-n,next,k);
      }
    }
    for(const [i,d] of [-1,0,1].entries()){
      const angle=4.64+.43*d+.41*Math.sin(1.7*a+d)+.16*s;
      paths[i].push([roll(angle-.34,.19).p,roll(angle+.34,.19).p]);
    }
  }
  m.smoothLocks(start,n,1);
  for(const [i,path] of paths.entries()){
    const first=m.count();
    for(let j=0;j<=rows;j++)for(let side=0;side<2;side++){
      const p=path[j][side],normal=p.clone().sub(base).normalize();
      const k=m.vertex(p.add(head),color(o.body.hair,.69),w,23.01+i+.98*side,j/rows);
      (m.hairNormals??=[]).push([k,normal,.05]);
      if(j&&side)m.faces[2].push(k-3,k-2,k,k-3,k,k-1);
    }
    m.smoothLocks(first,2,1);
  }
  if(hat)for(const s of [-1,1]){
    const x=s*o.body.scale;
    lock(m,o,[[4.16*x,14.61,8.5],[6.71*x,12.76,6.42],[7.64*x,10.64,4.41],
      [7.7*x,10.18,2.31],[7.46*x,10.52,-1.7]],17+s,2.41,.84,9);
    lock(m,o,[[5.7*x,13.42,7.1],[6.79*x,12.16,6.12],[7.43*x,10.65,4.11],
      [7.5*x,9.23,3.8],[7.25*x,7.14,3.61]],34+s,1.18,.71,8);
  }
}
