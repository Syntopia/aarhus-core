// The rooms one can walk into: the cathedral (church.js) and ARoS with the Dome (aros-door.js). Nothing of an inside is fetched before somebody on foot comes near one of its doors.
// Then a worker builds it, and the open door shows it as seen from where one stands (a window into the other scene).
// Whoever steps through is moved to that scene: while inside, the town is neither moved nor drawn.
// A house: { id, name (what the report calls it), doors, spots, load() → { inn, sound }, light(inn, sky), sign(inn, p, z), tick?(inn, dt, p, z, on) }
//   a door: { at: [x, y] of the opening's middle on the wall, turn: the way in, sill: its floor, half: half its width, high, deep: how far in the wall it is, start: metres from the wall where one stands after stepping in, reach: how far before the opening it takes one }
//   inn: { scene, free(x, y, z), floor(x, y, z) in the town's metres, doors: what hides the view from outside, one per door, bright, dispose(), leaves?(p, z) }
// A ledge is a place in the open the map does not know, such as a ramp or a roof: { id, free(x, y), height(x, y), on(x, y, z, vx, vy), off?(x, y, vx, vy), way?(x, y, vx, vy) → [house, spot] or where in the street, gate?: { at, turn, half, spot }: a lift up to it, spots?, tend?(on, dt, camera, env): once per picture }
import * as THREE from 'three';
import { mood } from './look.js';

const EYE = 1.68, NEAR = 45, FAR = 160;
export const along = (d, x, y) => { const c = Math.cos(d.turn), s = Math.sin(d.turn), a = x - d.at[0], b = y - d.at[1]; return [a * c + b * s, b * c - a * s]; }; // metres in through a door, and to its left
export const back = (d, u, w) => { const c = Math.cos(d.turn), s = Math.sin(d.turn); return [d.at[0] + c * u - s * w, d.at[1] + s * u + c * w]; };

export function insides(env, houses, ledges = []) {
  const { renderer, scene, post, walker, audio, S, arrive, note, sky } = env, p = walker.p;
  let home = null, busy = 0, was = [0, 0], z = 0, kept = null, ledge = null, wanted = null;
  const veil = Object.assign(document.createElement('div'), { id: 'veil' }); veil.style.cssText = 'position:fixed;inset:0;background:#0b0806;opacity:0;pointer-events:none;transition:opacity .16s linear;z-index:1'; document.body.append(veil);
  let fade = 0; const clear = () => { veil.style.opacity = 0; busy = 0; }, through = f => { if (busy) return; busy = 1; veil.style.opacity = 1; fade = setTimeout(() => { f(); fade = setTimeout(clear, 90); }, 170); };
  // one goes somewhere else: neither a room still on its way nor a door half gone through may pull one back. The room goes on loading
  const cancel = () => { wanted = null; if (busy) { clearTimeout(fade); clear(); } };
  const grad = dist => (x, y) => { const e = .12, a = dist(x + e, y) - dist(x - e, y), b = dist(x, y + e) - dist(x, y - e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; };
  const place = (x, y, h, tilt) => { Object.assign(p, { x, y, v: 0, vx: 0, vy: 0, up: undefined }); if (h !== undefined) p.h = h; if (tilt !== undefined) p.tilt = tilt; was = [x, y]; };

  // ---------- the open door: a picture of the room behind it, taken from one's own eye ----------
  // Only the part of the opening that is in the picture is drawn, so that it stays sharp however close one comes. Its memory is let go when no door is near
  const view = new THREE.WebGLRenderTarget(...env.small ? [512, 480] : [1024, 800], { type: THREE.HalfFloatType, samples: 4 }), u = { uPic: { value: view.texture }, uOn: { value: 0 }, uK: { value: 1 }, uPart: { value: new THREE.Vector4(0, 0, 1, 1) } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D uPic;uniform float uOn,uK;uniform vec4 uPart;varying vec2 q;void main(){vec2 e=min(q,1.-q);float s=smoothstep(0.,.10,e.x)*smoothstep(0.,.06,1.-q.y);gl_FragColor=vec4(texture2D(uPic,(q-uPart.xy)/(uPart.zw-uPart.xy)).rgb*uK*mix(.35,1.,s),uOn<1.?uOn:2.);}' });
  const gate = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); gate.visible = false; gate.name = 'the open door'; scene.add(gate); let shown = null, turn = 0;
  // a view cone whose edges are the edges of the door, so the picture fits it from everywhere
  const eye = new THREE.PerspectiveCamera(50, 1, .1, 200), cone = [0, 0, 0, 0]; eye.updateProjectionMatrix = function () { this.projectionMatrix.makePerspective(...cone, this.near, this.far, this.coordinateSystem, this.reversedDepth); this.projectionMatrixInverse.copy(this.projectionMatrix).invert(); };
  const ray = new THREE.Vector3(), seen = new THREE.Vector3(1e9, 0, 0);
  // which part of the opening, from 0 to 1 to the right and up, lies in the camera's picture. b: how far to the left of its middle the eye is, lo: its sill below the eye
  function part(door, camera, b, d, lo) { const e = u.uPart.value.set(0, 0, 1, 1), C = Math.cos(door.turn), Z = Math.sin(door.turn); let x0 = 1, y0 = 1, x1 = 0, y1 = 0; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ray.set(i, j, .5).applyMatrix4(camera.projectionMatrixInverse).transformDirection(camera.matrixWorld); const on = ray.x * C - ray.z * Z; if (on < .1) return e; const x = .5 - (b + (-ray.z * C - ray.x * Z) / on * d) / door.half / 2, y = (ray.y / on * d - lo) / door.high; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const m = .03; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(1, x1 + m); y1 = Math.min(1, y1 + m); return x1 - x0 < .02 || y1 - y0 < .02 ? null : e.set(x0, y0, x1, y1); }
  function picture(q, door, camera) {
    const c = camera.position, [a, b] = along(door, c.x, -c.z), d = door.deep - a; if (d < .06) return; const lo = door.sill - c.y, e = part(door, camera, b, d, lo); if (!e) return; seen.copy(c); eye.near = Math.max(.05, d * .92); eye.far = 200; const k = eye.near / d; cone[0] = (b - door.half + e.x * 2 * door.half) * k; cone[1] = (b - door.half + e.z * 2 * door.half) * k; cone[2] = (lo + e.w * door.high) * k; cone[3] = (lo + e.y * door.high) * k; eye.updateProjectionMatrix();
    eye.position.copy(c); eye.rotation.set(0, door.turn - Math.PI / 2, 0); eye.updateMatrixWorld(); q.house.light(q.inn, sky()); u.uK.value = .9 / sky().look.ex; const old = renderer.getRenderTarget(), hide = q.inn.doors[door.n]; hide.visible = false; q.inn.seen?.(door.n); renderer.setRenderTarget(view); renderer.autoClear = true; renderer.render(q.inn.scene, eye); renderer.setRenderTarget(old); hide.visible = true; }
  const show = (q, door) => { shown = door; const [x, y] = back(door, door.deep, 0); gate.scale.set(2 * door.half, door.high, 1); gate.position.set(x, door.sill + door.high / 2, -y); gate.rotation.y = door.turn - Math.PI / 2; gate.visible = true; u.uOn.value = 0; };

  // ---------- one house ----------
  const all = houses.map(house => { house.doors.forEach((d, i) => { d.n = i; }); return { house, inn: null, sound: null, state: 'none', gone: 0 }; });
  const failed = (q, e) => { q.state = 'none'; q.gone = performance.now(); if (wanted?.q === q) wanted = null; console.error(e); };
  function build(q) {
    if (q.state !== 'none') return; q.state = 'busy'; note('load', q.house.name + ' from inside'); const t0 = performance.now();
    q.house.load(env).then(make => arrive(async () => { try {
      const t1 = performance.now(), { inn, sound } = make(); q.inn = inn; q.sound = sound; q.gone = 0; inn.scene.updateMatrixWorld(true); q.house.light(inn, sky()); const t2 = performance.now(); await post.warm(inn.scene, inn.scene, eye);
      arrive(() => { inn.ready?.(); arrive(() => { q.state = 'ready'; performance.measure(q.house.id, { start: t0, end: performance.now(), detail: { worker: Math.round(t1 - t0), page: Math.round(t2 - t1), triangles: Math.round(inn.triangles) } }); if (wanted?.q === q) arrived(); }); }); } catch (e) { failed(q, e); } })).catch(e => failed(q, e));
  }
  const world = { dist: (x, y) => home.inn.free(x, y, z), height: (x, y) => home.inn.floor(x, y, z), grad: grad((x, y) => home.inn.free(x, y, z)) };
  function enter(q, spot) { // spot: { x, y, z of the floor, h, tilt }
    if (home && home !== q) out(false); if (ledge) ledge = null; z = spot.z; place(spot.x, spot.y, spot.h, spot.tilt); p.indoors = world; z = q.inn.floor(p.x, p.y, z); p.z = z + EYE; if (home === q) { post.forget(); return; }
    home = q; note('you', 'Into ' + q.house.name); kept = { things: post.out.things, rain: post.out.rain }; post.out.things = () => q.inn.things?.() || []; post.out.rain = null; q.house.light(q.inn, sky()); q.inn.enter?.(); q.sound.enter(audio()); post.forget(); }
  const step = (q, door) => { const b = Math.max(-.6, Math.min(.6, along(door, p.x, p.y)[1])), [x, y] = back(door, door.start, b); enter(q, { x, y, z: door.sill }); };
  // to: where one comes out, { x, y, z, h, ledge }. Without it one was moved, or out at the door last used
  function out(to = home.house.doors[0]) { if (!home) return; const q = home; home = null; note('you', 'Out of ' + q.house.name); p.indoors = null; if (to) { if (to.turn !== undefined) { const [x, y] = back(to, to.leave ?? -1.2, Math.max(-.6, Math.min(.6, along(to, p.x, p.y)[1]))); to = { x, y, z: to.sill }; } place(to.x, to.y, to.h, to.tilt); p.z = to.z + EYE; settle(to.z); } Object.assign(post.out, kept); renderer.toneMappingExposure = sky().look.ex; q.inn.leave?.(); q.sound.leave(audio()); post.forget(); }
  const arrived = () => { const { q, spot } = wanted; wanted = null; if (spot.ledge) { if (home) out(false); stand(spot); } else enter(q, spot); };

  // ---------- ledges ----------
  const over = l => ({ dist: l.free, height: l.height, grad: grad(l.free) }); for (const l of ledges) l.world = over(l); ledges.add = l => { l.world = over(l); ledges.push(l); }; ledges.remove = l => { const i = ledges.indexOf(l); if (i >= 0) ledges.splice(i, 1); if (ledge === l) { ledge = null; p.indoors = null; } };
  const stand = s => { place(s.x, s.y, s.h, s.tilt); p.z = s.z + EYE; ledge = null; settle(s.z); post.forget(); }, settle = zz => { const l = ledges.find(l => l.free(p.x, p.y) > -.3 && Math.abs(l.height(p.x, p.y) - zz) < 1.2); if (l) { ledge = l; p.indoors = l.world; } };

  return {
    get inside() { return !!home; }, get where() { return home?.house.id; }, get inn() { return home?.inn; }, get ledge() { return ledge?.id; }, get floor() { return z; }, all, ledges, busy: () => busy,
    state: id => all.find(q => q.house.id === id).state, sign: () => home ? home.house.sign(home.inn, p, z) : ledge?.sign || '',
    cancel, out(move = true) { cancel(); if (home) out(move ? undefined : false); else if (ledge) { ledge = null; p.indoors = null; } },
    // straight to a spot, from the map or a report: a name in the house's spots, or { x, y, z, h, tilt } in the town's metres. false: one has to wait outside for it
    go(id, spot = 'start') { cancel(); const q = all.find(q => q.house.id === id); if (!q) { wanted = { q: null, spot: ledges.find(l => l.id === id).spots[spot] }; arrived(); return true; } const s = typeof spot === 'string' ? q.house.spots[spot] : spot; wanted = { q, spot: s }; if (s.ledge || q.state === 'ready') { arrived(); return true; } build(q); return false; },
    // a room that will be needed soon, and straight into one that is ready
    build(id) { const q = all.find(q => q.house.id === id); if (q.state === 'none') build(q); else q.gone = 0; }, enter(id, spot) { enter(all.find(q => q.house.id === id), spot); },
    // back on a ramp or roof after a report was opened
    settle: () => settle(p.z - EYE),
    // once per picture in the town
    tick(dt, walking, camera) {
      if (!walking) { cancel(); if (ledge) { ledge = null; p.indoors = null; } } else if (ledge && p.indoors !== ledge.world) ledge = null; else if (ledge) { if (ledge.off?.(p.x, p.y, p.vx, p.vy)) { ledge = null; p.indoors = null; } else { const w = ledge.way?.(p.x, p.y, p.vx, p.vy); if (w) through(() => { if (!Array.isArray(w)) { place(w.x, w.y, w.h, w.tilt); p.z = w.z + EYE; p.indoors = ledge = null; post.forget(); return; } const q = all.find(q => q.house.id === w[0]); if (q.state === 'ready') enter(q, q.house.spots[w[1]]); else { build(q); wanted = { q, spot: q.house.spots[w[1]] }; } }); } } else if (!p.indoors) { const l = ledges.find(l => l.on?.(p.x, p.y, p.z - EYE, p.vx, p.vy)); if (l) { ledge = l; p.indoors = l.world; } else for (const { gate: g, spots } of ledges) if (g) { const [a, b] = along(g, p.x, p.y); if (a > -1.3 && a < .5 && Math.abs(b) < g.half && p.vx * Math.cos(g.turn) + p.vy * Math.sin(g.turn) > .4) through(() => stand(spots[g.spot])); } }
      for (const l of ledges) l.tend?.(ledge === l || l.id === env.crowd(), dt, camera, env);
      let near = null; for (const q of all) {
        let d = 1e9, door = null; if (walking) for (const e of q.house.doors) { const r = Math.hypot(p.x - e.at[0], p.y - e.at[1]); if (r < d) { d = r; door = e; } } if (ledge?.house === q.house.id) d = Math.min(d, FAR * .9);
        if (q.state === 'none') { if (d < NEAR && performance.now() - q.gone > 4000) build(q); continue; } if (q.state !== 'ready') continue;
        if (d > FAR) { if ((q.gone += dt) > 20) { q.inn.dispose(); q.inn = null; q.state = 'none'; q.gone = 0; if (shown && q.house.doors.includes(shown)) { shown = null; gate.visible = false; } note('load', q.house.name + ' put away'); } continue; } q.gone = 0; if (d < NEAR * 1.5 && (!near || d < near.d)) near = { q, d, door }; }
      if (!near) { if (shown) { gate.visible = false; shown = null; view.dispose(); } return; } const { q, door } = near; if (shown !== door) show(q, door);
      const [a, b] = along(door, p.x, p.y); u.uOn.value = near.d > 25 ? 1 : Math.min(1, u.uOn.value + dt * .7); /* close by it opens gently, further off nobody sees it happen */ mat.blending = u.uOn.value < 1 ? THREE.NormalBlending : THREE.NoBlending; /* whole, it tells taa.js by its alpha that what one sees in it moves otherwise than the opening */
      // far off it is drawn anew only when the eye has moved enough to see the difference
      if (a < door.deep && (a > door.deep - 14.5 || seen.distanceTo(camera.position) > (door.deep - a) * .002 || turn++ % 20 === 0)) picture(q, door, camera);
      if (Math.abs(b) < door.half && a > door.deep - (door.reach || 1.25) && a < door.deep + 1.5 && Math.abs(p.z - EYE - door.sill) < 1 && p.vx * Math.cos(door.turn) + p.vy * Math.sin(door.turn) > .25 && u.uOn.value > .4) through(() => step(q, door));
    },
    // once per picture inside, instead of the town's
    // led: somebody else moves one (clips.js)
    // still: the step of the visitors and the rest while the game is paused
    step(dt, on, led, still) { const q = home, [x0, y0] = was; if (p.indoors !== world || !led && Math.hypot(p.x - x0, p.y - y0) > 2.5) { out(false); return false; } if (!busy && !led) walker.walk(dt, on); was = [p.x, p.y]; z = q.inn.floor(p.x, p.y, z); q.house.tick?.(q.inn, still || dt, p, z, through, s => enter(q, s)); q.sound.tick(audio(), dt, q.inn, p, z, still ? 0 : S.sound);
      if (!busy && !led) { const door = q.house.doors.find(d => { const [a, b] = along(d, p.x, p.y); return a < d.deep - .05 && a > d.deep - 3 && Math.abs(b) < d.half + .3 && Math.abs(z - d.sill) < 1; }), to = door || q.inn.leaves?.(p, z); if (to) through(() => out(to)); } return true; },
    show(camera) { home.house.light(home.inn, sky()); home.house.look?.(home.inn, env); home.inn.see?.(camera); renderer.toneMappingExposure = home.house.eye?.(home.inn) ?? 1; const { key } = mood, k = key.value; key.value = 0; post.render(home.inn.scene, camera); key.value = k; },
  };
}
