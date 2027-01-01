import * as T from 'three';
import { bicycle, bikeMaterial } from '../bicycle.js';
import { box, cyl, C, merge } from '../prop-geometry.js';

// The town uses +X forward, the studio +Z. Apply the same change of basis to
// the hand-held props as to the avatar, including the phone's local axes.
export function props(scene) {
  const parent=new T.Group();
  scene.add(parent);
  parent.rotation.y=-Math.PI/2;
  const ride=new T.InstancedBufferAttribute(new Float32Array(4),4);
  const items={};
  function item(name,g) {
    const obj=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
    obj.castShadow=true;
    items[name]=obj;
    parent.add(obj);
    return obj;
  }
  const phone=item('phone',box(.074,.152,.01,0,0,0,'#1c1c22'));
  const seat=item('sit',merge([
    box(.41,.036,.43,0,.445,0,'#856955'),
    ...[-1,1].flatMap(x=>[-1,1].map(z=>cyl(.014,.014,.43,x*.165,0,z*.165,'#303a3a')))
  ]));
  const umbrella=item('hold',merge([
    C(new T.SphereGeometry(.66,12,5,0,2*Math.PI,0,.9).scale(1,.72,1).translate(0,.60,0),'#874232'),
    cyl(.007,.007,1.08,0,0,0,'#232526'), cyl(.016,.016,.15,0,-.055,0,'#633e26')
  ]));
  const basis=new T.Matrix4(), a=new T.Vector3(), b=new T.Vector3(), d=new T.Vector3();
  return (rig,motion,phase,height)=>{
    parent.scale.setScalar(height);
    if(motion==='ride'&&!items.ride){
      const bike=new T.InstancedMesh(bicycle(true),bikeMaterial(true),1);
      bike.setColorAt(0,new T.Color('#195c59'));
      bike.geometry.setAttribute('ride',ride);bike.frustumCulled=false;
      items.ride=bike;parent.add(bike);
    }
    for(const key in items)items[key].visible=key===motion;
    seat.visible=motion.startsWith('sit');
    if(motion==='ride'){
      const rotation=phase*2*Math.PI;
      ride.setXYZW(0,0,rotation*2,rotation,0);ride.needsUpdate=true;
    }else if(motion==='hold')umbrella.position.set(rig.grip[0],1.14,rig.grip[2]);
    else if(motion==='phone'){
      const t=phase*rig.tracks.phone.n, i=Math.floor(t)*9;
      const point=(p,k)=>p.fromArray(rig.phone,(i+k)%rig.phone.length).lerp(d.fromArray(rig.phone,(i+k+9)%rig.phone.length),t%1);
      point(a,3).normalize();point(b,6).normalize();
      phone.quaternion.setFromRotationMatrix(basis.makeBasis(d.crossVectors(a,b),a,b));
      point(phone.position,0);
    }
  };
}
