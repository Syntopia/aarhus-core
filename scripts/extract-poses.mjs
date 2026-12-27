// Short loops of people standing, talking, phoning and sitting, read from Mixamo clips in data/mixamo (see data/README.md) into public/people/poses.bin.
// Only turned bones at a few moments a second are kept, no Mixamo file is shipped. Run: node scripts/extract-poses.mjs
import fs from 'node:fs'; import zlib from 'node:zlib';
globalThis.window = globalThis; globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, style: {} }) };
const THREE = await import('three'), { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
const ROOT = new URL('../', import.meta.url).pathname;
// name: [file, frames, frames a second (0: the whole clip once round), most the hips may travel in the loop, pick (the n-th best place in a long clip)]
const CLIPS = { // "Pacing And Talking On A Phone" never stands still for long enough, so it is not used
  breathe: ['Breathing Idle', 10, 0], neutral: ['Neutral Idle', 10, 0], happy: ['Happy Idle', 10, 0], sad: ['Sad Idle', 8, 0],
  talk: ['Talking', 26, 0], talk2: ['Talking (1)', 18, 0], argue: ['Standing Arguing', 26, 5], secret: ['Telling A Secret', 28, 3.2], yell: ['Yelling', 22, 4.6],
  phone: ['Talking On Phone', 20, 4], music: ['Listening To Music', 18, 0],
  sit1: ['Sitting Talking', 22, 4.4, 0], sit2: ['Sitting Talking', 22, 4.4, 1], sit3: ['Sitting Talking', 22, 4.4, 2], sit4: ['Sitting Talking', 22, 4.4, 3],
};
const side = s => ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot'].map(n => s + n), BONES = ['Hips', 'Spine1', 'Spine2', 'Neck', 'Head', ...side('Left'), ...side('Right')];
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), read = {}, head = [], blocks = [];
function open(file) {
  if (read[file]) return read[file]; const b = fs.readFileSync(`${ROOT}data/mixamo/${file}.fbx`), root = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''), by = {};
  root.traverse(o => { const m = /^mixamorig\d*:?(\w+)$/.exec(o.name); if (m) by[m[1]] ??= o; }); root.updateMatrixWorld(true); const rest = BONES.map(n => by[n].getWorldQuaternion(Q()).invert()), at0 = by.Hips.getWorldPosition(V()), leg = by.LeftUpLeg.getWorldPosition(V()).y - by.LeftFoot.getWorldPosition(V()).y;
  const mixer = new THREE.AnimationMixer(root), clip = root.animations[0], act = mixer.clipAction(clip); act.play();
  const at = t => { act.time = Math.max(0, Math.min(clip.duration - 1e-4, t)); mixer.update(0); root.updateMatrixWorld(true); return { q: BONES.map((n, i) => by[n].getWorldQuaternion(Q()).multiply(rest[i])), p: by.Hips.getWorldPosition(V()).sub(at0).divideScalar(leg) }; };
  return read[file] = { at, long: clip.duration };
}
const far = (a, b) => a.q.reduce((s, q, i) => s + q.angleTo(b.q[i]) ** 2, 0) + 40 * ((a.p.x - b.p.x) ** 2 + (a.p.z - b.p.z) ** 2);
for (const [name, [file, n, rate, nth = 0]] of Object.entries(CLIPS)) {
  const { at, long } = open(file), len = rate ? n / rate : long, fade = rate ? .9 : .35, S = 12; let from = 0;
  if (rate) { // where in the clip does a loop close best, without walking off?
    const all = Array.from({ length: Math.floor(long * S) }, (_, i) => at(i / S)), cost = []; for (let i = Math.ceil(fade * S); i + len * S + 1 < all.length; i++) { const w = all.slice(i, Math.round(i + len * S) + 1), X = w.map(f => f.p.x), Z = w.map(f => f.p.z), walk = Math.max(...X) - Math.min(...X) + Math.max(...Z) - Math.min(...Z); let c = 0; for (let k = 0; k < fade * S; k += 2) c += far(all[i - k], all[Math.round(i + len * S) - k]); cost.push([c + 60 * walk * walk, i / S, walk]); }
    cost.sort((a, b) => a[0] - b[0]); const picks = []; for (const c of cost) if (picks.every(p => Math.abs(p[1] - c[1]) > len * .8)) picks.push(c); from = picks[Math.min(nth, picks.length - 1)][1]; console.log(name, 'from', from.toFixed(1), 'cost', picks[Math.min(nth, picks.length - 1)].map(v => v.toFixed(2)).join(' '));
  }
  const F = Array.from({ length: n }, (_, i) => { const t = len * i / n, f = at(from + t), k = rate ? (t - (len - fade)) / fade : 0; if (k > 0) { const g = at(from + t - len), e = k * k * (3 - 2 * k); f.q.forEach((q, j) => q.slerp(g.q[j], e)); f.p.lerp(g.p, e); } return f; });
  // turned so that hips and head face +z on average, hips over the middle
  const d = V(); for (const f of F) { const w = V().set(0, 0, 1).applyQuaternion(f.q[0]); d.x += w.x; d.z += w.z; w.set(0, 0, 1).applyQuaternion(f.q[4]); d.x += w.x; d.z += w.z; } const back = Q().setFromAxisAngle(V().set(0, 1, 0), -Math.atan2(d.x, d.z)), mid = F.reduce((s, f) => s.add(f.p), V()).divideScalar(n);
  const out = new Int16Array(n * (3 + BONES.length * 4)); let o = 0, step = 0; F.forEach((f, i) => { const p = f.p.clone(); p.x -= mid.x; p.z -= mid.z; p.applyQuaternion(back); for (const v of p.toArray()) out[o++] = Math.round(v * 16384); for (const q of f.q) for (const v of q.clone().premultiply(back).normalize().toArray()) out[o++] = Math.round(v * 32767); step = Math.max(step, Math.sqrt(far(f, F[(i + 1) % n]))); });
  head.push([name, n, +len.toFixed(2)]); blocks.push(Buffer.from(out.buffer)); console.log(name.padEnd(8), n, 'frames', len.toFixed(1), 's, turned', (Math.atan2(d.x, d.z) * 57.3).toFixed(0) + '°, seam', Math.sqrt(far(F[n - 1], F[0])).toFixed(2), 'largest step', step.toFixed(2));
}
// a line of JSON, padded to an even length, then the numbers
let line = JSON.stringify(head) + '\n'; if (line.length % 2) line = ' ' + line; const all = zlib.gzipSync(Buffer.concat([Buffer.from(line), ...blocks]), { level: 9 }); fs.writeFileSync(ROOT + 'public/people/poses.bin', all); console.log(all.length, 'bytes');
