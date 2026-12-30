// Hands the heavy work of the start to a few workers (build.js), so that several processor cores build the town at once.
// Who does what in the start is settled beforehand: the page itself is busy while they work and could not hand out the next piece in time.
// One of them, `land`, makes the houses that come near afterwards, one tile at a time.
import { lean } from './lean.js';
const KNOW = new Set(['town', 'houses', 'lamps', 'ward']); // what a worker is told to remember: no answer comes, and a new one hears it all again
export function crew(town, told = () => {}) {
  const cores = navigator.hardwareConcurrency || 4, big = cores >= 8 && !lean.on, heard = {}, team = new Set(); let fail, broken = null, rested = false, timer = 0;
  const waits = new Set(), failed = new Promise((_, no) => { fail = e => { log(e); broken ||= e; no(e); for (const f of waits) f(e); }; }), log = e => { console.error(e); globalThis.LOG?.fail?.(e.message); }; failed.catch(() => {});
  const once = job => new Promise((ok, no) => { if (broken) return no(broken); waits.add(no); heard[job] = out => { waits.delete(no); delete heard[job]; ok(out); }; }); // no race with `failed`: a promise that never ends keeps what the others brought

  // ---------- one worker: w is null while it is sent home. todo: what it has not answered yet, in the order asked. Every job ends exactly once, with a result or with an error ----------
  const post = (m, { job, data }) => m.w.postMessage({ job, data }), stop = m => { m.w?.terminate(); m.w = null; };
  const begin = m => { const w = m.w = new Worker(new URL('./build.js', import.meta.url), { type: 'module' }); w.onerror = e => { if (m.w === w) died(m, new Error('A worker stopped: ' + (e.message || 'could not start'))); }; w.onmessage = e => { if (m.w === w) hear(m, e.data); }; post(m, { job: 'lean', data: lean }); for (const t of m.told) post(m, t); return m; };
  const hire = () => { const m = begin({ told: [], todo: [] }); team.add(m); return m; };
  const ask = (m, job, data) => { const t = { job, data, tries: 0 }; if (KNOW.has(job)) { m.told = m.told.filter(o => o.job !== job || job === 'ward' && o.data.k !== data.k); m.told.push(t); if (m.w) post(m, t); return; } m.todo.push(t); m.w ? post(m, t) : begin(m) && post(m, t); if (m === land) watch(); };
  // nobody will do this one: who waits for it is told, so that the rest goes on
  const giveUp = ({ job, data }, e) => { const error = e.message; if (job === 'house') heard.house?.({ key: data.key, error }); else if (job === 'people') for (const name of data) heard.people?.({ name, error }); else if (job === 'lay' || job === 'view') heard[job]?.({ k: data.k, turn: data.turn, error, last: true }); else if (job === 'far') heard.far?.({ error }); else if (job !== 'spill') fail(e); };
  const end = (m, t) => { const i = m.todo.indexOf(t); if (i >= 0) m.todo.splice(i, 1); };
  const hear = (m, { job, out, error }) => {
    if (error) { const t = m.todo.find(t => t.job === job), e = new Error('Worker, ' + job + ': ' + error); if (!t) rested ? log(e) : fail(e); else if (t.tries++ < 1) post(m, t); /* once more: what is left of it */ else { end(m, t); giveUp(t, e); } if (m === land) watch(); return; }
    // the ground and the people come in several pieces
    const part = job === 'soil' ? 'ground' : job, t = m.todo.find(t => t.job === part && (job !== 'house' || t.data.key === out.key) && (job !== 'spill' || t.data.i === out.i && t.data.j === out.j) && (job !== 'lay' && job !== 'view' || t.data.k === out.k && t.data.turn === out.turn));
    if (t) { if (job === 'soil') t.data = t.data.filter(k => k !== out.k); if (job === 'people') t.data = t.data.filter(n => n !== out.name); if (job === 'lay' ? out.last : !/^(ground|people)$/.test(part) || !t.data.length) end(m, t); }
    if (m === land) watch(); if (out.error) log(new Error(`Worker, ${job} ${out.key || out.k || ''}: ${out.error}`)); else told(job); if (job !== 'spill' || !out.error) heard[job]?.(out);
  };
  // A worker that is gone is replaced, and the new one goes on with what was not answered. What it was busy with gets one more try
  const died = (m, e) => { log(e); stop(m); const t = m.todo[0]; if (t && ++t.tries > 1) { m.todo.shift(); giveUp(t, e); } if (m.todo.length && !m.w) { begin(m); for (const t of m.todo) post(m, t); } if (m === land) watch(); };

  let later = null, land = null; land = hire(); const paint = hire(), walls = big ? [hire(), hire()] : [lean.level ? paint : hire()] /* one fewer where memory ran out */, folk = big ? hire() : paint, garage = big ? hire() : paint, texts = town.tiles.map(t => t.text);
  for (const m of [land, ...walls]) ask(m, 'town', { core: town.core, outer: town.outer, texts }); ask(paint, 'surfaces'); ask(folk, 'goods'); ask(garage, 'cars');
  // When nobody has asked for a house or for light for a while, `land` is sent home too: it sits on some 150 MB. The next job hires it anew. And one that does not answer for a minute is taken for dead
  const watch = () => { clearTimeout(timer); if (rested && land.w) timer = land.todo.length ? setTimeout(() => died(land, new Error('A worker stopped: no answer')), 60000) : setTimeout(() => stop(land), 8000); };
  return {
    failed, surfaces: once('surfaces'), goods: once('goods'), cars: once('cars'),
    // the numbers of a finished job, once: whoever takes them has the only copy
    take(job) { const p = this[job]; delete this[job]; return p; },
    // soil: the ground in tiles, those in the order given; answers first with what is made once for all
    ground(order, each) { heard.soil = each; const p = once('ground'); ask(land, 'ground', order); return p; },
    distant(changes) { const p = once('distant'); ask(walls[0], 'distant', changes); /* the houses wait for these, and `land` is busy with the ground */ return p; },
    // each: one of them, or { name, error }
    people(cast, each) { heard.people = each; if (lean.level) later = cast; /* the game starts without them, so they come after the houses */ else if (folk === paint) ask(paint, 'people', cast); else { ask(folk, 'people', cast.filter((_, i) => i % 8 < 5)); ask(paint, 'people', cast.filter((_, i) => i % 8 >= 5)); } },
    // list: { key, list, near } nearest first, all known now. Later ones go one by one through house(). each: a tile, or { key, error }
    houses(data, list, each) { heard.house = each; for (const m of [land, ...walls]) ask(m, 'houses', data); const who = [...walls, ...walls, land]; list.forEach((t, i) => ask(who[i % who.length], 'house', t)); if (later) { ask(paint, 'people', later); later = null; } },
    house(job) { ask(land, 'house', job); },
    lamps(data) { ask(land, 'lamps', data); }, spill(at, each) { heard.spill = each; ask(land, 'spill', at); },
    // a tile of the outer town: its text, and the number its first house gets. Then come its pieces (ward-lay.js); each: { k, part, … } or { k, error }. far: all tiles as seen from afar; view: the shapes of one of them (far.js)
    ward(data, each) { heard.lay = each; ask(land, 'ward', data); ask(land, 'lay', { k: data.k, turn: data.turn }); }, unward(k) { land.told = land.told.filter(t => t.job !== 'ward' || t.data.k !== k); if (land.w) land.w.postMessage({ job: 'unward', data: k }); },
    far(bytes, each) { heard.far = each; ask(land, 'far', bytes); }, view(data, each) { heard.view = each; ask(land, 'view', data); },
    // the start is over: only one is left
    rest() { rested = true; for (const m of team) if (m !== land) { stop(m); team.delete(m); } watch(); }, get size() { return [...team].filter(m => m.w).length; },
  };
}
// Surfaces, poses and shop windows once more, when the browser has lost the graphics card and got it back: nobody keeps them in ordinary memory. If it fails it is tried once more, and then the game goes on with what there is
export function again(cast, take) {
  const left = new Set(['surfaces', 'goods', 'cars']), names = new Set(cast); let tries = 0;
  const run = () => { const w = new Worker(new URL('./build.js', import.meta.url), { type: 'module' }), bad = e => { console.error(e); globalThis.LOG?.fail?.('After the graphics card was lost: ' + (e.message || e)); w.terminate(); if (tries++ < 1) run(); else take.done(); };
    w.onerror = bad; w.onmessage = ({ data: { job, out, error } }) => { if (error) return bad(error); if (job === 'people' ? !names.delete(out.name) : !left.delete(job)) return; take[job](out); if (!left.size && !names.size) { w.terminate(); take.done(); } };
    w.postMessage({ job: 'lean', data: lean }); for (const job of left) w.postMessage({ job }); if (names.size) w.postMessage({ job: 'people', data: [...names] }); };
  run();
}
