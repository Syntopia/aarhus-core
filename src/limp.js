// People who have been hit: their bodies are bent as the physics says (physics-work.js), and afterwards they get up by way of a crouch.
import * as THREE from 'three';
import { bodyOf, N } from './limp-plan.js';
const ROOM = 24, LIE = 2.4, BEND = 1.05, STAND = .9; export const UP = LIE + BEND + STAND; // seconds: lying, up on the feet, upright
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = v3(0, 1, 0), ease = x => x * x * (3 - 2 * x), clamp = x => Math.max(0, Math.min(1, x));
// the crouch, as the direction of each part: pelvis, chest, head, then arm and forearm twice, thigh and shin twice
const CROUCH = [[.45, .85, 0], [.62, .78, 0], [.35, .93, 0], [.5, -.85, -.12], [.85, -.4, 0], [.5, -.85, .12], [.85, -.4, 0], [.86, -.42, -.16], [-.5, -.86, 0], [.86, -.42, .16], [-.5, -.86, 0]].map(d => v3(...d).normalize());
export function limpFolk() {
  const data = new Float32Array(N * 3 * 4 * ROOM), table = new THREE.DataTexture(data, N * 3, ROOM, THREE.RGBAFormat, THREE.FloatType); table.needsUpdate = true;
  const kinds = new Map(), group = new THREE.Group(); let used = 0; const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = v3();
  // made once all have arrived; light: gives a material the town's light, warm: has the shaders made before anybody falls
  const make = (cast, light, warm) => { for (const c of cast) if (c.limp && !kinds.has(c)) { const k = c.limp(table); light(k.m); group.add(k.m); k.m.visible = false; kinds.set(c, k); warm(k.m); } };
  const begin = () => { used = 0; for (const k of kinds.values()) k.m.count = 0; };
  // f: the fall: bones (a place and a turn for each part), body (bodyOf), frame, size
  const draw = (c, f) => { const k = kinds.get(c); if (!k || used >= ROOM) return false; const line = used++, o = line * N * 12; for (let i = 0; i < N; i++) { const b = i * 7, p = o + i * 12, B = f.bones, m = f.body[i].c; data.set([B[b], B[b + 1], B[b + 2], f.size, B[b + 3], B[b + 4], B[b + 5], B[b + 6], m[0], m[1], m[2], f.frame], p); } k.line.setX(k.m.count++, line); return true; };
  const end = () => { if (used) table.needsUpdate = true; for (const k of kinds.values()) if (k.m.visible = k.m.count > 0) k.line.needsUpdate = true; };
  const way = p => v3(p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]).normalize();
  // getting up: every part turns on its own, and hangs where the one it belongs to has come. The lowest point stays on the ground
  const rise = (f, stand, ground) => { const P = f.body;
    if (!f.from) { const B = f.bones, turn = P.map((_, i) => new THREE.Quaternion(B[i * 7 + 3], B[i * 7 + 4], B[i * 7 + 5], B[i * 7 + 6])), u = v3(0, 1, 0).applyQuaternion(turn[0]), back = v3(1, 0, 0).applyQuaternion(turn[0]).y > 0 ? -1 : 1, flat = Math.hypot(u.x, u.z), w = flat > .3 ? u.multiplyScalar(back) : v3(1, 0, 0).applyQuaternion(turn[0]), h = Math.atan2(-w.z, w.x); // from the back one sits up towards the feet, from the belly one rises towards the head
      const yaw = new THREE.Quaternion().setFromAxisAngle(Y, h), to = dirs => P.map((p, i) => yaw.clone().multiply(new THREE.Quaternion().setFromUnitVectors(way(p), dirs[i]))); f.from = { turn, h, yaw, p: v3(B[0], B[1], B[2]), crouch: to(CROUCH), stand: to(stand.map(way)) }; f.bones = Float32Array.from(B); }
    const F = f.from, t = f.t - LIE, a = ease(clamp(t / BEND)), b = ease(clamp((t - BEND) / STAND)), at = [], turns = []; let low = 1e9;
    P.forEach((p, i) => { const r = q.copy(F.turn[i]).slerp(F.crouch[i], a).slerp(F.stand[i], b).clone(); turns.push(r); const arm = (from, to) => v.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]).applyQuaternion(r); if (p.up === undefined) at.push(v3()); else { const o = P[p.up], j = v3(p.at[0] - o.c[0], p.at[1] - o.c[1], p.at[2] - o.c[2]).applyQuaternion(turns[p.up]).add(at[p.up]); at.push(j.add(arm(p.at, p.c))); } for (const e of [p.a, p.b]) low = Math.min(low, at[i].y + arm(p.c, e).y - p.r * (i > 6 ? .9 : 1)); });
    // the feet of the standing pose end where the walk begins
    const c = stand[0].c, sole = Math.min(...stand.map(p => Math.min(p.a[1], p.b[1]) - p.r * .9)), high = ground - low + sole * b, y = F.p.y + (high - F.p.y) * ease(clamp(t / .5)); at.forEach((p, i) => f.bones.set([F.p.x + p.x, y + p.y, F.p.z + p.z, turns[i].x, turns[i].y, turns[i].z, turns[i].w], i * 7));
    if (f.t >= UP) { v.set(...c).applyQuaternion(F.yaw); f.p = [F.p.x - v.x, ground, F.p.z - v.z]; q2.copy(F.yaw); f.r = [q2.x, q2.y, q2.z, q2.w]; f.done = true; } };
  return { group, make, begin, draw, end, rise, bodyOf };
}
export { LIE };
