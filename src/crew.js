// Hands the heavy work of the start to a few workers (build.js), so that several processor cores build the town at once.
// Who does what is settled beforehand: the page itself is busy while they work and could not hand out the next piece in time.
export function crew(cityBytes) {
  const cores = navigator.hardwareConcurrency || 4, big = cores >= 8, heard = {}, team = [], hire = () => { const w = new Worker(new URL('./build.js', import.meta.url), { type: 'module' }); team.push(w); w.onerror = e => fail(new Error('worker: ' + (e.message || 'could not start'))); w.onmessage = ({ data: { job, out, error } }) => error ? fail(new Error(job + ': ' + error)) : heard[job]?.(out); return w; };
  let fail; const failed = new Promise((_, no) => { fail = e => { console.error(e); no(e); }; }); failed.catch(() => {});
  const ask = (w, job, data, give) => w.postMessage({ job, data }, give || []), once = job => Promise.race([failed, new Promise(ok => { heard[job] = ok; })]);
  const land = hire(), paint = hire(), walls = big ? [hire(), hire()] : [hire()], folk = big ? hire() : paint, garage = big ? hire() : paint;
  for (const w of [land, ...walls]) ask(w, 'city', cityBytes.slice(0)); ask(land, 'ground'); ask(paint, 'surfaces'); ask(folk, 'goods'); ask(garage, 'cars');
  return {
    failed, surfaces: once('surfaces'), goods: once('goods'), ground: once('ground'), cars: once('cars'),
    people(cast, each) { heard.people = each; if (folk === paint) ask(paint, 'people', cast); else { ask(folk, 'people', cast.filter((_, i) => i % 8 < 5)); ask(paint, 'people', cast.filter((_, i) => i % 8 >= 5)); } },
    // tiles come nearest first; the one that also lays the ground gets fewer
    houses(data, tiles, each) { heard.houses = each; const who = [...walls, land, ...walls, ...walls], hands = new Map(); tiles.forEach((t, i) => { const w = who[i % who.length]; hands.has(w) || hands.set(w, []); hands.get(w).push(t); }); for (const [w, l] of hands) ask(w, 'houses', { ...data, tiles: l }); },
    spill(data) { const p = once('spill'); ask(land, 'spill', data); return p; },
    rest() { for (const w of team) w.terminate(); },
  };
}
