import { lightTemplate } from './light-template.js';
import { cuts } from './cuts.js';
import { hairstyle, shortLocks } from './hair.js';
import { proportions } from './identity.js';
import * as T from 'three';
import { glasses, beanie } from './glasses.js';
import { textile, wardrobe, hands, sleeveless, lightweight, isDress } from './fabric.js';
import { tailor, details } from './mesh.js';
import { trousers, shoes } from './trousers.js';
import { torso } from './top.js';

export const defaults = {
  standard:false, asymmetry:0, gaze:0, print:'solid',bottom:'trousers',
  gender:'male', age:35, iris:'#537287', hairstyle:'crop', facialHair:'clean', hips:0, length:0, cheeks:0, chin:0,
  brow:0, lids:0, tilt:0, nostrils:0, lips:0,
  height:1, shape:0, finish:'fair', cut:'straight', frame:'oval',
  build:0, shoulders:0, chest:0, waist:0, fit:0, hem:0, face:0, jaw:0, nose:0, eyes:0, mouth:0, glasses:false,
  top:'#315567', pants:'#383c41', shoe:'#875237', style:'jacket',
  hat:false, cap:'#b15430', skin:'#ffffff', hair:'#503427', light:false
};

export function generate(rig,source,options,portrait=false) {
  const o={...defaults,gender:rig.gender,...options}, mesh=tailor(rig,o.light);
  if(rig.gender!==o.gender||source.gender!==o.gender)throw Error('Choose the matching figure base before fitting clothes');
  if(o.light&&o.gender==='female')source=lightTemplate(source,rig.at('Head'));
  o.portrait=portrait&&!o.light&&!o.standard;
  o.cutName=o.hairstyle;
  o.hairstyle=cuts[o.cutName][1];
  o.body=proportions(o);
  o.dress=isDress(o.style);
  o.straps=sleeveless(o.style);
  o.summer=lightweight(o.style);
  trousers(mesh,o);
  for(const side of ['L ','R '])shoes(mesh,o,side);
  mesh.wrists=source.wrists;
  torso(mesh,o);
  const headStart=mesh.count();
  if(o.glasses)glasses(mesh,o);
  const hairStart=mesh.count();
  if(o.hat){
    beanie(mesh,o);
    // Gather long hair below the cuff, fixed to the head. Nothing to
    // simulate or upload for a covered style.
    if(o.body.f&&(o.hairstyle==='long'||o.hairstyle==='bun'))hairstyle(mesh,o);
  }else {
    hairstyle(mesh,o);
    if(o.portrait&&(o.hairstyle==='crop'||o.hairstyle==='bun'))shortLocks(mesh,o,source,rig.at('Head'));
  }
  const hairEnd=mesh.tailEnd??mesh.count();
  const g=details(mesh,source,o);
  // The original head is small relative to the generated clothed body.
  // Move hair and frames with the face and blend into the fixed collar.
  const head=rig.at('Head'), pos=g.attributes.position;
  const scale=(o.body.f?.084:.064)+(1-o.height)*.26;
  for(let i=headStart;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    if(y<head.y-16)continue;
    const gain=Math.max(0,Math.min(1,(y-head.y+6)/7)), k=1+gain*scale;
    pos.setXYZ(i,x*k,head.y+(y-head.y)*k-gain*(o.body.f?2.07:2.33),head.z+(z-head.z)*k);
  }
  const tail=['pony','low','braid'].includes(o.cutName);
  if(!o.hat&&(tail||o.hairstyle==='bob'||o.hairstyle==='long')){
    const root=tail?(o.cutName==='pony'?12:3):7;
    // Keep bind-space measurements with the geometry. Only a nearby
    // wearer allocates guide particles or a copy of the loose vertices.
    g.userData.hair={tuckable:!!o.body.f&&!tail,start:mesh.tailStart??hairStart,end:hairEnd,tail,root:head.y+root-2,
      head:rig.joint('Head'),centre:head.toArray(),
      shoulders:['L UpperArm','R UpperArm'].map(name=>[rig.joint(name),rig.at(name).toArray()])};
  }
  if(mesh.stripes){
    // Fit horizontal bands with the arms lowered. Store the result in
    // the existing panel UV so it follows skinning without sliding.
    const {start,end,hem,span}=mesh.stripes;
    const {uv,skinIndex,skinWeight}=g.attributes, d=rig.drape;
    for(let i=start;i<end;i++){
      if(uv.getX(i)<1)continue;
      let y=0;
      for(let j=0;j<4;j++){
        const k=4*skinIndex.getComponent(i,j);
        y+=skinWeight.getComponent(i,j)*(pos.getX(i)*d[k]+pos.getY(i)*d[k+1]+pos.getZ(i)*d[k+2]+d[k+3]);
      }
      uv.setY(i,(166+136*(y+3-hem)/span)/512);
    }
  }
  if(mesh.skirt)g.userData.skirt=mesh.skirt;
  if(mesh.seat)g.userData.seat={points:new Float32Array(mesh.seat),hemStart:mesh.hemStart};
  // Project the straps over the relaxed shoulder so the two ends meet.
  if(mesh.shoulders){
    const {position,uv,normal}=g.attributes;
    const radial=new T.Vector3(),dir=new T.Vector3();
    const neck=rig.at('Neck');
    for(let i=mesh.shoulders.start;i<mesh.shoulders.end;i++){
      const x=Math.max(-24,Math.min(24,position.getX(i)));
      uv.setX(i,1.5+x*.0192);
      if(o.body.f){
        radial.set(x,0,position.getZ(i)-neck.z-1);
        const throat=T.MathUtils.smoothstep(position.getY(i)-neck.y,-6,-2)*
          (1-T.MathUtils.smoothstep(radial.length(),5.3,9.3));
        if(throat){
          radial.y=1.3+2.38*T.MathUtils.clamp((neck.y+3.21-position.getY(i))/4.8,0,1);
          dir.fromBufferAttribute(normal,i).lerp(radial.normalize(),throat*.96).normalize();
          normal.setXYZ(i,dir.x,dir.y,dir.z);
        }
      }
    }
  }
  return g;
}

export function materials(rig,options=defaults,cloth=textile(),maps=rig.maps) {
  const mats=[cloth,...maps].map((map,i)=>{
    const common={ vertexColors:true, map };
    return new T.MeshStandardMaterial({...common,roughness:i===2?.68:.89,side:i?T.FrontSide:T.DoubleSide});
  });
  wardrobe(mats[0])(options);
  hands(mats[1],rig);
  return mats;
}
