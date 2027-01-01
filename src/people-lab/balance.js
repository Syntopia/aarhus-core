// All measurements in bind centimetres. These solves run on the shared
// clip samples when the rig loads. No IK iterations in the crowd renderer.
import { Matrix4, Quaternion, Vector3 } from 'three';

const v=(x,y,z)=>new Vector3(x,y,z);
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x));

// Two spheres intersect in a circle. Project the preferred bend direction
// onto that circle to find the elbow or knee. Keep a little flex at reach.
function hinge(start,mid,end,root,target,bend){
  const a=start.distanceTo(mid), b=mid.distanceTo(end);
  const axis=target.clone().sub(root);
  const d=clamp(axis.length(),Math.abs(a-b)+.02,a+b-.08);
  axis.normalize();
  target.copy(root).addScaledVector(axis,d);
  const x=(a*a-b*b+d*d)/(2*d);
  bend.addScaledVector(axis,-bend.dot(axis)).normalize();
  return root.clone().addScaledVector(axis,x).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-x*x)));
}

// Carry a joint's local twist over to a segment with new endpoints.
function swing(m,start,end,root,target){
  const from=end.clone().sub(start).normalize(), to=target.clone().sub(root).normalize();
  const q=new Quaternion().setFromUnitVectors(from,to);
  const move=new Matrix4().makeRotationFromQuaternion(q);
  move.setPosition(start.clone().applyQuaternion(q).negate().add(root));
  m.premultiply(move);
  return q;
}

export function balance({names,point,matrix,phone,unit,rest,frames,stride}){
  const at=s=>rest[names.indexOf(s)];
  const body=names.filter(s=>!(/^[LR] (Thigh|Calf|Foot|Toe)/.test(s)));
  const legs=['L ','R '].map((s,i)=>({
    sign:i?-1:1,hip:s+'Thigh',knee:s+'Calf',ankle:s+'Foot',toe:s+'Toe0',
    feet:names.filter(k=>k===s+'Foot'||k.startsWith(s+'Toe'))
  }));
  // Average the planted ankles before touching any frames of the clip.
  // Removing pitch and roll at the sole prevents drifting or tiptoe idles.
  // Keep the lifted leg of a step free, including the kick in "sad".
  function contacts(id,frame,n,stance){
    const m=new Matrix4();
    for(const leg of legs){
      const {ankle,toe,sign}=leg;
      leg.anchor=null;
      if((id==='sad'&&sign<0)||(id==='argue'&&sign>0))continue;
      const foot=at(ankle), front=at(toe).clone().sub(foot);
      const goal=leg.anchor=v(), direction=v();
      for(let j=0;j<n;j++){
        m.fromArray(frames,(frame+j)*stride+names.indexOf(ankle)*16);
        goal.add(foot.clone().applyMatrix4(m));
        direction.add(front.clone().transformDirection(m));
      }
      goal.multiplyScalar(1/n);
      goal.x*=stance;
      if(id==='neutral')goal.z*=.72;
      goal.y=foot.y-.18;
      leg.angle=clamp(Math.atan2(direction.x,direction.z),-.31,.31);
      leg.yaw=leg.angle-Math.atan2(front.x,front.z);
    }
  }
  return (id,start,frame,n)=>{
    // The source is in a continuous half squat on this shorter base.
    // Centre the pelvis between the feet while retaining lateral sway.
    const pelvis=point('Pelvis'), centre=v();
    const stance=id==='yell'?1:id==='neutral'?.74:id==='happy'?.78:.86;
    if(!frame)contacts(id,start,n,stance);
    for(const leg of legs){
      const {hip,knee,ankle,toe,sign}=leg;
      const a=leg.a=point(hip), b=leg.b=point(knee), c=leg.c=point(ankle);
      const goal=leg.goal=leg.anchor?.clone()||c.clone();
      if(!leg.anchor){
        goal.x*=stance;
        const toes=point(toe).sub(c);
        const angle=Math.atan2(toes.x,toes.z);
        leg.angle=clamp(angle,-.37,.37);
        leg.yaw=leg.angle-angle;
      }
      leg.pole=v(Math.sin(leg.angle)*.65+sign*.025,0,1);
      if(id==='sad'&&!leg.anchor){
        // Steer the swinging knee past the planted one.
        const lift=clamp((goal.y-11)/24,0,1);
        goal.x=Math.min(goal.x,pelvis.x-12);
        goal.y-=8*lift;
        leg.pole.x-=.4*lift;
      }
      centre.addScaledVector(goal,.5);
      leg.length=a.distanceTo(b)+b.distanceTo(c);
    }
    const shift=v((centre.x-pelvis.x)*.42,0,clamp((centre.z+3.1-pelvis.z)*.68,-4,5));
    if(id==='happy')shift.x+=2.1;
    if(id==='neutral')shift.x+=2.9;
    if(id==='breathe')shift.x-=2.2;
    // Raise only as far as the supporting leg permits. The other knee
    // stays soft. Keep the deliberate crouch in the shout and whisper.
    const reach=({root,goal,length})=>{
      const dx=root.x+shift.x-goal.x, dz=root.z+shift.z-goal.z;
      return Math.sqrt(Math.max(0,length*length-dx*dx-dz*dz))+goal.y-root.y;
    };
    for(const leg of legs)leg.root=leg.a.clone();
    if(legs[0].anchor&&legs[1].anchor){
      // A hip under load rises slightly and the other knee gives. Roll
      // about the base of the spine so the recorded gestures stay put.
      const [left,right]=legs;
      const weight=Math.tanh((pelvis.x+shift.x-centre.x)*.31);
      const roll=clamp((1.05*weight-reach(right)+reach(left))/(left.a.x-right.a.x),-.087,.087);
      const spine=point('Spine'), tilt=new Matrix4().makeRotationZ(roll);
      tilt.setPosition(spine.clone().sub(spine.applyMatrix4(tilt)));
      matrix('Pelvis').premultiply(tilt);
      for(const leg of legs)leg.root.applyMatrix4(tilt);
    }
    const lift=Math.min(...legs.map(reach));
    shift.y=lift-(id==='yell'?2.4:id==='secret'?1.1:.28);
    const offset=new Matrix4().makeTranslation(shift.x,shift.y,shift.z);
    for(const key of body)matrix(key).premultiply(offset);
    if(id==='phone'){
      // Phone transforms are recorded separately in world-facing axes.
      phone[9*frame]+=shift.z*unit;
      phone[9*frame+1]+=shift.y*unit;
      phone[9*frame+2]-=shift.x*unit;
    }
    for(const {hip,knee,feet,a,b,c,goal,pole,yaw,anchor,ankle,root} of legs){
      root.add(shift);
      const joint=hinge(a,b,c,root,goal,pole);
      swing(matrix(hip),a,b,root,joint);
      swing(matrix(knee),b,c,joint,goal);
      const move=new Matrix4().makeRotationY(yaw);
      const origin=anchor?at(ankle).clone():c;
      move.setPosition(goal.clone().sub(origin.applyMatrix4(move)));
      for(const key of feet){
        if(anchor)matrix(key).copy(move);
        else matrix(key).premultiply(move);
      }
    }
  };
}

// Keep the recorded hand orientation independent of the elbow pole. A
// palm swinging through a sleeve should come forward, not turn inside out.
// The phone prop lives in the game's axes (+X forward) in metres. Anchor
// the earpiece beside the ear rather than leaving the phone in front of
// the cheek when the head turns. Move its gripping fingers rigidly with it.
function handset(point,matrix,phone,frame,unit,hand){
  const at=frame*9;
  const read=i=>v(-phone[at+i+2],phone[at+i+1],phone[at+i]);
  const write=(i,p)=>phone.set([p.z,p.y,-p.x],at+i);
  const basis=(up,normal)=>new Matrix4().makeBasis(v().crossVectors(up,normal),up,normal);
  const old=read(0).divideScalar(unit), oldUp=read(3), oldIn=read(6);
  const head=matrix('Head');
  const up=v(-.12,.87,-.48).transformDirection(head);
  const normal=v(1,.03,-.12).transformDirection(head);
  normal.addScaledVector(up,-normal.dot(up)).normalize();
  const centre=point('Head').add(v(-9.85,6.65,2.1).applyMatrix4(
    new Matrix4().extractRotation(head))).addScaledVector(up,-6.12);
  const origin=point('R Hand'), rot=basis(up,normal).multiply(basis(oldUp,oldIn).transpose());
  const roll=new Matrix4().makeRotationAxis(normal,.41);
  rot.premultiply(roll);
  rot.setPosition(centre.clone().addScaledVector(up,-1.58).sub(old.applyMatrix4(rot)));
  const target=origin.clone().applyMatrix4(rot);
  const a=point('R UpperArm'), b=point('R Forearm');
  const elbow=hinge(a,b,origin,a,target,v(-.44,-1,.49));
  swing(matrix('R UpperArm'),a,b,a,elbow);
  swing(matrix('R Forearm'),b,origin,elbow,target);
  for(const key of hand)matrix(key).premultiply(rot);
  // Fan the four fingers across the back of the handset.
  for(let i=1;i<=4;i++){
    const root='R Finger'+i, knuckle=point(root);
    const turn=new Matrix4().makeRotationAxis(normal,(i-1)*.08-.04);
    turn.setPosition(knuckle.clone().sub(knuckle.applyMatrix4(turn)));
    for(const key of [root,root+'1',root+'2'])matrix(key).premultiply(turn);
  }
  write(0,centre.multiplyScalar(unit));
  write(3,up);
  write(6,normal);
}

// Curl the relaxed fingers progressively towards the little finger. The
// bend axis comes from the current knuckles so it follows palm rotation.
function curl(point,matrix,side,sign,amount){
  const finger=side+'Finger';
  const across=point(finger+'1').sub(point(finger+'4')).normalize();
  for(let i=1;i<=4;i++){
    const root=finger+i, angle=-sign*amount*(.54+i*.19);
    for(let j=0;j<2;j++){
      const pivot=point(j?root+'1':root);
      const turn=new Matrix4().makeRotationAxis(across,angle*(j?.94:.66));
      turn.setPosition(pivot.clone().sub(pivot.applyMatrix4(turn)));
      if(!j)matrix(root).premultiply(turn);
      matrix(root+'1').premultiply(turn);
      matrix(root+'2').premultiply(turn);
    }
  }
}

export function gestures({arms,point,matrix,phone,unit}){
  return (id,frame)=>{
    const centre=point('Pelvis');
    const lap=id==='sit2'?point('R Hand').sub(centre):null;
    for(const {side,sign,hand} of arms){
      if(id==='phone'&&sign<0){
        handset(point,matrix,phone,frame,unit,hand);
        continue;
      }
      if(id==='walk'||(id==='hold'&&sign>0)){
        curl(point,matrix,side,sign,.19);
        continue;
      }
      const shoulder=side+'UpperArm', fore=side+'Forearm', wrist=side+'Hand';
      const a=point(shoulder), b=point(fore), c=point(wrist);
      const finger=point(side+'Finger2').sub(c).normalize();
      const goal=c.clone().sub(centre), aim=finger.clone();
      const reach=goal.x*sign;
      let pole=v(.58*sign,-.56,-1);
      let grip=.18;
      if(id==='hold'){
        grip=1.36;
        // The source wrist is on the shaft. Pull back until the pole
        // sits inside the curled fingers, keeping the shared prop fixed.
        goal.x-=4.45;
        goal.z-=5.9;
        aim.set(.29,0,1);
        pole.set(-.48,-1,-.28);
      }else if(id==='secret'){
        const low=clamp((20-goal.y)/14,0,1);
        // Keep the arc out in front as the right hand leaves the face.
        const arc=sign<0?clamp(1-Math.abs(goal.y-25)/13,0,1)*clamp((20-goal.z)/9,0,1):0;
        goal.z+=10.5*arc;
        goal.x+=sign*(low*Math.max(0,23.65-reach)+2*arc);
        aim.x*=1-.56*low;
        pole.set(.69*sign,-.6,-1);
        pole.lerp(b.clone().sub(a).normalize(),1-low);
        if(!low&&!arc)continue;
      }else if(id==='breathe'||id==='neutral'||id==='happy'||id==='sad'){
        // A relaxed hand hangs beside the thigh, just ahead of the elbow.
        // Retain a little sway and the shoulder-height difference.
        goal.x=sign*(22.7+clamp((reach-22)*.23,-1,1.4));
        goal.z=4.4+clamp(goal.z*.31,-3.6,4.8)+sign*(id==='breathe'?-2.25:1.75);
        if(id==='sad'&&sign<0){
          // Make space for the lifted knee as the toe comes forward.
          goal.z+=5;
          aim.x-=.4;
        }
        // Offset the forearms in depth. One thumb can brush the
        // pocket while the opposite shoulder drops into the hip.
        const near=id==='breathe'&&sign>0;
        if(near){
          goal.z+=11;
          goal.x-=2.4;
        }else if(id==='neutral'&&sign<0)goal.z+=5;
        const x=goal.x+centre.x-a.x,z=goal.z+centre.z-a.z;
        const span=a.distanceTo(b)+b.distanceTo(c)-(near?2.45:.84);
        goal.y=a.y-centre.y-Math.sqrt(span*span-x*x-z*z);
        grip=near?.19:.115;
        pole=v(sign*(near?1.13:.32),-.08,-1);
        aim.lerp(near?v(-.24,-1,-.03):v(sign*.044,-1,.15),.88);
      }else if(id==='sit1'){
        // Keep a resting hand on either side while the speaker raises
        // her right arm. Carry its arc out past the opposite fingertips.
        if(sign>0){
          goal.x+=22;
          goal.y+=3.8;
          goal.z+=3.6;
          aim.lerp(v(-.3,-.24,1),.87);
        }else{
          goal.x+=5.8;
          goal.z+=2;
        }
        pole.set(sign*.56,-1,-.28);
      }else if(id==='sit2'){
        // Bring the crossed wrists over the knees. Preserve the small
        // conversational lift of the hand resting on top.
        if(sign>0){
          goal.x+=21;
          const lift=clamp((lap.y-16)*.51,0,1);
          goal.y=lap.y+5.45+lift*1.98;
          goal.z=lap.z+2.55;
          aim.lerp(v(-.84,.063+.095*lift,.45),.91);
        }else{
          goal.x+=14;
          goal.y-=4.14;
          goal.z+=5.82;
          aim.lerp(v(.6,-.13,.77),.74);
        }
        pole.set(sign*.59,-1,-.38);
      }else if(id==='sit3'){
        // Rest one hand over each thigh. Release the raised wrist
        // smoothly as the speaker begins to gesture.
        const low=clamp((27-goal.y)/14,0,1);
        goal.y+=(sign>0?7.35:5.8)*low;
        goal.z+=(sign>0?5.67:10.3)*low;
        goal.x+=(sign>0?10.3:-1.6)*low;
        aim.lerp(v(-sign*.32,-.13,1),.76*low);
        aim.y+=low*Math.max(0,-.12-aim.y);
        pole.set(sign*.66,-1,-.38);
      }else if(id==='argue'||id==='music'){
        // These clips gesture across the torso. Leave a forearm's depth
        // in front even as the hands pass across the centre line.
        goal.x=sign*Math.max(8,reach*.88+2);
        goal.z=Math.max(21.5+goal.z*.18,goal.z);
        goal.y+=clamp((19-goal.y)*.65,0,10.5);
        aim.y=Math.max(-.24,aim.y*.75);
        aim.z=Math.max(.68,aim.z);
        aim.x*=.8;
        pole.x=sign*.82;
      }else if(id==='talk'||id==='talk2'||id==='phone'){
        const out=clamp((goal.z+2)/12,0,1);
        const low=clamp((16-goal.y)/14,0,1);
        const hip=clamp((-goal.z+5)/8,0,1)*clamp((17-goal.y)/6,0,1);
        const min=25.65-10*out;
        goal.x=sign*(Math.max(min,reach)-Math.max(0,reach-28)*.38);
        goal.z=Math.max(2,goal.z)+out*(5+6*low);
        goal.y+=low*out*4;
        goal.y-=hip*3.1;
        goal.z+=hip*2.7;
        if(id==='talk'&&sign<0)goal.y-=3.7*clamp((goal.y-16)/8,0,1);
        const raised=clamp((goal.y-8)/18,0,1);
        pole.set(sign*(.42+.39*hip-.23*raised),-.45-.64*raised,-1+.72*raised);
        aim.x*=1-.66*hip;
        aim.y-=hip*.28;
      }else continue;
      goal.add(centre);
      const joint=hinge(a,b,c,a,goal,pole);
      swing(matrix(shoulder),a,b,a,joint);
      swing(matrix(fore),b,c,joint,goal);
      const q=new Quaternion().setFromUnitVectors(finger,aim.normalize());
      const move=new Matrix4().makeRotationFromQuaternion(q);
      move.setPosition(goal.sub(c.applyQuaternion(q)));
      for(const key of hand)matrix(key).premultiply(move);
      curl(point,matrix,side,sign,id==='argue'||id==='talk2'?.09:grip);
    }
  };
}
