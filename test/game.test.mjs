// Checks that need no browser: `npm test`, also run before every publication (.github/workflows/pages.yml).
// Workers, the page and the graphics card are stand-ins here, so these say nothing about how the game looks or how fast it is.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';

const noop = () => {}, listeners = {}, sleep = ms => new Promise(ok => setTimeout(ok, ms));
const ctx = new Proxy({ getImageData: (x, y, w, h) => ({ data: new Uint8Array(w * h * 4) }), measureText: s => ({ width: s.length * 20 }), createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }) }, { get: (t, k) => t[k] ?? noop });
let canvases = 0; const element = () => { canvases++; return { style: {}, append: noop, addEventListener: noop, getContext: () => { const g = Object.create(ctx); g.canvas = {}; return new Proxy(g, { get: (t, k) => t[k] ?? noop }); } }; };
globalThis.document = { body: { append: noop }, createElement: element, createElementNS: element, addEventListener: noop }; globalThis.addEventListener = (n, f) => { listeners[n] = f; }; globalThis.window = { dev: {} };
console.error = noop; // failures are caused on purpose below
let workers = []; globalThis.Worker = class { constructor() { this.got = []; workers.push(this); } postMessage(d) { this.got.push(d); } terminate() { this.dead = true; } say(job, out, error) { this.onmessage({ data: { job, out, error } }); } jobs(job) { return this.got.filter(d => d.job === job); } };

const { insides } = await import('../src/inside.js'), { storehouse } = await import('../src/store.js'), { crew, again } = await import('../src/crew.js'), { homes } = await import('../src/homes.js'), { townMaps } = await import('../src/townmaps.js'), { foot } = await import('../src/foot.js'), { steady } = await import('../src/watch.js'), { scan } = await import('../scripts/zfight.js'), { join, cells } = await import('../src/tiles.js'), { lean } = await import('../src/lean.js');
lean.on = true; lean.k = 2; // three workers: [0] land, [1] paint, [2] walls

test('loading reports ready shaders from the submitted batch and stops polling after success or failure', async t => {
  const { showCompilation } = await import('../src/loading.js');
  const timers = new Set(), reported = [], progress = (n, of) => reported.push([n, of]);
  t.mock.method(globalThis, 'setInterval', fn => { timers.add(fn); return fn; });
  t.mock.method(globalThis, 'clearInterval', fn => timers.delete(fn));
  let ready = 1;
  const renderer = { extensions: { has: () => true }, info: { programs: [0, 1, 2].map(i => ({ isReady: () => i < ready })) } };
  let finish;
  const loading = showCompilation(renderer, new Promise(resolve => { finish = resolve; }), progress);
  renderer.info.programs.push({ isReady: () => false });
  ready = 2; for (const tick of timers) { tick(); tick(); }
  ready = 3; finish(); await loading;
  assert.deepEqual(reported, [[1, 3], [2, 3], [3, 3]]);
  assert.equal(timers.size, 0);
  await assert.rejects(showCompilation(renderer, Promise.reject(Error('context lost')), progress), /context lost/);
  assert.equal(timers.size, 0);
  renderer.extensions.has = () => false;
  await showCompilation(renderer, Promise.resolve(), () => assert.fail('no driver progress available'));
  assert.equal(timers.size, 0);
});

test('preset progress counts only new programs and never polls a cached shader', async () => {
  const { showCompilation } = await import('../src/loading.js');
  const cached = { isReady: () => assert.fail('cached program') };
  const renderer = { extensions: { has: () => true }, info: { programs: [cached] } };
  const before = new Set(renderer.info.programs), seen = [];
  const count = (n, of) => seen.push([n, of]);
  await showCompilation(renderer, Promise.resolve(), count, before);
  assert.deepEqual(seen, []);
  let ready = false;
  renderer.info.programs.push({ isReady: () => true }, { isReady: () => ready });
  await showCompilation(renderer, Promise.resolve().then(() => { ready = true; }), count, before);
  assert.deepEqual(seen, [[1, 2], [2, 2]]);
});

test('a preset waits for the GPU without blocking and releases its fence', async t => {
  const { waitForPicture } = await import('../src/loading.js');
  const fence = {}, calls = [];
  const gl = {
    TIMEOUT_EXPIRED: 1, fenceSync: () => fence, flush: () => calls.push('flush'),
    clientWaitSync(f, flags, timeout) {
      assert.equal(f, fence); assert.equal(flags, 0); assert.equal(timeout, 0);
      calls.push('poll'); return calls.length === 2 ? this.TIMEOUT_EXPIRED : 2;
    },
    deleteSync(f) { assert.equal(f, fence); calls.push('free'); },
  };
  const original = globalThis.requestAnimationFrame;
  t.after(() => { if (original) globalThis.requestAnimationFrame = original; else delete globalThis.requestAnimationFrame; });
  globalThis.requestAnimationFrame = resolve => { calls.push('paint'); resolve(); };
  await waitForPicture(gl);
  assert.deepEqual(calls, ['flush', 'poll', 'paint', 'poll', 'free']);
  gl.clientWaitSync = () => { throw Error('lost'); };
  await assert.rejects(waitForPicture(gl), /lost/);
  assert.deepEqual(calls.slice(-2), ['flush', 'free']);
  gl.fenceSync = () => null;
  await waitForPicture(gl);
});

function materialShader(m) {
  const { vertexShader, fragmentShader } = THREE.ShaderLib.physical;
  const s = { uniforms: {}, vertexShader, fragmentShader };
  m.onBeforeCompile(s);
  return { key: m.customProgramCacheKey(), source: [s.vertexShader, s.fragmentShader], u: s.uniforms };
}

test('vehicles and shelter panes share programs while retaining their individual settings', async () => {
  const { bodyMaterial } = await import('../src/cars.js'), { clearGlass } = await import('../src/shatter.js');
  const body = flags => materialShader(bodyMaterial({ f: 1, b: -1, r: .3, W: 2, belt: .8, ...flags }, { size: new THREE.Vector4() }, { value: 0 }));
  const base = body({});
  for (const flags of [{}, { pol: true }, { amb: true }, { bus: true }]) {
    const s = body(flags);
    assert.equal(s.key, base.key); assert.deepEqual(s.source, base.source);
    assert.equal(s.u.emergency.value, !!(flags.pol || flags.amb)); assert.equal(s.u.isBus.value, !!flags.bus);
  }
  const a = materialShader(clearGlass(.25, 2)), b = materialShader(clearGlass(.5, 3));
  assert.equal(a.key, b.key); assert.deepEqual(a.source, b.source);
  assert.deepEqual(a.u.uPaneSize.value.toArray(), [.25, 1.75]); assert.deepEqual(b.u.uPaneSize.value.toArray(), [.5, 2.5]);
});

test('Low shares environment lighting without changing the default fill or merging ground and wall shaders', async () => {
  const { cityLit, soften } = await import('../src/light.js'), { weatherize } = await import('../src/weather.js');
  const a = new THREE.MeshStandardMaterial(), b = new THREE.MeshStandardMaterial();
  soften(b); b.userData.fill.value = .42;
  cityLit(a); cityLit(b);
  const x = materialShader(a), y = materialShader(b);
  assert.equal(x.key, y.key); assert.deepEqual(x.source, y.source);
  assert.equal(x.u.uFill.value, -1); assert.equal(y.u.uFill.value, .42);
  const wet = ground => { const m = new THREE.MeshStandardMaterial(); weatherize(m, ground); cityLit(m); return materialShader(m); };
  assert.notEqual(wet(true).key, wet(false).key);
});

test('city and glass shaders keep a single furniture call in a three-layer room loop', async () => {
  const { cityMaterial } = await import('../src/mesh.js'), { paneMesh } = await import('../src/rooms.js');
  for (const m of [cityMaterial({}), paneMesh([]).material]) {
    const { u, source: [, fragment] } = materialShader(m);
    assert.equal(u.uRoomLayers.value, 3);
    const room = fragment.slice(fragment.indexOf('vec3 room('));
    assert.match(room, /for\s*\([^;]+;\s*\w+\s*<\s*uRoomLayers\s*;/);
    assert.equal(room.match(/\brow\s*\(/g)?.length, 1);
  }
});

test('window seeds are constant over each pane while texture coordinates interpolate', async () => {
  const { cityMaterial } = await import('../src/mesh.js'), { paneMesh } = await import('../src/rooms.js');
  for (const s of materialShader(cityMaterial({})).source) {
    assert.match(s, /flat varying vec2 vD;/); assert.match(s, /;varying vec2 vUvw;/);
  }
  for (const s of materialShader(paneMesh([]).material).source) assert.match(s, /flat varying float vLit;/);
});

const start = () => { workers = []; const team = crew({ core: null, tiles: [] }); team.surfaces.catch(noop); team.goods.catch(noop); team.cars.catch(noop); return team; };
const quarter = team => { const h = homes({ scene: new THREE.Scene(), city: { frame: [0, 0], buildings: [{ c: [10, 10] }, { c: [585, 585] }] }, count: [2, 2], team, store: { keep: noop, forget: noop }, plain: { real: noop }, arrive: f => f(), crowns: noop, reach: 900, near: 250, home: { x: 0, y: 0 } }); h.begin({}); return h; };
const answer = (key, more = { shops: [] }) => workers.find(w => !w.dead && w.jobs('house').some(d => d.data.key === key)).say('house', { key, ...more });

test('a house that cannot be made does not hold up the others, and is tried again later', async () => {
  const h = quarter(start()); answer('0,0'); await h.standing; answer('5,5', { error: 'x' }); await h.every; assert.equal(h.waiting, 0); assert.equal(h.here, 1);
  for (let i = 0; i < 30; i++) h.tick(3000, 3000); for (let i = 0; i < 30; i++) h.tick(300, 300); assert.equal(h.waiting, 2);
});
test('a worker that dies is replaced, and its houses are asked for once more, then given up', async () => {
  const team = start(), h = quarter(team), old = workers.find(w => w.jobs('house').some(d => d.data.key === '5,5')); old.onerror({ message: 'gone' }); assert.ok(old.dead);
  const next = workers.at(-1); assert.notEqual(next, old); assert.ok(next.jobs('town').length && next.jobs('houses').length, 'the new one knows the town'); assert.ok(next.jobs('house').length);
  for (let n = 0; n < 6 && h.waiting; n++) for (const w of workers.filter(w => !w.dead && w.jobs('house').length)) w.onerror({ message: 'gone again' }); await h.every; assert.equal(h.waiting, 0);
});
test('the ground goes on where a dead worker stopped', () => {
  const team = start(), got = []; team.ground([3, 1, 2], d => got.push(d.k)); workers[0].say('soil', { k: 3 }); workers[0].onerror({ message: 'gone' }); const next = workers.at(-1); assert.deepEqual(next.jobs('ground')[0].data, [1, 2]); next.say('soil', { k: 1 }); next.say('soil', { k: 2 }); assert.deepEqual(got, [3, 1, 2]);
});
test('somebody who cannot be drawn is reported, not waited for', () => {
  const team = start(), got = []; team.people(['a', 'b'], p => got.push(p)); const w = workers[1]; w.say('people', { name: 'a' }); w.say('people', null, 'x'); assert.deepEqual(w.jobs('people').at(-1).data, ['b']); w.say('people', null, 'x'); assert.equal(got.length, 2); assert.ok(got[1].error);
});
test('a start that lacks its surfaces says so', async () => { const team = start(); workers[1].say('surfaces', null, 'x'); workers[1].say('surfaces', null, 'x'); await assert.rejects(team.failed, /surfaces/); });
test('after a lost graphics card everything is made again, also when it fails at first', () => {
  workers = []; let done = 0; const got = []; again(['a'], { surfaces: () => got.push('s'), goods: () => got.push('g'), cars: () => got.push('c'), people: () => got.push('p'), done: () => done++ }); workers[0].say('surfaces', 1); workers[0].say('goods', null, 'x');
  const w = workers[1]; assert.equal(w.jobs('surfaces').length, 0); w.say('goods', 1); w.say('cars', 1); w.say('people', { name: 'a' }); assert.equal(got.join(''), 'sgcp'); assert.equal(done, 1);
});

test('a room that comes late does not pull one back', async () => {
  const p = { x: 1, y: 2 }, room = () => { let make; const r = insides({ walker: { p }, post: { out: {}, warm: async () => {}, forget: noop }, scene: new THREE.Scene(), arrive: f => f(), note: noop, renderer: {}, audio: noop, sky: () => ({ look: { ex: 1 } }) }, [{ id: 'a', name: 'a', doors: [], spots: { start: { x: 25, y: 40, z: 0 } }, light: noop, load: () => new Promise(ok => { make = ok; }) }]); return [r, () => make(() => ({ inn: { scene: new THREE.Scene(), floor: () => 0 }, sound: { enter: noop } }))]; };
  const [r, come] = room(); r.go('a'); Object.assign(p, { x: -500, y: 400 }); r.cancel(); come(); await sleep(10); assert.equal(r.inside, false); assert.equal(p.x, -500); assert.ok(r.go('a')); assert.equal(p.x, 25);
});

test('after a jump the maps hold true round the player at once, also there and back', () => {
  const renderer = { render: noop, getRenderTarget: noop, setRenderTarget: noop }, zero = new Uint8Array(512 * 512 * 2);
  for (const K of [4, 6]) { const m = townMaps({ renderer, city: { frame: [0, 0], under: [], buildings: [] }, walls: new Map(), cells: { NX: 11, NY: 11, at: () => zero, has: () => true }, K }), holds = (x, y) => { const { now } = m.square; return now[0] < x && x < now[2] && now[1] < y && y < now[3]; }; m.fill(500, 500);
    for (const [x, y] of [[1500, 1500], [500, 500], [2700, 90], [500, 500]]) { m.tick(x, y, 1 / 60); assert.ok(holds(x, y), `K ${K}, ${x} ${y}`); }
    for (let i = 0; i < 1200 && (m.busy || i < 5); i++) m.tick(500, 500, 1 / 60); for (let i = 0; i < 300; i++) m.tick(500, 500, 1 / 60); const { now, goal } = m.square; assert.ok(now.every((v, i) => v === goal[i])); assert.equal(now[2] - now[0], K * 256); }
});

const walker = car => foot({ world: { dist: () => 9, height: () => 0, grad: () => [0, 0], block: [] }, hits: new Map(), solid: () => false, frame: [-9999, -9999, 9999, 9999], car, cars: [], wrecks: () => [], step: noop, canvas: { addEventListener: noop }, active: () => false });
test('a stick pushed a little walks slowly', () => {
  const far = k => { const w = walker({ x: 900, y: 900, h: 0 }); Object.assign(w.p, { x: 0, y: 200, h: 0, vx: 0, vy: 0, up: false }); for (let i = 0; i < 120; i++) w.walk(1 / 60, (...c) => c.includes('KeyW') ? k : 0); return w.p.x; }; assert.ok(Math.abs(far(.1) / far(1) - .1) < .01);
});
test('a car on the bridge does not push who walks below', () => {
  const push = up => { const w = walker({ x: 36, y: -14.8, h: 0, up: true }); Object.assign(w.p, { x: 36, y: -15, h: 0, vx: 0, vy: 0, up }); w.walk(1 / 60, () => 0); return Math.hypot(w.p.x - 36, w.p.y + 15); }; assert.equal(push(false), 0); assert.ok(push(true) > .5);
});

test('shader dots track actual requests even if the program count stays the same', async () => {
  const { events, frame, watchShaders } = await import('../src/watch.js');
  const sent = [], gl = { compileShader(shader) { assert.equal(this, gl); sent.push(shader); } };
  const info = { programs: [{}], memory: { geometries: 0, textures: 0 } };
  const start = events.length;
  watchShaders(gl);
  frame(1, 0, info);
  assert.equal(events.slice(start).filter(e => e.kind === 'shader').length, 0);
  gl.compileShader('vertex'); gl.compileShader('fragment');
  frame(17, 0, info);
  assert.deepEqual(sent, ['vertex', 'fragment']);
  assert.equal(events.slice(start).filter(e => e.kind === 'shader').reduce((n, e) => n + e.n, 0), 2);
  assert.equal(events.slice(start).some(e => e.kind === 'card'), false);
});

test('dragging the window does not stop the drawing', async () => { const at = [], tick = steady(t => at.push(Math.round(t * .06))); for (let i = 0; i < 130; i++) { if (i >= 25 && i <= 85) listeners.resize(); tick(i / .06); } assert.ok(Math.max(...at.slice(1).map((v, i) => v - at[i]).slice(1)) <= 2); });

test('the first frame skips distant shapes and a jump can show them before packing', async () => {
  const store = storehouse(), eye = new THREE.Vector3();
  const shape = x => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18000), 3));
    const m = new THREE.Mesh(g); m.position.x = x; m.updateMatrixWorld(); store.keep(m, 100); return m;
  };
  const here = shape(0), there = shape(500);
  store.prime(eye);
  assert.equal(here.layers.mask, 1); assert.equal(there.layers.mask, 0);
  store.tick(eye); store.tick(eye.set(500, 0, 0)); await sleep(0);
  assert.equal(there.layers.mask, 1); assert.equal(there.geometry.attributes.position.array.length, 18000);
});

test('saved Low settings upgrade without overwriting custom settings', async () => {
  const { PRESETS, upgradeLow } = await import('../src/look.js');
  const old = { fine: false, taa: true, scale: 1, samples: 2, ao: true, aoSlices: 2, aoSteps: 3, aoFull: false, bloom: false, shadowSize: 2048, sound: .25 };
  assert.deepEqual(upgradeLow({ ...old }), { ...PRESETS.Low, sound: .25 });
  for (const change of [{ scale: 1.25 }, { presetVersion: 2 }, PRESETS.Standard, PRESETS.High]) {
    const custom = { ...old, ...change }; assert.deepEqual(upgradeLow({ ...custom }), custom);
  }
});

test('Low retry uses the same preset match as the graphics panel', async () => {
  const { PRESETS, DEFAULTS, matchesPreset } = await import('../src/look.js');
  const low = { ...DEFAULTS, ...PRESETS.Low, sound: .25 };
  assert.equal(matchesPreset(low, PRESETS.Low), true);
  assert.equal(matchesPreset({ ...low, shadows: true }, PRESETS.Low), false);
  assert.equal(matchesPreset(PRESETS.Standard, PRESETS.Low), false);
  assert.equal(matchesPreset({}, PRESETS.Low), false);
});

test('editing graphics selects Custom and restoring a preset leaves controls and sound alone', async () => {
  const { PRESETS, DEFAULTS, picture, quality, upgradeLow } = await import('../src/look.js');
  const s = { ...DEFAULTS, sound: .1, physics: false, camShake: 0 };
  assert.equal(quality(s), 'Standard');
  for (const name of Object.keys(PRESETS)) {
    Object.assign(s, picture(PRESETS[name]));
    assert.equal(quality(s), name);
    s.exposure += .1;
    assert.equal(quality(s), 'Custom');
    assert.deepEqual([s.sound, s.physics, s.camShake], [.1, false, 0]);
  }
  const old = { ...PRESETS.Low, scale: .75, presetVersion: 2 };
  assert.equal(upgradeLow({ ...old }).scale, 1);
  assert.equal(upgradeLow({ ...old, shadows: true }).scale, .75);
});

test('Low waits for a drawn frame at a cut, polls without blocking and frees skipped fences', async () => {
  const { firstPicture } = await import('../src/look.js');
  let done = false, made = 0, freed = 0;
  const gate = firstPicture({
    TIMEOUT_EXPIRED: 1, fenceSync: () => ++made,
    clientWaitSync(fence, flags, timeout) { assert.equal(timeout, 0); return done ? 2 : 1; },
    deleteSync() { freed++; }
  });
  gate.drawn(); assert.equal(made, 0);
  assert.equal(gate.ready(), false); assert.equal(gate.ready(), false);
  gate.drawn(); gate.drawn(); assert.equal(made, 1); assert.equal(gate.pending, true);
  assert.equal(gate.ready(), false); done = true;
  assert.equal(gate.ready(), true); assert.equal(freed, 1); assert.equal(gate.pending, false);
  assert.equal(gate.ready(), false); gate.drawn(); gate.reset(); assert.equal(freed, 2);
  assert.equal(gate.ready(), false);
});

test('texture compression queues encoders and yields while a program is still linking', async () => {
  const { squeezer } = await import('../src/squeeze.js');
  let linked = 0, checks = 0;
  const gl = {
    getExtension: () => ({ COMPLETION_STATUS_KHR: 10 }), createProgram: () => ({}), createShader: () => ({}),
    shaderSource: noop, compileShader: noop, attachShader: noop, deleteShader: noop, linkProgram: () => linked++,
    getProgramParameter(p, key) { assert.equal(key, 10); checks++; return false; }, isContextLost: () => false
  };
  const properties = new WeakMap(), t = { image: { width: 256, height: 256 } };
  properties.set(t, { __webglTexture: {} });
  const pack = squeezer({ getContext: () => gl, domElement: new EventTarget(), properties });
  assert.equal(linked, 4); assert.equal(checks, 0);
  const work = pack(t, 'seven');
  assert.equal(work.next().done, false); assert.equal(checks, 1);
  properties.set(t, { __webglTexture: {} });
  assert.deepEqual(work.next(), { done: true, value: false });
});

test('memory snapshots count shared buffers and compressed textures once, and skip released textures', async () => {
  const { memorySnapshot } = await import('../src/gpu-memory.js');
  const scene = new THREE.Scene(), properties = new WeakMap(), store = { all: new Map(), sums: () => ({ cardMB: 2, plainMB: 3 }) };
  const geometry = new THREE.BufferGeometry(), map = new THREE.DataTexture(null, 8, 8);
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  scene.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map })), new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map })));
  const rt = new THREE.WebGLRenderTarget(4, 4, { samples: 2, type: THREE.HalfFloatType });
  properties.set(rt, { __webglFramebuffer: {} }); properties.set(rt.texture, { __webglTexture: {} });
  const read = () => memorySnapshot({ scene, renderer: { properties }, store, targets: () => [rt, null] });
  const base = 2e6 + 36 + 16 * (8 + 4) * 3;
  assert.equal(read().geometry, 3e6 + 36);
  assert.equal(read().gpu, base);
  const handle = {};
  properties.set(map, { __webglTexture: handle });
  assert.equal(read().gpu, base + 256);
  properties.get(map).squeezed = handle;
  assert.equal(read().gpu, base + 64);
  properties.delete(map);
  assert.equal(read().gpu, base);
});

test('automatic resolution ignores short dips, steps down and recovers within the cap', async () => {
  const { resolution } = await import('../src/look.js');
  const adjust = resolution();
  let ratio = .75;
  const sample = fps => ratio = adjust(fps, ratio, .75);
  assert.equal(sample(15), .75);
  assert.equal(sample(30), .75);
  for (const fps of [23, 23, 23]) assert.equal(sample(fps), .75);
  for (const fps of [16, 16, 16, 16, 16, 16]) sample(fps);
  assert.equal(ratio, .5);
  for (let i = 0; i < 3; i++) sample(60);
  assert.equal(ratio, .5);
  assert.equal(sample(60), .625);
  for (let i = 0; i < 10; i++) sample(60);
  assert.equal(ratio, .75);
  // a phone at 40 pictures a second gets its sharpness back
  const phone = resolution(); let r = 1; for (let i = 0; i < 20; i++) r = phone(40, r, 1.5); assert.equal(r, 1.5);
});

test('two can borrow the same shape', async () => {
  const s = storehouse(), g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(new Float32Array(18000), 3); g.setAttribute('position', a); const m = new THREE.Mesh(g); s.keep(m, 50); a.onUploadCallback(); s.begin(); while (!s.all.get(m).blob) await sleep(4); assert.equal(a.array.length, 0);
  await s.lend([m], async () => { await s.lend([m], noop); assert.equal(a.array.length, 18000); }); assert.equal(a.array.length, 0); s.all.get(m).blob = new Blob(['x']); await assert.rejects(s.lend([m], noop)); assert.equal(s.all.get(m).held, 0);
});

test('the search for overlapping faces finds the same in boxes as in one go', async () => {
  const scene = new THREE.Scene(), log = console.log; console.log = noop; for (const color of [0xff0000, 0x0000ff]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 4, 0, -1, 2, 0, -4], 3)); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }))); }
  const n = async box => (await scan({ scene, box })).length; assert.equal(await n(), 1); assert.equal(await n([0, 0, 5, 5]), 1); assert.equal(await n([-5, 0, 0, 5]) + await n([0, 0, 1.5, 5]) + await n([1.5, 0, 5, 5]), 1); assert.equal(await n([200, 0, 205, 5]), 0); console.log = log;
});

test('the figures on the start screen hold', async () => {
  const { figures } = await import('../scripts/figures.mjs'), now = figures(), said = JSON.parse(fs.readFileSync(new URL('../src/figures.json', import.meta.url), 'utf8')); for (const k of ['houses', 'km2', 'landmarks', 'rooms', 'cars', 'people']) assert.equal(said[k], now[k], k + ': run npm run figures'); assert.ok(Math.abs(said.bytes - now.bytes) < 1e6, 'run npm run figures');
});
test('the published tiles make a whole town', async () => {
  const read = f => fs.readFileSync(new URL(`../public/data/${f}.bin`, import.meta.url)), core = JSON.parse(zlib.gunzipSync(read('core'))), [nx, ny] = core.tiles;
  const tiles = Array.from({ length: nx * ny }, (_, k) => { const b = read(`tiles/${k % nx}_${k / nx | 0}`); let at = 20; const [text, ...blocks] = Array.from({ length: 5 }, (_, i) => b.subarray(at, at += b.readUInt32LE(i * 4))); assert.equal(at, b.length); return { text, blocks }; }), city = join(core, tiles.map(t => JSON.parse(zlib.gunzipSync(t.text))));
  for (const l of [city.buildings, ...Object.values(city.props), ...Object.values(city.ground)]) if (Array.isArray(l)) assert.ok(!l.includes(undefined)); assert.ok(city.buildings.every(b => Number.isFinite(b.H) && b.H > 0)); const g = await cells(tiles, core.tiles, city.grid); assert.equal(g.at(0, 0).length, 524288);
  // Both parts of Kampanilen must still fit the four clock faces after a map rebuild.
  {
    const { build } = await import('../src/kampanilen.js'), night = { value: 0 };
    const tower = [...build(city, new THREE.MeshBasicMaterial(), night)].at(-1);
    const dial = tower.group.getObjectByName('Kampanilen'), p = dial.geometry.attributes.position;
    assert.equal(p.count, 16);
    assert.equal(dial.material.uniforms.night, night);
    for (const mesh of tower.group.children) assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    const top = city.buildings.find(b => b.id === 1217533603);
    for (let i = 0; i < p.count; i += 4) {
      const a = new THREE.Vector3().fromBufferAttribute(p, i), b = new THREE.Vector3().fromBufferAttribute(p, i + 1);
      const outward = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3(0, 1, 0)).normalize();
      const centre = a.lerp(b, .5).sub(new THREE.Vector3(top.c[0], 0, -top.c[1]));
      assert.ok(centre.dot(outward) > 10 && centre.dot(outward) < 11.5);
    }
  }
  // no invisible walls: every street one can drive has room on it, right up to where the outer town's own tiles begin
  const [X0, Y0] = core.frame, o = JSON.parse(zlib.gunzipSync(read('outer'))); for (const k of o.wards) { const [i, j] = (Array.isArray(k) ? k : String(k).split(/[_,]/)).map(Number); if (i >= 0 && j >= 0 && i < nx && j < ny) continue; const b = read(`wards/${i}_${j}`), blocks = []; let at = 20; for (let q = 0; q < 5; q++) { const l = b.readUInt32LE(q * 4); if (q) blocks.push(b.subarray(at, at + l)); at += l; } if (i >= -1 && j >= -1 && i <= nx && j <= ny) await g.add(i, j, blocks); }
  const there = new Set(o.wards.map(String)), shut = []; let asked = 0; for (const k of o.wards) { const [i, j] = (Array.isArray(k) ? k : String(k).split(/[_,]/)).map(Number); if (i < -1 || j < -1 || i > nx || j > ny) continue; const b = read(`wards/${i}_${j}`), t = JSON.parse(zlib.gunzipSync(b.subarray(20, 20 + b.readUInt32LE(0)))); for (const r of t.roads || []) if (/^(primary|secondary|tertiary|residential|unclassified)$/.test(r.k)) for (const [x, y] of r.g) { const u = Math.floor((x - X0) / core.grid[2]), v = Math.floor((y - Y0) / core.grid[2]); const ti = u >> 10, tj = v >> 10; if (ti < -1 || tj < -1 || ti > nx || tj > ny || !there.has(ti + ',' + tj)) continue; asked++; if (!g.has(u >> 9, v >> 9) || g.sdf(u, v) === 0) shut.push([r.n, Math.round(x), Math.round(y)]); } }
  assert.ok(asked > 1000, 'asked ' + asked); assert.deepEqual(shut.slice(0, 5), [], shut.length + ' places in streets are walls');
});
test('every tile of the outer town is there, whole, and its shop names are on the sheet', async () => {
  const read = f => fs.readFileSync(new URL(`../public/data/${f}`, import.meta.url)), o = JSON.parse(zlib.gunzipSync(read('outer.bin'))), words = new Set(o.words), far = JSON.parse(zlib.gunzipSync(read('far.bin'))), [nx, ny] = JSON.parse(zlib.gunzipSync(read('core.bin'))).tiles;
  assert.equal(fs.readdirSync(new URL('../public/data/wards', import.meta.url)).length, o.wards.length); assert.equal(far.length, o.wards.length); assert.equal(o.hills.v.length, o.hills.w * o.hills.h);
  for (const [i, j] of o.wards) { const b = read(`wards/${i}_${j}.bin`); let at = 20; const parts = Array.from({ length: 5 }, (_, k) => b.subarray(at, at += b.readUInt32LE(k * 4))); assert.equal(at, b.length); const c = JSON.parse(zlib.gunzipSync(parts[0])); for (const l of c.steel || []) for (const [x, y] of l) assert.ok(!(x > -600 && x < 100 && y > -780 && y < -600), 'rails of the outer town across the station');
    assert.ok(c.buildings.length < 1000, 'more houses than numbers'); for (const h of c.buildings) { assert.ok(Number.isFinite(h.H) && h.H > 0); for (const w of h.w) for (const s of w[7] || []) assert.ok(words.has(s[1]), s[1]); } for (const k of ['signals', 'men']) for (const s of c.props[k]) assert.ok(c.junctions[s[3]]);
    if (!(i >= 0 && j >= 0 && i < nx && j < ny)) assert.equal(zlib.gunzipSync(parts[1]).length, 524288); }
});
test('Viby Ringvej passes above Åhavevej: two levels where they cross, one on the ramps, and nothing in the old town', async () => {
  const L = await import('../src/levels.js'), { widen } = await import('../src/tiles.js'), city = widen({}, JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/outer.bin', import.meta.url))))); L.setHills(city.hills);
  const x = -3185, y = -2250; assert.ok(L.both(x, y)); assert.ok(L.lift(x, y, true) - L.lift(x, y, false) > 4.4); assert.equal(L.level(x, y, false), false); assert.equal(L.level(x, y, true), true);
  const { over } = await import('../src/over.js'); let ramp = null; for (const [, kind, , ...g] of city.hills.over.decks) for (let i = 0; i < g.length && !ramp; i += 3) if (!kind && g[i + 2] > .8 && g[i + 2] < 1.6) ramp = [g[i], g[i + 1]]; assert.equal(L.level(...ramp, false), true); for (let a = -1000; a < 1500; a += 50) for (let b = -800; b < 1800; b += 50) assert.equal(over(a, b), 0);
  // nobody leaves a deck through its side, and a ramp has no step
  for (const [, , , ...g] of city.hills.over.decks) for (let i = 3; i < g.length; i += 3) { const l = Math.hypot(g[i] - g[i - 3], g[i + 1] - g[i - 2]); if (l > 2) assert.ok(Math.abs(g[i + 2] - g[i - 1]) / l < .45, `steep at ${g[i]}, ${g[i + 1]}`); }
  // Ringgadebroen is one even deck, also where a track that is raised a little itself passes below it
  { const { ARCHED: { at, a, feet } } = await import('../src/marks/plan.js'); for (const v of [-10.5, -5.5, 3.5, 8]) { let last = null; for (let u = feet[0] + 14; u < feet.at(-1); u++) { const x = at[0] + u * Math.cos(a) - v * Math.sin(a), y = at[1] + u * Math.sin(a) + v * Math.cos(a), z = L.rise(x, y) + over(x, y); if (last !== null) assert.ok(Math.abs(z - last) < .3, `a step of ${z - last} m on Ringgadebroen at ${u}, ${v}`); last = z; } } }
});
test('the land seen from afar never lies over a street or the ground beside it', async () => {
  const L = await import('../src/levels.js'), { widen } = await import('../src/tiles.js'), F = await import('../src/far.js'), open = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/' + f, import.meta.url)))), city = widen(open('core.bin'), open('outer.bin')); L.setHills(city.hills); const [X0, Y0] = city.frame; let seen = 0, worst = -9, where;
  for (const d of F.unfold(open('far.bin'))) { if (Math.abs(X0 + d.i * 512 + 256) > 3000) continue; const { land, o } = F.layView({ k: d.k, x: X0 + d.i * 512, y: Y0 + d.j * 512, d }, city); if (!land) continue; assert.ok(land.position.every(Number.isFinite), `no numbers in tile ${d.k}`); const at = k => [land.position[k * 3] + o[0], -(land.position[k * 3 + 2] + o[1]), land.position[k * 3 + 1]];
    for (let i = 0; i < land.index.length; i += 3) { const T = [0, 1, 2].map(k => at(land.index[i + k])); if ([0, 1].some(c => Math.abs(Math.max(...T.map(p => p[c])) - Math.min(...T.map(p => p[c])) - 32) > .01)) continue; /* the squares only, not streets and water */ for (const [a, b] of [[.33, .33], [.5, .5], [.5, 0], [0, .5], [.2, .6], [.6, .2]]) { const m = [0, 1, 2].map(k => T[0][k] * a + T[1][k] * b + T[2][k] * (1 - a - b)), up = m[2] - L.rise(m[0], m[1]); seen++; if (up > worst) { worst = up; where = m; } } } }
  assert.ok(seen > 50000, seen); assert.ok(worst < 0, `${worst} m above the ground at ${where}`);
});
test('no house stands both in the inner town and in a tile of the outer one', () => {
  const read = f => fs.readFileSync(new URL(`../public/data/${f}`, import.meta.url)), first = f => { const b = read(f); return JSON.parse(zlib.gunzipSync(b.subarray(20, 20 + b.readUInt32LE(0)))); }, line = b => b.w.map(w => [w[0], w[1]]), low = l => l.filter(b => b.w?.length > 2 && !(b.y > .5)).map(b => ({ c: b.c, p: line(b) }));
  const inside = ([x, y], p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const near = new Map(), cell = c => Math.floor(c[0] / 50) + ',' + Math.floor(c[1] / 50); const core = JSON.parse(zlib.gunzipSync(read('core.bin'))), [nx, ny] = core.tiles; for (const b of low(join(core, Array.from({ length: nx * ny }, (_, k) => first(`tiles/${k % nx}_${k / nx | 0}.bin`))).buildings)) { const k = cell(b.c); near.has(k) ? near.get(k).push(b) : near.set(k, [b]); }
  for (const f of fs.readdirSync(new URL('../public/data/wards', import.meta.url))) for (const b of low(first('wards/' + f).buildings)) for (let i = -50; i <= 50; i += 50) for (let j = -50; j <= 50; j += 50) for (const o of near.get(cell([b.c[0] + i, b.c[1] + j])) || []) assert.ok(!(inside(b.c, o.p) && inside(o.c, b.p)), `two houses at ${b.c}`);
});
test('the car reaches 120 km/h and no more, and gets to 100 in a sensible time', async () => {
  const { grip, thrust } = await import('../src/tyres.js'), m = { v: 0, side: 0, w: 0, h: 0, steer: 0 }; let t = 0, to100 = 0; for (; t < 40; t += .016) { const sp = m.v; grip(m, { pull: thrust(sp), brake: 0, mu: .95, drag: sp * (.03 + sp * .0009) + .2 }, .016); if (!to100 && m.v > 100 / 3.6) to100 = t; }
  assert.ok(m.v * 3.6 > 119 && m.v * 3.6 < 122, `${m.v * 3.6}`); assert.ok(to100 > 6 && to100 < 12, `${to100}`);
});
test('full brakes stop the car about as soon as a real one, dry and wet, and it can still be steered', async () => {
  const { PEDAL, footing, grip, steering } = await import('../src/tyres.js'), stop = (kmh, mu, turn) => { const m = { v: kmh / 3.6, side: 0, w: 0, h: 0, steer: 0 }; let p = 0, held = 0, x = 0, h = 0; for (let t = 0; t < 20 && m.v > .5; t += .008) { p += (1 - p) * .08; held = p > .85 ? held + .008 : 0; m.steer += (steering(m, turn, mu) - m.steer) * .07; grip(m, { pull: 0, brake: PEDAL * p, keep: footing(held), mu, drag: m.v * .03 + .2 }, .008); x += m.v * .008; if (t < 1) h = m.h; } return [x, h]; };
  for (const [v, mu, a, b] of [[50, .95, 9.5, 12.5], [50, .62, 13, 16], [80, .95, 24, 29], [80, .62, 33, 39]]) { const [x, h] = stop(v, mu, 0); assert.ok(x > a && x < b, `${v} km/h, ${mu}: ${x} m`); assert.ok(Math.abs(h) < .02); }
  for (const mu of [.95, .62]) assert.ok(stop(50, mu, 1)[1] > .6);
});

test('reversing picks up about three times as fast as the tyres alone would, on wet roads too, and stays below 30 km/h', async () => {
  const { grip, reverse } = await import('../src/tyres.js'), run = (mu, boosted) => { const m = { v: 0, side: 0, w: 0, h: 0, steer: 0 }; let to = 0; for (let t = 0; t < 10; t += .016) { const { pull, boost } = reverse(m.v); grip(m, { pull, boost: boosted ? boost : 0, brake: 0, mu, drag: .2 }, .016); if (!to && m.v < -4) to = t; } return [to, m.v]; };
  for (const mu of [.95, .62]) { const [slow] = run(mu, false), [fast, v] = run(mu, true); assert.ok(slow / fast > 2.6 && slow / fast < 3.6, `${slow} ${fast}`); assert.ok(v < -7 && v > -8.2, `${v}`); }
});
test('posts bend at town speed, break when hit fast, and a blow beside the middle turns the car', async () => {
  const { against, blow, KINDS, tree } = await import('../src/crash.js');
  const hit = (kind, kmh, off, step = .016) => { const m = { x: 0, y: 0, h: 0, v: kmh / 3.6, side: 0, w: 0 }, p = { x: 2.4, y: off, r: .15, kind, bx: 0, by: 0, used: 0 }; let broke = false; for (let t = 0; t < .6; t += step) { const n = Math.max(1, Math.ceil(Math.hypot(m.v, m.side) * step / .08)), dt = step / n; for (let i = 0; i < n; i++) { m.x += (Math.cos(m.h) * m.v - Math.sin(m.h) * m.side) * dt; m.y += (Math.sin(m.h) * m.v + Math.cos(m.h) * m.side) * dt; m.h += m.w * dt; if (!broke && against(m, p, dt)?.broke) broke = true; } } return { m, p, broke, bent: Math.hypot(p.bx, p.by) }; };
  for (const step of [.008, .016, .033]) { const slow = hit(KINDS.lamp, 25, 0, step), fast = hit(KINDS.lamp, 60, 0, step); assert.ok(!slow.broke && slow.bent > .15 && slow.m.v < 1); assert.ok(fast.broke && fast.m.v * 3.6 > 40 && fast.m.v * 3.6 < 56, `${fast.m.v * 3.6}`); }
  assert.ok(!hit(KINDS.lamp, 10, 0).broke); assert.ok(hit(KINDS.light, 45, 0).broke); assert.ok(!hit(tree(10), 50, 0).broke); assert.ok(hit(tree(10), 118, 0).broke); assert.equal(tree(16), null);
  { const slow = hit(KINDS.rack, 6, 0), fast = hit(KINDS.rack, 40, 0); assert.ok(!slow.broke && slow.bent > .05); assert.ok(fast.broke && fast.m.v * 3.6 > 34 && fast.m.v * 3.6 < 40, `${fast.m.v * 3.6}`); }
  const left = hit(KINDS.lamp, 25, .6).m, right = hit(KINDS.lamp, 25, -.6).m; assert.ok(left.w > .3 && right.w < -.3 || left.w < -.3 && right.w > .3); // the corner that is held back swings round the post
  // a wall met at a slant: the car glances off and goes on along it
  const m = { x: 0, y: 0, h: .35, v: 15, side: 0, w: 0 }; blow(m, 1.6, 1.4, 0, -1); assert.ok(Math.cos(.35) * m.v - Math.sin(.35) * m.side > 11); assert.ok(m.w < 0);
});
test('a blow leaves a dent where it lands, a push leaves none, blows add up, and a mended car is whole', async () => {
  const { beat, panel, mend, meet, shift, table, ROWS, WIDE } = await import('../src/dents.js'), t = { L: 4.2, W: 1.79, H: 1.46, f: 1.27, b: -1.34, r: .325 }, car = () => panel(t), row = p => table.value.image.data.subarray(p.row * WIDE * 4, (p.row + 1) * WIDE * 4);
  const a = car(); beat(a, 2, .6, 9, { time: 1 }); assert.equal(a.dents.length, 1); assert.ok(a.dents[0].dx < -.15 && a.dents[0].dz === 0); assert.equal(a.lamps, 1); assert.ok(a.glass.front > 0 && !a.glass.back); assert.ok(Math.abs(row(a)[4] - a.dents[0].dx) < 1e-6); const once = a.dents[0].depth; beat(a, 2, .6, 9, { time: 5 }); assert.ok(a.dents[0].depth > once); assert.ok(shift(a, 2, .6, .6)[0] < -.15); assert.deepEqual(shift(a, -2, .6, 0), [0, 0, 0]);
  const b = car(); for (let i = 0; i < 600; i++) beat(b, 2, 0, 5 * .016, { time: 1 + i * .016 }); assert.equal(b.row, 0); // leaning on something at full throttle
  const c = car(); for (let i = 0; i < 40; i++) beat(c, 0, .85, 0, { time: 1 + i * .016, rub: .2 }); assert.ok(c.dents[0].scar > .5 && c.dents[0].depth === 0 && c.dents[0].side === 'right' && !c.lamps); // scraped along a wall
  for (let i = 0; i < 30; i++) beat(a, Math.cos(i) * 2, Math.sin(i) * .9, 8, { time: 10 + i }); assert.ok(a.dents.length <= 6); a.firm = true; const many = Array.from({ length: ROWS + 5 }, car); many.forEach((p, i) => beat(p, 2, 0, 8, { time: 50 + i })); assert.ok(a.row && !many[0].row && !many[0].dents.length && many.at(-1).row); assert.equal(new Set(many.filter(p => p.row).map(p => p.row).concat(a.row)).size, ROWS - 1);
  const was = row(a); mend(a); assert.ok(!a.row && !a.dents.length && !a.lamps && !a.glass.front && was.every(v => v === 0));
  const at = meet({ x: 0, y: 0, h: 0, L: 4.2, W: 1.8 }, { x: 4.1, y: .5, h: Math.PI, L: 4.2, W: 1.8 }); assert.ok(at[0] > 1.9 && at[1] < 0 && at[2] > 1.9 && at[3] < 0); assert.equal(meet({ x: 0, y: 0, h: 0, L: 4, W: 2 }, { x: 9, y: 0, h: 0, L: 4, W: 2 }), null);
});

test('train, tram, crossing and reactions share four voices and stop on departure', async () => {
  const { streetSounds, bend, STREET_VOICES } = await import('../src/street-sound.js');
  const played = [], stopped = [], node = () => ({ connect: noop, gain: {}, pan: {}, playbackRate: {}, start() { played.push(this.buffer.name); }, stop() { stopped.push(this.buffer.name); } });
  const ac = { currentTime: 1, createBufferSource: node, createBuffer: (_, n, hz) => ({ name: 'click', duration: n / hz, getChannelData: () => new Float32Array(n) }) };
  const helper = { set: noop, gain: node, filter: node, panner: node, loop(b) { const s = node(); s.buffer = b; s.start(); return s; }, clip: name => ({ name, duration: 2.6 }) };
  const train = { v: 0, boxes: [{ x: 2, y: 1 }], cars: [0] }, me = { x: 0, y: 0, v: 8 };
  const ped = { p: true, x: 1, y: 3 }, agents = { walkers: [ped] };
  const street = streetSounds(ac, { agents, train }, {}, helper);
  const pts = Array.from({ length: 19 }, (_, i) => [i, 0]);
  assert.equal(bend(pts), 0);
  street.tick(me, noop, 0, { v: 0, pts }, 4);
  assert.deepEqual(played, []);
  train.v = 8; ped.leap = { t: .1 }; ac.currentTime += .1;
  for (const p of pts) p[1] = .04 * p[0] ** 2;
  assert.ok(bend(pts) > .3);
  agents.lights = { speaker: () => [2, 0, 0, {}, 0], walk: () => true };
  street.tick(me, noop, 0, { v: 7, pts }, 4);
  assert.deepEqual(played, ['tracks', 'tracks', 'flange', 'startle']);
  assert.equal(played.length, STREET_VOICES);
  me.x = 200; ac.currentTime += .2;
  street.tick(me, noop, 0);
  assert.deepEqual(stopped, played);
});

test('pedestrian click cadence follows the signal and falls silent without a post', async () => {
  const { streetSounds } = await import('../src/street-sound.js');
  const times = [], node = () => ({ connect: noop, playbackRate: {}, start: t => times.push(t) });
  const ac = { currentTime: 0, createBufferSource: node, createBuffer: (_, n, hz) => ({ duration: n / hz, getChannelData: () => new Float32Array(n) }) };
  const lights = { speaker: () => ac.currentTime < 4 && [0, 0, 0, {}, 1], walk: () => ac.currentTime >= 3 };
  const street = streetSounds(ac, { agents: { lights } }, {}, { set: noop, gain: node, filter: node, panner: node });
  for (let i = 0; i <= 50; i++) {
    ac.currentTime = i / 10;
    street.tick({ x: 1, y: 0, afoot: true }, noop, 0);
  }
  assert.deepEqual(times, [0, 2, 3, 3.4, 3.8]);
});

test('four traffic voices follow the loudest cars and shift pitch only for relative motion', async () => {
  const { CAR_VOICES, passingCars } = await import('../src/traffic-sound.js');
  const voices = Array.from({ length: CAR_VOICES }, () => ({
    engine: { playbackRate: {} }, pipe: { frequency: {} }, body: { frequency: {} }, tread: { gain: {} }, g: { gain: {} }, p: { pan: {} },
  }));
  const mix = (t, nearby) => passingCars(voices, nearby, t, x => Math.sign(x), 0, (param, value) => { param.value = value; });
  const car = { type: 'hatch', v: 11, x: -1 };
  const crowd = d => [{ car, d }, ...Array.from({ length: 41 }, (_, i) => ({ car: { v: 0, x: 1 }, d: 5 + i }))];
  mix(0, crowd(10));
  assert.equal(new Set(voices.map(n => n.car)).size, 4);
  const voice = voices.find(n => n.car === car), rate = voice.engine.playbackRate, base = rate.value;
  mix(.1, crowd(9)); assert.ok(rate.value > base);
  car.x = 1;
  mix(.2, crowd(10)); assert.ok(rate.value < base); assert.equal(voice.p.pan.value, 1);
  mix(.3, crowd(10)); assert.equal(rate.value, base);
  mix(.4, [{ car: { ...car }, d: 6 }]); assert.equal(rate.value, base);
  mix(.5, []); assert.ok(voices.every(n => !n.car && n.g.gain.value === 0));
});

test('a crowd of cyclists shares one freewheel and leaves space between bell calls', async () => {
  const { ambience } = await import('../src/ambience.js');
  const bikes = Array.from({ length: 34 }, () => ({ x: -4, y: 6, v: 5, h: 0, p: true }));
  const node = () => ({ connect: noop, gain: {}, pan: {}, playbackRate: {}, delayTime: {} });
  let rings = 0, wheels = 0;
  const ac = { currentTime: 0, createDelay: node, createBufferSource: () => ({ ...node(), start: () => rings++ }) };
  const tick = ambience(ac, { city: { river: [] }, agents: { bikes }, world: { height: () => 0 }, solid: noop, floor: noop },
    { echo: node() }, { set: noop, gain: node, panner: node, filter: node, clip: () => true, bikeBell: () => ({ duration: 1.4 }),
      loop: () => { wheels++; return { ...node(), stop: () => wheels-- }; } });
  function at(t) {
    ac.currentTime = t;
    tick(.1, { x: 0, y: 0 }, { matrixWorldInverse: { elements: [] } }, () => 0, 0, { wet: 0, night: 1 });
  }
  at(0); at(9); assert.equal(rings, 1);
  bikes[1].x = -5; bikes[1].y = 0;
  at(10); assert.equal(rings, 1); assert.equal(wheels, 1);
  at(21); assert.equal(rings, 2);
  for (const bike of bikes) bike.hit = true;
  at(22); at(60); assert.equal(wheels, 0); assert.equal(rings, 2);
});

test('only new or substantially worse car glass damage cues a crack', async () => {
  const { beat, panel, mend } = await import('../src/dents.js');
  const car = panel({ L: 4.2, W: 1.79, H: 1.46, f: 1.27, b: -1.34, r: .325 });
  const cracks = (time, speed) => beat(car, 2, 0, speed, { time }).has('glass');
  assert.equal(cracks(1, 3), false);
  assert.equal(cracks(2, 9), true);
  assert.equal(cracks(3, 9), false);
  assert.equal(cracks(4, 16), true);
  assert.equal(cracks(5, 20), false);
  mend(car);
});

test('a blow breaks only the pane it lands on, and only a shop has panes', async () => {
  const { paneAt } = await import('../src/shatter.js'), short = [0, 0, 4, 0, 0, -1, 1, false], long = [10, 0, 46, 0, 0, -1, 1, false], raised = [60, 0, 64, 0, 0, -1, 1, true];
  const a = paneAt([short], 3, -.4); assert.ok(Math.abs(a.x - 2) < 1e-6 && Math.abs(a.hw - 2) < 1e-6 && Math.abs(Math.abs(a.u) - 1) < 1e-6);
  const b = paneAt([long], 20, -.4); assert.ok(b.hw < 3 && Math.abs(b.x - 20) <= b.hw + 1e-6, 'a front of 36 m is several panes'); assert.equal(paneAt([short, long], 7, -.4), null); assert.equal(paneAt([short], 2, -3), null); assert.equal(paneAt([raised], 62, -.4), null);
});

test('each alarm cut starts with the flash and a second hit keeps its phase', async () => {
  const { alarms, PACE } = await import('../src/alarm.js');
  for (const [kind, period] of PACE.entries()) {
    let lights;
    const a = alarms(), car = { x: 0, y: 0, own: { seed: (kind + .5) / 3, light: v => { lights = v; } } };
    a.start(car, 6);
    assert.equal(a.on.get(car).kind, kind);
    a.tick(.19, car);
    assert.equal(lights, 3);
    a.tick(period / 2, car);
    assert.equal(lights, 0);
    a.start(car, 6);
    a.tick(period / 2, car);
    assert.equal(lights, 3);
    a.clear();
    assert.equal(lights, 0);
  }
});

test('the alarm of a parked car starts from a real knock, blinks, and gives up', async () => {
  const { alarms } = await import('../src/alarm.js'), seen = new Set(), car = () => ({ x: 5, y: 0, own: { seed: .5, light: v => { seen.add(v); } } }), a = alarms(), c = car(), me = { x: 0, y: 0 };
  a.start(c, .5); assert.equal(a.on.size, 0, 'a touch does nothing'); a.start(c, 3); assert.equal(a.on.size, 1); let t = 0; while (a.on.size && t < 60) { a.tick(.1, me); t += .1; } assert.ok(t > 15 && t < 26, 'it ends by itself after ' + t); assert.ok(seen.has(3) && seen.has(0));
  a.start(c, 3); a.tick(.1, { x: 900, y: 0 }); assert.equal(a.on.size, 0, 'nobody hears it from far away');
});
test('every type of car reaches its own top speed, a heavy one is slower to go and to turn, and the first car drives as before', async () => {
  const { grip, thrust, steering, PLAIN } = await import('../src/tyres.js'), { ride } = await import('../src/rides.js'), size = { hatch: { L: 4.2, W: 1.79, H: 1.46, f: 1.27, b: -1.34, cowl: .97, ws: [.95, .1] }, van: { L: 5.1, W: 1.95, H: 2, f: 1.6, b: -1.6, cowl: 1.1, ws: [1.9, 1.3] }, bus: { L: 12, W: 2.55, H: 3.1, f: 3, b: -3, bus: 1 } }, got = {};
  for (const k in size) { const r = ride(k, size[k]), m = { v: 0, side: 0, w: 0, h: 0, steer: 0, ride: r }; let t = 0, t50 = 0; for (; t < 60; t += .016) { const sp = m.v; grip(m, { pull: thrust(sp, r), brake: 0, mu: .95 * r.grab, drag: sp * (.03 + sp * .0009) * r.drag + .2 }, .016); if (!t50 && sp > 13.9) t50 = t; } assert.ok(Math.abs(m.v - r.top) < .8, `${k} ${m.v * 3.6}`);
    const q = { v: 9, side: 0, w: 0, h: 0, steer: 0, ride: r }; for (let i = 0; i < 90; i++) { q.steer += (steering(q, 1, .95) - q.steer) * .14; grip(q, { pull: 1, brake: 0, mu: .95 * r.grab, drag: 0 }, .016); } got[k] = [t50, q.h]; for (const [u, w] of r.feelers) assert.ok(Math.abs(u) <= r.L / 2 && Math.abs(w) <= r.W / 2); }
  assert.ok(got.hatch[0] < got.van[0] && got.van[0] < got.bus[0] && got.hatch[1] > got.van[1] && got.van[1] > got.bus[1], JSON.stringify(got));
  const h = ride('hatch', size.hatch); for (const k of ['mass', 'front', 'rear', 'turn', 'lock', 'pull', 'power', 'half', 'roll', 'cg']) assert.ok(Math.abs(h[k] - PLAIN[k]) < 1e-6, k);
});
test('damage goes with a car that changes hands', async () => {
  const { beat, panel, pass } = await import('../src/dents.js'), t = { L: 4.2, W: 1.79, H: 1.46, f: 1.27, b: -1.34, r: .325 }; let mine = 0, theirs = 0; const a = panel(t, r => { mine = r; }), b = panel(t, r => { theirs = r; }); beat(a, 2, .6, 9, { time: 900 }); const row = a.row, n = a.dents.length; assert.ok(row && n);
  pass(a, b); assert.ok(!a.row && !a.dents.length && mine === 0); assert.ok(b.row === row && b.dents.length === n && theirs === row); beat(a, -2, 0, 9, { time: 905 }); assert.ok(a.row && a.row !== row && b.dents.length === n);
});
test('the clips of the Tour are short, move smoothly and begin and end where they were asked to', async () => {
  const { CLIPS, shoot } = await import('../src/clips.js'), film = new Map(CLIPS.map(c => [c.name, shoot(c)]).reverse()); // the first of those that share a name
  assert.equal(CLIPS[0].name, 'Magasin');
  for (const c of CLIPS) { const o = shoot(c), many = CLIPS.filter(d => d.name === c.name); assert.ok(c.secs >= 1.4 && c.secs <= 8.5, c.name); if (!c.keys && many.length === 1) assert.ok(c.secs >= 5, c.name + ' is no still'); assert.ok(o.n * .02 >= c.secs, c.name + ' is long enough'); for (const k of ['x', 'y', 'v', 'way', 'turn', ...c.how === 'drive' ? [] : ['h', 'tilt'], ...c.keys ? ['z'] : []]) assert.ok(o[k].length >= o.n && o[k].every(Number.isFinite), c.name + ' ' + k);
    for (let i = 1; i < o.n; i++) { assert.ok(Math.hypot(o.x[i] - o.x[i - 1], o.y[i] - o.y[i - 1]) < 2.2, c.name + ' jumps'); if (c.how !== 'drive') assert.ok(Math.abs(o.h[i] - o.h[i - 1]) < .06, c.name + ' turns too fast'); } }
  const s = film.get('Salling Rooftop'), turned = Math.abs(s.h[s.n - 1] - s.h[0]); assert.ok(turned > 2.7 && turned < 3.4, 'half a turn over the roof: ' + turned);
  const at = (n, x, y, z) => { const o = film.get(n); assert.ok(Math.hypot(o.x[0] - x, o.y[0] - y, o.z[0] - z) < 2, n); }; at('Magasin', 8.96, 62.7, 19); at('Lighthouse and Isbjerget', 1413.4, 891.8, 19.6); at('Salling Rooftop', -28.3, -225, 30); at('Domkirken', 70.9, 149.5, 27); at('Mindet and De Fem Søstre', 412, -732, 93); at('Aarhus H', -451.7, -748.6, 13.5);
  const d = film.get('Mindet and De Fem Søstre'), { DLG } = await import('../src/sydhavn-plan.js'), [ox, oy] = DLG.at(0, 0); d.x.forEach((x, i) => { const u = (x - ox) * DLG.e[0] + (d.y[i] - oy) * DLG.e[1]; assert.ok(u < DLG.TOWER - 6, 'round to the left before the tower'); }); assert.ok(d.lean[Math.round(4.4 / .02)] > .4 && Math.abs(d.lean[0]) < .01, 'leaning to the left');
  const { toChurch } = await import('../src/church.js'), k = film.get('Domkirken'), side = u => { const i = k.x.findIndex((x, i) => toChurch(x, k.y[i])[0] > u); return toChurch(k.x[i], k.y[i])[1]; }; assert.ok(side(20) > 1.2 && side(31) < -1.2 && side(55) > 1.5, 'left, right and left of the chandeliers'); assert.ok(!CLIPS.some(c => c.how === 'drive' && c.into), 'nobody drives indoors'); assert.ok(k.lean.every(v => Math.abs(v) < .17) && k.lean.every((v, i) => !i || Math.abs(v - k.lean[i - 1]) < .006), 'leaning gently');
  { const e = CLIPS.find(c => /Danish weather/.test(c.name)), f = film.get('Experience typical Danish weather'), g = e.path, far = Math.min(...f.x.map((x, i) => { let m = 1e9; for (let j = 0; j + 1 < g.length; j++) { const [a, b] = g[j], [c, d] = g[j + 1], L = Math.hypot(c - a, d - b), u = ((x - a) * (c - a) + (f.y[i] - b) * (d - b)) / L; if (u >= -1 && u <= L + 1) m = Math.min(m, ((x - a) * (b - d) + (f.y[i] - b) * (c - a)) / L); } return m; })); assert.ok(far > .4, 'left of the parked cars in Fiskergade: ' + far); }
  const h = film.get('Aarhus H'); h.x.forEach((x, i) => { if (x > -290 && x < -250) assert.ok(h.z[i] < -1.6, 'below Bruuns Bro'); });
});
test('whoever flies below a bridge stays below it, and nobody flies through it', async () => {
  const { foot } = await import('../src/foot.js'), world = { height: (x, y, up) => Math.abs(x) < 10 && up !== false ? .1 : -5.5, dist: () => 9 }, w = foot({ world, hits: new Map(), solid: () => 0, frame: [-500, -500, 500, 500], S: { camShake: 0 }, step() {}, canvas: { addEventListener() {} }, active: () => true }), key = k => (...l) => l.includes(k) ? 1 : 0, p = w.p;
  w.hover(-30, 0, -3, 0, 0); for (let i = 0; i < 400 && p.x < 30; i++) { w.fly(.016, key('KeyW')); assert.ok(p.z < -2, 'thrown up at ' + p.x); } assert.ok(p.x > 25);
  w.hover(0, 0, -3, 0, 0); for (let i = 0; i < 300; i++) w.fly(.016, key('Space')); assert.ok(p.z < -1.3); w.hover(0, 0, 6, 0, 0); for (let i = 0; i < 300; i++) w.fly(.016, key('KeyQ')); assert.ok(p.z > 1.2);
});
test('the football match on the stadium goes on by itself, and nobody leaves the pitch', async () => {
  const { football, HALF, SIDE } = await import('../src/football.js'), g = football(11), owners = new Set(); let goals = 0;
  for (let i = 0; i < 60 * 600; i++) { g.tick(1 / 60); if (g.owner) owners.add(g.owner); goals = g.score[0] + g.score[1]; for (const p of g.players) assert.ok(Math.abs(p.u) < HALF + 4 && Math.abs(p.v) < SIDE + 4, 'on the pitch'); assert.ok(Math.abs(g.ball.u) < HALF + 6 && g.ball.z < 25); }
  assert.ok(owners.size > 16, 'nearly everybody has had the ball'); assert.ok(goals < 12);
});
test('the map of the outer town is drawn a tile at a time, so the game does not stop for it', async () => {
  const raw = f => fs.readFileSync(new URL(`../public/data/${f}`, import.meta.url)), read = f => JSON.parse(zlib.gunzipSync(raw(f))), first = f => { const b = raw(f); return JSON.parse(zlib.gunzipSync(b.subarray(20, 20 + b.readUInt32LE(0)))); }, core = read('core.bin'), [nx, ny] = core.tiles, city = join(core, Array.from({ length: nx * ny }, (_, k) => first(`tiles/${k % nx}_${k / nx | 0}.bin`)));
  let made = 0; const had = globalThis.Path2D; globalThis.Path2D = class { constructor() { made++; } moveTo() {} lineTo() {} closePath() {} arc() {} rect() {} addPath() {} };
  try { const { drawing } = await import('../src/chart.js'), t = () => ({ x: 0, y: 0, far: { g: [], f: [], w: [], h: [], t: [], r: [] } }), all = [t(), t(), t()], { widen } = drawing({ city: { ...city, whole: read('outer.bin') }, deck: [], library: [], places: [] }); made = 0; const make = widen(all); assert.equal(made, 0, 'nothing is drawn at once'); make(all[0]); assert.ok(made > 0 && all[0].p && !all[1].p, 'one tile only'); }
  finally { globalThis.Path2D = had; }
  const code = fs.readFileSync(new URL('../src/map.js', import.meta.url), 'utf8'); assert.match(code, /later\(\(\) => make\(t\)\)/);
});
test('every song on the car radio is there, with the name it was made under', async () => {
  const { SONGS } = await import('../src/radio.js'), made = (await import('../scripts/radio-songs.mjs')).SONGS; assert.deepEqual(SONGS, made.map(s => [s.id, s.title, s.genre]));
  for (const [id] of SONGS) { const n = fs.statSync(new URL(`../public/radio/${id}.m4a`, import.meta.url)).size; assert.ok(n > 1e6 && n < 4e6, id + ' ' + n); }
});
test('without rooms behind them the windows are still lit at night', () => {
  const code = fs.readFileSync(new URL('../src/rooms.js', import.meta.url), 'utf8'), lit = code.slice(code.indexOf('#ifndef NO_ROOMS')); assert.ok(lit.indexOf('#endif') < lit.indexOf('wNight);}}'), 'the plain light stays when the rooms are left out of the shader');
});

test('bicycles have the parts the shader looks for, and chandeliers stay clear of the Tour', async () => {
  const { bicycle } = await import('../src/bicycle.js'), { BIKE } = await import('../src/bicycle-plan.js'), { Stuff } = await import('../src/stuff.js'), { chandelier } = await import('../src/domkirke-brass.js');
  for (const plain of [false, true]) { const g = bicycle(plain), part = g.attributes.part, p = g.attributes.position, have = new Set(); for (let i = 0; i < part.count; i++) have.add(part.getX(i)); assert.deepEqual([...have].sort((a, b) => a - b), [0, 1, 2, 3, 4, 10, 20, 33, 43, 50]);
    for (const z of [-1, 1]) for (const [x, y, w] of BIKE.grips(z)) { let d = 9; for (let i = 0; i < p.count; i++) if (part.getX(i) === 3) d = Math.min(d, Math.hypot(p.getX(i) - x, p.getY(i) - y, p.getZ(i) - w)); assert.ok(d < .03, 'the bars end where the hands take hold'); } }
  const s = new Stuff(null); chandelier(s); let r = 0; for (let i = 0; i < s.P.length; i += 3) r = Math.max(r, Math.hypot(s.P[i], s.P[i + 2])); assert.ok(r < .9 && s.P.every(Number.isFinite), 'the camera flies past 0.9 m from the middle');
});

test('the search on the map finds the nine filling stations, also before the names are fetched', async () => {
  const { entries, search } = await import('../src/search.js'), { PLACES } = await import('../src/places.js'), { MARKS } = await import('../src/marks/plan.js'), all = entries(PLACES, { h: [], s: [] }), want = MARKS.filter(m => m.with === 'tank');
  assert.equal(want.length, 9);
  for (const t of ['filling', 'filling station', 'tankstation', 'petrol']) { const { hits } = search(all, t); for (const m of want) assert.equal(hits.filter(e => Math.hypot(e.x - m.at[0], e.y - m.at[1]) < 20).length, 1, t + ' ' + m.id); for (const e of hits) assert.match(e.name, /filling station/i); }
});
test('the search on the map finds places, houses and streets, with and without Danish letters', async () => {
  const { entries, search } = await import('../src/search.js'), { PLACES } = await import('../src/places.js'), { gunzipSync } = await import('node:zlib'), all = entries(PLACES, JSON.parse(gunzipSync(fs.readFileSync(new URL('../public/data/names.bin', import.meta.url))))), first = t => { const { hits } = search(all, t); return hits.length ? hits[0].kind + ' ' + hits[0].name : ''; };
  assert.equal(first('mejlb'), 'place Mejlborg'); assert.equal(first('Vestergade'), 'street Vestergade'); assert.equal(first('skt pauls'), 'place Sankt Pauls Kirke'); assert.equal(first('europahus'), 'house Europahuset'); for (const t of ['sønder alle', 'sonder alle', 'soender allé']) assert.equal(first(t), 'street Sønder Allé');
  assert.ok(search(all, 'rådhus').total > 1); assert.deepEqual(search(all, 'radhus').hits.map(e => e.name), search(all, 'raadhus').hits.map(e => e.name)); assert.equal(search(all, '  ').total, 0); assert.equal(search(all, 'zzz').total, 0); assert.equal(search(all, 'vej').hits.length, 30);
  assert.equal(all.filter(e => e.name === 'Mejlborg').length, 1, 'a place is not there twice'); for (const e of all) assert.ok(Number.isFinite(e.x + e.y), e.name);
});

test('fire engines: wired like the ambulance, long like a bus, and off the narrow lanes', async () => {
  const { TRUCKS } = await import('../src/trucks.js'), { ride, along, large, TYPES } = await import('../src/rides.js'), { WEIGHTS, carShape } = await import('../src/movable-shapes.js');
  assert.deepEqual(along('hatch'), [-1.3, 0, 1.3]); assert.equal(large('ambu'), false); assert.equal(large('bus'), true);
  for (const [type, t] of Object.entries(TRUCKS)) {
    assert.ok(TYPES.includes(type) && WEIGHTS[type] > 10000 && large(type));
    const r = ride(type, t), l = along(type);
    assert.ok(r.blue && r.long && r.half > 3.8); assert.deepEqual(r.rings, l);
    assert.ok(t.L / 2 - Math.max(...l) < 1.3 && l.every((v, i) => !i || v - l[i - 1] < 2.6), type + ' has a gap in its circles');
    assert.ok(carShape(t, WEIGHTS[type]).flat().every(v => typeof v === 'string' || isFinite(v)));
    assert.ok(t.blues.every(b => b.length === 4));
  }
});

test('whoever changes from an ambulance to a bus leaves the blue lights behind at once', async () => {
  const { readFileSync } = await import('node:fs'), main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), wear = main.match(/me\.blue = !!o\.call;.{0,80}/)?.[0] || '';
  assert.match(wear, /mine\.blue = mine\.call = !!\(o\.call && model\.t\.blues\)/); // life.js draws a glow for each lamp of whoever has them on: a bus has none, and the game stopped there in the middle of the Tour
});

test('settings saved with the old picture get the new one, unless they were changed', async () => {
  const { DEFAULTS, PRESETS, quality, regrade } = await import('../src/look.js');
  const old = { ...DEFAULTS, vignette: .16, grain: 0, bloomStrength: .06, presetVersion: 3 }; delete old.eye;
  assert.equal(quality(regrade({ ...old })), 'Standard');
  assert.equal(quality(regrade({ ...old, ...PRESETS.Low, eye: undefined })), 'Low');
  assert.equal(quality(regrade({ ...DEFAULTS, curve: 6, exposure: 1.15, contrast: 1.06, saturation: 1, presetVersion: 4 })), 'Standard');
  assert.equal(regrade({ ...old, exposure: 1.6 }).exposure, 1.6);
  assert.deepEqual(regrade({}), {});
});

test('every button of the phone menu that borrows from the ordinary one finds it', () => {
  const page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), touch = fs.readFileSync(new URL('../src/touch.js', import.meta.url), 'utf8');
  const asked = [...touch.matchAll(/\[(data-[a-z]+)(?:=([a-z]+))?\]/g)].map(m => m[2] ? `${m[1]}="${m[2]}"` : m[1]);
  assert.ok(asked.length > 8);
  for (const a of asked) assert.ok(page.includes(a), a + ' is not in index.html');
});

test('the clip with the tram: the car brakes, stands still and keeps looking the same way', async () => {
  const { CLIPS, shoot } = await import('../src/clips.js'), c = CLIPS.find(c => c.tram), o = shoot(c), end = o.n - 1, k = Math.round((c.stop + .5) / .02);
  assert.ok(o.v[5] > 7 && o.v[k] < .01 && Math.hypot(o.x[end] - o.x[k], o.y[end] - o.y[k]) < .01, 'it stands');
  assert.ok(Math.abs(o.way[end] - o.way[0]) < .08 && Math.abs(o.way[end] + .47) < .05, 'heading ' + o.way[end]);
  assert.ok(c.tram.v * c.secs > 85, 'the whole tram gets across');
  for (const q of c.cars) { const p = shoot({ how: 'drive', secs: c.secs, ...q }); assert.ok(p.v.every(v => v < .01)); assert.ok(Math.hypot(p.x[0] - o.x[end], p.y[0] - o.y[end]) > 5, q.type); }
});

test('a house of the outer town is as high as its highest part in the map', () => {
  const near = (file, x, y) => { const b = fs.readFileSync(new URL('../public/data/wards/' + file, import.meta.url)), l = JSON.parse(zlib.gunzipSync(b.subarray(20, 20 + b.readUInt32LE(0)))).buildings; return l.filter(o => Math.hypot(o.c[0] - x, o.c[1] - y) < 45).reduce((m, o) => Math.max(m, o.H), 0); };
  const tallest = (x, y) => fs.readdirSync(new URL('../public/data/wards', import.meta.url)).reduce((m, f) => Math.max(m, near(f, x, y)), 0);
  assert.ok(Math.abs(tallest(-1873, -513) - 58) < .1, 'Systematic'); assert.ok(tallest(-800, 1765) > 48, 'BaseCamp, 18 storeys'); assert.ok(tallest(-1250, -1065) > 17, 'Læssøesgades Skole');
});
test('one can walk up onto Havnebadet and Hipsterhøjen, without a jump on the way, and down again at the far end', async () => {
  const { BATH, LINE } = await import('../src/havnebad-plan.js'), { HIP, WAY } = await import('../src/squares-plan.js');
  for (const [L, way, top] of [[BATH, LINE, 2.8], [HIP, WAY, .95]]) for (const r of L === BATH ? [way, [...way].reverse()] : [way]) {
    let up = false, z = .12, high = 0, down = false; for (let i = 0; i + 1 < r.length; i++) { const [a, b] = [r[i], r[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let s = 0; s < l; s += .05) { const x = a[0] + d[0] * s, y = a[1] + d[1] * s; if (!up && !down) { if (L.on(x, y, z, d[0] * 1.4, d[1] * 1.4)) up = true; else continue; } if (down) continue; const h = L.height(x, y); assert.ok(Math.abs(h - z) < .2, `${L.id}: a step of ${Math.abs(h - z)} at ${x}, ${y}`); assert.ok(L.free(x, y) > .1, `${L.id}: blocked at ${x}, ${y}`); z = h; high = Math.max(high, z); if (L === BATH && high > 2 && L.off(x, y, d[0] * 1.4, d[1] * 1.4)) { down = true; assert.ok(z < .4, 'one would drop at the end'); } } }
    assert.ok(high > top, `${L.id}: only ${high} m up`); assert.ok(L === HIP || down, 'no way down at the far end'); }
});
test('every place on the map has a name of its own and a look', async () => {
  const { PLACES } = await import('../src/places.js'), names = PLACES.map(p => p.name); assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
  for (const n of ['Vesterbro Torv', 'Mølleparken', 'Hipsterhøjen', 'Elvirasminde', 'VIA Campus C', 'Havnens Perle', 'Systematic', 'BaseCamp', 'Djurslands Bank Arena']) { const p = PLACES.find(p => p.name === n); assert.ok(p?.icon, n); }
});

test('the ends of a long house stand as high as its middle, and Vestervang and Aarhus Amtssygehus can be passed through', async () => {
  const { gunzipSync } = await import('node:zlib'), dir = new URL('../public/data/wards/', import.meta.url), all = fs.readdirSync(dir).flatMap(f => { const b = fs.readFileSync(new URL(f, dir)); return JSON.parse(gunzipSync(b.subarray(20, 20 + b.readUInt32LE(0)))).buildings; });
  for (const id of [104303109]) { const H = all.filter(b => b.whole === id).map(b => b.H); assert.ok(H.length > 2, 'pieces of ' + id); assert.ok(Math.min(...H) > 9, id + ' ' + H); }
  const within = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }, solid = (x, y) => all.some(b => b.r && b.r[0] && within(b.r[0], x, y)), at = (o, a, u, v) => [o[0] + Math.cos(a) * u - Math.sin(a) * v, o[1] + Math.sin(a) * u + Math.cos(a) * v];
  for (const [o, a, u, v, side] of [[[-1404.7, 301], Math.atan2(71.7, 1.1), 34.6, -5.7, 6], [[-836.8, 681.2], -.2804, -30.3, 7, 6], [[-836.8, 681.2], -.2804, 30, 7, 6]]) { assert.ok(!solid(...at(o, a, u, v)), 'a wall in the passage at ' + at(o, a, u, v)); assert.ok(solid(...at(o, a, u + side, v)), 'no house beside it'); }
});

test('cloth hangs still without wind, blows out in it, keeps its size and its upper edge', async () => {
  const { cloth, N } = await import('../src/cloth.js'); const tip = c => c.at[(N * N - 1 - (N >> 1)) * 3 + 2], low = c => c.at[(N * N - 1 - (N >> 1)) * 3 + 1];
  for (const [w, h, k] of [[1.25, 1.35, 1], [.46, .52, .05]]) {
    const calm = cloth(w, h, k, 1), gale = cloth(w, h, k, 1); let out = 0; for (let i = 0; i < 900; i++) { calm.tick(1 / 60, 0, 0); gale.tick(1 / 60, 1, 9); if (i > 200) out += tip(gale) / 699; }
    assert.ok(Math.abs(tip(calm)) < .1 * h && low(calm) < -.95 * h && low(calm) > -1.1 * h, 'hangs'); assert.ok(out > .5 * h, 'blows with the wind');
    for (let r = 1; r < N; r++) { const a = (r * N + 4) * 3, b = a - N * 3; assert.ok(Math.hypot(...[0, 1, 2].map(j => gale.at[a + j] - gale.at[b + j])) < h / (N - 1) * 1.2, 'does not stretch'); } for (let c = 0; c < N; c++) assert.ok(gale.at[c * 3 + 1] === 0);
  }
});
test('the parasols of Havnens Perle keep clear of each other, and its car stands on its roof', async () => {
  const src = fs.readFileSync(new URL('../src/perle.js', import.meta.url), 'utf8'), l = JSON.parse(src.match(/const \[u, v, r\] of (\[\[.*?\]\]) \/\*/)[1]); assert.equal(l.length, 3);
  for (const [i, a] of l.entries()) for (const b of l.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > a[2] + b[2]);
  const { ROOFCAR } = await import('../src/named-plan.js'), a = Math.atan2(-13.3, 12.8), x = ROOFCAR[0] - 673.8, y = ROOFCAR[1] - 699.3, u = x * Math.cos(a) + y * Math.sin(a), v = y * Math.cos(a) - x * Math.sin(a); assert.ok(u > 1 && u < 4 && v > 2.5 && v < 10.5); // the white part is 5 by 13 m
});

test('yard visitors face each other and walk both ways at the height of the roof', async () => {
  const { yard } = await import('../src/yard.js'), { pairUp } = await import('../src/people.js');
  const { locals, table, stroll } = yard();
  const g = Object.assign((u, v) => [u, v], { a: 0 });
  table(g, .1, .72, .42, 0);
  pairUp(locals);
  assert.ok(locals.every(a => a.sit && a.z === .1));
  assert.ok(locals.some(a => a.mate?.mate === a));
  stroll([0, 0], [5, 0], u => 3 + u * 2, true);
  const a = locals.at(-1), ends = new Set();
  for (let i = 0; i < 900; i++) {
    a.stroll(.05, 1.4, {});
    assert.ok(a.roof && a.x >= 0 && a.x <= 5 && Math.abs(a.z - (3 + .4 * a.x)) < 1e-6);
    if (a.x === 0 || a.x === 5) ends.add(a.x);
  }
  assert.equal(ends.size, 2);
});

test('the numbers at the bus station read the right way round from both sides', async () => {
  const src = fs.readFileSync(new URL('../src/rutebil.js', import.meta.url), 'utf8'), i = src.indexOf('flags.forEach(([p, , d], i)'), body = src.slice(i, src.indexOf('const g = new THREE.BufferGeometry()', i));
  const P = [], T = [], I = []; new Function('flags', 'P', 'T', 'I', body)([[[5, 7], 1, [.6, .8]], [[9, 2], 2, [-.8, .6]]], P, T, I); assert.equal(I.length, 24);
  for (let k = 0; k < I.length; k += 3) { const [a, b, c] = I.slice(k, k + 3), u = j => T.slice(j * 2, j * 2 + 2), [A, B, C] = [u(a), u(b), u(c)]; assert.ok((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0, 'mirrored'); }
  const v = j => new THREE.Vector3(...P.slice(j * 3, j * 3 + 3)), n = k => { const [a, b, c] = I.slice(k, k + 3).map(v); return b.sub(a).cross(c.sub(a)).normalize(); }; assert.ok(n(0).dot(new THREE.Vector3(.6, 0, -.8)) > .99 && n(6).dot(new THREE.Vector3(-.6, 0, .8)) > .99, 'faces outward');
});

test('lucky flights only visit hand-modelled buildings with stories and skip the last destination', async () => {
  const { luckyPlace } = await import('../src/guide-view.js');
  const a = { model: 'a', story: 'A' }, b = { model: 'b', story: 'B' };
  const places = [{ story: 'A street' }, { ...a, room: 'cathedral' }, a, b, { model: 'c' }];
  assert.equal(luckyPlace(places, null, () => 0), a);
  assert.equal(luckyPlace(places, null, () => .999), b);
  assert.equal(luckyPlace(places, a, () => 0), b);
  assert.equal(luckyPlace(places, b, () => .999), a);

  const catalogue = JSON.parse(fs.readFileSync(new URL('../src/guide-data.json', import.meta.url))).places;
  const models = catalogue.filter(p => p.model);
  assert.ok(models.length > 100);
  for (const [i, p] of models.entries()) {
    assert.ok(fs.existsSync(new URL('../src/' + p.model + '.js', import.meta.url)), p.name);
    assert.equal(luckyPlace(catalogue, null, () => (i + .5) / models.length), p);
  }
  assert.deepEqual(models.filter(p => p.name === 'Aulaen').map(p => p.model), ['uni']);
  assert.ok(models.some(p => p.name === 'Aarhus Domkirke'));
  assert.ok(models.some(p => p.name === 'Marselisborg Slot'));
  assert.ok(!models.some(p => ['Møllestien', 'Sankt Clemens Bro', 'Your rainbow panorama'].includes(p.name)));
});

test('guide flights clear the published buildings and terrain throughout the catalogue', async () => {
  const { guideView } = await import('../src/guide-view.js'), { solids } = await import('../src/foot.js');
  const { widen } = await import('../src/tiles.js'), { rise, setHills, lift } = await import('../src/levels.js');
  const { DLG, DOME } = await import('../src/sydhavn-plan.js'), { TALL } = await import('../src/named-plan.js');
  const { places } = JSON.parse(fs.readFileSync(new URL('../src/guide-data.json', import.meta.url)));
  const read = name => fs.readFileSync(new URL('../public/data/' + name + '.bin', import.meta.url));
  const open = bytes => JSON.parse(zlib.gunzipSync(bytes));
  const tile = name => { const b = read(name); return open(b.subarray(20, 20 + b.readUInt32LE(0))); };
  const core = widen(open(read('core')), open(read('outer'))), [nx, ny] = core.tiles;
  const city = join(core, Array.from({ length: nx * ny }, (_, i) => tile('tiles/' + i % nx + '_' + Math.floor(i / nx))));
  setHills(city.hills);
  const solid = solids(city), centre = { buildings: city.buildings, trees: city.props.trees };
  solid.add([...DLG.tall, ...DOME.tall, ...TALL]);
  const wards = city.whole.wards.map(([i, j]) => {
    const { buildings, props } = tile('wards/' + i + '_' + j);
    solid.add(buildings);
    // The main thread receives the footprints without the detailed walls.
    return { x: city.frame[0] + i * 512 + 256, y: city.frame[1] + j * 512 + 256,
      buildings: buildings.map(({ c, H, roof, r, gone, open }) => ({ c, H, roof, r, gone, open })), trees: props.trees };
  });
  for (const p of places) if (!p.room) {
    const tiles = [centre, ...wards.filter(t => Math.abs(p.x - t.x) < 500 && Math.abs(p.y - t.y) < 500)];
    for (const aspect of [16 / 9, .48]) {
      const { x, y, z, h, tilt } = guideView(p, tiles, solid, rise, 58, aspect);
      assert.ok([x, y, z, h, tilt].every(Number.isFinite), p.name);
      assert.ok(!solid(x, y, z) && z >= lift(x, y, true) + 1.2 && z <= 450, p.name);
      const camera = new THREE.PerspectiveCamera(58, aspect, .15, 2600);
      camera.position.set(x, z, -y);
      camera.lookAt(x + Math.cos(h), z + Math.tan(tilt), -y - Math.sin(h));
      camera.updateMatrixWorld();
      const centre = new THREE.Vector3(p.x, rise(p.x, p.y) + p.h / 2, -p.y).project(camera);
      assert.ok(Math.abs(centre.x) < .85 && Math.abs(centre.y) < .85 && Math.abs(centre.z) < 1, p.name);
      // The centre line must have open air in front of the lens. Further
      // along it may meet the building itself, well before its map point.
      for (let d = 1; d < .3 * Math.hypot(p.x - x, p.y - y); d++)
        assert.ok(!solid(x + d * Math.cos(h), y + d * Math.sin(h), z + d * Math.tan(tilt)), p.name);
    }
  }
});

test('the lids over the stairs in Gellerup stand on the roofs', async () => {
  const { default: build } = await import('../src/marks/gellerup.js'), { Kit } = await import('../src/kit.js'), { Pen } = await import('../src/mesh.js');
  const pen = new Pen(), glass = [], roof = [[-4199.2, 303.9], [-4186.6, 305.9], [-4204.6, 418.9], [-4217.2, 416.9]];
  build({ pen, glass, block: [], kit: (a, b) => new Kit(pen, a, b, glass), B: () => null }, { lamps: [], moving: [] }).next(); // the first block
  let far = -99; for (let i = 0; i < pen.n; i++) { const x = pen.P[i * 3], y = -pen.P[i * 3 + 2]; for (const [k, a] of roof.entries()) { const b = roof[(k + 1) % 4]; far = Math.max(far, ((b[1] - a[1]) * (x - a[0]) - (b[0] - a[0]) * (y - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1])); } }
  assert.ok(pen.n > 1000 && far < 1, `something stands ${far.toFixed(1)} m outside the walls`); // 7.6 m until 1 January 2027
});

test('temporal AA follows a picture moved aside for the guide card', async () => {
  const THREE = await import('three'), { temporal } = await import('../src/taa.js');
  const camera = new THREE.PerspectiveCamera(58, 2, .1, 1000), time = temporal({}, { pass: (code, uniforms) => ({ code, uniforms }), draw() {}, half() {}, VIEWPOS: '', shared: {} });
  camera.setViewOffset(1600, 800, 200, 50, 1600, 800);
  const before = camera.projectionMatrix.clone(), inverse = camera.projectionMatrixInverse.clone();
  for (let i = 0; i < 16; i++) {
    const back = time.shift(camera, 1600, 800), one = camera.projectionMatrix.clone().multiply(camera.projectionMatrixInverse).elements;
    new THREE.Matrix4().elements.forEach((v, k) => assert.ok(Math.abs(one[k] - v) < 1e-9, 'the inverse keeps the offset')); // until 1 January 2027 it was lost
    back();
  }
  assert.deepEqual(camera.projectionMatrix.elements, before.elements);
  assert.deepEqual(camera.projectionMatrixInverse.elements, inverse.elements);
  // where a point lands, and back again as worldAt and posAt do it
  const e = camera.projectionMatrix.elements, p = new THREE.Vector3(3, -2, -40), q = p.clone().applyMatrix4(camera.projectionMatrix);
  assert.ok(Math.abs((q.x + e[8]) * 40 / e[0] - 3) < 1e-9 && Math.abs((q.y + e[9]) * 40 / e[5] + 2) < 1e-9);
});

test('a place that comes after the start has a stand-in of its own', async () => {
  const { layDistant } = await import('../src/distant.js');
  const house = (x, more) => { const r = [[x, 0], [x + 10, 0], [x + 10, 10], [x, 10]]; return { id: x, H: 9, y: 0, n: 3, a: 100, c: [x + 5, 5], r: [r], roof: { flat: 1 }, skip: () => true, noRoof: true, w: r.map((p, i) => [...p, ...r[(i + 1) % 4], 0, 0, 0]), ...more }; };
  const [tile] = layDistant({ buildings: [house(10), house(30, { late: 4 }), house(50, { late: 7 }), house(70, { late: 4 })] });
  assert.deepEqual(tile.late, [4, 7]); // until 1 January 2027 all shared one, and the station's stayed until its neighbours had come
  assert.equal(tile.sets.length, 4);
  const reach = s => { const x = s.position.filter((_, i) => i % 3 === 0); return [Math.min(...x), Math.max(...x)].map(Math.round); };
  assert.deepEqual([1, 2, 3].map(i => reach(tile.sets[i])), [[10, 20], [30, 80], [50, 60]]);
});

test('a label stands on the roof that is really there', async () => {
  const { onRoof, visible } = await import('../src/guide-layout.js');
  const solid = (x, y, z) => Math.hypot(x, y) < 12 && z < 78 ? 78 : 0, rise = () => 0;
  const tower = { x: 0, y: 0, z: 34, kind: 'Kontor' }, eye = { x: 140, y: 0, z: 60 }, sees = () => visible(eye, { ...tower, aim: tower.z }, 140, solid, rise);
  assert.equal(sees(), false); // as TRÆ was until 1 January 2027
  tower.z = onRoof(tower, solid);
  assert.equal(tower.z, 78);
  assert.equal(sees(), true);
  assert.equal(onRoof({ ...tower, z: 75 }, solid), 75); // near enough: left as it is
  assert.equal(onRoof({ ...tower, z: 2, kind: 'Bro' }, solid), 2);
});

test('Byguide covers the map index and keeps sources local to each card', () => {
  const { places, sources } = JSON.parse(fs.readFileSync(new URL('../src/guide-data.json', import.meta.url)));
  const { h } = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/names.bin', import.meta.url))));
  const names = new Map();
  for (const p of places) {
    assert.ok(p.name && p.kind && p.address && p.refs.length, p.name);
    assert.ok([p.x, p.y, p.h].every(Number.isFinite), p.name);
    for (const ref of p.refs) assert.match(new URL(sources[ref]).protocol, /^https?:$/, p.name);
    const name = p.name.replace('New Aarch · Arkitektskolen Aarhus', 'New Aarch')
      .replace('As Seen Below – The Dome', 'The Dome').replace('Katolsk Vor Frue Kirke', 'Vor Frue Kirke');
    names.set(name, (names.get(name) || 0) + 1);
  }
  for (const [name] of h) {
    assert.ok(names.get(name) > 0, name);
    names.set(name, names.get(name) - 1);
  }
});

test('English city guide covers every place, paragraph and descriptive year', () => {
  const { places } = JSON.parse(fs.readFileSync(new URL('../src/guide-data.json', import.meta.url)));
  const english = JSON.parse(fs.readFileSync(new URL('../src/guide-en.json', import.meta.url)));
  const keys = places.map(p => p.name + ' ' + p.x);
  assert.equal(new Set(keys).size, places.length);
  assert.deepEqual(Object.keys(english).sort(), [...keys].sort());
  for (const [i, p] of places.entries()) {
    const en = english[keys[i]];
    assert.ok(en.kind, keys[i]);
    if (p.year && /[a-zæøå]/i.test(p.year)) assert.ok(en.year, keys[i]);
    assert.equal(!!en.story, !!p.story, keys[i]);
    if (p.story) {
      assert.notEqual(en.story, p.story, keys[i]);
      assert.equal(en.story.split('\n').length, p.story.split('\n').length, keys[i]);
      assert.doesNotMatch(en.story, /⁇|�|<unk>|\bundefined\b|\d{6}/, keys[i]);
    }
  }
});

test('Guide search prioritises names in either language and opens the original location', async () => {
  const { directory } = await import('../src/guide-layout.js');
  const { index, search } = await import('../src/search.js');
  const { places } = JSON.parse(fs.readFileSync(new URL('../src/guide-data.json', import.meta.url)));
  const english = JSON.parse(fs.readFileSync(new URL('../src/guide-en.json', import.meta.url)));
  const all = places.map(p => ({ ...p, en: english[p.name + ' ' + p.x] }));
  const homes = { cathedral: all.find(p => p.name === 'Aarhus Domkirke'), dokk: all.find(p => p.name === 'Dokk1') };
  for (const lang of ['da', 'en']) {
    let selected;
    const entries = index(directory(all, homes, p => { selected = p; }, lang));
    for (const term of ['Aarhus Domkirke', 'Aarhus Cathedral']) {
      const match = search(entries, term).hits[0];
      assert.equal(match.name, lang === 'da' ? 'Aarhus Domkirke' : 'Aarhus Cathedral');
      match.read();
      assert.equal(selected, homes.cathedral);
    }
    const art = search(entries, 'The Baptismal Font').hits[0];
    assert.deepEqual([art.x, art.y], [homes.cathedral.x, homes.cathedral.y]);
    art.read();
    assert.equal(selected.name, 'Døbefonten');
  }
});

test('Byguide on Banegårdspladsen drops the north-facing labels immediately on turning south, including with reversed depth', async () => {
  const { isMarker, projectAnchor } = await import('../src/guide-layout.js');
  const { places } = JSON.parse(fs.readFileSync(new URL('../src/guide-data.json', import.meta.url)));
  const place = name => places.find(p => p.name === name);
  assert.equal(isMarker(place('Banegårdspladsen')), false);
  assert.equal(isMarker(place('Møllestien')), false);
  assert.equal(isMarker(place('Christian X på Bispetorvet')), true);
  const camera = new THREE.PerspectiveCamera(60, 1.8, .1, 1200), v = new THREE.Vector3();
  camera.position.set(-260.86, 3, 617.55);
  for (const reversed of [false, true]) {
    camera.projectionMatrix.makePerspective(-.1, .1, .06, -.06, .1, 1200, THREE.WebGLCoordinateSystem, reversed);
    for (const north of [true, false]) {
      camera.lookAt(-260.86, 3, north ? 400 : 800);
      camera.updateMatrixWorld();
      for (const name of ['Aarhus Rådhus', 'The Mayor', 'Hotel Ritz']) {
        const p = place(name);
        assert.ok(isMarker(p));
        assert.equal(projectAnchor(v, camera, { ...p, aim: p.h }), north, name);
      }
      const station = place('Aarhus H');
      assert.equal(projectAnchor(v, camera, { ...station, aim: station.h }), false, 'station is to the side');
    }
  }
});

test('Byguide checks the ray to the displayed point and avoids stacking labels', async () => {
  const { visible, layout } = await import('../src/guide-layout.js');
  const eye = { x: 0, y: 0, z: 2 }, tower = { x: 90, y: 0, z: 60, aim: 20 };
  const flat = () => 0, house = x => x > 80 ? 60 : 0;
  assert.ok(visible(eye, tower, 90, house, flat));
  assert.ok(!visible(eye, tower, 90, (x, y, z) => x > 40 && x < 50 && z < 15 ? 15 : house(x), flat));
  const pin = (left, score) => ({ left, top: 200, width: 120, score });
  const a = pin(100, 1), b = pin(110, 2), c = pin(300, 3), d = pin(500, 4);
  assert.deepEqual(layout([b, a, c, d], [], 2, () => true), [a, c]);
  // Hotel Ritz behind the town hall's name, as seen from where the game starts: it slides aside and both show
  const hall = { left: 685, top: 165, width: 195, score: 14 }, ritz = { left: 797, top: 193, width: 161, score: 40 };
  assert.deepEqual(layout([ritz, hall], [], 10, () => true), [hall, ritz]);
  assert.equal(hall.shift, 0);
  assert.ok(ritz.shift > 0 && ritz.shift <= ritz.width / 2 - 8, 'its stem still meets it');
  assert.ok(ritz.left + ritz.shift - ritz.width / 2 >= hall.left + hall.width / 2);
  const edge = { left: 90, top: 300, width: 160, score: 1 }, wide = { left: 60, top: 200, width: 400, score: 1 };
  assert.deepEqual(layout([edge, wide], [{ l: -1e4, r: 4, t: 0, b: 900 }], 10, () => true), [edge, wide]);
  assert.ok(wide.left + wide.shift - wide.width / 2 >= 4);
});

test('each junction has one set of lights, and the base of Akson Tower walls all round', () => {
  const lines = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/core.bin', import.meta.url)))).junctions.flatMap(j => j.s), open = (dir, f) => { const b = fs.readFileSync(new URL(dir + f, import.meta.url)); return JSON.parse(zlib.gunzipSync(b.subarray(20, 20 + b.readUInt32LE(0)))); }, list = dir => fs.readdirSync(new URL(dir, import.meta.url));
  // seventeen stood in both towns, each with a clock of its own: everybody waited at green for the other one's red
  for (const f of list('../public/data/wards/')) { const c = open('../public/data/wards/', f);
    for (const j of c.junctions || []) for (const s of j.s) assert.ok(!lines.some(l => Math.hypot(l[0] - s[0], l[1] - s[1]) < 4), `two lights at ${s}`);
    for (const k of ['signals', 'men']) for (const q of c.props[k] || []) assert.ok(c.junctions[q[3]], 'a post without its junction'); }
  const b = list('../public/data/tiles/').flatMap(f => open('../public/data/tiles/', f).b.v).find(b => b.id === 1223729259), r = b.r[0], long = l => l.reduce((n, [x, y, X, Y]) => n + Math.hypot(X - x, Y - y), 0);
  assert.ok(Math.abs(long(b.w) - long(r.map((p, i) => [...p, ...r[(i + 1) % r.length]]))) < 1);
});

test('Volume Village: the paths beside it lie on the ground, and its light keeps its colour and leaves what faces away dark', async () => {
  const o = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/outer.bin', import.meta.url)))), { site, floods } = await import('../src/volume-plan.js'), { floodlit, lightAt } = await import('../src/floodlight.js');
  // the height of the bridge once ran on down its steps and lifted every path round the yard
  for (const [, kind, , ...g] of o.hills.over.decks) for (let i = 0; i < g.length; i += 3) for (const p of [site(20, 6), site(30, 14), site(45, 1.5), site(5, 30)]) assert.ok(g[i + 2] > 7 /* the bridge itself */ || g[i + 2] < .3 || Math.hypot(g[i] - p[0], g[i + 1] - p[1]) > 9, `a ramp of kind ${kind} at ${g[i]}, ${g[i + 1]}`);
  const { lamps } = floods(() => 0); assert.ok(lamps.every(l => l.length === 7 && l.every(Number.isFinite)));
  const red = [[0, 0, 2, 9, .1, .05, 20]]; assert.deepEqual(lightAt(red, 3, 2, 0, 1, 0, 0), [0, 0, 0]); assert.ok(lightAt(red, 3, 2, 0, -1, 0, 0)[0] > 1);
  const pen = { P: [1, 1, 0, 1, 3, 0, 1, 1, 2], N: Array(3).fill([-127, 0, 0, 0]).flat(), T: Array(12).fill(255), I: [0, 1, 2] }, group = new THREE.Group(), work = floodlit(pen, red, group); let r; do r = work.next(); while (!r.done);
  const c = r.value.geometry.attributes.aLight.array; assert.ok(group.children.length === 1 && c.length > 9); for (let i = 0; i < c.length; i += 3) assert.ok(c[i] > 20 * c[i + 1], 'red stays red however bright');
});

test('the light of cars on a bridge lies on its roadway and ends at its edge', async () => {
  const L = await import('../src/levels.js'), { roadUnder, deckAhead } = await import('../src/wet.js'), { ARCHED } = await import('../src/marks/plan.js'), o = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/outer.bin', import.meta.url)))); L.setHills(o.hills);
  const a = Math.cos(ARCHED.a), b = Math.sin(ARCHED.a), at = (u, v) => [ARCHED.at[0] + a * u - b * v, ARCHED.at[1] + b * u + a * v], [x, y] = at(0, -5);
  assert.ok(roadUnder({ x, y, up: true }) - L.rise(x, y) > 6); assert.ok(Math.abs(roadUnder({ x, y, up: false }) - L.rise(x, y)) < .01); assert.equal(roadUnder({ x, y, z: 3, up: true }), 3);
  assert.equal(deckAhead(x, y, false, a, b, 40), null); const [end, half, far] = deckAhead(x, y, true, a, b, 40), p = [x + a * 40, y + b * 40]; assert.equal(end, 40); assert.ok(Math.abs(far - (roadUnder({ x: p[0], y: p[1], up: true }) - roadUnder({ x, y, up: true }))) < .01 && Math.abs(half) < 2);
  const side = deckAhead(x, y, true, b, -a, 40); assert.ok(side[0] > 2 && side[0] < 15, side[0]);
});

test('City guide on the map searches architects, addresses and indoor works at their actual buildings', async () => {
  const { directory } = await import('../src/guide-layout.js');
  const { index, search } = await import('../src/search.js');
  const { places } = JSON.parse(fs.readFileSync(new URL('../src/guide-data.json', import.meta.url)));
  const find = name => places.find(p => p.name === name);
  const homes = { cathedral: find('Aarhus Domkirke'), dokk: find('Dokk1') };
  let selected;
  const catalogue = index(directory(places, homes, p => { selected = p; }));
  assert.equal(catalogue.length, places.length);
  assert.ok(search(catalogue, 'Arne Jacobsen').hits.some(p => p.name === 'Aarhus Rådhus'));
  assert.ok(search(catalogue, 'Banegaardspladsen 12').hits.some(p => p.name === 'Hotel Ritz'));
  for (const [name, host] of [['Gongen', homes.dokk], ['Døbefonten', homes.cathedral]]) {
    const entry = search(catalogue, name).hits[0];
    assert.deepEqual([entry.x, entry.y], [host.x, host.y]);
    entry.read();
    assert.equal(selected, find(name));
  }
});

test('character selection is independent of picture quality, and a spawn keeps its own face and wardrobe', async () => {
  const { DEFAULTS, picture, quality, PRESETS } = await import('../src/look.js');
  const { individual } = await import('../src/people-lab/individual.js');
  assert.equal(DEFAULTS.characters, 1);
  for (const [name, settings] of Object.entries(PRESETS)) {
    const s = { ...DEFAULTS, ...settings, characters: 1 };
    assert.equal(quality(s), name);
    assert.ok(!('characters' in picture(s)));
  }
  const sample = Array.from({length:5000}, (_,i) => individual(i+1));
  assert.deepEqual(individual(1), sample[0]);
  assert.ok(sample.every(o => o.light && /^#[0-9a-f]{6}$/.test(o.top)));
  const count = keys => new Set(sample.map(p => keys.map(k => p[k]).join('|'))).size;
  assert.equal(count(['face','jaw','eyes','chin','mouth','length']), sample.length);
  assert.equal(count(['gender','hairstyle','hair','top','pants','style']), sample.length);
  assert.ok(sample.every(o=>o.gender==='male'||o.facialHair==='clean'));
  assert.deepEqual(new Set(sample.filter(o=>o.gender==='male').map(o=>o.facialHair)),
    new Set(['clean','shadow','trim','moustache']));
});

test('procedural glances return to rest and respect the studio gaze limits', async () => {
  const { glance } = await import('../src/people-lab/blink.js');
  const target = new THREE.Vector2();
  for (const asymmetry of [-1,1]) for (const lids of [-1,1]) for (const gaze of [-1,0,1]) {
    const o = {asymmetry,lids,gaze};
    for (let i=0;i<=200;i++) {
      glance(target,o,i/200);
      assert.ok(Math.abs(target.x)<=4.2 && Math.abs(target.y)<=.85);
      if (i===0||i===200) assert.deepEqual(target.toArray(),[4.2*gaze,0]);
    }
    if (!gaze) {
      glance(target,o,.2);
      assert.equal(Math.sign(target.x),asymmetry);
      glance(target,o,.68);
      assert.ok(target.y<-.8 && Math.sign(target.x)===-asymmetry);
    }
  }
});

test('the procedural queue prioritises nearby people and preserves identities across switches', async () => {
  const { population } = await import('../src/people-lab/population.js');
  const actors = Array.from({length:10}, () => ({})), group = new THREE.Group();
  for (let pass = 0; pass < 2; pass++) {
    const p = population([], null, assert.fail), w = workers.at(-1);
    const draw = () => {
      p.begin(group);
      actors.forEach((a,i) => p.draw(group,a,null,'walk',0,0,0,0,null,10-i));
      p.end();
    };
    draw();
    assert.deepEqual(w.got, []);
    w.onmessage({data:{ready:true}});
    draw();
    draw();
    assert.equal(new Set(actors.map(a => a.figureId)).size, actors.length);
    assert.deepEqual(w.got, actors.slice(-4).reverse().map(a => a.figureId));
    if (pass) assert.deepEqual(w.got, workers.at(-2).got);
    p.dispose();
    assert.ok(w.dead);
  }
});

test('Procedural folds share one deterministic fabric map and stay local to the joints', async () => {
  const { textile } = await import('../src/people-lab/fabric.js');
  const a = textile(), b = textile();
  const { width, height, data } = a.image;
  assert.equal(data.byteLength, 256*512*4);
  assert.equal(height, 512);
  assert.deepEqual(data, b.image.data);
  // Compare shade variance down the middle of the cloth, clear of the seams.
  function contrast(start, end) {
    let m = 0, v = 0, n = 0;
    for (let y=start; y<end; y++) for (let x=54; x<202; x++) {
      const shade = data[4*(y*width+x)];
      m += shade;
      v += shade*shade;
      n++;
    }
    return v/n - (m/n)**2;
  }
  assert.ok(contrast(170,195) > contrast(250,279), 'hem gathers more than the chest');
  assert.ok(contrast(377,400) > contrast(353,370), 'knee creases more than the shin');
  assert.ok(contrast(330,348) > contrast(353,370), 'denim breaks above the shoe');
  a.dispose();
  b.dispose();
});

test('Figure studio fits both anatomical bases and keeps the game animation tracks intact', async () => {
  const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
  const { CAST, readPoses } = await import('../src/people.js');
  const { prepareRig, animate } = await import('../src/people-lab/rig.js');
  const { template, tailor } = await import('../src/people-lab/mesh.js');
  const { bases, faces, identity, finishes, randomFigure, choices } = await import('../src/people-lab/variations.js');
  const { trousers } = await import('../src/people-lab/trousers.js');
  const { glasses, beanie } = await import('../src/people-lab/glasses.js');
  const { generate, defaults } = await import('../src/people-lab/person.js');
  const { stances } = await import('../src/people-lab/stance.js');
  const { seatSkirt } = await import('../src/people-lab/top.js');
  function bytes(name) {
    const b = zlib.gunzipSync(fs.readFileSync('public/people/' + name + '.bin'));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  }
  const parse = name => new FBXLoader().parse(bytes(name), '');
  const poses = readPoses(bytes('poses')), clips = {};
  for (const s of ['f', 'm']) {
    clips[s + 'walk'] = parse(s + '_walk_neutral_01').animations[0];
    clips[s + 'sit'] = parse(s + '_sit_chair_gestic_shrug_01').animations[0];
  }
  assert.notEqual(bases.female,bases.male);
  for(const name of Object.values(bases))assert.ok(CAST.includes(name));
  const dimensions={};
  for (const name of CAST) {
    const rig = prepareRig(parse(name), name[0].toLowerCase(), clips, poses);
    assert.ok(rig.frames.every(Number.isFinite));
    const { pose, skeleton } = animate(rig);
    const foot = rig.joint('L Foot'), hand = rig.joint('R Hand');
    const at = i => rig.rest[i].clone().applyMatrix4(skeleton.bones[i].matrixWorld);
    for (const id of ['walk','ride','hold',...Object.keys(poses)]) {
      pose(id,0);
      const p=at(foot), q=at(hand);
      pose(id,.41);
      assert.ok(p.distanceTo(at(foot)) + q.distanceTo(at(hand)) > .01, name + ' ' + id);
      pose(id,1);
      assert.ok(p.distanceTo(at(foot)) < .0001 && q.distanceTo(at(hand)) < .0001);
    }
    pose('bind',0);
    assert.deepEqual(at(hand),rig.at('R Hand'));
    const gender=rig.gender;
    const selected=bases[gender]===name;
    if (selected) for (const id of Object.keys(stances)) {
      pose(id,0);
      assert.ok(skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)));
      {
        const o={...defaults,gender,style:'midi'};
        pose(id,0,o);
        const feet=['L Foot','R Foot'].map(k=>rig.joint(k)), planted=feet.map(at);
        for (const phase of [.27,.75,1]) {
          pose(id,phase,o);
          assert.ok(skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)));
          feet.forEach((j,i)=>{
            assert.ok(at(j).distanceTo(planted[i])<.0001);
            if(id==='resting'&&i===1)assert.ok(at(j).y>rig.rest[j].y+2);
            else assert.ok(Math.abs(at(j).y-rig.rest[j].y)<.0001);
          });
          if(id==='akimbo')for(const side of ['L ','R ']){
            const wrist=at(rig.joint(side+'Hand'));
            assert.ok(wrist.y>at(rig.joint('Pelvis')).y);
            assert.ok(Math.abs(at(rig.joint(side+'Forearm')).x)>Math.abs(wrist.x));
          }
        }
      }
    }
    if (!selected) {
      skeleton.dispose();
      continue;
    }
    dimensions[gender]=['Head','Neck','L UpperArm','Pelvis','L Hand','L Foot'].map(k=>rig.at(k).toArray());
    // Measure the actual crowd samples, without the studio-only stance sliders.
    // A previous talk frame tipped the head 29 degrees against a vertical body.
    const bone=name=>skeleton.bones[rig.joint(name)].matrixWorld;
    const relative=name=>at(rig.joint(name)).applyMatrix4(bone('Head').clone().invert()).sub(rig.at(name));
    for (const id of ['talk','sad','happy','secret','argue','yell']) {
      for(let f=0;f<100;f++){
        pose(id,f/100);
        const up=new THREE.Vector3(0,1,0).transformDirection(bone('Head'));
        assert.ok(Math.abs(Math.atan2(up.x,up.y))<.24,gender+' '+id+' head roll');
        assert.ok(Math.abs(Math.atan2(up.z,up.y))<.54,gender+' '+id+' chin pitch');
        for(const side of ['L ','R ']){
          const wrist=rig.at(side+'Hand').clone().applyMatrix4(bone(side+'Forearm'));
          assert.ok(wrist.distanceTo(at(rig.joint(side+'Hand')))<.01,'wrist follows forearm');
        }
      }
    }
    pose('talk',.86);
    assert.ok(at(hand).y-at(rig.joint('Pelvis')).y<15);
    // Both FBX bases have small facial offsets even at rest.
    pose('walk',.3);
    const closed=relative('MBottomLip'), openLid=relative('LEyeBlinkTop');
    pose('yell',.916);
    assert.ok(relative('MBottomLip').y < closed.y-1);
    pose('happy',.006);
    assert.ok(relative('LMouthCorner').y>.5);
    const smileLid=relative('LEyeBlinkBottom').y;
    pose('neutral',.3);
    assert.ok(smileLid>relative('LEyeBlinkBottom').y+.12,'the lower eyelid follows the smiling cheek');
    assert.ok(relative('MBottomLip').distanceTo(closed)<.01);
    const {blink,eyelids}=await import('../src/people-lab/blink.js');
    const lids=eyelids(rig.names);
    blink(skeleton.bones,lids,.07,0);
    assert.ok(relative('LEyeBlinkTop').y<-.85);
    pose('neutral',.3);
    blink(skeleton.bones,lids,.07,0,{gender,lids:1});
    assert.ok(openLid.y-relative('LEyeBlinkTop').y>1.2,'wider eyes need longer travel');
    pose('neutral',.3);
    assert.ok(relative('LEyeBlinkTop').distanceTo(openLid)<.01);

    const source = template(rig), full = generate(rig, source);
    if (gender==='female') {
      // Check the sampled elbows, wrists and planted feet on the actual
      // female skeleton. Use a wide skirt to exercise the per-person pass.
      const opts={...defaults,gender,style:'shift',build:.76,hips:.56,chest:.44};
      const joint=s=>at(rig.joint(s));
      for(const id of ['neutral','happy','breathe','argue','talk','talk2','phone','secret','sit1','sit2','sit3']){
        const {n}=rig.tracks[id];
        const idle=['neutral','happy','breathe'].includes(id);
        pose(id,0,opts);
        const planted=[joint('L Foot'),joint('R Foot')];
        for(let i=0;i<n;i++){
          pose(id,i/n,opts);
          const pelvis=joint('Pelvis');
          let support=0;
          for(const [j,s] of ['L ','R '].entries()){
            for(const [end,base] of [['Hand','Forearm'],['Forearm','UpperArm'],['Calf','Thigh'],['Foot','Calf']]){
              const p=rig.at(s+end).clone().applyMatrix4(bone(s+base));
              assert.ok(p.distanceTo(joint(s+end))<.01,id+' '+s+end+' stays attached');
            }
            const palm=joint(s+'Finger2').sub(pelvis);
            if(id==='argue')assert.ok(palm.z>23,'gesturing in front of blouse');
            if(idle){
              assert.ok(Math.abs(palm.x)>26,'palm clears flared dress');
              assert.ok(planted[j].distanceTo(joint(s+'Foot'))<.01,'idle foot drift');
              const knee=joint(s+'Calf');
              const thigh=joint(s+'Thigh').sub(knee), shin=knee.clone().sub(joint(s+'Foot'));
              support=Math.max(support,thigh.normalize().dot(shin.normalize()));
            }
          }
          if(idle)assert.ok(support>.974,'at least one leg carries the weight');
          if(id==='talk'){
            const lean=joint('Neck').z-pelvis.z;
            assert.ok(lean>-7.5&&lean<4,'speaking posture over hips');
          }
          if(id.startsWith('sit')){
            for(const l of ['Hand','Finger2'])for(const r of ['Hand','Finger2']){
              assert.ok(joint('L '+l).distanceTo(joint('R '+r))>11,id+' keeps palms apart');
            }
          }
          if(id==='phone'){
            const k=i*9,v=rig.phone;
            const phone=new THREE.Vector3(-v[k+2],v[k+1],v[k]).divideScalar(rig.unit);
            assert.ok(phone.distanceTo(joint('R Finger2'))<4,'hand tracks phone');
          }
        }
      }
      const g=generate(rig,source,{...opts,light:true,style:'cami'});
      const {position,skinWeight,skinIndex}=g.attributes;
      checkWrists(g);
      // Trouser backs sit on the same chair for different builds. The
      // cycling fit is independent and neither correction accumulates.
      const standing=position.array.slice();
      seatSkirt(g,true);
      pose('sit2',.56,opts);
      const {points,hemStart}=g.userData.seat;
      let bottom=Infinity;
      for(let j=0;j<hemStart;j+=5){
        const i=points[j],p=new THREE.Vector3().fromBufferAttribute(position,i);
        let y=0;
        for(let k=0;k<4;k++){
          const m=skeleton.bones[skinIndex.getComponent(i,k)].matrixWorld;
          y+=p.clone().applyMatrix4(m).y*skinWeight.getComponent(i,k);
        }
        bottom=Math.min(bottom,y*rig.unit);
      }
      assert.ok(Math.abs(bottom-.46)<.003,'chair height '+bottom);
      seatSkirt(g,true,true);
      seatSkirt(g,false);
      assert.ok(position.array.every((v,i)=>v===standing[i]),'restored standing fit');
    }
    // Both sides of the armhole must use the same height for a stripe.
    // The worker has already transferred frames when the shirt is fitted.
    // Both materials must follow the same joints and have the same
    // normals and linear skin dye on both sides of each exposed wrist.
    function checkWrists(g){
      const {position,skinIndex,skinWeight,normal,color}=g.attributes;
      const seam=i=>[position,skinIndex,skinWeight,normal,color].flatMap(a=>
        Array.from({length:a.itemSize},(_,j)=>a.getComponent(i,j))).join(',');
      const forearms=new Set(Array.from(g.index.array.subarray(0,g.groups[0].count),seam));
      const {start,count}=g.groups[1], joints=[new Set(),new Set()];
      const [x,y,z,w]=rig.wristPlane;
      for(const i of new Set(g.index.array.subarray(start,start+count))){
        const key=seam(i);
        if(!forearms.has(key))continue;
        const px=position.getX(i);
        joints[px>0?1:0].add(key);
        assert.ok(Math.abs(Math.abs(px)*x+position.getY(i)*y+position.getZ(i)*z+w)<.15,
          'hand atlas has zero influence at the wrist');
      }
      assert.deepEqual(joints.map(s=>s.size),[12,12],gender+' wrist seams');
    }
    const shirt={light:true,style:gender==='female'?'blouse':'tee'};
    const plain=generate(rig,source,shirt);
    checkWrists(plain);
    checkWrists(generate(rig,source,{...shirt,skin:'#ad7868',light:false},true));
    const striped=generate({...rig,frames:null},source,{...shirt,print:'stripe'});
    assert.deepEqual(striped.index.array,plain.index.array);
    const hem=rig.at('Pelvis').y-2, span=rig.at('Neck').y-1-hem;
    const {position,uv,skinIndex,skinWeight}=striped.attributes;
    const neutral=(rig.tracks.neutral.at+2)*rig.stride;
    let panel=0, sleeve=0;
    for(let i=0;i<uv.count;i++){
      if(uv.getY(i)===plain.attributes.uv.getY(i))continue;
      let y=0;
      for(let j=0;j<4;j++){
        const k=neutral+16*skinIndex.getComponent(i,j);
        y+=skinWeight.getComponent(i,j)*(position.getX(i)*rig.frames[k+1]+position.getY(i)*rig.frames[k+5]+
          position.getZ(i)*rig.frames[k+9]+rig.frames[k+13]);
      }
      assert.ok(Math.abs(y-(hem-3+span*(uv.getY(i)*512-166)/136))<.001);
      if(Math.abs(position.getX(i))>26)sleeve++;
      else panel++;
    }
    assert.ok(panel>100&&sleeve>50);
    // A close cut must leave the exposed neck as light as a crop.
    // Sample the jaw-to-collar band of the head atlas on both bases.
    function neckTint(hairstyle){
      const g=generate(rig,source,{...shirt,hairstyle});
      const {uv,color}=g.attributes, {start,count}=g.groups[2];
      const values=[];
      for(const i of new Set(g.index.array.subarray(start,start+count))){
        const row=(1-uv.getY(i))*320;
        if(uv.getX(i)<1&&row>146&&row<185)values.push(color.getX(i));
      }
      assert.ok(values.length>0);
      return values.reduce((a,b)=>a+b)/values.length;
    }
    const exposed=neckTint('crop');
    for(const cut of ['pixie','back','curls'])assert.equal(neckTint(cut),exposed);
    assert.ok(neckTint('long')<exposed);
    // Rays across the rear cuff must hit knit before the scalp. The old
    // ponytail socket used to stick through both layers of the fold.
    for(const face of [-1,1]) {
      const hat=generate(rig,source,{hat:true,light:true,face,build:face});
      assert.equal(hat.userData.hair,undefined);
      const head=rig.at('Head');
      const mesh=new THREE.Mesh(hat,hat.groups.map(()=>new THREE.MeshBasicMaterial({side:THREE.DoubleSide})));
      const ray=new THREE.Raycaster();
      for(const a of [-1,-.6,0,.6,1])for(const y of [10.5,12,14]){
        ray.ray.direction.set(-Math.sin(a),0,Math.cos(a));
        ray.ray.origin.copy(head).addScaledVector(ray.ray.direction,-20);
        ray.ray.origin.y+=y-3*Math.cos(a);
        assert.equal(ray.intersectObject(mesh,false)[0]?.face.materialIndex,0);
      }
    }
    const {moveHair,resetHair,hairPool,phoneHair}=await import('../src/people-lab/hair-motion.js');
    const crowd=new THREE.Group(), pool=hairPool();
    for(const hairstyle of ['pony','low','braid','bob','lob','shoulder','long','beach']){
      const g=generate(rig,source,{hairstyle,light:true});
      const actor=new THREE.SkinnedMesh(g);
      actor.bind(skeleton,new THREE.Matrix4());
      actor.bindMode=THREE.DetachedBindMode;
      actor.scale.setScalar(rig.unit);
      crowd.add(actor);
      const {start,end,root}=g.userData.hair;
      const p=g.attributes.position,rest=p.array.slice();
      if(hairstyle==='pony'||hairstyle==='low'){
        // The main lock is lofted in horizontal rings from tip to tie.
        // Check the bend of its centreline, independent of the thickness.
        for(const style of ['tee','hoodie']){
          const tail=generate(rig,source,{hairstyle,style,light:true});
          const {start,end}=tail.userData.hair, pos=tail.attributes.position;
          let y=-Infinity,z=0,previous,segments=0;
          for(let i=start;i<end&&pos.getY(i)>y;){
            const h=pos.getY(i),first=i;
            let sum=0;
            while(i<end&&pos.getY(i)===h)sum+=pos.getZ(i++);
            const centre=sum/(i-first);
            if(first!==start){
              const angle=Math.atan2(centre-z,h-y);
              if(segments++)assert.ok(Math.abs(angle-previous)<Math.PI/8,hairstyle+' bends sharply over '+style);
              previous=angle;
            }
            y=h;z=centre;
          }
          assert.ok(segments>=8);
          tail.dispose();
        }
      }
      pose('walk',0);
      moveHair(actor,1/60);
      actor.rotation.y=.6;
      for(let f=1;f<10;f++){
        pose('walk',f/60);
        moveHair(actor,1/60);
      }
      let moved=0;
      for(let i=0;i<p.count;i++){
        const d=Math.hypot(p.getX(i)-rest[3*i],p.getY(i)-rest[3*i+1],p.getZ(i)-rest[3*i+2]);
        if(i<start||i>=end||rest[3*i+1]>=root)assert.equal(d,0);
        assert.ok(d<9);
        moved=Math.max(moved,d);
      }
      assert.ok(moved>.01,hairstyle+' has movable ends');
      actor.position.x=30;
      moveHair(actor,1/60);
      assert.deepEqual(p.array,rest);
      resetHair(actor);
      phoneHair(actor,true);
      if(gender==='female'&&!g.userData.hair.tail){
        assert.notDeepEqual(p.array,rest,'a call tucks the hair behind the ear');
        const tucked=p.array.slice();
        phoneHair(actor,true);
        assert.deepEqual(p.array,tucked,'the tuck does not accumulate');
        pose('phone',.25);
        moveHair(actor,1/60);
        pose('phone',.31);
        moveHair(actor,1/60);
        phoneHair(actor,false);
        assert.deepEqual(p.array,rest,'restores loose hair after the call');
      }else assert.deepEqual(p.array,rest);
      pool.offer(actor,crowd.children.length-1);
    }
    pool.finish(crowd,1/30);
    assert.deepEqual([...pool.moving],crowd.children.slice(0,6));
    for(const actor of crowd.children)pool.offer(actor,8);
    pool.finish(crowd,1/30);
    assert.equal(pool.moving.size,0);
    // Sample the generated soles, including the flex of the toe during
    // push-off. The original FBX shoes have different lengths and heels.
    for (const build of [-1,1]) {
      const options={...defaults,gender,build};
      const {position,skinWeight,skinIndex}=generate(rig,source,options).attributes;
      const soles=[];
      for(let i=0;i<position.count;i++)if(position.getY(i)<8)soles.push(i);
      for(const id of Object.keys(rig.tracks)){
        if(id==='ride')continue; // feet on pedals
        for(let frame=0;frame<20;frame++){
          pose(id,frame/20,options);
          let ground=Infinity;
          for(const i of soles){
            let y=0;
            for(let j=0;j<4;j++){
              const m=skeleton.bones[skinIndex.getComponent(i,j)].matrixWorld.elements;
              y+=skinWeight.getComponent(i,j)*(position.getX(i)*m[1]+position.getY(i)*m[5]+position.getZ(i)*m[9]+m[13]);
            }
            ground=Math.min(ground,y);
          }
          assert.ok(Math.abs(ground)<1, name+' '+id+' sole height in cm '+ground);
        }
      }
    }
    skeleton.dispose();
    assert.throws(()=>generate(rig,source,{gender:gender==='male'?'female':'male'}),/matching figure/);
    const ids=faces[gender].map((_,i)=>identity(gender,i));
    assert.equal(new Set(ids.map(v=>JSON.stringify(v))).size,12);
    for(const id of ids){
      const shape=generate(rig,source,{...id,gender,age:40});
      assert.ok(shape.attributes.position.array.every(Number.isFinite));
    }
    const original = rig.geometry.index?.count ?? rig.geometry.attributes.position.count;
    const { distanceMesh, individual } = await import('../src/people-lab/individual.js');
    if(gender==='male'){
      // The two street reports combined wide sockets and a narrow jaw,
      // or a short chin and a broad grin. Measure generated bind vertices.
      for(const id of [35,18]){
        const {attributes:{position:p,uv}}=generate(rig,source,individual(id));
        const eyes=[],lip=[];
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),u=uv.getX(i),v=uv.getY(i);
          if(u>=10&&u<11)lip.push(x);
          if(u>.2&&u<.4&&v<.14&&p.getY(i)>rig.at('Head').y+4){
            eyes.push({x,d:Math.hypot((u-.5)*320+75.82,(1-v)*320-298.51)});
          }
        }
        eyes.sort((a,b)=>a.d-b.d);
        const spacing=eyes.find(e=>e.x>0).x-eyes.find(e=>e.x<0).x;
        const mouth=Math.max(...lip)-Math.min(...lip);
        assert.ok(spacing>5.8&&spacing<7.1,'eye centres in rig centimetres');
        assert.ok(mouth>4.5&&mouth<spacing,'mouth corners stay inside the eye centres');
      }
    }
    const light = generate(rig, source, {light:true});
    assert.ok(light.index.count < 1.15 * original);
    const {index, tint} = distanceMesh(light);
    const far = index.subarray(light.index.count);
    assert.deepEqual(index.subarray(0, light.index.count), light.index.array);
    assert.ok(far.length > 0 && far.length < light.index.count * .5);
    assert.ok(far.every(i => i < light.attributes.position.count));
    assert.equal(tint.length, light.attributes.color.array.length);
    // Each front vertex of the mouth lining must move with the actual
    // lip, including the subdivided portrait and the compact street mesh.
    function checkLips({attributes:{position,skinWeight,skinIndex,uv,color}}){
      const edge=[],skin=new Set();
      for(let i=0;i<position.count;i++){
        const u=uv.getX(i);
        if(u>=10&&u<11&&color.getX(i)===0)edge.push(i);
        if(u<1)skin.add(i);
      }
      const signature=i=>[position,skinIndex,skinWeight].flatMap(a=>
        Array.from({length:a.itemSize},(_,j)=>a.getComponent(i,j))).join(',');
      const face=new Set([...skin].map(signature));
      assert.ok(edge.length>=12&&edge.length%2===0);
      assert.ok(edge.every(i=>face.has(signature(i))),'no gaps when the mouth opens');
    }
    checkLips(light);
    checkLips(full);
    checkLips(generate(rig,source,{gender,age:72,chin:.6,lips:-.3},true));
    for(const i of far){
      const u=light.attributes.uv.getX(i);
      assert.ok(u<6||u>=7&&u<10||u>=11&&u<12,'no separate lashes, lining or wisps in the distance mesh');
    }
    assert.deepEqual(generate(rig, source).attributes.position.array, full.attributes.position.array);
    for (const id of Object.values(finishes)) assert.ok(fs.existsSync('public/people/'+id+'-head.webp'));
    let seed = 193;
    const random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;
    for (const light of [true,false]) for (const hairstyle of Object.keys(choices.hairstyle)) {
      const make=age=>generate(rig,source,{...defaults,gender,age,hairstyle,light,glasses:true});
      const young=make(18);
      if(gender==='male'&&['back','quiff','part','sweep','curls','fade'].includes(hairstyle)){
        // Measure the shell and loose locks in bind centimetres, undoing
        // the final head scale and collar offset applied by generate().
        const {position,uv}=young.attributes;
        let crown=-Infinity;
        for(let i=0;i<position.count;i++){
          if(uv.getX(i)>1)crown=Math.max(crown,position.getY(i));
        }
        const height=(crown-rig.at('Head').y+2.33)/1.064;
        assert.ok(height>20&&height<22.5,hairstyle+' crown height '+height);
        if(light&&hairstyle==='curls'){
          // A rebuilt pedestrian keeps the same curls, but a different
          // face should not receive the exact same arrangement.
          const tufts=g=>{
            const {position,uv}=g.attributes;
            const {start,count}=g.groups.find(group=>group.materialIndex===2);
            const points=[];
            for(const i of new Set(g.index.array.subarray(start,start+count))){
              if(uv.getX(i)>=5&&uv.getX(i)<6)points.push(position.getX(i),position.getY(i),position.getZ(i));
            }
            return points;
          };
          const curls=tufts(young);
          assert.ok(curls.length>0);
          assert.deepEqual(tufts(make(18)),curls);
          assert.notDeepEqual(tufts(generate(rig,source,{...defaults,gender,age:18,hairstyle,light,glasses:true,tilt:.4})),curls);
        }
      }
      if(light && ['long','curtain','part'].includes(hairstyle)){
        // Nearby hair stores the comb direction in the colour channels.
        // In the distance those same vertices must carry the actual dye.
        const {uv,color}=young.attributes, dye=young.userData.fibreTint;
        const {index,tint}=distanceMesh(young);
        let count=0;
        for(const i of new Set(index.subarray(young.index.count))){
          if(uv.getX(i)<11||uv.getY(i)<2)continue;
          const shade=new THREE.Vector3().fromBufferAttribute(color,i).length();
          assert.ok(shade>.01&&Number.isFinite(shade));
          assert.ok(Math.abs(tint[3*i]-238*dye.r*shade)<=.51);
          count++;
        }
        assert.ok(count>0);
      }
      const close=generate(rig,source,{gender,age:18,hairstyle,light,glasses:true},true);
      assert.equal(close.groups.length,3);
      // Only a close Full portrait gets the subdivided head and layered hair.
      // Both lower tiers keep their body budgets even in the portrait camera.
      assert.ok(close.index.count < (light ? 8500 : 48000)*3);
      const standard=generate(rig,source,{gender,age:18,hairstyle,light,glasses:true,standard:true},true);
      assert.deepEqual(standard.attributes.position.array,young.attributes.position.array);
      assert.deepEqual(standard.index.array,young.index.array);
      assert.ok(standard.index.count < (light ? 8500 : 15000)*3);
      for (let i=0;i<close.attributes.position.count;i++){
        const w=close.attributes.skinWeight;
        assert.ok(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<.0001);
      }
      if(!light) {
        assert.ok(close.index.count>=young.index.count+3000*3);
        assert.deepEqual(generate(rig,source,{gender,age:18,hairstyle,glasses:true},true).attributes.position.array,
          close.attributes.position.array);
      }
      assert.ok(close.index.array.every(i=>i<close.attributes.position.count));
      assert.ok(Object.values(close.attributes).every(a=>a.array.every(Number.isFinite)));
      if(light)assert.deepEqual(close.attributes.position.array,young.attributes.position.array);
      else assert.ok(close.index.count>young.index.count);
      for (const mesh of [make(88),make(42)]) {
        assert.deepEqual(mesh.index.array,young.index.array);
        assert.notDeepEqual(mesh.attributes.position.array,young.attributes.position.array);
        assert.ok(mesh.attributes.position.array.every(Number.isFinite));
        assert.equal(mesh.groups.length,3);
        assert.ok(mesh.index.count < (light ? 8500 : 15000)*3, hairstyle+' '+mesh.index.count/3);
      }
    }
    for (const light of [false,true]) for (const cut of Object.keys(choices.cut)) {
      // Only the two hems and the waist are boundary loops, including when
      // the legs bend. There must be no free edges between them.
      const fabric = tailor(rig, light);
      trousers({...fabric, trim() {}}, {...randomFigure(random), gender, cut, bottom:'jeans'}); // Exclude piping tubes.
      const pants = fabric.finish(), edges = new Map(), index = pants.index.array;
      for (let i=0; i<index.length; i++) {
        const a=index[i], b=index[i%3===2?i-2:i+1];
        const k=Math.min(a,b)*65536+Math.max(a,b);
        edges.set(k,(edges.get(k)||0)+1);
      }
      const border = [...edges].filter(([,n])=>n===1);
      assert.equal(border.length, (light?12:20)*3.5);
      assert.ok([...edges.values()].every(n=>n<3));
      for (const [k] of border) {
        const y=pants.attributes.position.getY(k%65536);
        assert.ok(y<15 || y>95);
      }
      for (const style of Object.keys(choices.style)) for (const frame of Object.keys(choices.frame)) {
        const o={...randomFigure(random), gender, style, cut, frame, light, hat:true, glasses:true};
        const g=generate(rig, source, o);
        const { position, skinIndex, skinWeight } = g.attributes;
        assert.ok(g.index.array.every(i => i < position.count));
        assert.equal(g.groups.length, 3);
        assert.ok(g.index.count < (light ? 8500 : 15000)*3, style+' '+o.bottom+' '+g.index.count/3);
        assert.ok(Object.values(g.attributes).every(a => a.count === position.count && a.array.every(Number.isFinite)));
        assert.ok(skinIndex.array.every(i => i < rig.names.length));
        for (let i=0; i<position.count; i++) {
          const w = skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i);
          assert.ok(Math.abs(w-1) < .0001);
        }
        const items=tailor(rig,light);
        glasses(items,o);
        beanie(items,o);
        const a=items.finish().attributes;
        for(let i=0;i<a.position.count;i++){
          assert.equal(a.skinIndex.getX(i),rig.joint('Head'));
          assert.equal(a.skinWeight.getX(i),1);
        }
      }
    }
    for (const light of [false,true]) for (const style of ['dress','sundress','shift','midi']) {
      const dress=generate(rig,source,{style,light,gender});
      const {start,count}=dress.userData.skirt;
      assert.ok(count>0 && start+count<=dress.attributes.position.count);
      const positions=dress.attributes.position.array, standing=positions.slice();
      seatSkirt(dress,true);
      assert.notDeepEqual(positions,standing);
      assert.deepEqual(positions.subarray(3*(start+count)),standing.subarray(3*(start+count)));
      const lap=positions.slice();
      seatSkirt(dress,true,true);
      assert.notDeepEqual(positions,lap);
      seatSkirt(dress,true);
      assert.deepEqual(positions,lap);
      seatSkirt(dress,false);
      assert.deepEqual(positions,standing);
    }
    const morph = shape => generate(rig, source, {shape,face:shape,nose:shape,build:shape,fit:shape,hem:shape});
    const slim=morph(-1), broad=morph(1);
    assert.deepEqual(slim.index.array,broad.index.array);
    assert.notDeepEqual(slim.attributes.position.array,broad.attributes.position.array);
    assert.ok([slim,broad].every(g=>g.attributes.position.array.every(Number.isFinite)));
  }
  for(const [i,p] of dimensions.female.entries())assert.notDeepEqual(p,dimensions.male[i]);
  {
    let seed=193;
    const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const sample=Array.from({length:512},()=>randomFigure(random));
    for (const key of ['gender','hairstyle','style','bottom','print']) {
      assert.deepEqual(new Set(sample.map(o=>o[key])),new Set(Object.keys(choices[key])));
    }
    assert.ok(sample.every(o=>o.age>=18&&o.age<=88&&o.height>=.76&&o.height<=1.12));
    assert.ok(Math.abs(sample.filter(o=>o.age>=65).length/sample.length-.248)<.07);
    for(const [gender,mean] of [['male',181.4],['female',167.2]]){
      const group=sample.filter(o=>o.gender===gender);
      assert.ok(Math.abs(group.length/sample.length-.5)<.08);
      assert.ok(Math.abs(group.reduce((sum,o)=>sum+(gender==='female'?178:191)*o.height,0)/group.length-mean)<2);
    }
    assert.ok(sample.some(o=>o.age<22)&&sample.some(o=>o.age>80));
  }
});

test('people on foot step round each other and round a shelter, and never into the road', async () => {
  const { manners } = await import('../src/manners.js'), hut = [-1.7, -.6, .6, 1.7].map(u => [10 + u, .25, .7]), things = (x, y) => Math.floor(x / 6) === 1 && Math.floor(y / 6) === 0 ? hut.filter(b => b[0] < 12) : Math.floor(x / 6) === 2 && Math.floor(y / 6) === 0 ? hut.filter(b => b[0] >= 12) : undefined;
  const crowd = manners({ things, open: () => 3, road: (x, y) => y > 1.6 }), walker = (x, y, d, n) => ({ p: 1, n, x, y, d, sp: 1.3, px: 0, py: 0, line: y }), all = [walker(0, 0, 1, 1), walker(20, 0, -1, 2), walker(1.5, .1, 1, 3), walker(17, -.1, -1, 4)], dt = 1 / 30; let near = 9, inside = 9;
  for (const a of all) a.s = a.x;
  for (let i = 0; i < 480; i++) { crowd.gather(all, [], { x: 0, y: 0 }, dt); for (const a of all) { crowd.part(a, dt); const pace = crowd.steer(a, a.d, 0, dt); a.s += a.d * a.sp * pace * dt; if (!((a.aside -= dt) > 0)) a.py *= 1 - .5 * dt; const k = Math.min(1, 1.35 * a.sp * dt / (Math.hypot(a.s + a.px - a.x, a.line + a.py - a.y) || 1)); a.x += (a.s + a.px - a.x) * k; a.y += (a.line + a.py - a.y) * k; assert.ok(a.y <= 1.6, 'in the road'); for (const b of hut) inside = Math.min(inside, Math.hypot(a.x - b[0], a.y - b[1]) - b[2]); for (const b of all) if (b !== a) near = Math.min(near, Math.hypot(a.x - b.x, a.y - b.y)); } }
  assert.ok(near > .38, 'two came within ' + near); assert.ok(inside > .1, 'in the shelter: ' + inside); assert.ok(all.every(a => a.d > 0 ? a.x > 17 : a.x < 3), 'somebody got stuck');
});

test('covers and drains: on the right ground, clear of each other and of what stands there, and the same way round as they are drawn', async () => {
  const { layIron, shapeOf, outline, SIZE, IRON } = await import('../src/ironwork.js');
  // a street of 8 m from west to east between two pavements; its outline runs against the clock, as in city.kerbs
  const at = (x, y) => x < 0 || x > 400 || y < -8 || y > 16 ? 0 : y >= 0 && y < 8 ? 1 : 4, city = { kerbs: [[[0, 0], [400, 0], [400, 8], [0, 8]]], rails: [], props: { covers: [[40, 4, 0], [80, 3, 0], [120, 5, 0]], trees: Array.from({ length: 30 }, (_, i) => [i * 13, -1.4]) } }, l = layIron(city, at), count = k => l.filter(f => f.look === k).length;
  assert.ok(l.every(f => f.t === IRON && f.look < SIZE.length)); assert.ok(count(5) >= 16 && count(5) <= 36, count(5) + ' drains'); assert.ok(count(4) + count(6) > 2);
  for (const f of l) { const k = at(f.x, f.y); assert.equal(k, f.paved ? 4 : 1); if (f.look === 5) { const d = Math.min(f.y, 8 - f.y, f.x, 400 - f.x); assert.ok(d > .22 && d < .3); } if (f.paved) for (const t of city.props.trees) assert.ok(Math.hypot(t[0] - f.x, t[1] - f.y) > .9); }
  l.forEach((f, i) => l.slice(i + 1).forEach(g => assert.ok(Math.hypot(f.x - g.x, f.y - g.y) > (Math.min(f.w, f.l) + Math.min(g.w, g.l)) / 2)));
  assert.ok(l.every(f => !f.paved || f.z === 0), 'what lies in the pavement is not felt by the wheels');
  // seen from above, the picture must not be mirrored: both the shape and its piece of the sheet run against the clock
  const turn = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  for (let look = 0; look < SIZE.length; look++) { const s = shapeOf([{ look, x: 5, y: 7, a: .7, paved: 0 }], [0, 0], () => 0), n = outline(look).length, P = [], U = []; for (let i = 0; i < n; i++) { P.push([s.P[i * 3], -s.P[i * 3 + 2]]); U.push([s.U[i * 2], s.U[i * 2 + 1]]); } assert.ok(turn(P) > 0 && turn(U) > 0, 'pattern ' + look); assert.ok(U.every(([u, v]) => Math.floor(u * 4) === look % 4 && Math.floor((1 - v) * 2) === look >> 2)); }
});
test('road arrows: every kind the map asks for, whole and within its lane, and pointing the right way', async () => {
  const { arrow } = await import('../src/arrows.js'), area = q => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  for (const t of ['', 'none', 'through', 'left', 'right', 'left;through', 'through;right', 'right;through', 'left;right']) { const p = arrow(t), c = p.flat(2); assert.ok(p.flat().every(q => area(q) > 0), t); assert.ok(c.every(([u, v]) => Math.abs(u) < 2.7 && Math.abs(v) < 1.45), t);
    const l = Math.max(...c.map(q => q[1])), r = -Math.min(...c.map(q => q[1])); assert.equal(l > .9, t.includes('left'), t); assert.equal(r > .9, t.includes('right'), t); }
});
test('the rows of setts in a pavement run along the street, and the cut slabs cover the same ground', async () => {
  const { pave } = await import('../src/paving.js'), area = q => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
  // a block of 60 by 40 m, turned by 25 degrees, with 3 m of pavement round it; the roadway lies outside, to the left of its kerb
  const c = Math.cos(.436), s = Math.sin(.436), turn = ([x, y]) => [x * c - y * s, x * s + y * c], kerb = [[0, 0], [0, 40], [60, 40], [60, 0]].map(turn), house = [[3, 3], [57, 3], [57, 37], [3, 37]].map(turn), city = { area: [[[-500, -500], [500, -500], [500, 500], [-500, 500]]], kerbs: [kerb], roads: [] };
  const tris = [0, 1, 2, 3].flatMap(i => { const j = (i + 1) % 4, K = [kerb[0], kerb[3], kerb[2], kerb[1]]; return [[K[i], K[j], house[j]], [K[i], house[j], house[i]]]; }); let sum = 0, sides = 0;
  pave(city, [kerb, house], tris, (q, uv) => { const a = area(q); assert.ok(a > -1e-9); sum += a; if (a < 1) return; const m = [q.reduce((t, p) => t + p[0], 0) / q.length, q.reduce((t, p) => t + p[1], 0) / q.length], x = m[0] * c + m[1] * s, y = m[1] * c - m[0] * s, d = [x, 60 - x, y, 40 - y], side = d.indexOf(Math.min(...d)), dir = side < 2 ? [-s, c] : [c, s], o = uv(m), e = uv([m[0] + dir[0], m[1] + dir[1]]); sides |= 1 << side; assert.ok(Math.abs(Math.abs(e[0] - o[0]) - 1) < 1e-6 && Math.abs(e[1] - o[1]) < 1e-6, 'a row crosses the pavement'); });
  assert.equal(sides, 15); assert.ok(Math.abs(sum - (60 * 40 - 54 * 34)) < 1e-6, 'covered ' + sum);
});

test('an opening is cut out of the wall it lies in, not out of the first one drawn', async () => {
  const { kit } = await import('../src/kit.js').then(m => ({ kit: Object.values(m).find(v => v?.prototype?.wall) }));
  const k = Object.create(kit.prototype), cut = [];
  Object.assign(k, { holes: [[[[1, 1], [2, 1], [2, 2], [1, 2]], .2], [[[6, 1], [7, 1], [7, 2], [6, 2]], .2]], poly: (o, holes) => cut.push(holes.map(h => h[0][0])), sides() {} });
  k.wall([0, 5, 0, 3], [0, 0, 0], 0);
  k.wall([5, 9, 0, 3], [0, 0, 0], 0);
  assert.deepEqual(cut, [[1], [6]]);
  assert.equal(k.holes.length, 0);
});

test('depth of field: off at the start, sharp where it is focused, and never part of a preset', async () => {
  const { DEFAULTS, PRESETS, picture, quality } = await import('../src/look.js'), { LIMIT, radius } = await import('../src/focus.js');
  assert.equal(DEFAULTS.dof, false); assert.equal(quality({ ...DEFAULTS, ...picture(PRESETS.Standard), dof: true }), 'Standard'); assert.ok(!('dof' in picture(DEFAULTS)));
  assert.equal(radius(7, 7, 1, 1000), 0); assert.ok(radius(7, 1e6, 1, 1000) > radius(7, 12, 1, 1000)); assert.ok(radius(7, 2, 1, 1000) > radius(7, 12, 1, 1000)); assert.equal(radius(7, .1, 3, 1000), LIMIT * 1000);
});

test('Ceres Plaza: the gate in the old front is open, and its houses do not stand inside each other', async () => {
  const { SHAPE, pt } = await import('../src/ceresplaza-plan.js'), inside = ([x, y], r) => r.reduce((c, [a, b], i) => { const [d, e] = r[(i + 1) % r.length]; return b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a ? !c : c; }, false), all = Object.values(SHAPE);
  for (let o = 0; o < 6; o += .5) assert.ok(!all.some(r => inside(pt(46, o), r)), `blocked at ${o} m`);
  for (let x = -900; x < -830; x += 1.3) for (let y = 95; y < 150; y += 1.3) assert.ok(all.filter(r => inside([x, y], r)).length < 2, `two houses at ${x}, ${y}`);
});

test('the name of a very long house shows from the street in front of it', async () => {
  const { solids } = await import('../src/foot.js'), { visible } = await import('../src/guide-layout.js');
  // as City Vest: 180 m long, its name in the middle; behind it a second house
  const box = (x0, x1, y0, y1) => ({ r: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]], y: 0, H: 10, roof: { flat: 1 } });
  const solid = solids({ buildings: [box(-90, 90, -40, 40), box(200, 380, -40, 40)] }), rise = () => 0;
  const sees = (x, from = 0) => { const p = { x: from, y: 0, z: 10, aim: 10, deep: solid.reach(from, 0) }; return visible({ x, y: 0, z: 1.7 }, p, Math.abs(x - from), solid, rise); };
  assert.equal(Math.round(solid.reach(0, 0)), 98);
  assert.equal(solid.reach(150, 0), 0);
  assert.equal(sees(140), true);
  assert.equal(sees(140, 290), true);
  assert.equal(sees(-140, 290), false); // the other house stands between
  const comb = gap => solids({ buildings: [{ ...box(0, 0, 0, 0), r: [[[-30, -40], [60 + gap, -40], [60 + gap, 40], [60, 40], [60, 10], [20 + gap, 10], [20 + gap, -10], [20, -10], [20, 40], [-30, 40]]] }] }), look = gap => { const s = comb(gap); return visible({ x: 140, y: 0, z: 1.7 }, { x: 0, y: 0, z: 10, aim: 10, deep: 110 }, 140, s, rise); };
  assert.equal(look(9), true); // a notch in its own wall
  assert.equal(look(30), false); // a courtyard
});

test('roofs without walls in the outer town are low canopies, not houses', async () => {
  const dir = new URL('../public/data/wards/', import.meta.url); let n = 0;
  for (const f of fs.readdirSync(dir)) { const b = fs.readFileSync(new URL(f, dir)); for (const h of JSON.parse(zlib.gunzipSync(b.subarray(20, 20 + b.readUInt32LE(0)))).buildings) if (h.type === 'roof') { n++; assert.equal(h.open, 2); assert.ok(h.roof.flat, `${h.id}`); } }
  assert.ok(n > 50, `${n}`);
});

test('tilt-shift: off at the start, sharp in its band, blurred above and below, and never part of a preset', async () => {
  const { DEFAULTS, PRESETS, picture, quality } = await import('../src/look.js'), { LIMIT, tilted } = await import('../src/focus.js');
  assert.equal(DEFAULTS.tilt, false); assert.equal(quality({ ...DEFAULTS, ...picture(PRESETS.Standard), tilt: true, tiltAt: 70 }), 'Standard'); for (const k of Object.keys(DEFAULTS).filter(k => /^tilt/.test(k))) assert.ok(!(k in picture(DEFAULTS)), k);
  assert.ok(Math.abs(tilted(.45, 1, 1000, 40, 20)) === 0); assert.ok(tilted(.9, 1, 1000, 40, 20) > tilted(.6, 1, 1000, 40, 20)); assert.ok(tilted(.1, 1, 1000, 40, 20) < 0); assert.equal(tilted(1, 3, 1000, 40, 20), LIMIT * 1000);
});

test('the Tour: every clip has a blur of its own kind, tilt-shift only inside ARoS and not in the Dome', async () => {
  const { CLIPS, lensOf } = await import('../src/clips.js');
  for (const c of CLIPS) { const l = lensOf(c); assert.ok(l, c.name); assert.equal(!!l.tilt, c.name === 'Inside ARoS', c.name); if (l.dof) assert.deepEqual([l.dofStrength, l.dofFocus], { fly: [3, 0], drive: [.5, 7], walk: [.4, 4] }[c.how], c.name); }
});

test('behind a window a view that is all but level never divides by nothing, whichever way it leans', () => {
  const s = fs.readFileSync(new URL('../src/rooms.js', import.meta.url), 'utf8'), m = s.match(/up=\(d\.y<0\.\?-gap\.y:2\.12-gap\.y\)\/\((.+?)\),back/); assert.ok(m);
  const by = new Function('y', 'min', 'max', 'abs', 'return ' + m[1].replaceAll('d.y', 'y'));
  for (const y of [-1, -2e-4, -5e-5, -1e-9, 0, 1e-9, 5e-5, 1]) for (const gap of [0, 1, 2.1]) { const up = (y < 0 ? -gap : 2.12 - gap) / by(y, Math.min, Math.max, Math.abs); assert.ok(up >= 0 && Number.isFinite(up), `${y} ${gap}`); }
});
