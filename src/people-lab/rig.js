import { retarget } from './retarget.js';
import { blink, eyelids } from './blink.js';
import { tailor } from './mesh.js';
import { shoes } from './trousers.js';
import { standing, stances } from './stance.js';
import { armGuides, clearHips, restHands } from './clearance.js';
// Centimetres in the Rocketbox bind pose, +Z forward. Keep one matrix per bone
// and sample, independent of how many vertices or wardrobes use that motion.
import * as T from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { bases, finishes } from './variations.js';
import { POSE, readPoses, sampleRig } from '../people.js';
import { asset, unpack } from '../unpack.js';

const v = () => new T.Vector3();
const load = name => unpack('/people/' + name + '.bin').then(r => r.arrayBuffer());
// Both figures are visible on first load in Compare. Cache the atlases and
// motion data once, including when both sides use the same complexion.
export async function loadBases(finish='fair'){
  const poses=load('poses').then(readPoses);
  const textures=new Map();
  const [male,female]=await Promise.all([
    loadRig(finish,'male',poses,textures),loadRig('flax','female',poses,textures)
  ]);
  return {male,female};
}

export const motionLibrary=()=>load('poses').then(readPoses);

export async function loadMotion(gender,poses) {
  const name=bases[gender];
  // The FBX files name original TGA textures. Only load the WebP maps
  // below, never the source art (or the dev server's HTML fallback).
  const manager = new T.LoadingManager();
  const placeholder = new T.Loader(manager);
  placeholder.load = () => new T.Texture();
  manager.addHandler(/.*/, placeholder);
  const sex = name[0].toLowerCase(), fbx = new FBXLoader(manager);
  const clip = async file => fbx.parse(await load(sex + '_' + file), '').animations[0];
  const [data,walk,sit,loops]=await Promise.all([
    load(name),clip('walk_neutral_01'),clip('sit_chair_gestic_shrug_01'),poses
  ]);
  return prepareRig(fbx.parse(data,''),sex,{[sex+'walk']:walk,[sex+'sit']:sit},loops);
}

export async function loadRig(finish='fair',gender='male',poses=load('poses').then(readPoses),textures=new Map()) {
  const name=bases[gender];
  const texture = async (part,id=name) => {
    const t = await new T.TextureLoader().loadAsync(asset('/people/' + id + '-' + part + '.webp'));
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const face = key => {
    if(!textures.has(key))textures.set(key,texture('head',finishes[key]).catch(err=>{
      textures.delete(key);
      throw err;
    }));
    return textures.get(key);
  };
  const [rig,...maps]=await Promise.all([loadMotion(gender,poses),texture('body'),face(finish)]);
  rig.maps=maps;
  rig.finish=face;
  rig.disposeFaces=()=>{
    for(const p of textures.values())p.then(t=>t.dispose(),()=>{});
    textures.clear();
  };
  return rig;
}

export function prepareRig(root, sex, clips, poses) {
  root.updateMatrixWorld(true);
  let mesh;
  root.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
  const { bones, boneInverses } = mesh.skeleton;
  const names = bones.map(b => b.name.replace(/^Bip01_/, '').replaceAll('_',' '));
  const indices = new Map(names.map((s,i) => [s,i]));
  const joint = key => {
    if (!indices.has(key)) throw Error('Missing joint ' + key);
    return indices.get(key);
  };
  const rest = bones.map(b => b.getWorldPosition(v()));
  const at = key => rest[joint(key)];
  const geometry = mesh.geometry.applyMatrix4(mesh.bindMatrix);
  const groups = geometry.groups.map(g => {
    const part = mesh.material[g.materialIndex].name.toLowerCase();
    return { ...g, part: /head/.test(part) ? 1 : /opac|hair/.test(part) ? 2 : 0 };
  });
  // Ground the clip on the shoes we draw. Sample a single pair per base
  // so contact follows toe flex without scanning each person's mesh.
  const soles=tailor({at,joint},false);
  for(const side of ['L ','R '])shoes(soles,{body:{f:Number(sex==='f')},shape:0,shoe:'#222',bottom:'shorts'},side);
  const a=soles.finish().attributes, feet=[];
  for(let i=0;i<a.position.count;i++)if(a.position.getY(i)<3)feet.push(i);

  const tracks = {};
  const add = (name, [at,n], len) => tracks[name] = { at,n,len };
  add('walk', POSE.walk, clips[sex+'walk'].duration);
  add('ride', POSE.ride, 1.15);
  add('hold', POSE.hold, tracks.walk.len);
  let count = POSE.hold[0] + POSE.hold[1] + 5;
  const loops = Object.entries(poses).map(([id,{n,len}]) => {
    const t = add(id, [count,n], len);
    count += n;
    return { ...t, id, kind: id.startsWith('sit') ? 'sit' : id };
  });
  const stride = 16*bones.length, frames = new Float32Array(stride * count);
  const frame = new T.Matrix4(), m = new T.Matrix4(), up = v().set(0,1,0);
  let unit;
  const {grip}=sampleRig(root, sex, clips, poses, loops, (i,origin,forward,place,k) => {
    unit = k;
    frame.makeBasis(v().crossVectors(up,forward),up,forward).transpose();
    frame.setPosition(origin.clone().negate().applyMatrix4(frame));
    bones.forEach((b,j) => {
      m.multiplyMatrices(frame,b.matrixWorld).multiply(boneInverses[j]).toArray(frames,i*stride+16*j);
    });
    let ground = Infinity;
    if (place === undefined) for (const index of feet) {
      const x=a.position.getX(index), y=a.position.getY(index), z=a.position.getZ(index);
      let h=0;
      for(let j=0;j<4;j++) {
        const o=i*stride+16*a.skinIndex.getComponent(index,j);
        h += a.skinWeight.getComponent(index,j)*(x*frames[o+1]+y*frames[o+5]+z*frames[o+9]+frames[o+13]);
      }
      ground=Math.min(ground,h);
    }
    const lift = place === undefined ? -ground : place/k;
    for(let j=0;j<bones.length;j++) frames[i*stride+16*j+13]+=lift;
    return lift*k;
  });
  const phone=loops.find(c=>c.id==='phone').phone;
  retarget({names,rest,tracks,frames,stride,phone,unit,female:sex==='f'});
  for(const id of Object.keys(stances))tracks[id]={at:-1,n:1,len:5.2};
  tracks.bind = { at: -1, n:1, len:1 };
  // Keep the height row of a relaxed pose for fitting stripes. The crowd
  // worker transfers the full motion buffer to the renderer before sewing.
  const heights=at=>Float32Array.from({length:4*bones.length},(_,i)=>frames[at*stride+4*i+1]);
  const drape=heights(tracks.neutral.at+2);
  // All chair clips share one lower body. Its height row is sufficient
  // to shape the fabric against the seat without moving either shoe.
  const chair=sex==='f'?heights(tracks.sit1.at):null;
  // Signed distance to the wrist in bind centimetres, mirrored for the right hand.
  const wrist=at('L Hand'), axis=wrist.clone().sub(at('L Forearm')).normalize();
  const wristPlane=[...axis,-axis.dot(wrist)];
  return { drape, chair, gender:sex==='f'?'female':'male', wristPlane, grip,phone,geometry, groups, names, joint, rest, at, tracks, unit, frames, stride };
}

// Detached bones hold skinning matrices directly. Linear interpolation matches
// the game's interpolation between two baked vertex positions, including IK.
export function animate(rig) {
  const bones=rig.names.map(() => new T.Bone());
  const skeleton=new T.Skeleton(bones);
  // The idle clips have a wide stance and hold both elbows out. Correct
  // the resting poses in joint space, leaving grips and pedal IK intact.
  const sides=['L ','R '].map((prefix,i)=>({
    sign:i?-1:1, arm:rig.joint(prefix+'UpperArm'),fore:rig.joint(prefix+'Forearm'),
    leg:rig.joint(prefix+'Thigh'),calf:rig.joint(prefix+'Calf'),foot:rig.joint(prefix+'Foot'),
    hands:rig.names.flatMap((name,j)=>name.startsWith(prefix)&&/Hand|Finger/.test(name)?[j]:[]),
    feet:rig.names.flatMap((name,j)=>name.startsWith(prefix)&&/Foot|Toe/.test(name)?[j]:[])
  }));
  for(const s of sides){
    s.upper=[s.arm,s.fore,...s.hands];s.lower=[s.fore,...s.hands];
    s.legChain=[s.leg,s.calf,...s.feet];
  }
  const point=v(), turn=new T.Matrix4(), shift=new T.Matrix4();
  function rotateAt(j,angle){
    point.copy(rig.rest[j]).applyMatrix4(bones[j].matrixWorld);
    turn.makeRotationZ(angle);
    turn.setPosition(point);
    turn.multiply(shift.makeTranslation(-point.x,-point.y,-point.z));
  }
  function adjustMale(o,id){
    const rest=id==='breathe'||id==='neutral';
    for(const {sign,arm,fore,leg,foot,feet,upper,lower,legChain} of sides){
      const offset=sign*.66;
      bones[arm].matrixWorld.elements[12]-=offset;
      if(!rest)continue;
      for(const j of lower)bones[j].matrixWorld.elements[12]-=offset;
      // Rotate the chain about the actual shoulder and then counter-rotate
      // at the elbow. Both sides of a joint still map to the same point.
      const angle=sign*(-o.build*.088-o.shoulders*.026);
      rotateAt(arm,-angle);
      for(const j of upper)bones[j].matrixWorld.premultiply(turn);
      rotateAt(fore,angle+sign*(.006+o.hips*.03)-.045);
      for(const j of lower)bones[j].matrixWorld.premultiply(turn);

      // Rotate the legs inwards while preserving foot pitch and sole height.
      const lean=sign*.043+.016;
      rotateAt(leg,-lean);
      const oldY=point.copy(rig.rest[foot]).applyMatrix4(bones[foot].matrixWorld).y;
      for(const j of legChain)bones[j].matrixWorld.premultiply(turn);
      rotateAt(foot,lean);
      const lift=oldY-point.y;
      for(const j of feet)bones[j].matrixWorld.premultiply(turn);
      for(const j of legChain)bones[j].matrixWorld.elements[13]+=lift;
    }
  }
  const stand=standing(rig,bones), lids=eyelids(rig.names);
  const guides=armGuides(rig);
  function pose(id, phase, options) {
    const {at,n}=rig.tracks[id], t=(phase%1)*n, f=Math.floor(t), w=t-f;
    const a=(at+f)*rig.stride, b=(at+(f+1)%n)*rig.stride;
    for(let i=0;i<bones.length;i++){
      const m=bones[i].matrixWorld;
      if(at<0) { m.identity(); continue; }
      for(let j=0;j<16;j++){
        const k=i*16+j;
        m.elements[j]=rig.frames[a+k]*(1-w)+rig.frames[b+k]*w;
      }
    }
    if(Object.hasOwn(stances,id))stand(id,phase,options);
    else if(id!=='bind'){
      if(options){
        if(!guides)adjustMale(options,id);
        else if(id==='sit2')restHands(guides,bones,options);
        else if(id!=='ride'&&id!=='foot'&&!id.startsWith('sit'))clearHips(guides,bones,options,id==='hold');
      }
      // Keep short looping actions from producing a blink on every step.
      if(options&&rig.tracks[id].len>2)blink(bones,lids,phase%1*rig.tracks[id].len,1,options);
    }
  }
  return { skeleton, pose };
}
