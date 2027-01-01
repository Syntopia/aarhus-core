// One Loop subdivision of the head, shared by every portrait on this rig.
// Weld by position for curvature only. Texture islands retain their own UVs.
const cache=new WeakMap();
export function portraitTemplate(base){
  if(cache.has(base))return cache.get(base);
  const corners=base.corners.slice(), head=base.parts[1], tris=[];
  const nodes=new Map(),edges=new Map(),midpoints=new Map(),points=[];
  for(const i of new Set(head)){
    const p=corners[i].p, key=p.toArray().map(x=>Math.round(x*10000)).join();
    if(!nodes.has(key))nodes.set(key,{id:nodes.size,p,near:new Set(),rim:[]});
    points[i]=nodes.get(key);
  }
  const pair=(a,b)=>Math.min(a,b)*65536+Math.max(a,b);
  for(let i=0;i<head.length;i+=3)for(let k=0;k<3;k++){
    const a=points[head[i+k]],b=points[head[i+(k+1)%3]],c=points[head[i+(k+2)%3]];
    a.near.add(b);b.near.add(a);
    const id=pair(a.id,b.id);
    if(!edges.has(id))edges.set(id,{a,b,opposite:[]});
    edges.get(id).opposite.push(c);
  }
  for(const e of edges.values()){
    const {a,b,opposite}=e;
    e.p=a.p.clone().lerp(b.p,.5);
    if(opposite.length===2){
      e.p.multiplyScalar(.75).addScaledVector(opposite[0].p,.125).addScaledVector(opposite[1].p,.125);
    }else{
      a.rim.push(b);b.rim.push(a);
    }
  }
  for(const node of nodes.values()){
    const ring=node.rim.length?node.rim:node.near;
    const n=ring.size||ring.length;
    const weight=node.rim.length?.125:n===3?.1875:.375/n;
    node.smooth=node.p.clone().multiplyScalar(1-n*weight);
    for(const v of ring)node.smooth.addScaledVector(v.p,weight);
  }
  // The mouth is modelled as two separate lips touching at a very
  // narrow crease. Rounding them apart exposes the teeth at rest.
  function crease(uv){
    const u=Math.abs(uv[0]-.5)*320, v=(1-uv[1])*320;
    if(v>222&&u>100)return 1;
    return Math.max(0,Math.min(1, (23-u)*.3,1.7-Math.abs(v-129)*.27));
  }
  for(const i of new Set(head)){
    const c=corners[i];
    corners[i]={...c,p:points[i].smooth.clone().lerp(c.p,crease(c.uv))};
  }
  function midpoint(i,j){
    const id=pair(i,j);
    if(midpoints.has(id))return midpoints.get(id);
    const a=corners[i], b=corners[j], bones=new Map();
    for(const c of [a,b])c.w[0].forEach((joint,k)=>bones.set(joint,(bones.get(joint)||0)+c.w[1][k]));
    const best=Array.from(bones).sort((a,b)=>b[1]-a[1]).slice(0,4);
    const sum=best.reduce((n,[,v])=>n+v,0);
    while(best.length<4)best.push([0,0]);
    const w=[best.map(([k])=>k),best.map(([,v])=>v/sum)];
    const p=edges.get(pair(points[i].id,points[j].id)).p.clone();
    const t=Math.max(crease(a.uv),crease(b.uv));
    if(t)p.multiplyScalar(1-t).addScaledVector(a.p,.5*t).addScaledVector(b.p,.5*t);
    const normal=a.normal.clone().lerp(b.normal,.5).normalize();
    const uv=a.uv.map((v,k)=>(v+b.uv[k])*.5);
    midpoints.set(id,corners.length);
    return corners.push({p,normal,uv,w,hand:false})-1;
  }
  for(let i=0;i<head.length;i+=3){
    const a=head[i],b=head[i+1],c=head[i+2];
    const d=midpoint(a,b),e=midpoint(b,c),f=midpoint(c,a);
    tris.push(a,d,f,d,b,e,f,e,c,d,e,f);
  }
  const result={corners,parts:[base.parts[0],tris]};
  cache.set(base,result);
  return result;
}

// A shaved head exposes long straight edges that most cuts cover.
// Split only the longest rigid edges, once per base. The crown fit
// in details() projects their midpoints onto the same curved surface.
const crowns=new WeakMap();
export function crownTemplate(base,head){
  if(crowns.has(base))return crowns.get(base);
  const corners=base.corners.slice(), list=base.parts[1], tris=[];
  const mids=new Map();
  function midpoint(i,j){
    const a=corners[i], b=corners[j];
    const rear=a.p.z+b.p.z<2*(head.z-3.1);
    if(a.p.y+b.p.y<2*(head.y+(rear?7.4:11.7))||a.p.distanceToSquared(b.p)<2.83**2)return;
    if(a.w[1][0]!==1||b.w[1][0]!==1||a.w[0][0]!==b.w[0][0])return;
    const key=Math.min(i,j)*base.corners.length+Math.max(i,j);
    if(!mids.has(key)){
      mids.set(key,corners.length);
      corners.push({p:a.p.clone().lerp(b.p,.5),w:a.w,
        normal:a.normal.clone().lerp(b.normal,.5).normalize(),
        uv:a.uv.map((x,k)=>(x+b.uv[k])*.5),hand:false});
    }
    return mids.get(key);
  }
  for(let i=0;i<list.length;i+=3){
    const a=list[i], b=list[i+1], c=list[i+2];
    const d=midpoint(a,b),e=midpoint(b,c),f=midpoint(c,a);
    if(d&&e&&f)tris.push(a,d,f,d,b,e,f,e,c,d,e,f);
    else if(d&&e)tris.push(a,d,c,d,b,e,d,e,c);
    else if(e&&f)tris.push(b,e,a,e,c,f,e,f,a);
    else if(f&&d)tris.push(c,f,b,f,a,d,f,d,b);
    else if(d)tris.push(a,d,c,d,b,c);
    else if(e)tris.push(b,e,a,e,c,a);
    else if(f)tris.push(c,f,b,f,a,b);
    else tris.push(a,b,c);
  }
  const result={corners,parts:[base.parts[0],tris]};
  crowns.set(base,result);
  return result;
}
