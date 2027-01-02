import { portraitTemplate, crownTemplate } from './subdivision.js';
import { sculpt, skinTint } from './identity.js';
import { skinDye } from './fabric.js';
import * as T from 'three';
export const vec = (x,y,z) => new T.Vector3(x,y,z);
export const mix = (a,b,t) => a+(b-a)*t;
export const clamp = t => Math.max(0, Math.min(1,t));
export const color = (hex, light=1) => new T.Color(hex).multiplyScalar(light);
export const tau = Math.PI*2;

// Cross sections run bottom to top, from the front towards the wearer's left.
// Keeping the seam shared also keeps the normals smooth on the back of a sleeve.
export function tailor(rig, light) {
  const pos=[], uv=[], rgb=[], weights=[], joints=[], faces=[[],[],[]];
  const skin = (a,b,k=0) => {
    const t=clamp(k);
    return [[rig.joint(a),b ? rig.joint(b) : 0,0,0],[1-t,t,0,0]];
  };
  function vertex(p,c,w,u=0,v=0) {
    const i=pos.length/3;
    pos.push(p.x,p.y,p.z);
    rgb.push(c.r,c.g,c.b);
    uv.push(u,v);
    joints.push(...w[0]); weights.push(...w[1]);
    return i;
  }
  function loft(n,rows,point,skip=null,group=0) {
    if(light && !skip && n>5)n=Math.max(5,Math.round(n*.62));
    let last;
    rows.forEach((row,j)=>{
      const start=pos.length/3;
      for(let i=0;i<n;i++){
        const a=tau*i/n, [p,c,w,tex] = point(row,Math.sin(a),Math.cos(a),a,j);
        // Fabric coordinates are local to the piece. Only the fine weave repeats.
        vertex(p,c,w,...(tex || [.5+Math.sin(a)*.48,.93+p.y*.0001]));
        if(!j || skip?.(i,j)) continue;
        const k=(i+1)%n, l=i, r=k;
        faces[group].push(last+l,last+r,start+r,last+l,start+r,start+l);
      }
      last=start;
    });
    return last;
  }
  // Narrow piping, laces, zipper teeth and welts. Carry the parent's weights.
  function trim(path,r,c) {
    const dir=path.at(-1)[0].clone().sub(path[0][0]).normalize();
    if(!dir.lengthSq())dir.subVectors(path[1][0],path[0][0]).normalize();
    const u=vec().crossVectors(dir,Math.abs(dir.z)<.9?vec(0,0,1):vec(0,1,0)).normalize();
    const v=vec().crossVectors(u,dir);
    // Sub-3 mm wires need only a triangular section in the crowd.
    loft(light&&r<.3?3:5,path,([p,w],s,t,a,i)=>[p.clone().addScaledVector(u,r*s).addScaledVector(v,r*t),typeof c==='function'?c(i):c,w]);
  }
  // Relax the sewn area across its edge, including the clavicle weights.
  // Stop before the cuff, collar and hem, which must keep their hard edges.
  function relax(from,amount) {
    const near=new Map(), idx=faces[0];
    for(let i=from;i<idx.length;i+=3)for(let k=0;k<3;k++){
      const a=idx[i+k], b=idx[i+(k+1)%3];
      if(!near.has(a))near.set(a,[]);
      near.get(a).push(b);
    }
    const selected=[];
    for(const [i,list] of near){
      const blend=amount(Math.abs(pos[i*3]),pos[i*3+1]);
      if(blend)selected.push([i,list,blend]);
    }
    for(let pass=0;pass<5;pass++){
      const old=pos.slice(), wt=weights.slice(), id=joints.slice();
      for(const [i,list,b] of selected){
        const scale=b/list.length;
        for(let k=0;k<3;k++){
          let val=old[i*3+k]*(1-b);
          for(const j of list)val+=old[j*3+k]*scale;
          pos[i*3+k]=val;
        }
        if(pass>=3)continue;
        const w={};
        for(const j of [i,...list])for(let k=j*4;k<j*4+4;k++)if(wt[k])
          w[id[k]]=(w[id[k]]||0)+wt[k]*(j===i?1-b:scale);
        const best=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4);
        const sum=best.reduce((v,p)=>v+p[1],0);
        for(let k=0;k<4;k++){
          joints[i*4+k]=Number(best[k]?.[0]||0);
          weights[i*4+k]=(best[k]?.[1]||0)/sum;
        }
      }
    }
  }
  // Smooth the guide polylines from root to tip, keeping their ends pinned.
  function smoothLocks(start,stride,passes){
    const from=start*3, step=stride*3;
    for(let k=0;k<passes;k++)for(let i=from;i<from+step;i++){
      let prev=pos[i];
      for(let j=i+step;j<pos.length-step;j+=step){
        const x=pos[j];
        pos[j]=x*.5+.25*(prev+pos[j+step]);
        prev=x;
      }
    }
  }
  // Along each curve store a unit comb direction scaled by its shade.
  // Reserve UV rows 2 and above for this encoding. The vertex shader skins the
  // direction along with the normal, without another vertex attribute.
  function comb(start,stride,passes){
    smoothLocks(start,stride,passes);
    const step=stride*3;
    for(let i=start*3;i<pos.length;i+=3){
      const a=i-step<start*3?i:i-step, b=i+step<pos.length?i+step:i;
      const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2];
      const k=rgb[i]/(Math.sqrt(x*x+y*y+z*z)||1);
      rgb[i]=k*x;rgb[i+1]=k*y;rgb[i+2]=k*z;
    }
  }
  function finish() {
    const g=new T.BufferGeometry();
    function attr(key,data,n,Type=Float32Array) { g.setAttribute(key,new T.BufferAttribute(new Type(data),n)); }
    attr('position',pos,3); attr('color',rgb,3); attr('uv',uv,2);
    attr('skinWeight',weights,4); attr('skinIndex',joints,4,Uint16Array);
    g.setIndex(faces.flat());
    let offset=0;
    for(const [i,l] of faces.entries()){
      if(l.length)g.addGroup(offset,l.length,i);
      offset+=l.length;
    }
    g.computeVertexNormals();
    return g;
  }
  return { skin, vertex, loft, trim, faces, finish, relax, smoothLocks, comb, light, rig, count:()=>pos.length/3 };
}

// The supplied models have independent triangle corners and non-contiguous
// material groups. Weld identical corners once, retaining UV and normal seams.
export function template(rig) {
  const {geometry,groups}=rig, a=geometry.attributes;
  const keys=new Map(),parts=[[],[]], corners=[],tail=new Set();
  const keyOf=p=>p.toArray().map(x=>Math.round(x*1000)).join();
  const wrist=rig.at('L Hand'), elbow=rig.at('L Forearm');
  const axis=wrist.clone().sub(elbow).normalize();
  const along=p=>(Math.abs(p.x)-wrist.x)*axis.x+(p.y-wrist.y)*axis.y+(p.z-wrist.z)*axis.z;
  for(const {start,count,part} of groups) for(let k=start;k<start+count;k++){
    // The female source includes separate hair cards and an opaque tail
    // behind the nape. Female_Adult_01 stores this 320-triangle tail in its
    // own head-material group. Keep its rim to patch the exposed scalp.
    if(part===2)break;
    if(part===1 && rig.gender==='female' && count===960){
      tail.add(keyOf(vec().fromBufferAttribute(a.position,geometry.index?.getX(k)??k)));
      continue;
    }
    // The hand and sleeve share an atlas. Exclude unused body triangles once.
    if(!part&&(k-start)%3===0){
      const p=vec().fromBufferAttribute(a.position,geometry.index?.getX(k)??k);
      if(Math.abs(p.x)<wrist.x-12 || along(p)<-7 || Math.max(along(p),
        along(p.fromBufferAttribute(a.position,geometry.index?.getX(k+1)??k+1)),
        along(p.fromBufferAttribute(a.position,geometry.index?.getX(k+2)??k+2)))<.5){
        k+=2;continue;
      }
    }
    // The small mouth lining below replaces the teeth and tongue island.
    // Keep the separate lip edges and eyeball islands intact.
    if(part===1&&(k-start)%3===0){
      const inside=j=>{
        const i=geometry.index?.getX(j)??j;
        return a.uv.getY(i)<.31&&a.uv.getX(i)<.19;
      };
      if(inside(k)&&inside(k+1)&&inside(k+2)){k+=2;continue;}
    }
    const i=geometry.index?.getX(k) ?? k;
    const p=vec().fromBufferAttribute(a.position,i), normal=vec().fromBufferAttribute(a.normal,i);
    const uv=[a.uv.getX(i),a.uv.getY(i)];
    const ids=[], weights=[];
    for(let j=0;j<4;j++){
      ids.push(a.skinIndex.getComponent(i,j));
      weights.push(a.skinWeight.getComponent(i,j));
    }
    const key=[...p,...normal,...uv,...ids,...weights].join();
    if(!keys.has(key)){
      keys.set(key,corners.length);
      corners.push({p,normal,uv,w:[ids,weights],hand:part===0});
    }
    parts[part].push(keys.get(key));
  }
  if(tail.size){
    // Close the socket along its original boundary before subdivision.
    // The texture seam bisects the opening, so use one UV island for the cap.
    const head=rig.at('Head');
    const rim=[...new Map(corners.filter(c=>tail.has(keyOf(c.p))).map(c=>[keyOf(c.p),c])).values()];
    const center=vec();
    for(const c of rim)center.add(c.p);
    center.divideScalar(rim.length);
    const angle=c=>Math.atan2(c.p.y-center.y,c.p.x-center.x);
    rim.sort((a,b)=>angle(b)-angle(a));
    const add=(p,n)=>corners.push({p,normal:n,w:rim[0].w,hand:false,
      uv:[.952+.002*p.x,.85+.005*(p.y-head.y-13)]})-1;
    const ring=rim.map(c=>add(c.p,c.normal));
    const mid=add(center,vec(0,0,-1));
    for(let i=0;i<ring.length;i++)parts[1].push(mid,ring[i],ring[(i+1)%ring.length]);
  }
  roundFace(corners,parts[1],rig.at('Head'));
  const wrists=wristRims(rig,parts[0],corners,keyOf);
  return {gender:rig.gender,corners,parts,wrists};
}

// Soften the angular turns at the wings of the nose, jaw and chin
// on the shared template. Only move interior points on the facial
// island. Preserve the eyelid and lip boundaries and their weights.
function roundFace(corners,list,head){
  const ring=new Map();
  for(let i=0;i<list.length;i++){
    const a=list[i],b=list[i%3===2?i-2:i+1];
    const c=corners[a], x=Math.abs(c.p.x), y=c.p.y-head.y;
    if(c.p.z-head.z<2||y>8.3||y< -3||x>6.48||c.uv[1]<.41)continue;
    if(!ring.has(a))ring.set(a,[]);
    ring.get(a).push(corners[b].p);
  }
  for(const [a,near] of ring){
    const c=corners[a],p=c.p,x=Math.abs(p.x),y=p.y-head.y;
    const chin=clamp((1.87-y)*1.6)*clamp((y+3)*.84);
    const wing=clamp((7.9-y)*.77)*clamp((y-4.1)*1.3)*clamp((2.44-x)*1.63);
    const cheek=clamp((x-3.1)*.84)*clamp((8.1-y)*.66)*clamp((6.44-x)*1.7);
    const gain=Math.max(.56*chin,.53*wing,.45*cheek);
    if(!gain)continue;
    const shift=vec();
    for(const q of near)shift.add(q);
    shift.multiplyScalar(1/near.length).sub(p);
    c.p=p.clone().addScaledVector(shift,.35*gain)
      .addScaledVector(c.normal,.65*gain*shift.dot(c.normal));
  }
}

// Match the two open rings of the cropped hands once per base. Multiple
// corners of the same point may have distinct UVs on the original atlas.
function wristRims(rig,indices,corners,keyOf){
  const points=new Map(),edges=new Map(),nodes=[];
  for(const i of new Set(indices)){
    const k=keyOf(corners[i].p);
    if(!points.has(k))points.set(k,{id:points.size,ids:[]});
    const v=nodes[i]=points.get(k);
    v.ids.push(i);
  }
  for(let i=0;i<indices.length;i++){
    const a=nodes[indices[i]], b=nodes[indices[i%3===2?i-2:i+1]];
    const k=Math.min(a.id,b.id)*points.size+Math.max(a.id,b.id);
    if(edges.has(k))edges.delete(k);
    else edges.set(k,a);
  }
  const rings={'L ':[],'R ':[]}, rim=new Set(edges.values());
  const female=rig.gender==='female';
  const depth=female?2.08:2.31, width=female?2.89:3.31;
  for(const side of Object.keys(rings)){
    const wrist=rig.at(side+'Hand'), sign=side==='L '?1:-1;
    const axis=rig.at(side+'Forearm').clone().sub(wrist).normalize();
    const u=vec().crossVectors(axis,vec(0,0,1)).normalize(), v=vec().crossVectors(u,axis);
    const arm=rig.joint(side+'Forearm'), hand=rig.joint(side+'Hand');
    for(const point of points.values()){
      const {ids}=point, {p}=corners[ids[0]];
      if(sign*p.x<0)continue;
      const edge=rim.has(point), d=p.clone().sub(wrist);
      const h=edge?0:-d.dot(axis);
      if(h>=2.4)continue;
      // The first palm rows used to jump back to forearm weights after
      // the seam. Ease out of the same oval and twist over those rows.
      const inset=-sign*((female?.36:.17)+.29*h);
      const a=Math.atan2((d.dot(u)-inset)/depth,d.dot(v)/width);
      const pos=wrist.clone().addScaledVector(axis,-h)
        .addScaledVector(u,inset+depth*Math.sin(a)).addScaledVector(v,(width+.16*h)*Math.cos(a));
      pos.lerp(p,T.MathUtils.smoothstep(h,0,2.4));
      const k=.31*clamp(1-h/2.4);
      const w=[[arm,hand,0,0],[k,1-k,0,0]];
      for(const i of ids){corners[i].p=pos;corners[i].w=w;}
      if(edge)rings[side].push({angle:(a+tau)%tau,p:pos,w,ids});
    }
  }
  for(const ring of Object.values(rings))ring.sort((a,b)=>a.angle-b.angle);
  return rings;
}

// Follow the moving lip of the upper eyelid with the same weighting
// as its edge. A single tapered fringe per eye also works edge-on.
function lashes(mesh,o,head){
  const lid=o.body.f
    ? [[1.94,8.98,9.96,.29],[2.28,9.27,10.19,.53],[2.72,9.4,10.28,.65],
       [3.1,9.46,10.31,.72],[3.69,9.38,10.1,.68],[4.12,9.17,9.67,.43],[4.49,8.95,9.24,.16]]
    : [[2.19,9.99,10.47,.26],[2.73,10.17,10.47,.51],[3.24,10.29,10.48,.72],
       [3.78,10.29,10.39,.69],[4.21,10.21,10.18,.54],[4.56,10.09,9.91,.37],[4.8,9.94,9.62,.18]];
  const ink=color('#402925');
  for(const s of [-1,1])for(let i=0;i<lid.length;i++){
    const [x,y,z,blink]=lid[i],t=i/(lid.length-1);
    const w=mesh.skin('Head',s>0?'LEyeBlinkTop':'REyeBlinkTop',blink);
    const p=vec(x*s,y,z).add(head),q=p.clone();
    sculpt(p,q,vec(0,0,1),head,o,o.body);
    const len=(.34+.127*o.body.f)*(.25+.75*Math.sin(t*2.39));
    const u=6.01+.98*t;
    const a=mesh.vertex(q,ink,w,u,0);
    mesh.vertex(q.add(vec(s*len*(t-.23),len*(.59-.31*t*t),len)),ink,w,u,1);
    if(i)mesh.faces[2].push(a-2,a-1,a,a,a-1,a+1);
  }
}

// The lip boundary is the small open loop on the face island, after the
// internal teeth and tongue have been removed. Find it once per topology,
// including the extra edges in the subdivided portrait.
const mouthRings=new WeakMap();
function lining(mesh,corners,tri,head,o){
  let rim=mouthRings.get(tri);
  if(!rim){
    const edges=new Map();
    for(let i=0;i<tri.length;i++){
      const a=tri[i],b=tri[i%3===2?i-2:i+1];
      const [u,v]=corners[a].uv;
      if(Math.abs(u-.5)>.06||Math.abs(v-.595)>.01)continue;
      if(!edges.delete(b*65536+a))edges.set(a*65536+b,[a,b]);
    }
    const next=new Map([...edges.values()].filter(([,b])=>
      Math.abs(corners[b].uv[0]-.5)<.06&&Math.abs(corners[b].uv[1]-.595)<.01));
    const first=[...next.keys()].sort((a,b)=>corners[a].p.x-corners[b].p.x)[0];
    rim=[];
    let current=first;
    while(current!=null&&rim.length<next.size){
      rim.push(corners[current]);
      current=next.get(current);
      if(current===first)break;
    }
    if(!rim.length||rim.length%2||rim.length!==next.size||current!==first)
      throw Error('Expected one closed, even lip boundary on the face atlas');
    mouthRings.set(tri,rim);
  }
  // Duplicate the exact lip positions and bone weights. Recess a second
  // ring behind them, then bridge its upper and lower halves. The lining
  // stays attached to the mouth even in a wide yawn seen in profile.
  const start=mesh.count(), count=rim.length, half=count/2, faces=mesh.faces[2];
  for(let i=0;i<count;i++){
    const {p,w}=rim[i],q=p.clone();
    sculpt(p,q,vec(0,0,1),head,o,o.body);
    const u=10.5+p.x*.15;
    const t=(i===0||i===half) ? .5 : i<half ? 0 : 1;
    mesh.vertex(q,color(0),w,u,t);
    q.z-=.46-.042*p.x*p.x;
    mesh.vertex(q,color(0xffffff),w,u,t);
    const a=start+2*i,b=start+2*((i+1)%count);
    faces.push(a,a+1,b,b,a+1,b+1);
    if(i<half){
      const c=start+2*((count-i)%count)+1;
      if(i)faces.push(a+1,c,b+1);
      if(i+1<half)faces.push(c,start+2*(count-i-1)+1,b+1);
    }
  }
}

export function details(mesh,source,options) {
  const {rig,faces,vertex}=mesh, head=rig.at('Head'), neck=rig.at('Neck');
  const short=!options.hat&&(options.cutName==='bald'||options.cutName==='crew');
  const pulled=options.cutName==='back'||options.cutName==='quiff';
  const {parts,corners}=options.portrait?portraitTemplate(source):short?crownTemplate(source,head):source;
  const normals=mesh.hairNormals??[];
  const skinTone=skinTint(options), handTone=skinDye(options);
  const covered=['bob','long','curls','sweep'].includes(options.hairstyle);
  // Only hair that hangs past the ear shades the sides of the neck.
  const draped=options.hairstyle==='long'||(options.hairstyle==='bob'&&options.cutName!=='surfer');
  if(options.portrait||mesh.light)lashes(mesh,options,head);
  lining(mesh,corners,parts[1],head,options);
  const offset=mesh.count();
  for(const [part,list] of parts.entries()){
    for(const i of list)faces[part+1].push(i+offset);
  }
  for(const {p,normal,uv,w,hand} of corners){
    const q=p.clone(),n=normal.clone();
    let c=handTone;
    if(!hand){
      const h=p.y-head.y,z=p.z-head.z;
      const globe=uv[1]<.14&&uv[0]>.2&&h>6;
      sculpt(p,q,n,head,options,options.body,globe);
      c=skinTone.clone();
      // Round the former ponytail socket into the back of the skull.
      if(rig.gender==='female'&&z<-5.4&&h>2){
        // Flatten the tied hair under a beanie and taper it into the
        // nape. Account for the width of the cuff on narrow faces.
        const depth=options.hat?8.74:10.1, bend=options.hat?.061:.051, side=options.hat?.074:.066;
        const back=-depth+bend*(h-10)**2+side*p.x*p.x;
        const k=clamp((-z-5.4)*.36)*clamp((h-2)*.33)*clamp((18-h)*.27);
        q.z=mix(q.z,head.z+back,k*(options.hat?1:.86));
        if(options.hat)q.x*=1-.09*k;
        n.lerp(vec(2*side*p.x,2*bend*(h-10),-1).normalize(),k).normalize();
      }
      if(rig.gender==='female'&&options.hairstyle==='bun'&&!options.hat){
        // Lift the tied hair from the scalp itself so the roots cannot
        // float. Use bind positions across UV seams, including the part.
        const lift=clamp((h-11.4-3.68*clamp((z-2)/6))/3.2);
        const ridge=.68+.15*Math.sin(1.7*p.x+.42*z+options.asymmetry*4)+.075*Math.sin(z+.34*p.x);
        const k=lift*ridge*(mesh.light?.21:1);
        q.y+=k*clamp((h-12)/7)-.46*clamp((h-20)*.69);
        q.x+=k*p.x*.108;
        q.z+=k*(z-1.6)*.089;
        // Round the angular crown into the temple and outer sides.
        const crown=vec(q.x/7.56,(h-11.45)/10.36,(z-1.6)/10.63).normalize();
        q.lerp(vec(crown.x*7.58*options.body.scale,crown.y*10.48+11.45,crown.z*10.65+1.6).add(head),.56*lift);
        if(mesh.light){
          // Recess the buried scalp above the ears and behind them.
          // Preserve the ears themselves and the visible hairline.
          const side=clamp((h-9.17)*.72)*clamp((4.53-z)*.57);
          const back=clamp((-z-3.5)*.49)*clamp((h-5.5)*.57);
          q.addScaledVector(crown,-.74*lift-.84*Math.max(side,back));
        }
        n.lerp(crown,.45*lift);
        n.x-=lift*.12*Math.cos(1.7*p.x+.42*z+options.asymmetry*4);
        n.normalize();
      }
      // Keep the short cut continuous down the rear slope.
      if(options.cutName==='pixie'&&!options.hat){
        const back=clamp((-z-2.6)*.43)*clamp((h-2.36)*.38);
        q.x*=1-.14*back;
        q.z+=1.29*back;
      }
      // Both eyeballs use the same UV island. The iris shader uses the
      // red channel as a side flag to focus the two eyes at the same point.
      if(globe)c=color(p.x>0?0xffffff:0xcbffff);
      // The unlit interior of a closed mouth shares the head's material.
      if(uv[1]<.31&&uv[0]<.19&&h<5)c.multiplyScalar(.043);
      if(draped&&h<7&&!options.hat){
        const shade=clamp((5-h)*.3)*clamp((h+4.8)*.35)*clamp((9-z)*.2)*clamp((Math.abs(p.x)-2)*.44);
        c.multiplyScalar(1-.24*shade);
      }
      if(options.hat||covered){
        // Keep the original crown under the knit or the new hair shell.
        const top=clamp((h-11.2-.3*(z-2))/4)*(options.hat?1:.8);
        if(!options.hat&&!options.body.f&&(options.hairstyle==='sweep'||options.cutName==='surfer')){
          const above=clamp((h-9.78)/3.12)*clamp((6.3-z)*.42);
          q.x*=1-.067*above;
          q.z-=(z-2.4)*.068*above;
          const fringe=clamp((h-15.15)*.29);
          q.y-=.65*fringe;
          q.z-=Math.max(0,z-2)*.081*fringe;
        }
        if(!options.hat&&!options.body.f&&(options.hairstyle==='sweep'||options.hairstyle==='curls')){
          // Hide the baked crown under the lower sections, especially
          // at the turn above each temple. Leave the forehead in place.
          const cap=options.hairstyle==='curls'?clamp((h-14.4)*.24)*.64:
            clamp((h-12.8)*.21)*(pulled?1:.53);
          q.y-=cap;
          q.x*=1-.095*cap;
          q.z-=(z-2)*.078*cap;
        }
        q.y-=top*.82;
        q.z-=(z-1.6)*top*.09;
        q.x*=1-top*.061;
        c.multiplyScalar(1-.16*clamp((h-8-.31*(z-2))/2.4));
      }else if(options.hairstyle==='bald'||options.hairstyle==='crop'&&!options.portrait){
        // Blend the raised hairline onto a smooth cranium, including its
        // lighting normals. Keep the brow and ears in their original place.
        const crop=options.hairstyle==='crop';
        const rear=clamp((-z-1.6)*.25);
        const above=clamp((h-11.4+6.6*rear)/4.3);
        const bald=clamp((h-10.12+5.6*rear-1.42*clamp((z-6)*.37))*.216);
        const crown=crop?above*(options.cutName==='crew'?.83:.44):bald*bald*(3-2*bald);
        const dir=vec(p.x/8.14,(h-11.65)/9.31,(z-1.42)/9.88).normalize();
        q.lerp(vec(dir.x*8.14*options.body.scale,dir.y*9.31+11.65,dir.z*9.88+1.42).add(head),crown);
        n.lerp(dir,crown);
        if(!crop&&!options.body.f){
          // A shaved scalp flattens at the crown. The dome rounds
          // off behind the ears, with a straighter forehead in front.
          const top=clamp(dir.y);
          q.y-=crown*(.52*top+.64*top*top-.16*dir.z);
          q.x*=1+crown*(.134*top*top-.049);
          q.z+=crown*(.16*dir.z-.86*top);
          // The occiput and the nape meet in a shallow hollow. The
          // old hair shell had a projecting step above the collar.
          const nape=clamp((-z-3.1)*.34)*clamp((h+1.5)*.49)*clamp((10.7-h)*.27);
          const back=-6.38-.97*Math.tanh((h-5.3)*.65)+.059*p.x*p.x;
          q.z+=nape*(head.z+back-q.z)*.84;
          n.lerp(vec(.118*p.x,-.32,-1).normalize(),nape*.68);
          n.y*=1+.22*crown;
        }
      }
      // Taper the base of the neck inside the collar.
      if(p.y < neck.y+5) {
        const dz=q.z-neck.z-1;
        const flare=clamp((neck.y+3-p.y)/4);
        const radius=Math.hypot(q.x/(5.67+.42*flare),dz/(5.23+.46*flare));
        const blend=clamp((neck.y+5-p.y)/3.7);
        const k=mix(1,1/Math.max(1,radius),blend);
        q.x*=k;
        q.z=neck.z+1+dz*k;
        // The back edge ends 2.8 cm above the joint in the bind pose.
        // Extend it into the collar so the seam stays closed on a turn.
        q.y-=4.6*clamp((neck.y+5-p.y)/2.3)*clamp((3-dz)/3);
        if(options.straps&&options.body.f){
          // Recess the cut edge below the exposed shoulder surface.
          q.y-=blend*1.42;
          const flare=clamp((neck.y+3.1-q.y)/4.21);
          const base=1+flare*(.128+.019*options.build)-.072*blend;
          q.x*=base;
          q.z+=(q.z-neck.z-1)*(base-1);
        }
        c.multiplyScalar(1-(options.straps?.02:.13)*blend);
        if(options.straps&&options.body.f){
          const k=clamp((neck.y+3.21-q.y)/4.8);
          n.lerp(vec(q.x,1.3+2.38*k,q.z-neck.z-1).normalize(),blend*.92).normalize();
        }
      }
    }
    const v=options.finish==='beard'&&!hand&&uv[1]>.25&&uv[1]<.41
      ? .41-(.41-uv[1])*.7 : uv[1];
    const index=vertex(q,c,w,uv[0],v);
    // Preserve atlas seams, with the sculpted surface driving cheek, jaw and lid highlights.
    if(!hand&&uv[1]>.22){
      const blend=(options.portrait?.64:options.body.f?.46:.37)*clamp((p.z-head.z-3)*.3)*clamp((p.y-neck.y)*.25);
      normals.push([index,n.normalize(),blend]);
    }else normals.push([index,n.normalize(),0]);
  }
  const g=mesh.finish();
  if(mesh.fibreTint)g.userData.fibreTint=mesh.fibreTint;
  const real=vec();
  for(const [index,n,blend] of normals){
    if(blend)n.lerp(real.fromBufferAttribute(g.attributes.normal,index),blend).normalize();
    g.attributes.normal.setXYZ(index,n.x,n.y,n.z);
  }
  // Match normals across the body and hand material boundary.
  for(const {i,ids} of mesh.joins||[]){
    const n=g.attributes.normal;
    real.fromBufferAttribute(n,i).add(vec().fromBufferAttribute(n,offset+ids[0])).normalize();
    n.setXYZ(i,real.x,real.y,real.z);
    for(const j of ids)n.setXYZ(offset+j,real.x,real.y,real.z);
  }
  return g;
}
