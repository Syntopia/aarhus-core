// Hands the heavy work of the start to a few workers (build.js), so that several processor cores build the town at once.
// Who does what in the start is settled beforehand: the page itself is busy while they work and could not hand out the next piece in time.
// One of them, `land`, stays afterwards and makes the houses that come near, one tile at a time.
import { lean } from './lean.js';
export function crew(town, told = () => {}) {
  const cores = navigator.hardwareConcurrency || 4, big = cores >= 8 && !lean.on, heard = {}, team = new Set(), hire = () => { const w = new Worker(new URL('./build.js', import.meta.url), { type: 'module' }); w.postMessage({ job: 'lean', data: lean.on }); team.add(w); w.onerror = e => fail(new Error('A worker stopped: ' + (e.message || 'could not start'))); w.onmessage = ({ data: { job, out, error } }) => { if (error) return fail(new Error('Worker, ' + job + ': ' + error)); told(job); heard[job]?.(out); }; return w; };
  let fail, broken = null; const waits = new Set(), failed = new Promise((_, no) => { fail = e => { console.error(e); broken ||= e; no(e); for (const f of waits) f(e); }; }); failed.catch(() => {});
  const ask = (w, job, data, give) => w.postMessage({ job, data }, give || []), once = job => new Promise((ok, no) => { if (broken) return no(broken); waits.add(no); heard[job] = out => { waits.delete(no); delete heard[job]; ok(out); }; }); // no race with `failed`: a promise that never ends keeps what the others brought
  const land = hire(), paint = hire(), walls = big ? [hire(), hire()] : [hire()], folk = big ? hire() : paint, garage = big ? hire() : paint, texts = town.tiles.map(t => t.text);
  for (const w of [land, ...walls]) ask(w, 'town', { core: town.core, texts }); ask(paint, 'surfaces'); ask(folk, 'goods'); ask(garage, 'cars');
  const let_go = w => { if (w !== land && team.delete(w)) w.terminate(); };
  return {
    failed, surfaces: once('surfaces'), goods: once('goods'), cars: once('cars'),
    // the numbers of a finished job, once: whoever takes them has the only copy
    take(job) { const p = this[job]; delete this[job]; return p; },
    // soil: the ground in tiles, those in the order given; answers first with what is made once for all
    ground(order, each) { heard.soil = each; const p = once('ground'); ask(land, 'ground', order); return p; },
    distant(changes) { const p = once('distant'); ask(walls[0], 'distant', changes); /* the houses wait for these, and `land` is busy with the ground */ return p; },
    people(cast, each) { heard.people = each; if (folk === paint) ask(paint, 'people', cast); else { ask(folk, 'people', cast.filter((_, i) => i % 8 < 5)); ask(paint, 'people', cast.filter((_, i) => i % 8 >= 5)); } },
    // jobs: { key, list, near } nearest first, all known now. Later ones go one by one through house()
    houses(data, jobs, each) { heard.house = each; for (const w of [land, ...walls]) ask(w, 'houses', data); const who = [...walls, ...walls, land]; jobs.forEach((t, i) => ask(who[i % who.length], 'house', t)); },
    house(job) { ask(land, 'house', job); },
    lamps(data) { ask(land, 'lamps', data); }, spill(at, each) { heard.spill = each; ask(land, 'spill', at); },
    // the start is over: only one is left. Everybody is asked to finish first
    rest() { for (const w of team) let_go(w); }, get size() { return team.size; },
  };
}
// Surfaces, poses and shop windows once more, when the browser has lost the graphics card and got it back: nobody keeps them in ordinary memory
export function again(cast, take) { const w = new Worker(new URL('./build.js', import.meta.url), { type: 'module' }); let left = cast.length + 2; w.onmessage = ({ data: { job, out, error } }) => { if (error) { console.error(error); return w.terminate(); } if (!take[job]) return; take[job](out); if (!--left) { w.terminate(); take.done(); } }; for (const [job, data] of [['lean', lean.on], ['surfaces'], ['goods'], ['people', cast]]) w.postMessage({ job, data }); }
