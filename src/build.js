// A worker: makes the heavy parts of the town beside the page. Everything goes in and out as plain data; crew.js hands out the work.
import { join, openText, widen, TILE } from './tiles.js';
self.document ??= { createElement: () => new OffscreenCanvas(1, 1), createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) }; // three's FBX reader asks for pictures that are not there
// The town: its core, and tiles of 512 m that are opened when a job needs them. all is the whole of it, only while the start needs that
let core = null, texts = [], all = null, changes = new Map(), make = null, spots = null; const opened = new Map(), MOST = 6;
const whole = async () => all ||= join(structuredClone(core), await Promise.all(texts.map(openText)));
const alter = (b, { i, skip, ...more }) => { Object.assign(b, more); const s = new Set(skip); if (s.size) b.skip = w => s.has(b.w.indexOf(w)); };
// tiles of the outer town that are here: by name, their text and the number of their first house
const wards = new Map(), wardOf = async k => { let t = opened.get(k); if (!t) { const w = wards.get(k); if (!w) throw new Error('no such tile: ' + k); const city = await openText(w.text), list = []; city.buildings.forEach((b, i) => { list[w.base + i] = b; }); t = { city, b: { v: city.buildings, at: city.buildings.map((_, i) => w.base + i) }, list }; if (make) { const { chimneys } = await import('./buildings.js'); for (const [i, l] of chimneys({ buildings: list })) make.stacks.set(i, l); } } opened.delete(k); opened.set(k, t); if (opened.size > MOST) opened.delete(opened.keys().next().value); return t; };
const tile = async k => { if (typeof k === 'string') return wardOf(k); let t = opened.get(k); if (!t) { t = await openText(texts[k]); let n = 0; t.b.at = t.b.i.map(d => n += d); t.b.at.forEach((i, q) => { const c = changes.get(i); if (c) alter(t.b.v[q], c); }); } opened.delete(k); opened.set(k, t); if (opened.size > MOST) opened.delete(opened.keys().next().value); return t; };
// every buffer in a result is handed over, not copied
const parts = (v, out = new Set()) => { if (ArrayBuffer.isView(v)) out.add(v.buffer); else if (v instanceof ImageBitmap) out.add(v); else if (v && typeof v === 'object') for (const k in v) if (Array.isArray(v) && typeof v[k] !== 'object') break; else parts(v[k], out); return out; };
const send = (job, out) => self.postMessage({ job, out }, [...parts(out)]);
const JOBS = {
  async lean(o) { const { lean } = await import('./lean.js'); Object.assign(lean, o); },
  async town(d) { const { setHills } = await import('./levels.js'); core = widen(await openText(d.core), await openText(d.outer)); texts = d.texts; if (core.hills) setHills(core.hills); },
  async surfaces() { const { paintSurfaces } = await import('./textures.js'); send('surfaces', paintSurfaces()); },
  async goods() { const { cutGoods } = await import('./rooms.js'); send('goods', await cutGoods()); },
  async cars() { const { makeCars } = await import('./cars.js'); send('cars', await makeCars()); },
  async people(cast) { const { bakePeople } = await import('./people.js'); await bakePeople(cast, p => send('people', p)); },
  async ground(order) { const { layRest, layGround } = await import('./ground.js'), city = await whole(), [x0, y0] = core.frame, [nx, ny] = core.tiles, rest = layRest(city), list = rest.list.slice(); send('ground', rest);
    const place = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v / TILE))); for (const k of order) { const i = k % nx, j = k / nx | 0, land = layGround(city, list, (x, y) => place(x - x0, nx) === i && place(y - y0, ny) === j, [Math.round(x0 + i * TILE), -Math.round(y0 + (j + 1) * TILE)]); send('soil', { k, land }); await new Promise(ok => setTimeout(ok)); } all = null; },
  // changes: what the hand-made places did to the ordinary houses. This and the ground are the only jobs that need the whole town
  async distant(list) { const { layDistant } = await import('./distant.js'), city = await whole(); for (const c of list) alter(city.buildings[c.i], c); const out = layDistant(city); all = null; send('distant', out); },
  // from now on this worker can make houses
  async houses({ parts, letters, changes: list, stacks }) { const { builder } = await import('./buildings.js'); changes = new Map(list.map(c => [c.i, c])); opened.clear(); const city = { under: core.under, buildings: [] }; make = { city, stacks, build: builder(city, parts, letters, stacks) }; },
  // one tile of 110 m: list are its houses by number, near the tiles they are in, o its zero point
  async house({ key, list, near, o }) { const { city, build } = make; for (const k of near) { const t = await tile(k); t.b.at.forEach((i, q) => { city.buildings[i] = t.b.v[q]; }); } const { pen, shops, bits } = build(list, o); city.buildings.length = 0; send('house', { key, mesh: pen.n ? pen.whole() : null, shops, bits }); },
  ward(d) { wards.set(d.k, d); }, unward(k) { const w = wards.get(k); if (w && make) for (const i of [...make.stacks.keys()]) if (i >= w.base && i < w.base + 1000) make.stacks.delete(i); wards.delete(k); opened.delete(k); },
  async lay({ k, turn }) { if (wards.get(k)?.turn !== turn) return send('lay', { k, turn, last: true }); /* it has gone again meanwhile */ const { layWard } = await import('./ward-lay.js'), { city, list } = await wardOf(k); layWard({ city, list }, wards.get(k), core, out => send('lay', { ...out, turn })); },
  async far(bytes) { const { unfold } = await import('./far.js'); send('far', unfold(await openText(bytes))); }, async view(d) { const { layView } = await import('./far.js'); send('view', layView(d, core)); },
  lamps(d) { spots = d; }, async spill(at) { const { drawSpill } = await import('./spill.js'); send('spill', { i: at.i, j: at.j, d: drawSpill({ ...spots, ...at, lamps: spots.lamps.concat(at.lamps || []), trees: spots.trees.concat(at.trees || []) }) }); },
};
let line = Promise.resolve(); // one thing at a time, in the order asked
// a house or a piece of light that fails says which one it was, so that the others go on (crew.js)
self.onmessage = ({ data: { job, data } }) => { line = line.then(() => JOBS[job](data)).catch(e => { console.error(e); const error = String(e?.message || e); if (make) make.city.buildings.length = 0; self.postMessage(job === 'house' ? { job, out: { key: data.key, error } } : job === 'spill' ? { job, out: { i: data.i, j: data.j, error } } : job === 'lay' || job === 'view' ? { job, out: { k: data.k, turn: data.turn, error, last: true } } : { job, error }); }); };
