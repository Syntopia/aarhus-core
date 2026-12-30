// Lamp posts, traffic lights, trees, bus shelters and sheds that give way to the car. The sums are in crash.js, what flies afterwards is in physics.js; here is what one sees.
// They are drawn with the rest of the town until something bends them. Then each gets a shape of its own, bent at the foot. What breaks off leaves a stump, and stands again once nobody looks.
import * as THREE from 'three';
import { settle, flung } from './crash.js';
import { piece } from './movable.js';
import { rise } from './levels.js';
import { KERB } from './ground.js';
const LOW = .5, Y = new THREE.Vector3(0, 1, 0), nothing = new THREE.Matrix4().makeScale(0, 0, 0);
// one thing that gives way, at x, y, turned by a and drawn `size` times as large. refs: [mesh, number] in the crowds of the town; make: () => [[shape, material, colour]] for its own. Goes last in what the car can hit: [x, y, r, , , this]
export const yields = (kind, x, y, a, size, refs, make) => ({ kind, x, y, a, size, refs, make, bx: 0, by: 0, used: 0, wob: 0, wobV: 0, was: null, own: null, item: null, light: null, blocks: [] });
export function posts({ scene, falling, hits, lamps, signals }) {
  const live = new Set(), cone = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 4), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(); let clean = 0;
  const foot = p => KERB + (p.raised ??= rise(p.x, p.y)), home = p => new THREE.Matrix4().compose(new THREE.Vector3(p.x, foot(p), -p.y), q.setFromAxisAngle(Y, p.a), v.setScalar(p.size));
  const take = p => { live.add(p); p.was = p.refs.map(([m, i]) => { const e = new THREE.Matrix4(); m.getMatrixAt(i, e); m.setMatrixAt(i, nothing); m.instanceMatrix.needsUpdate = true; return e; });
    p.own = p.make().map(([geo, mat, tint]) => { const g = p.kind.stiff || p.kind.wood ? geo : geo.clone(), m = new THREE.InstancedMesh(g, mat, 1); m.setMatrixAt(0, home(p)); if (tint) m.setColorAt(0, new THREE.Color(tint)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'bent'; if (g !== geo) { m.flat = geo; } scene.add(m); return m; }); };
  const clear = p => { for (const m of p.own || []) { scene.remove(m); if (m.flat) m.geometry.dispose(); m.dispose(); } p.own = null; };
  // bent by the angle `lean` towards (dx, dy): upright below, then a short bend, then straight on. Trees tilt on their roots
  const pose = (p, lean, dx, dy) => { const c = Math.cos(p.a), s = Math.sin(p.a), ux = dx * c + dy * s, uz = -(dy * c - dx * s); // the way it leans, in its own axes
    for (const m of p.own) { if (!m.flat) { m4.copy(home(p)); if (p.kind.stiff) m4.setPosition(p.x + p.bx, foot(p), -p.y - p.by); else m4.premultiply(new THREE.Matrix4().makeTranslation(-p.x, -foot(p), p.y)).premultiply(new THREE.Matrix4().makeRotationAxis(v.set(-dy, 0, -dx).normalize(), lean)).premultiply(new THREE.Matrix4().makeTranslation(p.x, foot(p), -p.y)); m.setMatrixAt(0, m4); m.instanceMatrix.needsUpdate = true; continue; }
      const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, P0 = m.flat.attributes.position, N0 = m.flat.attributes.normal; for (let i = 0; i < P.count; i++) { const x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i), k = Math.min(1, Math.max(0, y / .45)), a = lean * k, o = p.kind.hoop ? 0 : x * ux + z * uz; // along the bend its middle line runs as an arc
        const l = Math.min(y, .45), arc = lean > 1e-4 ? [.45 / lean * (1 - Math.cos(lean * l / .45)), .45 / lean * Math.sin(lean * l / .45)] : [0, l], far = Math.max(0, y - .45), f = arc[0] + far * Math.sin(lean) + o * (Math.cos(a) - 1), h = arc[1] + far * Math.cos(lean) - o * Math.sin(a) + Math.min(0, y) ; P.setXYZ(i, x + ux * f, h, z + uz * f);
        const nx = N0.getX(i), ny = N0.getY(i), nz = N0.getZ(i), no = nx * ux + nz * uz, f2 = no * (Math.cos(a) - 1) + ny * Math.sin(a); N.setXYZ(i, nx + ux * f2, ny * Math.cos(a) - no * Math.sin(a), nz + uz * f2); }
      P.needsUpdate = N.needsUpdate = true; } };
  const signal = p => p.kind.shape === 'light' || p.kind.shape === 'man', show = p => { const l = Math.hypot(p.bx, p.by); if (p.flatT !== undefined) return; const lean = Math.max(0, Math.atan(l / LOW) * (p.kind.wood ? .55 : 1) + p.wob), dx = l ? p.bx / l : 1, dy = l ? p.by / l : 0; pose(p, lean, dx, dy); if (signal(p)) signals.bend(p.x, p.y, lean, dx, dy); };
  const dark = (p, off) => { if (p.kind.shape === 'lamp') { p.light ||= lamps.find(l => Math.hypot(l[0] - p.x, l[1] - p.y) < .3) || null; if (p.light) { p.full ??= p.light[3] ?? 1; p.light[3] = off ? 0 : p.full; } } else if (signal(p)) signals.dead(p.x, p.y, off); };
  // as if somebody had been and repaired it
  const mend = p => { if (!live.delete(p)) return; clear(p); p.refs.forEach(([m, i], k) => { m.setMatrixAt(i, p.was[k]); m.instanceMatrix.needsUpdate = true; }); if (p.stump) { scene.remove(p.stump); p.stump.geometry.dispose(); p.stump.dispose(); p.stump = null; } if (p.broken) { hits.add(p.blocks); for (const b of p.blocks) falling.redo(b, true); } dark(p, false); p.bx = p.by = p.used = p.wob = p.wobV = 0; p.broken = false; p.flatT = undefined; };
  const WOOD = new THREE.MeshStandardMaterial({ color: '#b99a6d', roughness: .9 }), STEEL = new THREE.MeshStandardMaterial({ color: '#4a5150', roughness: .6, metalness: .3 });
  const out = { live,
    // the car leans on it: speed is what it lost in this moment
    press(p, hit) { if (!p.own) take(p); if (!p.dim && !p.kind.stiff && !p.kind.wood && !signal(p) && Math.hypot(p.bx, p.by) > .12) { p.dim = true; dark(p, true); } p.wobV += Math.min(.8, hit * .12); show(p); },
    // it breaks off. vx, vy: how fast the car goes
    snap(p, vx, vy) { if (!p.own) take(p); p.broken = true; const V = Math.hypot(vx, vy), K = p.kind, dx = V ? vx / V : 1, dy = V ? vy / V : 0; hits.remove(p.blocks, true); for (const b of p.blocks) falling.redo(b, false); dark(p, true);
      if (!K.stiff) { const r = K.wood ? K.tall / 70 : K.thin || .085, g = new THREE.CylinderGeometry(r * .94, r, .16, 9); /* one for each leg */ p.stump = new THREE.InstancedMesh(g, K.wood ? WOOD : STEEL, K.hoop ? p.blocks.length : 1); for (let i = 0; i < p.stump.count; i++) { const [x, y] = K.hoop ? p.blocks[i] : [p.x, p.y]; p.stump.setMatrixAt(i, m4.makeRotationFromEuler(new THREE.Euler(.05, x, .06)).setPosition(x, foot(p) + (K.hoop ? -.02 : .07), -y)); } p.stump.frustumCulled = false; p.stump.castShadow = p.stump.receiveShadow = true; scene.add(p.stump); }
      if (!falling.able()) { p.flatT = 0; p.dir = [dx, dy]; p.start = Math.atan(Math.hypot(p.bx, p.by) / LOW) * (K.wood ? .55 : 1); return; } // without the physics it simply falls over
      clear(p); const [speed, turn] = K.stiff ? [V * .55, 0] : flung(V, K.tall), l = Math.hypot(p.bx, p.by), lean = K.stiff ? 0 : Math.atan(l / LOW) * (K.wood ? .4 : .7), ax = l ? [-p.by / l, 0, -p.bx / l] : [0, 0, 1];
      p.draw ||= p.make().filter(e => !e[3]).map(([g, m, t]) => [g, m, t ? 1 : 0]); p.shape ||= piece(K.shape, () => p.draw);
      const t = p.item ||= { x: p.x, y: p.y, a: p.a, z: foot(p) + .1, pieces: [p.shape], refs: [], scale: p.size, tint: p.make().find(e => e[2])?.[2], done: () => mend(p) }; t.tilt = [...ax.map(k => k * Math.sin(lean / 2)), Math.cos(lean / 2)]; t.v = [dx * speed, -dy * speed]; /* the foot goes ahead, so it falls back over the car */ t.off = [p.bx, p.by]; t.spin = [dy * turn, K.stiff ? (Math.random() - .5) * 2 : 0, dx * turn]; falling.snap(t); },
    // the tile it stands in goes away
    forget(blocks) { for (const b of blocks) { const p = b[5]; if (p && live.has(p)) p.item?.loose ? falling.tidy(p.item) : mend(p); } },
    tick(dt, camera, car) {
      for (const p of live) { if (p.broken && !p.own) continue; if (p.touched && !p.near && !p.broken && Math.hypot(p.x + p.bx - car.x, p.y + p.by - car.y) > 2.7) { settle(p); show(p); } p.near = false; if (p.flatT !== undefined && p.flatT < 1) { p.flatT = Math.min(1, p.flatT + dt * (.35 + p.flatT * 2.6)); if (p.kind.stiff) continue; pose(p, p.start + (1.53 - p.start) * p.flatT ** 2, ...p.dir); continue; }
        if (p.own && !p.broken && !p.kind.stiff && (Math.abs(p.wob) > .002 || Math.abs(p.wobV) > .02)) { const n = Math.ceil(dt / .01), t = dt / n; for (let i = 0; i < n; i++) { p.wobV += (-p.wob * 160 - p.wobV * 2.4) * t; p.wob += p.wobV * t; } show(p); } }
      if ((clean -= dt) > 0) return; clean = .5; if (!live.size) return; cone.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); for (const p of [...live]) { if (p.item?.loose) continue; const far = Math.hypot(p.x - camera.position.x, p.y + camera.position.z); ball.center.set(p.x, foot(p) + 2.5, -p.y); if (far > 140 || far > 60 && !cone.intersectsSphere(ball)) { mend(p); p.dim = false; } } } };
  return out;
}
