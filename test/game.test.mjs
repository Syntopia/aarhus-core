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
  for (const K of [4, 6]) { const m = townMaps({ renderer, city: { frame: [0, 0], under: [], buildings: [] }, walls: new Map(), cells: { NX: 11, NY: 11, at: () => zero }, K }), holds = (x, y) => { const { now } = m.square; return now[0] < x && x < now[2] && now[1] < y && y < now[3]; }; m.fill(500, 500);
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

test('dragging the window does not stop the drawing', async () => { const at = [], tick = steady(t => at.push(Math.round(t * .06))); for (let i = 0; i < 130; i++) { if (i >= 25 && i <= 85) listeners.resize(); tick(i / .06); } assert.ok(Math.max(...at.slice(1).map((v, i) => v - at[i]).slice(1)) <= 2); });

test('two can borrow the same shape', async () => {
  const s = storehouse(), g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(new Float32Array(18000), 3); g.setAttribute('position', a); const m = new THREE.Mesh(g); s.keep(m, 50); a.onUploadCallback(); s.begin(); while (!s.all.get(m).blob) await sleep(4); assert.equal(a.array.length, 0);
  await s.lend([m], async () => { await s.lend([m], noop); assert.equal(a.array.length, 18000); }); assert.equal(a.array.length, 0); s.all.get(m).blob = new Blob(['x']); await assert.rejects(s.lend([m], noop)); assert.equal(s.all.get(m).held, 0);
});

test('the search for overlapping faces finds the same in boxes as in one go', async () => {
  const scene = new THREE.Scene(), log = console.log; console.log = noop; for (const color of [0xff0000, 0x0000ff]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 4, 0, -1, 2, 0, -4], 3)); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }))); }
  const n = async box => (await scan({ scene, box })).length; assert.equal(await n(), 1); assert.equal(await n([0, 0, 5, 5]), 1); assert.equal(await n([-5, 0, 0, 5]) + await n([0, 0, 1.5, 5]) + await n([1.5, 0, 5, 5]), 1); assert.equal(await n([200, 0, 205, 5]), 0); console.log = log;
});

test('the published tiles make a whole town', async () => {
  const read = f => fs.readFileSync(new URL(`../public/data/${f}.bin`, import.meta.url)), core = JSON.parse(zlib.gunzipSync(read('core'))), [nx, ny] = core.tiles;
  const tiles = Array.from({ length: nx * ny }, (_, k) => { const b = read(`tiles/${k % nx}_${k / nx | 0}`); let at = 20; const [text, ...blocks] = Array.from({ length: 5 }, (_, i) => b.subarray(at, at += b.readUInt32LE(i * 4))); assert.equal(at, b.length); return { text, blocks }; }), city = join(core, tiles.map(t => JSON.parse(zlib.gunzipSync(t.text))));
  for (const l of [city.buildings, ...Object.values(city.props), ...Object.values(city.ground)]) if (Array.isArray(l)) assert.ok(!l.includes(undefined)); assert.ok(city.buildings.every(b => Number.isFinite(b.H) && b.H > 0)); const g = await cells(tiles, core.tiles, city.grid); assert.equal(g.at(0, 0).length, 524288);
});
