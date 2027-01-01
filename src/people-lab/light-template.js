import { Vector3 } from 'three';

// Spend the small-mesh budget on the face and the outline of the hair.
// Only collapse interior vertices of the hands, ears and rear of the head.
// Preserve the original atlas seams, cut wrists, eyelids and eye sockets.
// This runs once on the bind mesh, shared by every woman in a crowd.
const cache=new WeakMap();
export function lightTemplate(source,head){
  const cached=cache.get(source);
  if(cached)return cached;
  const {parts,corners,wrists}=source, n=corners.length;
  const fan=Array.from({length:n},()=>[]), fixed=new Uint8Array(n);
  for(const list of parts)for(let i=0;i<list.length;i+=3)for(let j=0;j<3;j++)
    fan[list[i+j]].push(list[i+(j+1)%3],list[i+(j+2)%3]);
  for(const ring of Object.values(wrists))for(const point of ring)
    for(const i of point.ids)fixed[i]=1;
  const u=new Vector3(), v=new Vector3(), normal=new Vector3(), shift=new Vector3();
  const candidates=[];
  for(let i=0;i<n;i++){
    const {p,hand,w,uv}=corners[i], ring=fan[i];
    if(!hand&&p.z>=head.z&&(Math.abs(p.x)<6.35||p.z>head.z+4))continue;
    if(fixed[i]||ring.length<6)continue;
    // Every edge in a closed fan occurs in two triangles.
    if(ring.some(j=>ring.indexOf(j)===ring.lastIndexOf(j)))continue;
    edge: for(let k=0;k<ring.length;k+=2){
      const j=ring[k],{p:q,w:g,uv:st}=corners[j];
      if(fixed[j])continue;
      const d=shift.subVectors(q,p).length();
      if(d>1.65||d<.0001)continue;
      let weights=0;
      for(let t=0;t<4;t++)if(w[1][t]){
        const h=g[0].indexOf(w[0][t]);
        weights+=Math.max(0,w[1][t]-(h<0?0:g[1][h]));
      }
      if(weights>.12)continue;
      // The old vertex must lie within 1.1 mm of every replacement
      // plane. Reject flipped or folded triangles, also in texture space.
      let error=0,dot=1;
      for(let a=0;a<ring.length;a+=2){
        if(ring[a]===j||ring[a+1]===j)continue;
        const A=corners[ring[a]],B=corners[ring[a+1]];
        const area=([x,y])=>(A.uv[0]-x)*(B.uv[1]-y)-(A.uv[1]-y)*(B.uv[0]-x);
        if(area(st)*area(uv)<=0)continue edge;
        u.subVectors(A.p,p);
        v.subVectors(B.p,p);
        normal.crossVectors(u,v).normalize();
        u.sub(shift).cross(v.sub(shift)).normalize();
        dot=Math.min(dot,normal.dot(u));
        error=Math.max(error,Math.abs(u.dot(shift)));
        if(error>.11||dot<.91)continue edge;
      }
      candidates.push({i,j,score:error+.033*d+.3*(1-dot)+.25*weights});
    }
  }
  candidates.sort((a,b)=>a.score-b.score);
  const target=new Int32Array(n).fill(-1), id=new Int32Array(n);
  for(const {i,j} of candidates){
    // No adjacent collapses, so the error bound stays valid.
    if(fixed[i]||target[j]!==-1)continue;
    for(const k of fan[i])fixed[k]=1;
    fixed[i]=1;
    target[i]=j;
  }
  const compact=corners.filter((_,i)=>target[i]<0);
  let next=0;
  for(let i=0;i<n;i++)if(target[i]<0)id[i]=next++;
  for(let i=0;i<n;i++)if(target[i]>=0)id[i]=id[target[i]];
  const reduced=parts.map(list=>{
    const out=[];
    for(let i=0;i<list.length;i+=3){
      const a=id[list[i]],b=id[list[i+1]],c=id[list[i+2]];
      if(a!==b&&b!==c&&c!==a)out.push(a,b,c);
    }
    return out;
  });
  const result={gender:source.gender,corners:compact,parts:reduced,wrists:{}};
  for(const [side,ring] of Object.entries(wrists)){
    result.wrists[side]=ring.map(p=>({...p,ids:p.ids.map(i=>id[i])}));
  }
  cache.set(source,result);
  return result;
}
