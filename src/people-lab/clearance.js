// The sampled gestures are shared. Only hands near the hips need to
// account for a particular person's build and the flare of their clothes.
import { Vector3, Matrix4 } from 'three';
import { isDress } from './fabric.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const pelvis=new Vector3(), pivot=new Vector3(), palm=new Vector3(), tips=new Vector3();
const knee=new Vector3(), thumb=new Vector3();
const turn=new Matrix4(), offset=new Matrix4();

// Only these bind points and joint indices need to cross the worker boundary.
export function armGuides(rig){
  if(rig.gender!=='female')return null;
  const joint=s=>({index:rig.joint(s),rest:rig.at(s).toArray()});
  const sides=['L ','R '].map((s,i)=>({
    sign:i?-1:1, pivot:joint(s+'UpperArm'), elbow:joint(s+'Forearm'), palm:joint(s+'Finger2'), tips:joint(s+'Finger22'),
    thumb:joint(s+'Finger02'), knee:joint(s+'Calf'),
    chain:rig.names.flatMap((name,j)=>name.startsWith(s)&&/UpperArm|Forearm|Hand|Finger/.test(name)?[j]:[])
  }));
  return {sides,hip:joint('Pelvis')};
}

function read(v,bones,{index,rest}){
  v.fromArray(rest).applyMatrix4(bones[index].matrixWorld);
}

// In the crossed-hands clip the lap is lower in trousers than in a dress.
// Pivot just the forearm about the elbow, fading with the animation blend.
export function restHands(guides,bones,o,weight=1){
  if(!guides||!weight||isDress(o.style))return;
  const drop=(o.bottom==='shorts'?.118:.174)-.035*(o.build||0);
  for(const side of guides.sides){
    read(pivot,bones,side.elbow);
    turn.makeRotationX(weight*drop).setPosition(pivot);
    turn.multiply(offset.makeTranslation(-pivot.x,-pivot.y,-pivot.z));
    for(const j of side.chain)if(j!==side.pivot.index)bones[j].matrixWorld.premultiply(turn);
  }
}

export function clearHips(guides,bones,o,hold=false){
  if(!guides)return;
  const dress=isDress(o.style);
  const ease=(o.build||0)*3.2+(o.hips||0)*1.95+(o.fit||0)*.84+(o.shape||0)*.61;
  const width=(dress?(o.style==='shift'?26.25:o.style==='midi'?25.36:25.74):22.94)+ease;
  read(pelvis,bones,guides.hip);
  for(const side of guides.sides){
    if(hold&&side.sign<0)continue; // right hand holds the umbrella
    read(palm,bones,side.palm);
    palm.sub(pelvis);
    if(palm.y>14||Math.abs(palm.z)>24)continue;
    read(tips,bones,side.tips);
    tips.sub(pelvis);
    const sign=side.sign;
    // At the front and back the hand can swing closer to the centre.
    // The hem moves out with a raised knee. Account for the thumb
    // separately when a turning palm faces forward.
    read(knee,bones,side.knee);
    knee.sub(pelvis);
    read(thumb,bones,side.thumb);
    thumb.sub(pelvis);
    const step=clamp((knee.z-5)/10);
    const reach=step*clamp((sign*knee.x-8)/5);
    const front=knee.z*.28*step;
    const gap=width+reach*1.25+.49*clamp((-tips.y-17)/2)-Math.min(
      sign*palm.x+.024*(palm.z-front)**2,
      sign*tips.x+.024*(tips.z-front)**2+(dress?-.85:.72),
      sign*thumb.x+.025*(thumb.z-front)**2+1.48);
    if(gap<=0)continue;
    read(pivot,bones,side.pivot);
    const angle=Math.min(.21,gap/56)*sign*clamp((14-palm.y)*.0833)*clamp((24-Math.abs(palm.z))*.125);
    turn.makeRotationZ(angle).setPosition(pivot);
    turn.multiply(offset.makeTranslation(-pivot.x,-pivot.y,-pivot.z));
    for(const j of side.chain)bones[j].matrixWorld.premultiply(turn);
  }
}
