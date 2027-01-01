import { Matrix4, Quaternion, Vector3 } from 'three';
import { isDress, lightweight } from './fabric.js';

export const stances={
  relaxed:'Relaxed', akimbo:'Hands on hips', resting:'Weight on left', offset:'Weight on right'
};

// Targets in the rig's centimetres. The soles stay on the ground while the
// waist shifts over the supporting foot. Only the upper body breathes.
export function standing(rig,bones){
  const v=()=>new Vector3();
  const mat=name=>bones[rig.joint(name)].matrixWorld;
  const {at}=rig, rotation=new Quaternion(), move=new Matrix4();
  const from=v(), to=v(), translation=v(), cross=v(), axis=v();
  function place(name,p,matrix){
    const m=mat(name).copy(matrix);
    m.setPosition(translation.copy(p).sub(from.copy(at(name)).applyMatrix4(m)));
  }
  function orient(name,p,angle,tilt=0){
    move.makeRotationZ(angle);
    if(tilt)move.multiply(yaw.makeRotationY(tilt));
    place(name,p,move);
  }
  // Match a segment to both joint centres. Scale only its longitudinal
  // axis, leaving the cross section at the elbow and knee unchanged.
  function segment(name,next,p,q){
    from.subVectors(at(next),at(name));to.subVectors(q,p);
    const k=to.length()/from.length()-1;
    rotation.setFromUnitVectors(from.normalize(),to.normalize());
    const {x,y,z}=from;
    move.makeRotationFromQuaternion(rotation).multiply(stretch.set(
      1+k*x*x,k*x*y,k*x*z,0, k*x*y,1+k*y*y,k*y*z,0, k*x*z,k*y*z,1+k*z*z,0, 0,0,0,1));
    place(name,p,move);
  }
  function axes(m,along,across){
    axis.copy(along).normalize();
    cross.crossVectors(axis,across).normalize();
    return m.makeBasis(axis,to.crossVectors(cross,axis),cross);
  }
  const yaw=new Matrix4(),stretch=new Matrix4(),roll=new Matrix4();
  const sides=['L ','R '].map((s,i)=>({
    d:i?-1:1, thigh:s+'Thigh',calf:s+'Calf',foot:s+'Foot',
    arm:s+'UpperArm',fore:s+'Forearm',hand:s+'Hand',clav:s+'Clavicle',
    palm:axes(new Matrix4(),v().subVectors(at(s+'Finger2'),at(s+'Hand')),
      v().subVectors(at(s+'Finger1'),at(s+'Finger4'))).transpose(),
    fingers:rig.names.filter(k=>k.startsWith(s+'Finger')).map(k=>({
      k, digit:Number(k[8]), root:at(k.slice(0,9))
    })),
    across:v().crossVectors(v().set(0,1,0),
      v().subVectors(at(s+'Toe0'),at(s+'Foot'))).normalize(),
    toes:rig.names.filter(k=>k.startsWith(s+'Toe'))
  }));
  const hip=v(),knee=v(),ankle=v(),shoulder=v(),elbow=v(),wrist=v(),p=v(),finger=v(),thumb=v();
  const face=rig.names.filter(k=>at(k).y>at('Head').y-2&&k!=='Head');
  const neutral={gender:rig.gender,shoulders:0,build:0,hips:0,fit:0,waist:0};
  return (id,phase,o=neutral)=>{
    const hands=id==='akimbo', left=id==='resting', right=id==='offset';
    const female=o.gender==='female', weight=left?1:right?-1:0;
    const breath=Math.sin(phase*Math.PI*2);
    const shift=weight*5.4, tilt=weight*.15, rise=.41*breath;
    const chestX=shift*.35+.24*breath, slope=-tilt*.37-.012;
    const stature=weight?-2.45:-1.22;
    orient('Pelvis',p.set(shift,at('Pelvis').y+stature,0),tilt);
    orient('Spine',p.set(shift*.89,at('Spine').y+stature,-.4),tilt*.82);
    orient('Spine1',p.set(shift*.56,at('Spine1').y+stature+rise*.3,-1.2),tilt*.46);
    orient('Spine2',p.set(chestX,at('Spine2').y+stature+rise,female?.84:-1.97),slope);
    orient('Neck',p.set(chestX,at('Neck').y+stature+rise,female?-2.95:-1.22),slope);
    orient('Head',p.set(chestX-slope*6,at('Head').y+stature+rise,female?-2.6:.81),slope*.52,
      (left?.13:right?-.11:hands?.06:-.04)+breath*.017);
    for(const k of face)mat(k).copy(mat('Head'));
    for(const {d,clav,arm,fore,hand,palm,fingers,thigh,calf,foot,across,toes} of sides){
      const free=weight*d<0;
      const span=Math.abs(at(arm).x)+o.shoulders*1.52+o.build*.9;
      shoulder.set(chestX+d*span,at(arm).y-.9+stature+rise+slope*d*span,female?-1.08:-2.1);
      const girth=o.build*3.1+o.hips*1.3;
      if(hands){
        const loose=o.style==='midi'||o.style==='shift';
        const ease=lightweight(o.style)?(loose?.55:0):2.15;
        const waist=(female?15.7:19.1)+o.waist*1.55+o.build*3.1+o.fit*.74+(loose?1.6:0);
        wrist.set(d*(waist+4.15),at('Pelvis').y+8.9+stature+.6*d,-.43+o.build+o.waist+ease);
        const reach=from.subVectors(wrist,shoulder).length();
        const a=at(arm).distanceTo(at(fore)),b=at(fore).distanceTo(at(hand));
        const projection=(a*a-b*b+reach*reach)/(2*reach);
        from.normalize();
        // Keep the outside of the elbow clear of the blouse.
        axis.set(d,0,-.39);axis.addScaledVector(from,-axis.dot(from)).normalize();
        elbow.copy(shoulder).addScaledVector(from,projection)
          .addScaledVector(axis,Math.sqrt(Math.max(0,a*a-projection*projection)));
        finger.set(-d*.56,-.39+.05*d,1);
        thumb.set(0,1,.04);
      }else{
        const dress=isDress(o.style);
        const width=(female?21.45:25.5)+girth;
        const out=free?2.45:0;
        elbow.set(chestX+d*(width-.55+out*.56),shoulder.y-at(arm).distanceTo(at(fore))+.67,-3.3+d*1.35);
        wrist.set(shift*(dress?.75:.57)+d*(width+(dress?2.36:1.04)+out),elbow.y-at(fore).distanceTo(at(hand))+1.24,
          (dress?8.7:5.7)+d*1.08+out);
        finger.set(.044*d,-1,.08);
        thumb.set(-d*.14,.11,1);
      }
      segment(clav,arm,p.copy(at(clav)).applyMatrix4(mat('Spine2')),shoulder);
      segment(arm,fore,shoulder,elbow);
      segment(fore,hand,elbow,wrist);
      place(hand,wrist,axes(move,finger,thumb).multiply(palm));
      // A small fan of fingers on the waist, a gentle curl at rest.
      for(const {k,digit,root} of fingers){
        mat(k).copy(mat(hand));
        if(!digit)continue;
        const bend=hands?(digit-2.4)*.115:-.145-(digit-1)*.036;
        move.makeRotationZ(d*bend);
        move.setPosition(translation.copy(root).sub(from.copy(root).applyMatrix4(move)));
        mat(k).multiply(move);
      }

      hip.copy(at(thigh)).applyMatrix4(mat('Pelvis'));
      const spread=female?1:3.1;
      const x=left?(free?3.65:5.55):right?(free?21.1:7.9):hands?13.5:5.65;
      const z=left?(free?-6:1):right?(free?5.8:0):hands?0:-d*4.55;
      // Pivot the trailing shoe on the toe end of its sole.
      const pitch=left&&free?.207:0;
      const sole=18.6*(.98-(female?.114:0)-.02*(o.shape||0));
      ankle.set(d*(x+spread),at(foot).y*Math.cos(pitch)+sole*Math.sin(pitch),z);
      knee.lerpVectors(hip,ankle,.5);
      knee.x+=left&&free?(female?-7.8:-6.3):free?-1.35:-d*.87;
      knee.z+=free?(left?8.6:6.4):hands?3.5:3.64;
      segment(thigh,calf,hip,knee);
      segment(calf,foot,knee,ankle);
      move.makeRotationY(d*((free?.46:hands?.24:.144)-.25));
      if(pitch)move.multiply(roll.makeRotationAxis(across,pitch));
      place(foot,ankle,move);
      for(const k of toes)mat(k).copy(mat(foot));
    }
  };
}
