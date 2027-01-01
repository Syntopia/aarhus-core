// Sparse guides in rig centimetres. The rendered geometry keeps its existing
// weights, atlas and draw. Only the free ends need a partial position upload.
import { Vector3, Matrix3 } from 'three';

const states=new WeakMap();
const v=()=>new Vector3();
const steps=3, rows=steps+1;
const clamp=t=>Math.max(0,Math.min(1,t));
const axis=v(), delta=v(), centre=v(), left=v(), right=v(), temp=v();
const inverse=new Matrix3();

function create(mesh,h){
  const pos=mesh.geometry.attributes.position;
  const rest=pos.array.slice(3*h.start,3*h.end);
  const columns=h.tail?1:5;
  let bottom=h.root;
  for(let i=1;i<rest.length;i+=3)bottom=Math.min(bottom,rest[i]);
  const length=Math.max(h.root-bottom,1);
  const nodes=Array.from({length:columns*rows},()=>({
    point:v(),previous:v(),target:v(),last:v(),goal:v(),offset:v(),vertex:0,score:Infinity
  }));
  // Map both the shell and the fine locks into the same continuous grid.
  // The seam lies in the opening in front of the face.
  const bindings=[];
  for(let i=0;i<rest.length;i+=3){
    const t=steps*clamp((h.root-rest[i+1])/length);
    if(!t)continue;
    const angle=Math.atan2(rest[i]-h.centre[0],h.centre[2]-rest[i+2]);
    const a=(columns-1)*clamp(.5+angle/4.7);
    const x=Math.max(0,Math.min(columns-2,Math.floor(a))), y=Math.min(steps-1,Math.floor(t));
    const k=x*rows+y;
    bindings.push({i,k,next:h.tail?k:k+rows,u:a-x,w:t-y});
    for(let n=0;n<nodes.length;n++){
      const score=(n%rows-t)**2+(Math.floor(n/rows)-a)**2;
      if(score<nodes[n].score){nodes[n].score=score;nodes[n].vertex=i;}
    }
  }
  return {rest,nodes,bindings,position:mesh.position.clone(),scale:mesh.scale.x,gain:0};
}

function upload(pos,h){
  pos.addUpdateRange(h.start*3,(h.end-h.start)*3);
  pos.needsUpdate=true;
}

export function resetHair(mesh){
  const state=states.get(mesh);
  if(!state)return;
  const {attributes:{position},userData:{hair}}=mesh.geometry;
  position.array.set(state.rest,3*hair.start);
  upload(position,hair);
  states.delete(mesh);
}

// The earpiece follows the head throughout a call (balance.handset).
// Sweep the right side behind the ear once on entry, then allow the
// normal motion guides to move the ends. Restore the exact cut on exit.
export function phoneHair(mesh,calling){
  const h=mesh.geometry.userData.hair;
  if(!h?.tuckable||!!h.loose===calling)return;
  resetHair(mesh);
  const pos=mesh.geometry.attributes.position;
  if(calling){
    h.loose=pos.array.slice(3*h.start,3*h.end);
    for(let i=h.start;i<h.end;i++){
      const x=pos.getX(i), y=pos.getY(i)-h.centre[1], z=pos.getZ(i)-h.centre[2];
      if(x>-3||y>16||z<-9)continue;
      const t=clamp((16-y)*.098);
      const side=clamp((-x-3)*.27)*t*(2-t);
      const back=side*clamp((z+9)/12);
      const depth=z-back*(5.14-2.31*clamp(-y*.111));
      const ear=clamp((depth+6)*.31)*clamp((y+7)*.27);
      const inside=Math.max(x,-8.16+.12*(depth-2)-.03*(y-5));
      pos.setXYZ(i,x+side*ear*(inside-x),pos.getY(i)+.36*back,h.centre[2]+depth);
    }
  }else{
    pos.array.set(h.loose,3*h.start);
    h.loose=null;
  }
  upload(pos,h);
}

// Project out of a sphere or capsule. If a guide starts inside the nominal
// volume, respect its fitted clearance instead of inflating the haircut.
function collide(node,a,b,radius){
  if(b){
    axis.subVectors(b,a);
    const t=clamp(delta.subVectors(node.point,a).dot(axis)/Math.max(.001,axis.lengthSq()));
    a=temp.copy(a).addScaledVector(axis,t);
  }
  const d=delta.subVectors(node.point,a).length();
  if(d<radius&&d>.0001){
    const r=Math.min(radius,node.target.distanceTo(a));
    if(r>d)node.point.addScaledVector(delta,(r-d)/d);
  }
}

export function moveHair(mesh,dt,amount=1){
  const h=mesh.geometry.userData.hair;
  if(!h)return;
  if(amount<=0||dt>.15||dt<0){resetHair(mesh);return;}
  if(!dt)return;
  let s=states.get(mesh);
  if(!s){s=create(mesh,h);states.set(mesh,s);}
  const {rest,nodes,bindings,position}=s;
  const pos=mesh.geometry.attributes.position, bones=mesh.skeleton.bones;
  const head=bones[h.head].matrixWorld;
  const reset=!s.gain||s.scale!==mesh.scale.x||position.distanceToSquared(mesh.position)>1;
  s.scale=mesh.scale.x;
  delta.subVectors(mesh.position,position).multiplyScalar(1/s.scale);
  position.copy(mesh.position);
  centre.fromArray(h.centre);centre.y+=8;
  centre.applyMatrix4(head).applyQuaternion(mesh.quaternion);
  const [[l,lp],[r,rp]]=h.shoulders;
  left.fromArray(lp).applyMatrix4(bones[l].matrixWorld).applyQuaternion(mesh.quaternion);
  right.fromArray(rp).applyMatrix4(bones[r].matrixWorld).applyQuaternion(mesh.quaternion);
  // Express the previous world positions relative to this frame's origin.
  // Rotation is retained so the ends lag behind turns of the head and body.
  for(const n of nodes){
    n.last.copy(n.target).sub(delta);
    n.goal.fromArray(rest,n.vertex);
    mesh.applyBoneTransform(h.start+n.vertex/3,n.goal).applyQuaternion(mesh.quaternion);
    if(reset){
      n.point.copy(n.goal);n.previous.copy(n.goal);n.last.copy(n.goal);
    }else{
      n.point.sub(delta);n.previous.sub(delta);
    }
  }
  const substeps=Math.min(5,Math.ceil(dt*30)), step=dt/substeps;
  const damping=Math.exp(-step*(h.tail?10:15));
  for(let j=0;j<substeps;j++){
    // Rescale the previous displacement when the frame rate changes.
    const retain=damping*Math.min(2,step/(s.step||step));
    s.step=step;
    for(let i=0;i<nodes.length;i++){
      const n=nodes[i], row=i%rows;
      n.target.lerpVectors(n.last,n.goal,(j+1)/substeps);
      if(!row){n.point.copy(n.target);continue;}
      delta.subVectors(n.point,n.previous).multiplyScalar(retain);
      n.previous.copy(n.point);
      n.point.add(delta).lerp(n.target,Math.min(.6,step*step*(h.tail?132:265)));
      // Limit extension and bending, and couple adjacent columns of the
      // loose sheet so a turn cannot pull neighbouring locks apart.
      const parent=nodes[i-1];
      const length=n.target.distanceTo(parent.target);
      delta.subVectors(n.point,parent.point).clampLength(0,length*1.04);
      n.point.copy(parent.point).add(delta);
      if(i>=rows){
        const neighbour=nodes[i-rows];
        delta.subVectors(neighbour.point,neighbour.target).add(n.target);
        n.point.lerp(delta,.15);
      }
      delta.subVectors(n.point,n.target).clampLength(0,row*(h.tail?2.45:1.04));
      n.point.copy(n.target).add(delta);
      collide(n,centre,null,10.8);
      collide(n,left,right,9.3);
    }
  }
  s.gain=Math.min(1,s.gain+dt*6);
  inverse.setFromMatrix4(head).transpose();
  // Transform the small offsets back to bind space before normal skinning.
  const back=s.back??=mesh.quaternion.clone();
  back.copy(mesh.quaternion).invert();
  for(const n of nodes)n.offset.subVectors(n.point,n.target).applyQuaternion(back)
    .applyMatrix3(inverse).multiplyScalar(s.gain*amount);
  for(const {i,k,next,u,w} of bindings){
    delta.lerpVectors(nodes[k].offset,nodes[k+1].offset,w);
    temp.lerpVectors(nodes[next].offset,nodes[next+1].offset,w);
    delta.lerp(temp,u);
    pos.setXYZ(h.start+i/3,rest[i]+delta.x,rest[i+1]+delta.y,rest[i+2]+delta.z);
  }
  upload(pos,h);
}

// One pool across the street and indoor groups, selected after visibility.
export function hairPool(){
  const moving=new Set(), candidates=[], last=[];
  function offer(mesh,d){
    if(d<8&&mesh.geometry.userData.hair)candidates.push({mesh,d});
  }
  function finish(group,dt){
    for(const mesh of moving){
      if(mesh.parent===group||!mesh.visible||!mesh.parent){
        last.push(mesh);
        moving.delete(mesh);
      }
    }
    candidates.sort((a,b)=>a.d-b.d);
    for(const {mesh,d} of candidates){
      if(moving.size>=6)break;
      moving.add(mesh);
      moveHair(mesh,dt,clamp(8-d));
    }
    for(const mesh of last)if(!moving.has(mesh))resetHair(mesh);
    candidates.length=last.length=0;
  }
  return {offer,finish,moving};
}
