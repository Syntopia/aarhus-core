// The town keeps its own agents, routes and animation clocks in both modes.
// The worker only builds clothes and geometry. Both rigs share their sampled
// motion across every person, and reuse the textures already on the card.
import * as T from 'three';
import { POSE } from '../people.js';
import { BIKE } from '../bicycle-plan.js';
import { OWNER, N } from '../limp-plan.js';
import { FADE } from '../fade.js';
import { bases, finishes } from './variations.js';
import { materials } from './person.js';
import { complexion } from './complexion.js';
import { textile } from './fabric.js';
import { blink, eyelids, glance } from './blink.js';
import { hairPool, phoneHair } from './hair-motion.js';
import { seatSkirt } from './top.js';
import { clearHips, restHands } from './clearance.js';
import { lean } from '../lean.js';

let serial = 0;
const forward = new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0), Math.PI/2);
const turn = new T.Matrix4().makeRotationFromQuaternion(forward);
const parts = Array.from({length:N}, () => new T.Matrix4());
const rotation = new T.Quaternion(), offset = new T.Vector3();

// Beyond the five shared seated poses each original actor has only a subset
// of the full library. Use the clip name to recover the right frame.
const frameMaps = new WeakMap();
function frameMap(c, rig) {
  if (frameMaps.has(c)) return frameMaps.get(c);
  const map = Uint16Array.from({ length:c.joints.length / 48 }, (_,i) => i);
  for (const clip of c.clips) {
    for (let i=0; i<clip.n; i++) map[clip.at+i] = rig.tracks[clip.id].at+i;
  }
  frameMaps.set(c,map);
  return map;
}

function prepare(rig) {
  rig.lids=eyelids(rig.names);
  rig.owner = rig.names.map(name => OWNER[name.replace(/Finger.*/, 'Hand').replace(/Toe.*/, 'Foot')] ?? 0);
  const v = k => new T.Vector3().fromArray(rig.phone,k);
  rig.held = Array.from({length:rig.phone.length/9}, (_,i) => {
    const y = v(9*i+3), z = v(9*i+6);
    return new T.Matrix4().makeBasis(new T.Vector3().crossVectors(y,z),y,z).setPosition(v(9*i));
  });
  return rig;
}

function animate(p, c, a, pose, phase) {
  const {rig,mesh} = p, {frames,stride} = rig, map = frameMap(c,rig);
  const own = pose === 'walk' || pose === 'sit';
  let [at,n] = POSE[pose];
  if (own && a.pBase != null) { at = a.pBase; n = a.pN; phase = a.pPh; }
  phase ??= 0;
  const t = (phase-Math.floor(phase))*n, i = Math.floor(t), w = t-i;
  const left = map[at+i]*stride, right = map[at+(i+1)%n]*stride;
  const mix = own && a.pMix || 0, to = mix ? map[a.pTo]*stride : 0;
  const bones = mesh.skeleton.bones;
  for (let j=0; j<bones.length; j++) {
    const e = bones[j].matrixWorld.elements;
    for (let h=0; h<16; h++) {
      const k = j*16+h, v = frames[left+k]*(1-w)+frames[right+k]*w;
      e[h] = mix ? v+(frames[to+k]-v)*mix : v;
    }
  }
  if(pose==='sit'&&rig.guides){
    const lap=rig.tracks.sit2;
    const here=left/stride-lap.at, there=to/stride-lap.at;
    restHands(rig.guides,bones,p.o,(here>=0&&here<lap.n?1-mix:0)+(there>=0&&there<lap.n?mix:0));
  }
}

function create(data, rig, maps, cloth, light) {
  const {o,index,attributes,groups,skirt} = data;
  const geometry = new T.BufferGeometry();
  geometry.setIndex(new T.BufferAttribute(index,1));
  for (const [k,args] of Object.entries(attributes)) geometry.setAttribute(k,new T.BufferAttribute(...args));
  geometry.groups = groups;
  geometry.userData.skirt = skirt;
  geometry.userData.seat = data.seat;
  geometry.userData.hair = data.hair;
  const mats = materials(rig,o,cloth,[maps[bases[o.gender]][0].map,maps[finishes[o.finish]][1].map]);
  const gaze=complexion(mats[2])(o);
  const near = groups.at(-1).start + groups.at(-1).count;
  const far = [{ start:near, count:index.length-near, materialIndex:mats.length }];
  const plain = new T.MeshStandardMaterial({vertexColors:true, roughness:.88, side:T.DoubleSide});
  plain.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec3 farTint;\n'+shader.vertexShader.replace('#include <color_vertex>','vColor.xyz=farTint;');
  };
  mats.push(plain);
  const gone = {value:0}, steer = {value:0};
  mats.forEach((m,i) => {
    const patch = m.onBeforeCompile;
    m.customProgramCacheKey = () => 'population'+i;
    m.onBeforeCompile = shader => {
      patch(shader);
      Object.assign(shader.uniforms,{ gone, steer, unit:{value:rig.unit} });
      shader.fragmentShader = 'uniform float gone;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\n'+FADE('gone'));
      shader.vertexShader = 'uniform float steer,unit;\n'+BIKE.STEERED+'\n'+shader.vertexShader.replace('#include <skinning_vertex>',`
        #include <skinning_vertex>
        if (steer != 0.) {
          vec3 p=transformed.zyx*vec3(1.,1.,-1.)*unit;
          float weight=(1.-smoothstep(.12,.46,length(vec3(p.xy-vec2(${BIKE.grip[0]},${BIKE.grip[1]}),abs(p.z)-${BIKE.grip[2]}))))*smoothstep(.86,1.,p.y);
          transformed=mix(p,steered(p,steer,1.),weight).zyx*vec3(-1.,1.,1.)/unit;
        }`);
    };
  });
  const mesh = new T.SkinnedMesh(geometry,mats);
  mesh.bind(new T.Skeleton(rig.names.map(() => new T.Bone())),new T.Matrix4());
  mesh.bindMode = T.DetachedBindMode;
  mesh.visible = false; // a request can finish after the viewer has moved on
  mesh.frustumCulled = false; // already culled by life or visitors
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0,90,0),130);
  if (light) { mesh.receiveShadow = true; light(mesh); }
  return {mesh,rig,o,gone,steer,gaze,near:groups,far};
}

function release(p) {
  p.mesh.removeFromParent();
  p.mesh.skeleton.dispose();
  p.mesh.geometry.dispose();
  for (const m of p.mesh.material) m.dispose();
}

// Hire the worker and order n strangers nobody has met yet. The page does
// this first of all, so they are sewn while the town is being built.
export function hire(n = 0) {
  const worker = new Worker(new URL('./population-work.js',import.meta.url),{type:'module'});
  const ids = Array.from({length:n}, () => ++serial), mail = [];
  let done;
  const filled = new Promise(ok => { done = ok; });
  const post = data => { mail.push(data); if (data.error || mail.length === n+3) done(); }; // two rigs, a word that they are ready, and everybody
  worker.onmessage = ({data}) => post(data);
  worker.onerror = e => post({error:e.message || 'The worker could not start'});
  for (const id of ids) worker.postMessage(id);
  return { worker, ids, mail, filled };
}

export function population(cast, light, fail, { worker, ids, mail } = hire()) {
  const maps = Object.fromEntries(cast.map(c => [c.name,c.mesh.material]));
  const rigs = {}, cloth = textile(), cache = new Map(), pending = new Map();
  const active = new WeakMap(), requests = [], hair = hairPool();
  let current, elapsed;
  // stock: people sewn ahead who belong to nobody yet. Whoever comes into view
  // for the first time takes one, so there is nothing to wait for.
  const stock = [], ordered = new Set(ids), ROOM = lean.on ? 8 : 24, MOST = lean.on ? 72 : 144;
  let waiting = 0, made = 0;
  let ready = false, disposed = false, tick = 0;
  worker.onerror = e => { if (!disposed) fail(e.error || Error(e.message)); };
  const hear = ({data}) => {
    if (disposed) return;
    try {
      if (data.error) throw Error(data.error);
      if (data.rig) { rigs[data.rig.gender] = prepare(data.rig); return; }
      if (data.ready) { ready = true; return; }
      if (ordered.delete(data.id)) { stock.push(data); return; }
      const street = pending.get(data.id);
      pending.delete(data.id);
      dress(data,street);
    } catch (e) { fail(e); }
  };
  worker.onmessage = hear;
  function dress(data,street) {
    const p = create(data,rigs[data.o.gender],maps,cloth,street && light);
    p.street = street;
    p.last = tick;
    cache.set(data.id,p);
    return p;
  }
  // Somebody new. Take one from the stock, a few in each picture, or else one
  // whose owner has left: after a jump the whole street is new at once.
  function meet(a,street) {
    if (stock.length) {
      if (tick > 1 && made >= 4) return;
      made++;
      const data = stock.shift();
      a.figureId = data.id;
      return dress(data,street);
    }
    if (ordered.size) return;
    for (const [id,p] of cache) if (p.owner && p.owner.figureId !== id && p.street === street && tick-p.last > 5) {
      a.figureId = id;
      return p;
    }
    a.figureId = ++serial;
  }

  function begin(group) {
    tick++;
    let list = active.get(group);
    if (!list) active.set(group,list=[]);
    current = group;
    const time = performance.now();
    elapsed = (time - (list.time ?? time)) / 1000;
    list.time = time;
    for (const m of list) m.visible = false;
    list.length = 0;
  }
  function lookup(group,a,d,street) {
    if (!ready) return;
    const p = a.figureId === undefined ? meet(a,street) : cache.get(a.figureId), id = a.figureId;
    if (!p) {
      waiting++;
      a.awaited = true;
      if (id !== undefined && pending.size < 4 && !pending.has(id)) requests.push({id,d,street});
      return;
    }
    p.owner = a;
    // Nobody appears at once. Who was missed comes in grain by grain.
    if (a.awaited) { a.awaited = false; p.since = performance.now(); }
    const {mesh} = p;
    if (mesh.parent !== group) group.add(mesh);
    mesh.visible = true;
    // A little hysteresis avoids switching the same silhouette back and
    // forth when the camera and a pedestrian move at similar speeds.
    if (d > 27) mesh.geometry.groups = p.far;
    else if (d < 24) mesh.geometry.groups = p.near;
    mesh.castShadow = street && d < 36 && !(a.gone > .4);
    active.get(group).push(mesh);
    p.last = tick;
    return p;
  }
  function end() {
    hair.finish(current,elapsed);
    // Limit both outstanding work and the number of GPU uploads per frame.
    // Re-evaluate the queue each frame, so a jump across town costs no backlog.
    requests.sort((a,b) => a.d-b.d);
    for (const {id,street} of requests) {
      if (pending.size >= 4) break;
      if (pending.has(id)) continue;
      pending.set(id,street);
      worker.postMessage(id);
    }
    requests.length = 0;
    // Refill the stock only while nobody in view is waiting.
    if (ready && !waiting && !pending.size && ordered.size < 2 && stock.length+ordered.size < ROOM) {
      ordered.add(++serial);
      worker.postMessage(serial);
    }
    waiting = made = 0;
    if (cache.size > MOST) {
      for (const [id,p] of cache) {
        if (p.mesh.visible || tick-p.last < 6) continue;
        release(p);
        cache.delete(id);
        if (cache.size <= MOST/1.2) break;
      }
    }
  }
  function draw(group,a,c,pose,phase,x,y,z,q,d,street=true) {
    const p = lookup(group,a,d,street);
    if (!p) return;
    const {mesh,rig} = p, rides = pose === 'ride' || pose === 'foot', sits = rides || pose === 'sit';
    seatSkirt(mesh.geometry,sits,rides);
    p.size = sits ? 1 : p.o.height;
    mesh.position.set(x,y,z);
    mesh.quaternion.copy(q).multiply(forward);
    mesh.scale.setScalar(rig.unit*p.size);
    p.gone.value = Math.max(a.gone || 0, p.since ? 1-(performance.now()-p.since)/450 : 0);
    p.steer.value = rides ? T.MathUtils.clamp(a.steer || 0,-.5,.5) : 0;
    animate(p,c,a,pose,phase);
    if(pose==='walk'||pose==='hold')clearHips(rig.guides,mesh.skeleton.bones,p.o,pose==='hold');
    if(d<9){
      const time=active.get(group).time*.001;
      blink(mesh.skeleton.bones,rig.lids,time,a.figureId,p.o);
      glance(p.gaze,p.o,(time+a.figureId*.73)/(5.3+.29*(a.figureId%7)));
    }
    phoneHair(mesh,pose==='walk'&&a.pBase!=null&&!!a.pClip?.held&&!a.pNew);
    hair.offer(mesh,d);
    return p;
  }
  function fallen(group,a,c,f) {
    const p = lookup(group,a,0,true);
    if (!p) return false;
    const {mesh,rig} = p, scale = rig.unit*f.size;
    phoneHair(mesh,false);
    mesh.position.fromArray(f.bones);
    mesh.scale.setScalar(scale);
    mesh.quaternion.identity();
    p.gone.value = p.steer.value = 0;
    // The physics bodies are centred in the impact pose, in metres. Convert
    // their new transforms back into the rig's local centimetres near the hips.
    for (let j=0; j<N; j++) {
      rotation.fromArray(f.bones,7*j+3);
      offset.fromArray(f.body[j].c).applyQuaternion(rotation).negate();
      offset.x += f.bones[7*j]-mesh.position.x;
      offset.y += f.bones[7*j+1]-mesh.position.y;
      offset.z += f.bones[7*j+2]-mesh.position.z;
      parts[j].makeRotationFromQuaternion(rotation).multiply(turn).setPosition(offset.divideScalar(scale));
    }
    const start = frameMap(c,rig)[f.frame]*rig.stride;
    mesh.skeleton.bones.forEach((bone,i) => {
      bone.matrixWorld.fromArray(rig.frames,start+16*i).premultiply(parts[rig.owner[i]]);
    });
    return true;
  }
  function dispose() {
    disposed = true;
    worker.terminate();
    for (const p of cache.values()) release(p);
    cache.clear();
    stock.length = 0;
    cloth.dispose();
  }
  for (const data of mail.splice(0)) hear({data});
  return {begin,draw,fallen,end,dispose,busy:() => pending.size > 0,height:a => cache.get(a.figureId)?.size};
}
