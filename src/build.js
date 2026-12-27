// A worker: makes the heavy parts of the town beside the page. Everything goes in and out as plain data; crew.js hands out the work.
self.document ??= { createElement: () => new OffscreenCanvas(1, 1), createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) }; // three's FBX reader asks for pictures that are not there
let city = null;
const open = async bytes => JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
// every buffer in a result is handed over, not copied
const parts = (v, out = new Set()) => { if (ArrayBuffer.isView(v)) out.add(v.buffer); else if (v instanceof ImageBitmap) out.add(v); else if (v && typeof v === 'object') for (const k in v) if (Array.isArray(v) && typeof v[k] !== 'object') break; else parts(v[k], out); return out; };
const send = (job, out) => self.postMessage({ job, out }, [...parts(out)]);
const JOBS = {
  async lean(on) { const { lean } = await import('./lean.js'); lean.on = on; },
  async city(bytes) { const { setHills } = await import('./levels.js'); city = await open(bytes); if (city.hills) setHills(city.hills); },
  async surfaces() { const { paintSurfaces } = await import('./textures.js'); send('surfaces', paintSurfaces()); },
  async goods() { const { cutGoods } = await import('./rooms.js'); send('goods', await cutGoods()); },
  async cars() { const { makeCars } = await import('./cars.js'); send('cars', await makeCars()); },
  async people(cast) { const { bakePeople } = await import('./people.js'); await bakePeople(cast, p => send('people', p)); },
  async ground() { const { layGround } = await import('./ground.js'); send('ground', layGround(city)); },
  // changes: what the hand-made places did to the ordinary houses. tiles: [key, houses] in the order they are wanted
  async houses({ parts, letters, changes, tiles }) { const { builder } = await import('./buildings.js'); for (const { i, skip, ...more } of changes) { const b = Object.assign(city.buildings[i], more), s = new Set(skip); if (s.size) b.skip = w => s.has(b.w.indexOf(w)); }
    const build = builder(city, parts, letters); for (const [key, list] of tiles) { const { pen, shops, bits } = build(list); send('houses', { key, mesh: pen.n ? pen.whole() : null, shops, bits }); } },
  async spill(d) { const { drawSpill } = await import('./spill.js'); send('spill', drawSpill(d)); },
};
let line = Promise.resolve(); // one thing at a time, in the order asked
self.onmessage = ({ data: { job, data } }) => { line = line.then(() => JOBS[job](data)).catch(e => { console.error(e); self.postMessage({ job, error: String(e?.message || e) }); }); };
