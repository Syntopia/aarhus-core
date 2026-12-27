// The physics, in a worker of its own (Rapier). It knows only what lies near the player: pieces of ground and walls, and things that can be pushed.
// physics.js sends what is new and where the player is, and gets back where the moving things are. Axes as three.js: x east, y up, z = -north.
import * as bg from '@dimforge/rapier3d/rapier_wasm3d_bg.js';
import * as R from '@dimforge/rapier3d';
import file from '@dimforge/rapier3d/rapier_wasm3d_bg.wasm?url';
import { lift, both, deckDist, setHills } from './levels.js';
import { bodyOf, WEIGHT, N as LIMBS } from './limp-plan.js';
import { FEET, SHAPES, WEIGHTS, apart, carShape, treeShape } from './movable-shapes.js';
const KERB = .12, LOOSE = 0x00020017, FIXED = 0x0004001a, RAIL = 0x0004000a, STOP = 0x00040010, PUSHER = 0x0001000a, SHOVE = 0x00010010, CAR = 0x0010001f, RIDER = 0x00080015; // who they are, and whom they touch. A rider does not touch the bike. Cars have their own railings (STOP) and their own shape of whoever pushes them (SHOVE), both too tall to climb
let world = null, cell = .5; const patches = new Map(), bodies = new Map(), movers = new Map(), awake = new Set(), last = new Map(); let me = null, events;
const ready = (async () => {
  const from = fetch(file), into = { './rapier_wasm3d_bg.js': bg }; let made; try { made = await WebAssembly.instantiateStreaming(from, into); } catch { made = await WebAssembly.instantiate(await (await fetch(file)).arrayBuffer(), into); }
  bg.__wbg_set_wasm(made.instance.exports); made.instance.exports.__wbindgen_start?.(); world = new R.World({ x: 0, y: -9.81, z: 0 }); events = new R.EventQueue(true); postMessage({ ready: true });
})().catch(e => postMessage({ error: String(e?.message || e) }));

// ---------- ground and walls: squares of N cells ----------
// where the car cannot go, the map says how far it is to the edge (below 128: beyond it). Water is such a place too, but there things fall in
const wetTop = z => z > 1 ? z - .4 : -2.05;
function patch({ key, x0, y0, n, sd, kd, steps, posts }) {
  const m = n + 1, at = (i, j) => j * m + i, X = i => x0 + i * cell, Y = j => y0 + j * cell, low = new Float32Array(m * m), over = new Uint8Array(m * m), high = new Float32Array(m * m), rail = new Float32Array(m * m); let deck = false;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const q = at(i, j), x = X(i), y = Y(j), k = kd[q], z = lift(x, y, false); low[q] = k === 2 ? steps ? Math.max(-3.3, z - .15 - Math.max(0, 128 - sd[q]) / 16 * .5) : z > 1 ? z - 1 : -3.3 : z + (k === 0 ? 0 : k === 4 ? KERB * .6 : KERB); if (both(x, y)) { deck = true; over[q] = 1; high[q] = lift(x, y, true) + KERB; } rail[q] = 9; }
  if (deck) for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) rail[at(i, j)] = deckDist(X(i), Y(j));
  const RV = [], RI = [];
  const body = world.createRigidBody(R.RigidBodyDesc.fixed()), add = (d, group = FIXED) => world.createCollider(d.setCollisionGroups(group).setFriction(.8).setRestitution(.1), body), L = n * cell;
  const h = new Float32Array(m * m); for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) h[i * m + (n - j)] = low[at(i, j)]; // columns run east, rows south
  add(R.ColliderDesc.heightfield(n, n, h, { x: L, y: 1, z: L }).setTranslation(x0 + L / 2, 0, -(y0 + L / 2)));
  const V = [], I = [], quad = (a, b, c, d) => { const k = V.length / 3; V.push(...a, ...b, ...c, ...d); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  // the line where the field f passes 0, cell by cell
  const line = (f, each) => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(([a, b]) => f(at(a, b))); if (v.every(w => w > 0) || v.every(w => w <= 0)) continue; const p = []; for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4]; if (a > 0 !== b > 0) { const t = a / (a - b), s = c[e], q = c[(e + 1) % 4]; p.push([X(s[0] + (q[0] - s[0]) * t), Y(s[1] + (q[1] - s[1]) * t)]); } } for (let e = 0; e + 1 < p.length; e += 2) each(p[e], p[e + 1], c.map(([a, b]) => at(a, b)), v); } };
  line(q => sd[q] - 128 + .01, (a, b, c, v) => { if (c.some((q, e) => v[e] <= 0 && kd[q] === 2)) return; const z = Math.min(...c.map(q => low[q])) - .5, top = c.some(q => over[q]) ? Math.min(...c.filter(q => over[q]).map(q => high[q])) - .4 : z + 6.5; quad([a[0], z, -a[1]], [b[0], z, -b[1]], [b[0], top, -b[1]], [a[0], top, -a[1]]); });
  if (deck) { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; if (c.every(q => over[q])) quad([X(i), high[c[0]], -Y(j)], [X(i + 1), high[c[1]], -Y(j)], [X(i + 1), high[c[2]], -Y(j + 1)], [X(i), high[c[3]], -Y(j + 1)]); }
    line(q => rail[q], (a, b, c, v) => { const o = c.filter(q => over[q]); if (!o.length) return; const z = Math.min(...o.map(q => high[q])) - .2; const k = RV.length / 3; RV.push(a[0], z, -a[1], b[0], z, -b[1], b[0], z + 1.3, -b[1], a[0], z + 1.3, -a[1]); RI.push(k, k + 1, k + 2, k, k + 2, k + 3);
      const gx = v[1] + v[2] - v[0] - v[3], gy = v[2] + v[3] - v[0] - v[1], g = Math.hypot(gx, gy) || 1, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), t = Math.atan2(dy, dx) / 2; if (l > .02) add(R.ColliderDesc.cuboid(l / 2 + .04, 1.7, .4).setTranslation((a[0] + b[0]) / 2 - gx / g * .4, z + 1.7, -(a[1] + b[1]) / 2 + gy / g * .4).setRotation({ x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }), STOP).setFriction(.3); }); }
  if (I.length) add(R.ColliderDesc.trimesh(new Float32Array(V), new Uint32Array(I))); if (RI.length) add(R.ColliderDesc.trimesh(new Float32Array(RV), new Uint32Array(RI)), RAIL);
  for (const [x, y, r, up] of posts) { const t = r > .3 ? 1 : 4; add(R.ColliderDesc.cylinder(t / 2, r).setTranslation(x, lift(x, y, up === undefined ? up : !!up /* 0 means below: the trains under the bridges */) + t / 2, -y)); }
  patches.set(key, { body, x0, y0, m, kd, steps, low });
}
const wet = (x, z) => { for (const p of patches.values()) { const i = Math.round((x - p.x0) / cell), j = Math.round((-z - p.y0) / cell); if (i >= 0 && j >= 0 && i < p.m && j < p.m) return p.kd[j * p.m + i] === 2 ? wetTop(lift(x, -z, false)) : -1e3; } return -1e3; };

// who is run over must not be pressed through the ground: up again, if the middle of the body is below it
const above = b => { const c = b.worldCom(); for (const p of patches.values()) { const u = (c.x - p.x0) / cell, w = (-c.z - p.y0) / cell, i = Math.floor(u), j = Math.floor(w); if (i < 0 || j < 0 || i >= p.m - 1 || j >= p.m - 1) continue; const k = j * p.m + i, z = Math.min(p.low[k], p.low[k + 1], p.low[k + p.m], p.low[k + p.m + 1]); if (c.y < z - .02) { const t = b.translation(), v = b.linvel(); b.setTranslation({ x: t.x, y: t.y + z - c.y + .18, z: t.z }, true); b.setLinvel({ x: v.x * .5, y: 0, z: v.z * .5 }, true); } return; } };
// does it rest against somebody who may drive off? Then it must not fall asleep, or it would hang in the air afterwards
const others = new Set(), leans = b => { let yes = false; for (let i = 0; i < b.numColliders() && !yes; i++) world.contactPairsWith(b.collider(i), c => { const p = c.parent(); if (p && (p === me?.body || others.has(p.handle) || p.handle === me?.body.handle)) yes = true; }); return yes; };
// ---------- things ----------
const make = ([kind, ...p]) => kind === 'ball' ? R.ColliderDesc.ball(p[0]).setTranslation(...p.slice(1, 4)) : kind === 'box' ? R.ColliderDesc.cuboid(...p.slice(0, 3)).setTranslation(...p.slice(3, 6)) : kind === 'cyl' ? R.ColliderDesc.cylinder(p[0], p[1]).setTranslation(...p.slice(2, 5)) : R.ColliderDesc.cone(p[0], p[1]).setTranslation(...p.slice(2, 5));
// Somebody made of flesh: eleven parts hung together. The first, the pelvis, stands for the whole towards the page
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, xyz = ([x, y, z]) => ({ x, y, z }), turnBy = (q, v) => { const u = [q.x, q.y, q.z], t = cross(u, v).map((c, i) => c + q.w * v[i]), w = cross(u, t); return v.map((c, i) => c + 2 * w[i]); };
const ANG = [3, 4, 5];
function limp(id, shape, at, q, v, joints) {
  const P = bodyOf(joints), all = P.map((p, k) => { const o = turnBy(q, p.c), body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(at[0] + o[0], at[1] + o[1], at[2] + o[2]).setRotation(q).setLinvel(v[0], 0, v[1]).setLinearDamping(.1).setAngularDamping(k < 3 ? 1.6 : 2.4).setCcdEnabled(true)), d = sub(p.b, p.a), l = Math.hypot(...d), u = unit(d), w = 1 + u[1], t = w < 1e-4 ? [1, 0, 0, 0] : [u[2], 0, -u[0], w], n = Math.hypot(...t); // a capsule stands up; it is turned to lie along the bone
    const c = world.createCollider(R.ColliderDesc.capsule(Math.max(.01, l / 2 - p.r * (k > 2 ? .2 : .55)), p.r).setRotation({ x: t[0] / n, y: t[1] / n, z: t[2] / n, w: t[3] / n }).setMass(p.m).setFriction(.75).setRestitution(.04).setCollisionGroups(RIDER), body); c.p = p; body.limb = k; body.figure = id; return body; });
  P.forEach((p, k) => { if (p.up === undefined) return; const o = P[p.up], a = xyz(sub(p.at, o.c)), b = xyz(sub(p.at, p.c)), raw = (j, i, lo, hi) => j.rawSet.jointSetLimits(j.handle, ANG[i], Math.min(-.02, lo), Math.max(.02, hi)); let j;
    if (k === 4 || k === 6 || k === 8 || k === 10) { // elbows and knees bend one way only
      const u = unit(sub(o.b, o.a)), f = unit(sub(p.b, p.a)); let ax = cross(u, f); const s = Math.hypot(...ax), natural = [0, 0, k > 6 ? -1 : 1]; ax = s > .2 && dot(ax, natural) > 0 ? unit(ax) : natural; const now = Math.max(0, Math.atan2(dot(cross(u, f), ax), dot(u, f))); j = world.createImpulseJoint(R.JointData.revolute(a, b, xyz(ax)), all[p.up], all[k], true); j.setLimits(Math.min(-.02, .03 - now), Math.max(.02, 2.4 - now)); j.configureMotorVelocity(0, k > 6 ? 1.6 : .35); }
    else { j = world.createImpulseJoint(R.JointData.spherical(a, b), all[p.up], all[k], true); const lean = k > 6 ? Math.atan2(p.b[0] - p.a[0], p.a[1] - p.b[1]) : 0, [x, y, z0, z1] = k === 1 ? [.4, .4, -.75, .3] : k === 2 ? [.5, .7, -.6, .55] : k > 6 ? [.5, .4, -.45 - lean, 1.8 - lean] : [1.2, .8, -.9, 1.9]; raw(j, 0, -x, x); raw(j, 1, -y, y); raw(j, 2, z0, z1); for (const i of ANG) j.rawSet.jointConfigureMotorVelocity(j.handle, i, 0, k === 1 ? 4 : k === 2 ? .6 : k > 6 ? 2 : .6); }
    j.setContactsEnabled(false); });
  const body = all[0]; Object.assign(body, { userData: id, feet: FEET[shape], soft: true, all, c0: P[0].c, age: 0, calm: 0 }); bodies.set(id, body); last.set(id, v);
}
const weight = b => b.all ? WEIGHT : b.mass(), low = b => { for (const o of b.all) for (let c = 0; c < o.numColliders(); c++) o.collider(c).setCollisionGroups(RIDER & ~0x10); };
const slower = (b, most, turn) => { const v = b.linvel(), s = Math.hypot(v.x, v.y, v.z), w = b.angvel(), t = Math.hypot(w.x, w.y, w.z); if (s > most) b.setLinvel({ x: v.x * most / s, y: v.y * most / s, z: v.z * most / s }, true); if (t > turn) b.setAngvel({ x: w.x * turn / t, y: w.y * turn / t, z: w.z * turn / t }, true); };
function thing([id, shape, x, y, z, qx, qy, qz, qw, vx, vz, still, firm, joints, spin]) { if (joints) return limp(id, shape, [x, y, z], { x: qx, y: qy, z: qz, w: qw }, [vx, vz], joints); const car = WEIGHTS[shape], form = SHAPES[shape] || treeShape(shape); const body = world.createRigidBody((still ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic()).setTranslation(x, y, z).setRotation({ x: qx, y: qy, z: qz, w: qw }).setLinearDamping(.12).setAngularDamping(car ? 1.2 : .5).setCcdEnabled(true)); if (vx || vz) { body.setLinvel({ x: vx, y: 0, z: vz }, true); last.set(id, [vx, vz]); } if (spin) { body.setAngvel(xyz(spin), true); body.torn = true; } // not asleep: Rapier would put all that are made asleep in one group, and a touch of one would wake them all
  for (const [mass, ...s] of form) { const k = world.createCollider(make(s).setMass(mass).setFriction(car ? .5 : .55).setRestitution(car ? .12 : .22).setCollisionGroups(car ? CAR : shape === 'rider' || shape === 'walker' ? RIDER : LOOSE), body); if (car) { k.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS); k.setContactForceEventThreshold(9e4); /* only a real blow, not its own weight */ } } body.userData = id; body.feet = FEET[shape] || [.4, .4]; body.big = !!car; body.soft = shape === 'rider' || shape === 'walker'; bodies.set(id, body); if (still) { body.firm = firm; const a = facing(body.rotation()); waiting.set(id, [x, -z, a, ...FEET[shape], y]); } }
// Nothing moves before it is hit: it is part of the ground until somebody is about to touch it. In the map things stand partly inside each other, and would push each other about.
// who: [x, y, heading, half length, half width, height, speed east, speed north, 1 for a car]. Only a car moves what is firm
const facing = r => Math.atan2(2 * (r.w * r.y + r.x * r.z), 1 - 2 * (r.y * r.y + r.z * r.z)), waiting = new Map();
const rouse = who => { for (const [id, t] of waiting) { const b = bodies.get(id); for (const w of who) { const dx = t[0] - w[0], dy = t[1] - w[1]; if (Math.abs(dx) > 9 || Math.abs(dy) > 9 || Math.abs(t[5] - w[5]) > 2.6 || b.firm && !w[8]) continue; if ([0, .025, .05].every(s => apart(w, t, dx - w[6] * s, dy - w[7] * s))) continue; b.setBodyType(R.RigidBodyType.Dynamic, true); b.recomputeMassPropertiesFromColliders(); waiting.delete(id); break; } } };
// The player is a body of the right weight that is sent along the player's own way at every step. What the collisions take from its speed is handed back
const SIZES = { of: {}, /* the types: at the start */ car: { mass: 1250, parts: [['box', 2.02, .34, .84, 0, .55, 0], ['box', 1.1, .32, .74, -.45, 1.15, 0]] }, foot: { mass: 78, parts: [['cyl', .82, .24, 0, .86, 0]] } };
function player(d) {
  if (me && (!d || d.kind !== me.kind || d.car !== me.car)) { world.removeRigidBody(me.body); me = null; } if (!d) return;
  if (!me) { const s = d.kind === 'car' && SIZES.of[d.car] || SIZES[d.kind], body = world.createRigidBody(R.RigidBodyDesc.dynamic().setGravityScale(0).setCanSleep(false).enabledRotations(false, true, false).setCcdEnabled(true)); s.parts.forEach(p => world.createCollider(make(p).setMass(s.mass / s.parts.length).setFriction(.35).setCollisionGroups(PUSHER), body)); if (d.kind === 'car') world.createCollider(make(['box', s.parts[0][1], .72, s.parts[0][3], 0, .75, 0]).setMass(0).setFriction(.35).setCollisionGroups(SHOVE), body); else body.collider(0).setCollisionGroups(PUSHER | 0x10); if (d.kind === 'car') for (let i = 0; i < body.numColliders(); i++) body.collider(i).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS);
    me = { kind: d.kind, car: d.car, mass: s.mass, long: s.parts[0][1], wide: s.parts[0][3] || .24, body, was: null }; }
}
const lose = id => { const b = bodies.get(id); if (b) { const p = b.translation(); for (const o of b.all || [b]) world.removeRigidBody(o); /* what lay on it must fall */ for (const [i, o] of bodies) if (i !== id && !waiting.has(i)) { const q = o.translation(); if (Math.abs(q.x - p.x) < 7 && Math.abs(q.z - p.z) < 7) o.wakeUp(); } bodies.delete(id); waiting.delete(id); awake.delete(id); last.delete(id); } };
const turned = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// a step that fails leaves the world half done: the page is told, throws this worker away and starts another
onmessage = ({ data }) => step(data).catch(e => postMessage({ error: String(e?.message || e) }));
const step = async d => {
  if (d.start) { for (const k in d.start.cars) { SHAPES[k] = carShape(d.start.cars[k], WEIGHTS[k]); FEET[k] = [d.start.cars[k].L / 2, d.start.cars[k].W / 2]; { const t = d.start.cars[k], l = t.L / 2 - .08, w = t.W / 2 - .055, y = t.H - .06; if (k !== 'hatch') SIZES.of[k] = { mass: WEIGHTS[k], parts: t.bus ? [['box', l, (y - .3) / 2, w, 0, (y + .3) / 2, 0]] : [['box', l, .34, w, 0, .55, 0], ['box', t.L * (t.van ? .4 : .26), (y - .85) / 2, w - .1, -t.L * (t.van ? .08 : .1), (y + .85) / 2, 0]] }; } } setHills(d.start.hills); cell = d.start.cell; return; } await ready; const began = performance.now();
  for (const k of d.gone) { const p = patches.get(k); if (p) { world.removeRigidBody(p.body); patches.delete(k); } } for (const p of d.ground) patch(p);
  for (const id of d.drop) lose(id); for (const t of d.add) { lose(t[0]); thing(t); }
  player(d.player); const n = Math.max(1, Math.ceil(d.dt / .0175)), dt = d.dt / n; world.timestep = dt; let push = null, before = null, spin = 0;
  if (me) { const [x, y, z, h] = d.player.at, w = me.was, jump = !w || Math.hypot(x - w[0], y - w[1], z - w[2]) > 2.5, a = jump ? [x, y, z, h] : w; me.body.setTranslation({ x: a[0], y: a[1], z: a[2] }, true); me.body.setRotation({ x: 0, y: Math.sin(a[3] / 2), z: 0, w: Math.cos(a[3] / 2) }, true); before = { x: (x - a[0]) / d.dt, y: (y - a[1]) / d.dt, z: (z - a[2]) / d.dt }; me.body.setLinvel(before, true); spin = turned(a[3], h) / d.dt; me.body.setAngvel({ x: 0, y: spin, z: 0 }, true); me.was = [x, y, z, h]; }
  // other cars push without giving way
  const here = new Set(); for (const [id, x, y, z, h, l, w, t] of d.movers) { here.add(id); let m = movers.get(id); const q = { x: 0, y: Math.sin(h / 2), z: 0, w: Math.cos(h / 2) }; if (!m) { const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z).setRotation(q)); world.createCollider(make(['box', l, t / 2 - .1, w, 0, t / 2 + .15, 0]).setFriction(.35).setCollisionGroups(PUSHER | 0x10), body); m = { body }; movers.set(id, m); others.add(body.handle); } m.to = [x, y, z, h]; }
  for (const [id, m] of movers) if (!here.has(id)) { others.delete(m.body.handle); world.removeRigidBody(m.body); movers.delete(id); }
  for (const m of movers.values()) { const p = m.body.translation(), r = m.body.rotation(); m.from = [p.x, p.y, p.z, 2 * Math.atan2(r.y, r.w)]; }
  if (waiting.size) { const who = me ? [[me.was[0], -me.was[2], me.was[3], ...me.kind === 'car' ? [me.long + .04, me.wide + .04] : [.26, .26], me.was[1], before.x, -before.z, me.kind === 'car' && Math.hypot(before.x, before.z) > .3]] : []; for (const [, x, y, z, h, l, w] of d.movers) { const m = [...movers.values()].find(m => m.to[0] === x && m.to[2] === z); who.push([x, -z, h, l, w, y, (x - m.from[0]) / d.dt, -(z - m.from[2]) / d.dt, true]); }
    for (const id of awake) { const b = bodies.get(id), v = b.linvel(), w = b.angvel(); if (Math.hypot(v.x, v.z) < .25 && Math.hypot(w.x, w.y, w.z) < .4) continue; const c = b.worldCom(), r = b.rotation(), flat = b.big ? 0 : .12 + .5 * Math.min(1, 2 * (r.x * r.x + r.z * r.z)); who.push([c.x, -c.z, facing(r), b.feet[0] + (b.big ? 0 : .1), b.feet[1] + flat, b.translation().y, v.x, -v.z, b.big]); } if (who.length) rouse(who); }
  const given = [0, 0], hard = [0, 0, 0];
  // What a shoved car runs into, another car or a wall: where on its body, in its own axes, and how hard
  const blows = [], blow = (b, c, k, impulse) => { if (!b?.big || !b.isDynamic() || b.userData === undefined) return; const o = k.parent(); if (o && o.isDynamic() && !o.big) return; let at = null; world.contactPair(c, k, m => { if (!at && m.numSolverContacts()) at = m.solverContactPoint(0); }); if (!at) return; const t = b.translation(), q = b.rotation(), l = turnBy({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, [at.x - t.x, at.y - t.y, at.z - t.z]); if (l[1] > .28 /* not its wheels on the ground */) blows.push([b.userData, ...l, impulse / b.mass()]); };
  // The player's car reports all its contact forces. Sum the impulses across
  // its colliders, the parts of a figure and all substeps of this frame.
  let contacts;
  const contact = e => {
    const c1 = world.getCollider(e.collider1()), c2 = world.getCollider(e.collider2()), a = c1.parent(), z = c2.parent();
    if (!me || a?.handle !== me.body.handle && z?.handle !== me.body.handle) { const f = e.totalForceMagnitude() * dt; blow(a, c1, c2, f); blow(z, c2, c1, f); return; }
    if (me.kind !== 'car') return;
    const b = a.handle === me.body.handle ? z : a;
    const id = b.figure ?? b.userData;
    if (id === undefined) return;
    contacts ??= new Map();
    contacts.set(id, (contacts.get(id) || 0) + e.totalForceMagnitude() * dt);
  };
  for (let i = 1; i <= n; i++) {
    for (const m of movers.values()) { const t = i / n, a = m.from[3] + turned(m.from[3], m.to[3]) * t; m.body.setNextKinematicTranslation({ x: m.from[0] + (m.to[0] - m.from[0]) * t, y: m.from[1] + (m.to[1] - m.from[1]) * t, z: m.from[2] + (m.to[2] - m.from[2]) * t }); m.body.setNextKinematicRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }); }
    world.step(events); events.drainContactForceEvents(contact);
    world.forEachActiveRigidBody(b => { const id = b.userData; if (b.limb) { above(b); slower(b, 17, 22); return; } if (id === undefined) return; awake.add(id); above(b); if (b.torn) { const v = b.linvel(); const most = b.mass() > 180 ? 1 : 3; if (v.y > most) b.setLinvel({ x: v.x, y: most, z: v.z }, true); } /* what a car tears off goes ahead of it, not into the sky */ if (b.soft) { const r = b.rotation(); if (1 - 2 * (r.x * r.x + r.z * r.z) < .5) { b.soft = false; if (b.all) low(b); else for (let c = 0; c < b.numColliders(); c++) b.collider(c).setCollisionGroups(RIDER & ~0x10); } } /* who lies down no longer holds up a car */ const v = b.linvel(), s = Math.hypot(v.x, v.y, v.z), w = b.angvel(), t = Math.hypot(w.x, w.y, w.z); const car = b.mass() > 500, most = car ? 30 : 17; if (car && v.y > 1.6) { v.y = 1.6; b.setLinvel(v, true); } /* a car that is hit slides and may tip, but is not flung up */ if (s > most) b.setLinvel({ x: v.x * most / s, y: v.y * most / s, z: v.z * most / s }, true); if (t > 16) b.setAngvel({ x: w.x * 16 / t, y: w.y * 16 / t, z: w.z * 16 / t }, true); });
  }
  // A walker feels the whole resistance and can be stopped. A car loses the speed it has given to things, which leaves out what is only wedged between it and the ground
  if (me?.kind === 'foot') { const v = me.body.linvel(); push = [v.x - before.x, v.z - before.z]; }
  for (const id of awake) { const b = bodies.get(id), v = b.linvel(), l = last.get(id) || [0, 0]; if (me?.kind === 'car') { const w = Math.hypot(before.x, before.z) || 1, ux = before.x / w, uz = before.z / w, k = Math.max(0, (v.x - l[0]) * ux + (v.z - l[1]) * uz) * weight(b) / me.mass, to = b.mass() > 500 ? hard : given; to[0] -= ux * k; to[1] -= uz * k; } last.set(id, [v.x, v.z]); } if (me?.kind === 'car') { push = given; if (Math.hypot(...hard) > .05) hard[2] = me.body.angvel().y - spin; }
  const limbs = [], out = new Float32Array(awake.size * 9); let k = 0;
  for (const id of awake) { const b = bodies.get(id), p = b.translation(), q = b.rotation(); if (p.y < -30) { b.setLinvel({ x: 0, y: 0, z: 0 }, false); b.sleep(); } /* past all ground */ const sunk = p.y < 60 && p.y < wet(p.x, p.z); if (sunk !== !!b.sunk) { b.sunk = sunk; b.setLinearDamping(sunk ? 4 : .12); b.setAngularDamping(sunk ? 4 : b.mass() > 500 ? 1.2 : .5); } let rest = b.isSleeping(); if (rest && leans(b)) { rest = false; b.wakeUp(); }
    if (b.all) { // the page counts from the feet of the figure. Loose limbs tremble for long: who has hardly moved for a while is put to rest
      const v = b.linvel(), o = turnBy(q, b.c0); if (sunk !== !!b.damp) { b.damp = sunk; for (const l of b.all) l.setLinearDamping(sunk ? 3 : .1); } b.age += d.dt; b.calm = b.age > 1 && b.all.every(l => { const s = l.linvel(); return Math.hypot(s.x, s.y, s.z) < .22; }) ? b.calm + d.dt : 0; if (!rest && b.calm > .5 && !leans(b)) { rest = true; for (const l of b.all) l.sleep(); }
      const a = new Float32Array(LIMBS * 7); b.all.forEach((l, i) => { const t = l.translation(), r = l.rotation(); a.set([t.x, t.y, t.z, r.x, r.y, r.z, r.w], i * 7); }); limbs.push([id, a]); p.x -= o[0]; p.y -= o[1]; p.z -= o[2]; }
    out.set([id, p.x, p.y, p.z, q.x, q.y, q.z, q.w, rest ? 1 : 0], k); k += 9; if (rest) { awake.delete(id); last.delete(id); } }
  postMessage({ out, limbs, push, hard, contacts, blows, took: performance.now() - began, bodies: bodies.size, patches: patches.size }, [out.buffer]);
};
