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

test('dragging the window does not stop the drawing', async () => { const at = [], tick = steady(t => at.push(Math.round(t * .06))); for (let i = 0; i < 130; i++) { if (i >= 25 && i <= 85) listeners.resize(); tick(i / .06); } assert.ok(Math.max(...at.slice(1).map((v, i) => v - at[i]).slice(1)) <= 2); });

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
test('reversing picks up about three times as fast as the tyres alone would, on wet roads too, and stays below 30 km/h', async () => {
  const { grip, reverse } = await import('../src/tyres.js'), run = (mu, boosted) => { const m = { v: 0, side: 0, w: 0, h: 0, steer: 0 }; let to = 0; for (let t = 0; t < 10; t += .016) { const { pull, boost } = reverse(m.v); grip(m, { pull, boost: boosted ? boost : 0, brake: 0, mu, drag: .2 }, .016); if (!to && m.v < -4) to = t; } return [to, m.v]; };
  for (const mu of [.95, .62]) { const [slow] = run(mu, false), [fast, v] = run(mu, true); assert.ok(slow / fast > 2.6 && slow / fast < 3.6, `${slow} ${fast}`); assert.ok(v < -7 && v > -8.2, `${v}`); }
});
test('posts bend at town speed, break when hit fast, and a blow beside the middle turns the car', async () => {
  const { against, blow, KINDS, tree } = await import('../src/crash.js');
  const hit = (kind, kmh, off, step = .016) => { const m = { x: 0, y: 0, h: 0, v: kmh / 3.6, side: 0, w: 0 }, p = { x: 2.4, y: off, r: .15, kind, bx: 0, by: 0, used: 0 }; let broke = false; for (let t = 0; t < .6; t += step) { const n = Math.max(1, Math.ceil(Math.hypot(m.v, m.side) * step / .08)), dt = step / n; for (let i = 0; i < n; i++) { m.x += (Math.cos(m.h) * m.v - Math.sin(m.h) * m.side) * dt; m.y += (Math.sin(m.h) * m.v + Math.cos(m.h) * m.side) * dt; m.h += m.w * dt; if (!broke && against(m, p, dt)?.broke) broke = true; } } return { m, p, broke, bent: Math.hypot(p.bx, p.by) }; };
  for (const step of [.008, .016, .033]) { const slow = hit(KINDS.lamp, 25, 0, step), fast = hit(KINDS.lamp, 60, 0, step); assert.ok(!slow.broke && slow.bent > .15 && slow.m.v < 1); assert.ok(fast.broke && fast.m.v * 3.6 > 40 && fast.m.v * 3.6 < 56, `${fast.m.v * 3.6}`); }
  assert.ok(!hit(KINDS.lamp, 10, 0).broke); assert.ok(hit(KINDS.light, 45, 0).broke); assert.ok(!hit(tree(10), 50, 0).broke); assert.ok(hit(tree(10), 118, 0).broke); assert.equal(tree(16), null);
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
  const at = (n, x, y, z) => { const o = film.get(n); assert.ok(Math.hypot(o.x[0] - x, o.y[0] - y, o.z[0] - z) < 2, n); }; at('Magasin', 8.96, 62.7, 19); at('Dokk1', 478, -381, 24); at('Lighthouse and Isbjerget', 1413.4, 891.8, 19.6); at('Salling Rooftop', -28.3, -225, 30); at('Domkirken', 70.9, 149.5, 27); at('Mindet and De Fem Søstre', 412, -732, 93); at('Aarhus H', -451.7, -748.6, 13.5);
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
