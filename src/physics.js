// Things that fall over. Rapier runs in a worker (physics-work.js) that knows only what lies near the player; here is settled what that is, and what moves is drawn.
// A thing is part of the town's own crowds until something hits it. Then its place there is emptied, and it is drawn by itself until it is out of sight again.
import { beat } from './dents.js';
import * as THREE from 'three';
import { MOVABLE, RACK } from './movable.js';
import { apart } from './movable-shapes.js';
import { LIE } from './limp.js';
const N = 32, REACH = 30, KEEP = 52; // cells to a square of ground; metres within which things are known, and beyond which they are forgotten
export function physics({ scene, world, city, grid, S, phone, alive, stops }) {
  const { cells: map, CELL, X0, Y0 } = grid, SIDE = N * CELL, MOST = phone ? 90 : 180, out = { on: false, contacts: [], blows: [], stats: {}, loose: 0, awake: 0 }, pieces = [], pools = new Map();
  let work = null, busy = false, asked = 0, falls = 0, saved = 0, add = [], drop = [], gone = [], ground = [], dirty = new Set();
  const cells = new Map(), key = (x, y) => Math.floor(x / 16) + ',' + Math.floor(y / 16), put = (m, k, v) => { m.has(k) ? m.get(k).push(v) : m.set(k, [v]); }; for (const t of MOVABLE) put(cells, key(t.x, t.y), t);
  const shy = new Set(), known = new Set(), loose = new Set(), moving = new Set(), have = new Map(); let mid = null, near = [], posts = null;

  // ---------- drawing what is loose: one crowd for each kind of piece, which grows when it is full ----------
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), big = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), colour = new THREE.Color(), nothing = new THREE.Matrix4().makeScale(0, 0, 0);
  const grow = (pool, room) => { const old = pool.meshes; pool.room = room; pool.meshes = pool.draw.map(([geo, mat, tinted, flat], i) => { const m = new THREE.InstancedMesh(geo, mat, room); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = !flat; m.receiveShadow = true; m.name = 'loose'; if (tinted) m.setColorAt(0, colour.set('#fff')); if (old) { m.instanceMatrix.array.set(old[i].instanceMatrix.array); if (tinted) m.instanceColor.array.set(old[i].instanceColor.array); scene.remove(old[i]); old[i].dispose(); } m.count = pool.used.length; scene.add(m); return m; }); };
  const pool = kind => { let p = pools.get(kind); if (!p) { p = { draw: kind.draw(), used: [], meshes: null }; pools.set(kind, p); grow(p, 12); } return p; };
  const place = o => { if (o.of.own) { o.of.own.pose(o, o.p, o.q); return; } const p = o.pool; m4.compose(v.set(o.p[0], o.p[1], o.p[2]), q.set(o.q[0], o.q[1], o.q[2], o.q[3]), o.of.scale ? big.setScalar(o.of.scale) : one); p.meshes.forEach((m, i) => { m.setMatrixAt(o.slot, m4); if (p.draw[i][2]) { m.setColorAt(o.slot, colour.set(o.of.tint || '#fff')); m.instanceColor.needsUpdate = true; } }); dirty.add(p); };
  const draw = o => { if (o.of.own) return place(o); const p = o.pool = pool(o.kind); if (p.used.length === p.room) grow(p, p.room * 2); o.slot = p.used.length; p.used.push(o); for (const m of p.meshes) m.count = p.used.length; place(o); };
  const undraw = o => { if (o.of.own) return; const p = o.pool, last = p.used.pop(); if (last !== o) { last.slot = o.slot; p.used[o.slot] = last; place(last); } for (const m of p.meshes) m.count = p.used.length; o.pool = null; };

  // ---------- things coming and going ----------
  const home = (t, k, o) => { o.limbs = null; o.off = false; const [x, z, a] = k.at, c = Math.cos(t.a), s = Math.sin(t.a), h = t.a + a; o.p = [t.x + c * x + s * z, t.z, -t.y - s * x + c * z]; const e = t.heavy ? world.slope(t.x, t.y, h, 2.6, t.agent ? t.agent.up : t.up) / 2 || 0 : 0; o.q = [Math.sin(h / 2) * Math.sin(e), Math.sin(h / 2) * Math.cos(e), Math.cos(h / 2) * Math.sin(e), Math.cos(h / 2) * Math.cos(e)]; return o; };
  const learn = t => { t.parts ||= t.pieces.map(k => { const o = home(t, k, { of: t, kind: k, id: pieces.length }); pieces.push(o); return o; }); for (const o of t.parts) if (!o.off) add.push([o.id, o.kind.shape, ...o.p, ...o.q, ...t.v || [0, 0], !t.loose && !t.agent, !!t.firm, o.kind.joints, t.spin]); t.v = null; t.held = true; known.add(t); };
  const leave = id => { add = add.filter(e => e[0] !== id); drop.push(id); }; // what is still waiting to be sent must not arrive after it is gone
  const forget = t => { for (const o of t.parts) { leave(o.id); moving.delete(o); o.rest = null; } known.delete(t); if (!t.loose) t.held = false; };
  const release = t => { t.loose = true; loose.add(t); t.was = t.refs.map(([m, i]) => { const e = new THREE.Matrix4(); m.getMatrixAt(i, e); m.setMatrixAt(i, nothing); m.instanceMatrix.needsUpdate = true; return e; }); for (const o of t.parts) draw(o); };
  // back where it stood, as if somebody had tidied up
  const tidy = t => { if (known.has(t)) forget(t); t.refs.forEach(([m, i], k) => { m.setMatrixAt(i, t.was[k]); m.instanceMatrix.needsUpdate = true; }); for (const o of t.parts) { undraw(o); home(t, o.kind, o); } t.loose = t.held = false; loose.delete(t); if (t.own) { t.own.back(); unlist(t); } else calm(t); t.done?.(); };
  const unlist = t => { const i = alive.agents.wrecks.indexOf(t.wreck); if (i >= 0) alive.agents.wrecks.splice(i, 1); t.wreck = null; }, facing = r => Math.atan2(2 * (r[3] * r[1] + r[0] * r[2]), 1 - 2 * (r[1] * r[1] + r[2] * r[2]));
  const scare = (t, from) => { t.fled = true; shy.add(t); alive.flee(t, from); }, calm = t => { if (shy.delete(t)) { t.fled = false; alive.calm(t); } };
  const reset = () => { for (const t of [...loose]) tidy(t); for (const t of [...known]) forget(t); for (const t of [...shy]) calm(t); };

  // ---------- ground ----------
  const spot = b => Math.floor(((b[0] - X0) / CELL - .5) / N) + ',' + Math.floor(((b[1] - Y0) / CELL - .5) / N), square = k => { const [a, b] = k.split(',').map(Number), i0 = a * N, j0 = b * N, m = N + 1, sd = new Uint8Array(m * m), kd = new Uint8Array(m * m).fill(1); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const x = i0 + i, y = j0 + j; sd[j * m + i] = map.sdf(x, y); kd[j * m + i] = map.kind(x, y); }
    const x0 = X0 + (i0 + .5) * CELL, y0 = Y0 + (j0 + .5) * CELL, st = city.steps?.front, wide = st && st.some(p => p[0] > x0 - 6 && p[0] < x0 + SIDE + 6 && p[1] > y0 - 6 && p[1] < y0 + SIDE + 6);
    if (!posts) { posts = new Map(); for (const b of stops) if (!b[4]) put(posts, spot(b), b); }
    ground.push({ key: k, x0, y0, n: N, sd, kd, steps: !!wide, posts: (posts.get(k) || []).map(b => b.slice(0, 4)) }); have.set(k, [x0 + SIDE / 2, y0 + SIDE / 2]); };
  const under = (x, y, r, most) => { const a = Math.floor(((x - r - X0) / CELL - .5) / N), b = Math.floor(((x + r - X0) / CELL - .5) / N), c = Math.floor(((y - r - Y0) / CELL - .5) / N), d = Math.floor(((y + r - Y0) / CELL - .5) / N); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const k = i + ',' + j; if (!have.has(k)) { if (ground.length >= most) return false; square(k); } } return true; };

  const survey = d => { const x = d.x + Math.cos(d.h) * (d.v || 0) * .6, y = d.y + Math.sin(d.h) * (d.v || 0) * .6; mid = [d.x, d.y]; near = []; const a = Math.floor((x - REACH) / 16), b = Math.floor((x + REACH) / 16), c = Math.floor((y - REACH) / 16), e = Math.floor((y + REACH) / 16);
    for (let i = a; i <= b; i++) for (let j = c; j <= e; j++) for (const t of cells.get(i + ',' + j) || []) if (Math.hypot(t.x - x, t.y - y) < (t.near || REACH)) near.push(t); for (const t of loose) if (!near.includes(t) && t.parts.some(o => Math.hypot(o.p[0] - x, -o.p[2] - y) < REACH)) near.push(t);
    let full = false; for (const t of near.sort((p, r) => Math.hypot(p.x - x, p.y - y) - Math.hypot(r.x - x, r.y - y))) if (!known.has(t) && !full) { if (under(t.x, t.y, 5, 3) && (!t.loose || t.parts.every(o => under(o.p[0], -o.p[2], 1, 3)))) learn(t); else full = true; }
    for (const t of [...known]) if (!t.parts.some(o => moving.has(o)) && t.parts.every(o => Math.hypot(o.p[0] - d.x, -o.p[2] - d.y) > (t.near ? t.near + 14 : KEEP))) forget(t);
    for (const [k, p] of have) if (Math.hypot(p[0] - d.x, p[1] - d.y) > KEEP + 30 && ![...moving].some(o => Math.hypot(o.p[0] - p[0], -o.p[2] - p[1]) < SIDE + 4)) { have.delete(k); gone.push(k); } if (full) mid = null; };

  // ---------- what the worker answers ----------
  const answer = ({ data }) => { if (data.ready) { out.on = true; return; } if (data.error) return fault(data.error); busy = false; Object.assign(out.stats, { took: data.took, bodies: data.bodies, squares: data.patches }); const l = data.out; for (const [id, b] of data.limbs) if (pieces[id] && known.has(pieces[id].of)) pieces[id].limbs = b; if (data.push) { out.push = data.push; out.hard = data.hard; }
    for (const [id, x, y, z, v] of data.blows || []) {
      const o = pieces[id], t = o && !o.off && known.has(o.of) && (o.of.agent || o.of); if (!t?.harm) continue;
      const p = t.harm(), h = facing(o.q);
      const broke = beat(p, x, z, v, { time: performance.now() / 1000, r: .6, top: y > p.t.H * .85, y: Math.max(.4, Math.min(.9, y)) });
      out.blows.push([t, o.p[0] + Math.cos(h) * x + Math.sin(h) * z, -o.p[2] + Math.sin(h) * x - Math.cos(h) * z, v, broke.has('glass')]);
      if (t.type) t.dark = p.lamps;
    }
    if (data.contacts) for (const [id, impulse] of data.contacts) {
      const o = pieces[id];
      if (!o || o.off || !known.has(o.of)) continue;
      const shape = o.kind.shape;
      const kind = o.of.heavy ? 'car' : shape === 'walker' ? 'person' : shape === 'bike' || shape === 'rider' ? 'bike' : null;
      if (!kind) continue;
      // Approximate closing speed from the impulse and effective mass (kg).
      const mass = o.of.heavy ? 625 : shape === 'bike' ? 15 : 65;
      out.contacts.push([kind, impulse / mass, o.p[0], -o.p[2], o.of.agent || o.of]);
    }
    for (let i = 0; i < l.length; i += 9) { const o = pieces[l[i]]; if (!o || o.off || !known.has(o.of)) continue; const first = !o.of.loose; if (first) { /* woken but not moved: still part of the town */ const now = l.subarray(i + 1, i + 8), w = [...o.p, ...o.q], off = Math.hypot(now[0] - w[0], now[1] - w[1], now[2] - w[2]), turn = Math.abs(now[3] * w[3] + now[4] * w[4] + now[5] * w[5] + now[6] * w[6]); if (off < .02 && turn > .9999) continue; release(o.of); } if (l[i + 8]) o.still ||= performance.now(); else o.still = 0; o.p = [l[i + 1], l[i + 2], l[i + 3]]; o.q = [l[i + 4], l[i + 5], l[i + 6], l[i + 7]]; l[i + 8] ? moving.delete(o) : moving.add(o); { const now = performance.now(), dt = Math.max(.008, Math.min(.1, (now - (o.seen || 0)) / 1000)); o.v = o.was ? [(o.p[0] - o.was[0]) / dt, -(o.p[2] - o.was[2]) / dt] : [0, 0]; o.was = o.p; o.seen = now; } place(o); if (o.of.heavy && !o.of.agent) { const w = o.of.wreck ||= (w => (alive.agents.wrecks.push(w), w))({ p: 1, type: 'parked', up: !!o.of.up, item: o.of }); w.x = o.p[0]; w.y = -o.p[2]; w.h = facing(o.q); } if (o.of.agent?.fall && o.kind.shape !== 'bike') o.of.agent.fall.still = !!l[i + 8]; if (!o.of.own && (first || !o.of.fled)) { const h = home(o.of, o.kind, {}).p; if (Math.hypot(o.p[0] - h[0], o.p[2] - h[2]) > .1) scare(o.of, mid || [o.of.x, o.of.y]); } } };
  // The worker has failed or does not answer: everything goes back to its place, cars are solid the simple way again, and a new worker starts with nothing. After the third time it stays off
  const fault = why => { console.warn('Physics stopped:', why); work?.terminate(); work = null; out.on = busy = false; RACK.held = false; reset(); for (const p of dirty) for (const m of p.meshes) m.instanceMatrix.needsUpdate = true; dirty.clear(); add = []; drop = []; gone = []; ground = []; near = []; have.clear(); moving.clear(); mid = null; saved = settling = out.loose = out.awake = 0; out.push = out.hard = null; out.contacts.length = out.blows.length = 0; if (++falls < 3) setTimeout(load, 2000 * falls); };
  const load = () => { if (work) return; const w = work = new Worker(new URL('./physics-work.js', import.meta.url), { type: 'module' }); work.onmessage = e => { if (work === w) answer(e); }; work.onerror = e => { if (work === w) fault(e.message || 'could not start'); }; work.postMessage({ start: { hills: city.hills, cell: CELL, cars: Object.fromEntries(Object.entries(alive.types).map(([k, c]) => [k, c.t])) } }); };
  const ball = new THREE.Sphere(new THREE.Vector3(), 2.2), cone = new THREE.Frustum(), pv = new THREE.Matrix4(); let clean = 0, settling = 0;
  const seen = (x, y, z, e) => { ball.center.set(x, y + 1, z); return cone.intersectsSphere(ball); };
  // Is somebody in the traffic about to be hit? Two rectangles, a moment ahead: [x, y, heading, half length, half width, speed east, speed north]
  const boxOf = a => { if (!a.type) return [a.x, a.y, a.h, .24, .24, 0, 0]; const t = a.type === 'bike' ? null : alive.types[a.type].t, C = Math.cos(a.h), S = Math.sin(a.h); return [a.x, a.y, a.h, t ? t.L / 2 : .9, t ? t.W / 2 : .3, C * a.v, S * a.v]; };
  const collide = d => { const who = []; if (d && Math.abs(d.v) > .2) { const C = Math.cos(d.h), S = Math.sin(d.h); who.push([d.x, d.y, d.h, (d.ride?.half ?? 1.95) + .15, (d.ride?.wide ?? .83) + .07, C * d.v - S * (d.side || 0), S * d.v + C * (d.side || 0), !!d.up]); } for (const o of moving) if (o.of.heavy && o.v && Math.hypot(...o.v) > 1.5) who.push([o.p[0], -o.p[2], facing(o.q), o.of.heavy.L / 2, o.of.heavy.W / 2, o.v[0], o.v[1], !!o.of.agent?.up]);
    if (who.length) for (const l of [alive.agents.cars, alive.agents.bikes, alive.agents.walkers, alive.agents.standers, alive.agents.sitters]) for (const a of l) { if (a.hit && (a.type || !a.fall?.done) || a.fresh || !a.p && (a.type || a.away || a.sp && !a.hit || a.gone > .5)) continue; for (const w of who) { if (Math.abs(a.x - w[0]) > 12 || Math.abs(a.y - w[1]) > 12 || !!a.up !== w[7] && world.both(a.x, a.y)) continue; const b = boxOf(a), x = w[5] - b[5], y = w[6] - b[6]; if (Math.hypot(x, y) < .25 || [0, .025, .05].every(s => apart(w, b, b[0] - w[0] - x * s, b[1] - w[1] - y * s))) continue; under(a.x, a.y, 5, 99); const t = alive.strike(a); if (t.parts) for (const o of t.parts) { home(t, o.kind, o); o.rest = null; o.still = 0; } learn(t); release(t); t.parts.forEach(o => moving.add(o)); break; } } };
  // who can drive on does so; the rest waits until nobody looks
  const recover = () => { for (const t of [...loose]) { const a = t.agent; if (a && (t.heavy || !a.type) && t.parts[0].still && performance.now() - t.parts[0].still > 1200 && alive.resume(a)) { forget(t); t.loose = t.held = false; loose.delete(t); } } };
  // d: who pushes, or null (from the air, on the tour, indoors).
  function tick(dt, d, type, camera) {
    RACK.held = out.on && !!S.physics; if (!out.on) return; if (!S.physics) { if (loose.size || known.size) reset(); if (!add.length && !drop.length) return; d = null; }
    if (d && (!mid || Math.hypot(d.x - mid[0], d.y - mid[1]) > 3)) survey(d);
    listed(); if (type === 'car') collide(d); else if (moving.size) collide(null);
    if ((clean -= dt) < 0) { clean = .5; recover(); cone.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); const e = camera.position, at = t => Math.hypot(t.x - e.x, t.y + e.z); let n = 0; for (const t of loose) n += t.parts.length; out.loose = n;
      for (const t of [...loose].sort((a, b) => at(b) - at(a))) { const far = Math.min(at(t), ...t.parts.map(o => Math.hypot(o.p[0] - e.x, o.p[2] - e.z))), hidden = !seen(t.x, t.z, -t.y) && t.parts.every(o => !seen(...o.p)); if (far > 140 || hidden && (far > 60 || n > MOST && far > 12)) { n -= t.parts.length; tidy(t); } } for (const t of [...shy]) if (!t.loose && at(t) > 30 && !seen(t.x, t.z, -t.y)) calm(t); }
    // who gets up is no longer a body that lies there
    for (const t of loose) if (t.agent?.fall?.t > LIE) for (const o of t.parts) if (!o.off && o.limbs) { o.off = true; leave(o.id); moving.delete(o); }
    out.awake = moving.size; saved = Math.min(.1, saved + dt);
    for (const o of moving) under(o.p[0], -o.p[2], 7, 4); // the ground goes with what flies
    const close = moving.size || d && near.some(t => { const r = 2.05 + (d.ride?.half ?? 1.95) + Math.abs(d.v || 0) * .35; return t.loose ? t.parts.some(o => Math.hypot(o.p[0] - d.x, -o.p[2] - d.y) < r) : Math.hypot(t.x - d.x, t.y - d.y) < r; }), news = add.length || drop.length || ground.length || gone.length;
    if (type === 'car' && d && Math.abs(d.v) > 1.5) for (const t of near) if (!t.fled && known.has(t) && Math.hypot(t.x - d.x, t.y - d.y) < 4 + (d.ride?.half ?? 2)) { const ex = t.x - d.x, ey = t.y - d.y, c = Math.cos(d.h) * Math.sign(d.v), s = Math.sin(d.h) * Math.sign(d.v), u = ex * c + ey * s; const l = d.ride?.half ?? 1.95; if (u > -.65 - l && u < .85 + l + Math.abs(d.v) * .45 && Math.abs(ey * c - ex * s) < 1.27 + (d.ride?.wide ?? .83)) scare(t, [d.x, d.y]); }
    for (const p of dirty) for (const m of p.meshes) m.instanceMatrix.needsUpdate = true; dirty.clear();
    settling = news ? .2 : settling - dt;
    if (busy && (asked += dt) > 5) return fault('no answer'); if (busy || !close && settling < 0) { if (!close) saved = 0; return; }
    const others = []; if (loose.size) for (const a of alive.agents.cars) if (a.p && !a.hit && Math.hypot(a.x - camera.position.x, a.y + camera.position.z) < 60 && [...loose].some(t => t.parts.some(o => Math.hypot(o.p[0] - a.x, -o.p[2] - a.y) < 9))) { const t = alive.types[a.type].t; a.pid ??= ++count; others.push([a.pid, a.x, world.lift(a.x, a.y, a.up), -a.y, a.h, t.L / 2, t.W / 2, a.type === 'bus' ? 3 : 1.5]); }
    busy = true; asked = 0; work.postMessage({ dt: Math.max(.004, saved), player: d && { kind: type, car: d.ride?.type, at: [d.x, world.height(d.x, d.y, d.up), -d.y, d.h] }, movers: others, add, drop, gone, ground }, ground.flatMap(g => [g.sd.buffer, g.kd.buffer])); saved = 0; add = []; drop = []; gone = []; ground = [];
  }
  // what the hits took from the pusher's speed since last asked: [east, south]
  const taken = () => { const p = out.push; out.push = null; return p; };
  // what a car can run into: the traffic, and the parked cars near by where they are now
  let ring = []; const solid = () => out.on && S.physics ? ring : alive.agents.cars, listed = () => { ring = alive.agents.cars.slice(); for (const t of near) if (t.heavy && t.held && !t.agent && t.parts) { const o = t.parts[0]; ring.push({ p: 1, type: 'parked', target: t, x: o.p[0], y: -o.p[2], h: facing(o.q), up: !!t.up, soft: t.heavy.L / 2 }); } };
  // loose things and posts of the outer town come and go with their tile (wards.js)
  const cut = (m, k, v) => { const l = m.get(k), i = l ? l.indexOf(v) : -1; if (i < 0) return; l.splice(i, 1); if (!l.length) m.delete(k); };
  out.add = (items, block) => { for (const t of items) put(cells, key(t.x, t.y), t); if (posts) for (const b of block) if (!b[4]) put(posts, spot(b), b); };
  out.remove = (items, block) => { for (const t of items) { if (t.loose) tidy(t); else if (known.has(t)) forget(t); cut(cells, key(t.x, t.y), t); } if (posts) for (const b of block) if (!b[4]) cut(posts, spot(b), b); };
  // a post that breaks off (posts.js): from now on it is a loose thing, tilted as it was bent and on its way already
  out.able = () => out.on && !!S.physics; out.tidy = tidy;
  out.snap = t => { under(t.x, t.y, 5, 99); if (!t.parts) { t.parts = t.pieces.map(k => { const o = { of: t, kind: k, id: pieces.length }; pieces.push(o); return o; }); } for (const o of t.parts) { home(t, o.kind, o); o.rest = null; o.still = 0; o.was = null; o.p[0] += t.off[0]; o.p[2] -= t.off[1]; const [a, b, c, d] = t.tilt, [x, y, z, w] = o.q; o.q = [d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x, d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z]; } t.loose = true; learn(t); release(t); for (const o of t.parts) moving.add(o); };
  // a post is there no longer, or again: the square of ground it stands in is sent anew
  out.redo = (b, on) => { if (!posts) return; const k = spot(b); if (on) { if (!posts.get(k)?.includes(b)) put(posts, k, b); } else cut(posts, k, b); ground = ground.filter(g => g.key !== k); if (have.delete(k)) gone.push(k); };
  let count = 0; return Object.assign(out, { solid, load, tick, taken, reset, cells, things(add) { for (const o of moving) if (o.of.own) { const t = o.of.heavy; if (!t && !o.of.agent) add(o, o.p[0], o.p[1] - .3, -o.p[2], 0, .8, .8, 1.6); else if (!o.of.agent) add(o, o.p[0], o.p[1], -o.p[2], facing(o.q), t.L / 2 + .06, t.W / 2 + .14, t.H + .3); else if (o.kind.shape === 'rider' || o.kind.shape === 'walker') o.limbs ? add(o, o.limbs[0], o.limbs[1] - 1, -o.limbs[2], 0, 1.3, 1.3, 2.2, 1) : add(o, o.p[0], o.p[1] - .2, -o.p[2], 0, 1.8, 1.8, 2, 1); } else if (o.pool) { const r = o.r ??= Math.max(...o.pool.draw.map(([g]) => { if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere.radius + g.boundingSphere.center.length() * .5; })); add(o, o.p[0], o.p[1] - r * .4, -o.p[2], 0, r, r, r * 1.6, 1); } } });
}
