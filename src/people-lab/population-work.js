import { loadMotion, motionLibrary } from './rig.js';
import { template } from './mesh.js';
import { generate } from './person.js';
import { individual, distanceMesh } from './individual.js';
import { armGuides } from './clearance.js';

const bases = {};
const failed = e => postMessage({ error: e.message || String(e) });
async function start() {
  const poses = motionLibrary();
  await Promise.all(['male', 'female'].map(async gender => {
    const rig = await loadMotion(gender, poses);
    bases[gender] = { rig, source: template(rig) };
    const { names, frames, tracks, unit, stride, grip, phone, wristPlane } = rig;
    postMessage({ rig: { gender, names, frames, tracks, unit, stride, grip, phone, wristPlane, guides:armGuides(rig) } }, [frames.buffer]);
  }));
  postMessage({ ready: true });
}

// Orders may come before the rigs are ready. They wait their turn.
self.onmessage = async ({ data: id }) => {
  await rigged;
  try {
    const o = individual(id), { rig, source } = bases[o.gender];
    const g = generate(rig, source, o);
    const { index, tint } = distanceMesh(g), attributes = {farTint:[tint,3,true]};
    const transfer = [index.buffer,tint.buffer];
    for (const [key, a] of Object.entries(g.attributes)) {
      attributes[key] = [a.array, a.itemSize, a.normalized];
      transfer.push(a.array.buffer);
    }
    postMessage({ id, o, index, attributes, groups: g.groups, skirt: g.userData.skirt, seat: g.userData.seat, hair: g.userData.hair }, transfer);
  } catch (e) { failed(e); }
};
const rigged = start().catch(failed);
