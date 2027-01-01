import { moveHair, resetHair, phoneHair } from './hair-motion.js';
import { seatSkirt } from './top.js';
import { wardrobe } from './fabric.js';
import { complexion } from './complexion.js';
import { glance } from './blink.js';
import * as T from 'three';
import { props } from './props.js';
import { animate } from './rig.js';
import { template } from './mesh.js';
import { materials, generate } from './person.js';

const links=['Head Neck Spine2 Spine1 Spine Pelvis',...['L','R'].flatMap(s=>[
  'Spine2 '+s+'-Clavicle '+s+'-UpperArm '+s+'-Forearm '+s+'-Hand '+s+'-Finger2',
  'Pelvis '+s+'-Thigh '+s+'-Calf '+s+'-Foot '+s+'-Toe0'
])].flatMap(chain=>{
  const l=chain.replaceAll('-','_').split(' ').map(s=>s.replace('_',' '));
  return l.slice(1).flatMap((b,i)=>[l[i],b]);
});
const pt=new T.Vector3();
const detailed=o=>!!o&&!o.standard&&!o.light;
export function studio(canvas,refresh=()=>{}) {
  // Reserve multisample coverage for strands. An opaque drawing buffer
  // stops partially covered locks showing the page through the head.
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true});
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true});
  renderer.setClearColor(0xe9e9eb);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(), showProps=props(scene), camera=new T.PerspectiveCamera(26,1,.025,20);
  scene.add(new T.HemisphereLight(0xfffafa,0xf6ebeb,1.17));
  function light(x,y,z,c,strength) {
    const l=new T.DirectionalLight(c,strength); l.position.set(x,y,z);
    l.target.position.y=1; scene.add(l,l.target);
    return l;
  }
  const key=light(-3.2,5.6,4.9,0xfffcf8,2.62);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-1.6,right:1.6,top:1.6,bottom:-1.6,near:.1,far:12});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024,1024);
  key.shadow.normalBias=.009;
  key.shadow.bias=-.0002;
  key.shadow.radius=4;
  light(2,3,-3,0xfff9f1,3.8);
  light(1,1,2,0xf3f6ff,.58);
  const ground=new T.Mesh(new T.PlaneGeometry(10,10),new T.ShadowMaterial({opacity:.16}));
  ground.rotation.x=-Math.PI/2; ground.receiveShadow=true;scene.add(ground);
  const tex=document.createElement('canvas');tex.width=tex.height=128;
  const ctx=tex.getContext('2d'), grad=ctx.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'#1c201dbc');grad.addColorStop(.52,'#1c201d41');grad.addColorStop(1,'#1c201d00');
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
  const contact=new T.Mesh(new T.PlaneGeometry(1.37,.85),new T.MeshBasicMaterial({map:new T.CanvasTexture(tex),transparent:true,opacity:.48,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;scene.add(contact);
  const lines=new T.BufferGeometry();
  lines.setAttribute('position',new T.BufferAttribute(new Float32Array(links.length*3),3));
  const bones=new T.LineSegments(lines,new T.LineBasicMaterial({color:0x84ffcc,transparent:true,depthTest:false}));
  const dots=new T.Points(lines,new T.PointsMaterial({color:0x164844,transparent:true,depthTest:false,size:5,sizeAttenuation:false}));
  for(const a of [bones,dots]){a.renderOrder=10;a.frustumCulled=false;scene.add(a);}
  let bases,custom,pinned,params,pinOptions;
  const view={mode:'compare',yaw:-.34,tilt:.025,zoom:1,shot:'body',wire:false,bones:false};
  // The pinned and edited figures may use the same texture at different ages.
  const faces=[];
  function actor(o,slot){
    const {rig,src,anim,mats}=bases[o.gender];
    const g=generate(rig,src,o,view.shot==='head');
    if(!faces[slot]){
      const mat=mats[2].clone(), cloth=mats[0].clone();
      faces[slot]={mat,cloth,update:complexion(mat),dress:wardrobe(cloth)};
    }
    const face=faces[slot];
    const close=view.shot==='head'&&detailed(o);
    const gaze=face.update(o,close);face.dress(o,close);
    if(face.key!==o.finish){
      const key=face.key=o.finish;
      rig.finish(key).then(map=>{
        if(face.key===key){face.mat.map=map;refresh();}
      }).catch(error=>{if(face.key===key)face.key=null;console.error(error);});
    }
    const m=new T.SkinnedMesh(g,[face.cloth,mats[1],face.mat]);
    m.userData.gaze=gaze;
    m.scale.setScalar(rig.unit*o.height);
    m.bind(anim.skeleton,new T.Matrix4());
    m.bindMode=T.DetachedBindMode;
    m.frustumCulled=false;
    m.castShadow=m.receiveShadow=true;
    scene.add(m);
    return m;
  }
  function drop(m){if(m){scene.remove(m);m.geometry.dispose();}}
  function use(next){
    if(bases){
      drop(custom);drop(pinned);
      for(const {anim,rig,mats} of Object.values(bases)){
        anim.skeleton.dispose();rig.geometry.dispose();
        rig.disposeFaces();
        rig.maps[0].dispose();
        mats.forEach(m=>m.dispose());
      }
      for(const face of faces){face?.mat.dispose();face?.cloth.dispose();}
      faces.length=0;
    }
    bases={};
    for(const rig of Object.values(next)){
      bases[rig.gender]={rig,src:template(rig),anim:animate(rig),mats:materials(rig.maps)};
    }
    pinned=custom=null;
  }
  function make(o){
    const t=performance.now();
    drop(custom);
    params=o;
    custom=actor(o,0);
    return {ms:performance.now()-t, triangles:custom.geometry.index.count/3,
      vertices:custom.geometry.attributes.position.count,
      calls:custom.geometry.groups.length};
  }
  function pin(o){
    drop(pinned);pinned=null;pinOptions=o;
    if(o)pinned=actor(o,1);
  }
  let width,height,fine;
  function size(close){
    fine=close;
    width=canvas.clientWidth;height=canvas.clientHeight;
    // Thin flyaways need more than one sample at desktop 1x. Bound
    // the extra pixels on large displays and leave lower tiers untouched.
    const extra=fine?Math.min(1.6,Math.sqrt(2350000/(width*height))):1;
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio,extra),1.65));
    renderer.setSize(width,height,false);
  }
  function joint(rig,anim,name) {
    const j=rig.joint(name);
    return pt.copy(rig.rest[j]).applyMatrix4(anim.skeleton.bones[j].matrixWorld);
  }
  function draw(m,x,w,clipX,clipW) {
    const o=m===custom?params:pinOptions;
    const {anim,rig}=bases[o.gender],scale=m.scale.x;
    anim.pose(current,currentPhase,o);
    glance(m.userData.gaze,o,rig.tracks[current].len>2?currentPhase:0);
    seatSkirt(m.geometry,current.startsWith('sit')||current==='ride',current==='ride');
    if(m.geometry.userData.hair){
      phoneHair(m,current==='phone');
      const last=m.userData;
      if(last.motion!==current||current==='bind')resetHair(m);
      else if(last.phase!==currentPhase){
        const dt=((currentPhase-last.phase+1)%1)*rig.tracks[current].len;
        moveHair(m,dt);
      }
      last.phase=currentPhase;
      last.motion=current;
    }
    showProps(rig,current,currentPhase,scale/rig.unit);
    for(const a of [pinned,custom])if(a)a.visible=a===m;
    const portrait=view.shot==='head';
    const target=portrait?joint(rig,anim,'Head').clone().add(new T.Vector3(0,6.12,0)).multiplyScalar(scale):new T.Vector3(0,.965,0);
    if(!portrait&&current.startsWith('sit'))target.y=.75;
    if(!portrait&&current==='hold')target.y=1.15;
    if(!portrait)target.y*=Math.max(1,params.height,pinOptions?.height||1);
    const span=portrait?.64:(current.startsWith('sit')?2.16:current==='hold'?3.09:2.63)*Math.max(1,params.height,pinOptions?.height||1);
    const extent=Math.max(span,(portrait?.42:current==='bind'||current==='ride'?2.04:current==='hold'?1.61:1.14)*height/w)/view.zoom;
    camera.fov=portrait?15:14;
    const d=extent/(2*Math.tan(camera.fov*Math.PI/360));
    camera.far=Math.max(20,d+5);
    camera.aspect=w/height;camera.updateProjectionMatrix();
    camera.position.setFromSphericalCoords(d,Math.PI/2-view.tilt+(portrait?.044:0),view.yaw).add(target);
    camera.lookAt(target);
    if(view.bones){
      links.forEach((s,i)=>{const p=joint(rig,anim,s).multiplyScalar(scale);lines.attributes.position.setXYZ(i,p.x,p.y,p.z);});
      lines.attributes.position.needsUpdate=true;
    }
    renderer.setScissor(clipX,0,clipW,height);
    renderer.setViewport(x,0,w,height);
    renderer.render(scene,camera);
  }
  let current,currentPhase;
  function render(motion,phase){
    if(!custom)return;
    const close=view.shot==='head'&&(detailed(params)||(view.mode!=='single'&&detailed(pinOptions)));
    if(width!==canvas.clientWidth||height!==canvas.clientHeight||fine!==close)size(close);
    current=motion;currentPhase=phase;
    for(const {mats} of Object.values(bases))mats[1].wireframe=view.wire;
    for(const face of faces)face.mat.wireframe=face.cloth.wireframe=view.wire;
    bones.visible=dots.visible=view.bones;
    renderer.setScissorTest(true);
    const mid=Math.floor(width/2), compare=view.mode==='compare', ref=pinned||custom;
    if(view.mode!=='single')draw(ref,0,compare?mid:width,0,mid);
    const x=view.mode==='single'?0:mid;
    draw(custom,compare?mid:0,compare?width-mid:width,x,width-x);
    renderer.setScissorTest(false);
  }
  return {use,make,pin,render,view,referenceCount:()=>pinned.geometry.index.count/3};
}
