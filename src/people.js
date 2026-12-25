// Rocketbox people. Every pose is baked into a texture once, so hundreds can be drawn as instances.
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { unpack, asset } from './unpack.js';
import { FADE } from './fade.js';
export const CAST = ['Female_Adult_01', 'Female_Adult_03', 'Female_Adult_08', 'Female_Adult_12', 'Male_Adult_01', 'Male_Adult_05', 'Male_Adult_08', 'Male_Adult_16'];
const WALK = 20, RIDE = 12, HOLD = 10, FRAMES = WALK + RIDE + 1 + HOLD, W = 2048;
export const POSE = { walk: [0, WALK], ride: [WALK, RIDE], sit: [WALK + RIDE, 1], hold: [WALK + RIDE + 1, HOLD] };
const v3 = () => new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
// Runs in a worker (build.js): reads these people and gives every one of them to done() as plain numbers and pictures
export async function bakePeople(cast, done) {
  const fbx = new FBXLoader(), clips = {};
  const files = ['f_walk_neutral_01', 'm_walk_neutral_01', 'f_sit_chair_gestic_shrug_01', 'm_sit_chair_gestic_shrug_01', ...cast], raw = Object.fromEntries(files.map(f => [f, unpack('/people/' + f + '.bin').then(r => r.arrayBuffer())])), get = async f => fbx.parse(await raw[f], ''); // all at once, opened one by one
  for (const s of ['f', 'm']) { clips[s + 'walk'] = (await get(s + '_walk_neutral_01')).animations[0]; clips[s + 'sit'] = (await get(s + '_sit_chair_gestic_shrug_01')).animations[0]; }
  for (const n of cast) done(await bake(n, await get(n), clips));
}
const bone = (root, n) => { let b; root.traverse(o => { if (!b && o.isBone && o.name.replace(/_/g, ' ') === n) b = o; }); return b; };
const wp = b => b.getWorldPosition(v3());
function turn(b, q) { const p = b.parent.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p)); b.updateMatrixWorld(true); }
function reach(a, b, c, target, pole) { // two-bone reach: a hip, b knee, c ankle
  const A = wp(a), l1 = A.distanceTo(wp(b)), l2 = wp(b).distanceTo(wp(c)), d = target.clone().sub(A), D = Math.min(d.length(), (l1 + l2) * .995); d.normalize(); const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), knee = A.clone().addScaledVector(d, x).addScaledVector(side, h);
  turn(a, new THREE.Quaternion().setFromUnitVectors(wp(b).sub(A).normalize(), knee.clone().sub(A).normalize())); const B = wp(b); turn(b, new THREE.Quaternion().setFromUnitVectors(wp(c).sub(B).normalize(), A.clone().addScaledVector(d, D).sub(B).normalize()));
}
async function bake(name, root, clips) {
  const s = name[0].toLowerCase(), meshes = []; root.updateMatrixWorld(true); root.traverse(o => o.isSkinnedMesh && meshes.push(o));
  // one index list per sheet: body, head, hair
  const sheets = [[], [], []], src = []; let total = 0;
  for (const m of meshes) { const g = m.geometry, n = g.attributes.position.count, mats = [m.material].flat(), key = new Map(), remap = new Uint32Array(n), P = g.attributes.position, U = g.attributes.uv, N = g.attributes.normal; let base = total; const pickV = []; for (let i = 0; i < n; i++) { const k = P.getX(i).toFixed(3) + P.getY(i).toFixed(3) + P.getZ(i).toFixed(3) + U.getX(i).toFixed(4) + U.getY(i).toFixed(4) + N.getX(i).toFixed(1) + N.getY(i).toFixed(1); let j = key.get(k); if (j === undefined) { j = pickV.length; pickV.push(i); key.set(k, j); } remap[i] = base + j; } total += pickV.length; src.push([m, pickV]); const idx = g.index, groups = g.groups.length ? g.groups : [{ start: 0, count: idx ? idx.count : n, materialIndex: 0 }]; for (const r of groups) { const mn = (mats[r.materialIndex]?.name || '').toLowerCase(), k = /head/.test(mn) ? 1 : /opac|hair/.test(mn) ? 2 : 0; for (let i = r.start; i < r.start + r.count; i++) sheets[k].push(remap[idx ? idx.getX(i) : i]); } }
  const rows = Math.ceil(total / W), pos = new Float32Array(W * rows * FRAMES * 4), nor = new Int8Array(W * rows * FRAMES * 4), uv = new Float32Array(total * 2); { let k = 0; for (const [m, l] of src) for (const i of l) { uv[k * 2] = m.geometry.attributes.uv.getX(i); uv[k * 2 + 1] = m.geometry.attributes.uv.getY(i); k++; } }
  const B = n => bone(root, 'Bip01 ' + n), L = B('L Thigh'), R = B('R Thigh'), pelvis = B('Pelvis'), head = B('Head'), mixer = new THREE.AnimationMixer(root); let unit = 0;
  const strip = c => { const k = c.clone(); k.tracks = k.tracks.filter(t => /Bip01/.test(t.name)); return k; }, set = (clip, t) => { mixer.stopAllAction(); const a = mixer.clipAction(strip(clip)); a.play(); mixer.setTime(0); a.time = t; mixer.update(0); root.updateMatrixWorld(true); };
  const p = v3(), q = v3(), nm = v3(), mat = new THREE.Matrix4(), tmp = new THREE.Matrix4(), skin = new THREE.Matrix4(), si = new THREE.Vector4(), sw = new THREE.Vector4();
  const write = (f, origin, fwd, place) => { // store the current pose with forward = +x, in metres
    const side = v3().crossVectors(fwd, up), k = unit; let o = f * rows * W * 4, low = 1e9; const start = o;
    for (const [m, list] of src) { const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, sk = m.skeleton; sk.update(); const wm = new THREE.Matrix4().multiplyMatrices(m.matrixWorld, m.bindMatrixInverse);
      for (const i of list) { si.fromBufferAttribute(g.attributes.skinIndex, i); sw.fromBufferAttribute(g.attributes.skinWeight, i); mat.elements.fill(0); let ws = 0; for (let c = 0; c < 4; c++) { const w = sw.getComponent(c); if (!w) continue; ws += w; const e = si.getComponent(c) * 16; for (let z = 0; z < 16; z++) mat.elements[z] += sk.boneMatrices[e + z] * w; } if (ws && Math.abs(ws - 1) > .01) for (let z = 0; z < 16; z++) mat.elements[z] /= ws; skin.multiplyMatrices(wm, tmp.multiplyMatrices(mat, m.bindMatrix));
        p.fromBufferAttribute(P, i).applyMatrix4(skin).sub(origin); nm.fromBufferAttribute(N, i).transformDirection(skin); pos[o] = p.dot(fwd) * k; pos[o + 1] = p.y * k; pos[o + 2] = p.dot(side) * k; low = Math.min(low, pos[o + 1]); nor[o] = nm.dot(fwd) * 127; nor[o + 1] = nm.y * 127; nor[o + 2] = nm.dot(side) * 127; o += 4; } }
    const dy = place === undefined ? -low : place; for (let i = start; i < o; i += 4) pos[i + 1] += dy;
  };
  const facing = () => { const d = wp(L).sub(wp(R)); d.y = 0; return d.normalize().cross(up).normalize(); };
  const walk = clips[s + 'walk']; set(walk, 0); { const h = wp(head).y - Math.min(wp(B('L Foot')).y, wp(B('R Foot')).y); unit = (s === 'f' ? 1.47 : 1.58) / h; }
  // average facing over the cycle, so hips do not swing the whole body
  const F = v3(); for (let f = 0; f < WALK; f++) { set(walk, walk.duration * f / WALK); F.add(facing()); } F.normalize(); let stride = 0;
  for (let f = 0; f < WALK; f++) { set(walk, walk.duration * f / WALK); const o = wp(pelvis); stride = Math.max(stride, Math.abs(wp(B('L Foot')).sub(wp(B('R Foot'))).dot(F)) * unit); o.y = 0; write(f, o, F); }
  // the same walk, with the right hand up in front of the chest round the handle of an umbrella
  const grip = [.23, 0, .15 * (wp(R).sub(wp(L)).dot(v3().crossVectors(F, up)) > 0 ? 1 : -1)]; for (let i = 0; i < HOLD; i++) { set(walk, walk.duration * i / HOLD); const o = wp(pelvis), side = v3().crossVectors(F, up), to = o.clone().addScaledVector(F, grip[0] / unit).addScaledVector(up, .26 / unit).addScaledVector(side, grip[2] / unit); reach(B('R UpperArm'), B('R Forearm'), B('R Hand'), to, up.clone().multiplyScalar(-1).addScaledVector(side, Math.sign(grip[2]) * .5)); grip[1] = Math.max(grip[1], 1.2); o.y = 0; write(WALK + RIDE + 1 + i, o, F); }
  const sit = clips[s + 'sit']; set(sit, 0); { const f = facing(), o = wp(pelvis); o.y = 0; write(WALK + RIDE, o, f); }
  for (let i = 0; i < RIDE; i++) { set(sit, 0); const f = facing(), side = v3().crossVectors(f, up), o = wp(pelvis), at = (x, y, z) => o.clone().addScaledVector(f, (x + .2) / unit).addScaledVector(up, (y - 1.06) / unit).addScaledVector(side, z / unit), a = -i / RIDE * 6.2832;
    turn(B('Spine'), new THREE.Quaternion().setFromAxisAngle(side, -.2)); const sL = wp(L).sub(o).dot(side) > 0 ? 1 : -1;
    for (const [n, z, ph] of [['L', sL, 0], ['R', -sL, Math.PI]]) { reach(B(n + ' Thigh'), B(n + ' Calf'), B(n + ' Foot'), at(-.07 + Math.cos(a + ph) * .165, .39 + Math.sin(a + ph) * .165, z * .1), f.clone().addScaledVector(up, .4)); reach(B(n + ' UpperArm'), B(n + ' Forearm'), B(n + ' Hand'), at(.22, 1.1, z * .28), up.clone().multiplyScalar(-1).addScaledVector(side, z * .7)); }
    write(WALK + i, o, f, 1.06); }
  const half = new Uint16Array(pos.length); for (let i = 0; i < pos.length; i++) half[i] = THREE.DataUtils.toHalfFloat(pos[i]);
  // a lighter body for the distance: corners that lie close together share one, the poses stay the same
  const low = sheets.map((l, k) => { const c = [.05, .032, .03][k], near = new Map(), at = i => { const o = (rows * W * WALK / 2 + i) * 4, key = [pos[o] / c, pos[o + 1] / c, pos[o + 2] / c, uv[i * 2] * 7, uv[i * 2 + 1] * 7].map(Math.floor).join(); near.has(key) || near.set(key, i); return near.get(key); }, out = []; for (let i = 0; i < l.length; i += 3) { const [a, b, d] = [at(l[i]), at(l[i + 1]), at(l[i + 2])]; if (a !== b && b !== d && a !== d) out.push(a, b, d); } return out; });
  const pic = async k => { try { return await createImageBitmap(await (await fetch(asset(`/people/${name}-${k}`))).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { return null; } };
  return { name, grip, stride: Math.max(.9, stride * 2), total, rows, half, nor, uv, sheets: sheets.map(l => new Uint32Array(l)), low: low.map(l => new Uint32Array(l)), pics: await Promise.all([pic('body.webp'), pic('head.webp'), sheets[2].length ? pic('hair.webp') : null]) };
}
// stands in for somebody who has not arrived yet: room for nobody, so nothing is drawn
export const nobody = () => { const m = () => ({ count: 0, instanceMatrix: {} }); return { grip: [.23, 1.2, .15], stride: 1.4, cap: 0, mesh: m(), far: m(), pose: {}, pose2: {} }; };
export function person({ name, grip, stride, total, rows, half, nor, uv, sheets, low, pics }) {
  const T = (d, ctor, type) => { const t = new THREE.DataTexture(d, W, rows * FRAMES, THREE.RGBAFormat, type); t.needsUpdate = true; if (type === THREE.ByteType) t.internalFormat = 'RGBA8_SNORM'; return t; }, join = l => { const a = new Uint32Array(l.reduce((s, v) => s + v.length, 0)); let o = 0; for (const v of l) { a.set(v, o); o += v.length; } return new THREE.BufferAttribute(a, 1); };
  const tp = T(half, 0, THREE.HalfFloatType), tn = T(nor, 0, THREE.ByteType), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(total * 3), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(join(sheets)); let st = 0; sheets.forEach((l, i) => { if (l.length) geo.addGroup(st, l.length, i); st += l.length; });
  const patch = m => { m.onBeforeCompile = sh => { sh.uniforms.tP = { value: tp }; sh.uniforms.tN = { value: tn }; sh.vertexShader = `uniform highp sampler2D tP,tN;attribute vec3 aPose;varying float vGone;\nvec4 pick(sampler2D t,float f){int i=gl_VertexID;return texelFetch(t,ivec2(i%${W},i/${W}+int(f)*${rows}),0);}\n` + sh.vertexShader.replace('#include <beginnormal_vertex>', `float fr=fract(aPose.z)*floor(aPose.y),f0=floor(fr),f1=mod(f0+1.,floor(aPose.y)),fk=fr-f0;vec3 objectNormal=normalize(mix(pick(tN,aPose.x+f0).xyz,pick(tN,aPose.x+f1).xyz,fk)+vec3(0.,1e-4,0.));`).replace('#include <begin_vertex>', `float gr=fract(aPose.z)*floor(aPose.y),g0=floor(gr),g1=mod(g0+1.,floor(aPose.y));vGone=fract(aPose.y);vec3 transformed=mix(pick(tP,aPose.x+g0).xyz,pick(tP,aPose.x+g1).xyz,gr-g0);`); sh.fragmentShader = 'varying float vGone;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${FADE('vGone')}`); }; return m; };
  const tex = p => { if (!p) return null; const t = new THREE.Texture(p); t.flipY = false; t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const [body, face, hair] = pics.map(tex);
  const mats = [new THREE.MeshStandardMaterial({ map: body, roughness: .85 }), new THREE.MeshStandardMaterial({ map: face, roughness: .7 }), new THREE.MeshStandardMaterial({ map: hair, roughness: .8, alphaTest: .4, side: THREE.DoubleSide, visible: !!hair })].map(patch);
  const cap = 60, mesh = new THREE.InstancedMesh(geo, mats, cap); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.count = 0; const pose = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); pose.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aPose', pose); mesh.customDepthMaterial = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  const g2 = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) g2.setAttribute(n, geo.attributes[n]); g2.setIndex(join(low)); st = 0; low.forEach((l, i) => { if (l.length) g2.addGroup(st, l.length, i); st += l.length; }); const far = new THREE.InstancedMesh(g2, mats, cap), pose2 = pose.clone(); g2.setAttribute('aPose', pose2); far.frustumCulled = false; far.castShadow = far.receiveShadow = true; far.count = 0; far.customDepthMaterial = mesh.customDepthMaterial;
  return { name, grip, mesh, pose, far, pose2, cap, stride, verts: total, tris: sheets.reduce((s, l) => s + l.length, 0) / 3 };
}
