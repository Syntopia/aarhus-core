// Apply corrections once per sampled clip, before the worker hands the shared
// skinning matrices to the crowd. Coordinates here are in bind centimetres.
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { balance, gestures } from './balance.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const tau=2*Math.PI;
const standing=new Set(['neutral','breathe','happy','sad','talk','talk2','secret','argue','yell']);

export function retarget({names,rest,tracks,frames,stride,phone,unit,female}){
  const indices=new Map(names.map((s,i)=>[s,i]));
  const matrices=names.map(()=>new Matrix4());
  const select=re=>names.filter(s=>re.test(s));
  const skull=select(/^(Head$|[LRM][A-Z])/);
  const neck=['Neck',...skull];
  const upper=[...neck,'Spine2',...select(/^[LR] (Clavicle|UpperArm|Forearm|Hand|Finger)/)];
  const trunk=['Spine','Spine1',...upper];
  const arms=['L ','R '].map((side,i)=>{
    const hand=select(i?/^R (Hand|Finger)/:/^L (Hand|Finger)/);
    const lower=[side+'Forearm',...hand];
    return {side,sign:i?-1:1,hand,lower,chain:[side+'UpperArm',...lower]};
  });
  const matrix=s=>matrices[indices.get(s)];
  const point=s=>rest[indices.get(s)].clone().applyMatrix4(matrix(s));
  const rotation=new Matrix4(),translation=new Matrix4();
  function turn(group,pivot,axis,angle){
    if(Math.abs(angle)<.0001)return;
    const p=point(pivot);
    if(axis==='x')rotation.makeRotationX(angle);
    else rotation.makeRotationZ(angle);
    rotation.setPosition(p).multiply(translation.makeTranslation(-p.x,-p.y,-p.z));
    for(const s of group)matrix(s).premultiply(rotation);
  }
  function move(name,x,y,z=0){
    // Offset along the head's own axes, including while looking sideways.
    matrix(name)?.multiply(translation.makeTranslation(x,y,z));
  }
  // Some clips inherit a scowl from the female source (both inner
  // brows move 3 mm down and towards the nose). Seated clips start
  // from the bind pose. Set one rest expression before adding speech.
  function restFace(){
    const anchor=matrix('Head');
    matrix('MMiddleEyebrow').copy(anchor);
    for(const s of ['L','R']){
      matrix(s+'InnerEyebrow').copy(anchor);
      matrix(s+'OuterEyebrow').copy(anchor);
      matrix(s+'EyeBlinkBottom').copy(anchor);
      matrix(s+'EyeBlinkTop').copy(anchor);
      move(s+'OuterEyebrow',0,-.106);
      move(s+'EyeBlinkBottom',0,.282);
      move(s+'EyeBlinkTop',0,-.109);
    }
  }
  function express(id,t,len){
    const speak=['talk','talk2','secret','argue','yell','phone'].includes(id)||id.startsWith('sit');
    const happy=id==='happy', sad=id==='sad', emphatic=id==='argue'||id==='yell';
    if(!(speak||happy||sad))return;
    // Integer cycles close at the loop boundary. The low envelope leaves
    // pauses between syllables and keeps the shout open a little longer.
    const beat=tau*t, syllable=Math.sin(beat*Math.round(len*3.1)+.64*Math.sin(beat*3));
    const swell=.5+.5*Math.cos(beat*2+.4);
    const speech=clamp(.65+.57*syllable+.22*Math.sin(beat*5));
    const jaw=id==='yell'?1.02+.72*speech:speak?
      (.34+.66*swell)*(.18+.87*speech)*(emphatic?1.19:id==='secret'?.56:1.04):0;
    // Vary width and projection independently of the jaw. Rounded
    // vowels gather the corners, spread vowels raise the cheeks.
    const round=speak?Math.sin(beat*Math.round(len*1.6)+.6*syllable)*Math.min(1,jaw*2.7):0;
    const smile=happy?.72+.36*swell:sad?-.43:id==='talk2'?.48+.26*swell:emphatic?-.17:speak?.12+.14*swell:0;
    // A smile lifts the cheek and lower lid together. Let the brow
    // emphasize phrases rather than lifting it on every syllable.
    const lift=Math.max(smile,0);
    const brow=happy?.073:sad?.43:emphatic?-.388-.138*swell:.04+.39*swell;
    const accent=.079*Math.sin(beat+.31)+.046*Math.sin(beat*3);
    move('MJaw',0,-jaw*.82,-jaw*.27);
    move('MBottomLip',0,-jaw,-jaw*.22+.12*round);
    move('MUpperLip',0,.17*jaw+.075*smile,.106*round);
    move('MMiddleEyebrow',0,brow);
    for(const s of ['L','R']){
      const k=s==='L'?1:-1;
      move(s+'MouthBottom',k*(.21*smile-.15*round),-jaw*.87+.18*smile,-jaw*.21+.063*round);
      move(s+'Upperlip',k*(.2*smile-.088*round),.18*jaw+.18*smile,.08*round);
      move(s+'MouthCorner',k*(.46*smile+.053*jaw-.17*round),(.82+accent*k)*smile-.17*jaw,-.34*smile+.14*round);
      move(s+'Cheek',k*.154*smile,.73*smile,.36*smile);
      move(s+'InnerEyebrow',emphatic?-.18*k:0,brow+accent*k);
      move(s+'OuterEyebrow',0,(sad?-.19:emphatic?-.053:.48*brow)+.12*k*swell);
      move(s+'EyeBlinkBottom',0,(female?.18:.34)*lift+.05*Number(emphatic));
      move(s+'EyeBlinkTop',0,-.074*lift+.094*brow);
    }
  }
  // Divide the gaze between the skull and neck. Measure pitch in the
  // direction of the face so a sideways glance doesn't turn into a nod.
  const axes=name=>new Euler().setFromRotationMatrix(rotation.extractRotation(matrix(name)),'YXZ');
  function orient(group,pivot,target){
    const p=point(pivot);
    const inverse=rotation.extractRotation(matrix(pivot)).transpose();
    translation.makeRotationFromEuler(target).multiply(inverse);
    translation.setPosition(p.clone().sub(p.applyMatrix4(translation)));
    for(const s of group)matrix(s).premultiply(translation);
  }
  function gaze(id){
    const sit=id.startsWith('sit'), call=id==='phone';
    const head=axes('Head'), stem=axes('Neck');
    if(sit||call||id==='music'){
      head.z=.17*Math.tanh(head.z/.24);
      head.x*=sit?.42:.72;
      head.y*=call?.78:.95;
    }else if(id==='neutral'||id==='breathe')head.x*=.46;
    else if(id==='talk2'||id==='talk')head.z*=.73;
    stem.y+=(head.y-stem.y)*(sit?.32:.21);
    stem.x+=(head.x-stem.x)*.22;
    stem.x=.32*Math.tanh(stem.x/.34);
    stem.z=.135*Math.tanh(stem.z/.186);
    orient(neck,'Neck',stem);
    orient(skull,'Head',head);
  }
  function posture(id){
    const neutral=id==='breathe'||id==='neutral';
    // Soften the recorded lean without moving either shoe. Leave the hands
    // that hold a phone, umbrella or handlebars in their original space.
    const torso=point('Neck').sub(point('Pelvis'));
    const bank=Math.atan2(torso.x,torso.y);
    turn(upper,'Spine1','z',bank*(id==='secret'?.42:.57));
    if(female){
      // A soft counter-lean over the supporting leg, through the
      // lower spine rather than a tilt at the base of the neck.
      if(id==='talk')turn(upper,'Spine1','z',.088);
      if(id==='neutral')turn(upper,'Spine1','z',.037);
      if(id==='breathe')turn(upper,'Spine1','z',-.048);
    }
    if(id==='secret')turn(upper,'Spine1','x',-.076);
    if(id==='sad')turn(upper,'Spine1','x',.075);
    if(female&&(id==='talk'||id==='talk2'||id==='secret'||id==='yell'||id==='argue')){
      // The speaker rocks back as a hand drops to the hip. The
      // source movement exaggerates this on the shorter spine. Limit
      // the excursion about the lumbar joint and retain the gaze.
      const lean=point('Neck').sub(point('Pelvis'));
      const pitch=(lean.z+2.6)/53;
      const correction=.078*Math.tanh(pitch/.11)-pitch;
      turn(trunk,'Spine','x',correction);
      turn(neck,'Neck','x',-.84*correction);
      if(id==='secret')turn(trunk,'Spine','z',.39*Math.atan2(lean.x,lean.y));
    }
    const up=new Vector3(0,1,0).transformDirection(matrix('Head'));
    const roll=Math.atan2(up.x,up.y), pitch=Math.atan2(up.z,up.y);
    const correction=roll-.19*Math.tanh(roll/.22);
    turn(neck,'Neck','z',correction*.37);
    turn(skull,'Head','z',correction*.63);
    // Keep a deliberate downward gaze while limiting chin contact with
    // the collar. Bring the skull back over the shoulders on forward leans.
    const jut=point('Head').sub(point('Neck'));
    const retract=Math.max(0,Math.atan2(jut.z,jut.y)-.42)*.59;
    turn(neck,'Neck','x',-retract);
    turn(skull,'Head','x',retract+.50*Math.tanh(pitch/.54)-pitch);
    for(const {side,sign,chain,lower,hand} of arms){
      const shoulder=side+'UpperArm', elbow=side+'Forearm', wrist=side+'Hand';
      if(neutral||id==='happy'){
        const arm=point(elbow).sub(point(shoulder));
        const angle=sign*clamp((sign*arm.x-3.9)/24)*.72;
        turn(chain,shoulder,'z',-angle);
        turn(lower,elbow,'z',angle*.81);
      }
      if(id==='secret'&&sign<0){
        turn(chain,shoulder,'z',.09);
        turn(lower,elbow,'z',.04);
      }
      if(id==='talk'||id==='talk2'||id==='argue'||id==='yell'){
        // Counter-rotate the forearm as the elbow comes down. Arms drawn
        // behind the torso in the hand-on-hip gesture also need to come forward.
        const arm=point(elbow).sub(point(shoulder));
        const spread=clamp((sign*arm.x-5)/12);
        const back=clamp((-arm.z-5)/15);
        const relax=spread*(side==='L '?.22:.32);
        turn(chain,shoulder,'z',-sign*relax);
        turn(lower,elbow,'z',sign*relax*.72);
        turn(chain,shoulder,'x',-back*.34);
        turn(lower,elbow,'x',back*.19);
        turn(hand,wrist,'x',-back*.24);
      }
      // Eliminate most of the axial twist at the elbow without moving
      // either joint. Keep the hand rotation for the actual gesture.
      const pivot=point(elbow), axis=point(wrist).sub(pivot).normalize();
      const bind=rest[indices.get(wrist)].clone().sub(rest[indices.get(elbow)]);
      const from=bind.transformDirection(matrix(shoulder));
      const swing=new Quaternion().setFromUnitVectors(from,axis);
      const aligned=swing.multiply(new Quaternion().setFromRotationMatrix(matrix(shoulder)));
      const fore=matrix(elbow), current=new Quaternion().setFromRotationMatrix(fore);
      fore.makeRotationFromQuaternion(current.slerp(aligned,.63));
      fore.setPosition(pivot.sub(rest[indices.get(elbow)].clone().applyMatrix4(fore)));
    }
  }
  // Share the palm's axial twist with the forearm. Project its rotation
  // onto the elbow-wrist axis first so both endpoints remain fixed.
  function rollSleeve({side}){
    const elbow=side+'Forearm', hand=side+'Hand', pivot=point(elbow);
    const axis=point(hand).sub(pivot).normalize();
    const along=rest[indices.get(hand)].clone().sub(rest[indices.get(elbow)]);
    const align=new Quaternion().setFromUnitVectors(along.transformDirection(matrix(hand)),axis);
    align.multiply(new Quaternion().setFromRotationMatrix(matrix(hand)));
    const fore=matrix(elbow), base=rest[indices.get(elbow)];
    const current=new Quaternion().setFromRotationMatrix(fore);
    fore.makeRotationFromQuaternion(current.slerp(align,.4));
    fore.setPosition(pivot.sub(base.clone().applyMatrix4(fore)));
  }
  const plant=female&&balance({names,point,matrix,phone,unit,rest,frames,stride});
  const poseArms=female&&gestures({arms,point,matrix,phone,unit});
  for(const [id,{at,n,len}] of Object.entries(tracks)){
    const onFeet=standing.has(id)||id==='phone'||id==='music';
    if(!onFeet&&!id.startsWith('sit')&&!female)continue;
    for(let i=0;i<n;i++){
      const offset=(at+i)*stride;
      matrices.forEach((m,k)=>m.fromArray(frames,offset+16*k));
      if(standing.has(id))posture(id);
      if(female&&(onFeet||id.startsWith('sit')))gaze(id);
      if(plant&&onFeet)plant(id,at,i,n);
      if(female)restFace();
      if(poseArms&&id!=='ride'){
        poseArms(id,i);
        for(const arm of arms)rollSleeve(arm);
      }
      express(id,i/n,len);
      matrices.forEach((m,k)=>m.toArray(frames,offset+16*k));
    }
  }
}
