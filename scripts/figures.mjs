// The figures on the start screen, counted in the finished town: src/figures.json, which vite.config.js writes into the page. Run after `npm run outer` and `npm run data`, or as `npm run figures`; `npm test` checks that they still hold.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { MARKS } from '../src/marks/plan.js';
const ROOT = new URL('../', import.meta.url), read = f => fs.readFileSync(new URL('public/data/' + f, ROOT)), open = f => JSON.parse(zlib.gunzipSync(read(f))), first = f => { const b = read(f); return JSON.parse(zlib.gunzipSync(b.subarray(20, 20 + b.readUInt32LE(0)))); };
// built by hand in the inner town, one name for each; those of the outer town are in src/marks/plan.js
export const BY_HAND = ['Aarhus Domkirke', 'Aarhus Teater', 'Hotel Royal', 'Magasin', 'Busgaden', 'Sankt Clemens Bro', 'Aarhus Rådhus', 'ARoS', 'The Dome', 'Musikhuset', 'Dokk1', 'Navitas', 'Salling Rooftop', 'Aarhus H', 'Bruuns Galleri', 'DOK8000', 'Lighthouse', 'AARhus', 'Isbjerget', 'Salling Tårnet', 'Aulaen', 'Bogtårnet', 'Søauditorierne', 'Væksthusene', 'Møntmestergården', 'The post mill', 'Vor Frue Kirke', 'Mindet', 'TRÆ', 'Kulbroen', 'Kultårnet', 'Aarhus City Tower', 'De Fem Søstre', 'Domen', 'Prismet', 'Mejlborg', 'Toldboden', 'Europahuset', 'Ridehuset', 'Politigården', 'Sankt Johannes Kirke', 'Smykkeskrinet', 'Retten i Aarhus', 'Ceres Panorama', 'Scandinavian Center', 'Badeanstalten Spanien', 'Vor Frue Kloster', 'Aarhus Brandstation', 'Pakhus 13', 'VoxHall and Atlas', 'Kunsthal Aarhus', 'Godsbanen', 'Jægergården', 'Turbinehallen', 'Samsøgades Skole', 'Sankt Markus Kirke', 'Klostervangen', 'Steno Museet', 'Naturhistorisk Museum', 'Aarhus Katedralskole', 'DGI-huset', 'Statsbiblioteket'];
// rooms one can walk into: the cathedral, ARoS, the Dome, and those in src/halls.js
const rooms = 3 + fs.readFileSync(new URL('src/halls.js', ROOT), 'utf8').match(/^ {2}hall\(\{ id: '/gm).length;
// How many cars and people there would be if the whole town were as full at once as it is round the player: an estimate. src/life.js keeps so many [on what streets, how many, within how many metres, in the suburbs one for each so many metres of street] (`plan`, NW, NB, THIN and the reach of `spawn` there)
const LIFE = { cars: [/tertiary|secondary|primary|residential|unclassified|living_street/, 42, 240, 240], walkers: [/pedestrian|footway|living_street|tertiary|residential|path/, 150, 120, 300], bikes: [/tertiary|secondary|residential|unclassified|cycleway|living_street/, 34, 165, 900] };
// counted in the running game on 28 December 2026: people who sit and stand in the inner town, those at the match on the stadium; and the parked cars there, of which some are left out where the street is too narrow
const STILL = 667 + 262 + 9155 + 25, PARKED = 2351;
function living(roads, frame) {
  const all = {}; for (const [who, [on, most, reach, thin]] of Object.entries(LIFE)) {
    const C = 40, grid = new Map(), spots = []; for (const r of roads) if (on.test(r.k)) for (let i = 1; i < r.g.length; i++) { const [a, b] = [r.g[i - 1], r.g[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 20)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * (k + .5) / n, y = a[1] + (b[1] - a[1]) * (k + .5) / n, q = Math.floor(x / C) * 1e4 + Math.floor(y / C); let e = grid.get(q); if (!e) { e = { x: Math.floor(x / C), y: Math.floor(y / C), m: 0 }; grid.set(q, e); spots.push(e); } e.m += l / n; } }
    const near = (e, r) => { const w = Math.ceil(r / C); let m = 0; for (let i = -w; i <= w; i++) for (let j = -w; j <= w; j++) if (Math.hypot(i, j) * C < r) m += grid.get((e.x + i) * 1e4 + e.y + j)?.m || 0; return m; };
    // a place with hardly any street does not get everybody: there one counts as if it had a fifth of an ordinary one
    const least = reach * reach * Math.PI * .004; let sum = 0; for (const e of spots) { const x = (e.x + .5) * C, y = (e.y + .5) * C, inner = x > frame[0] && y > frame[1] && x < frame[2] && y < frame[3], n = inner ? most : Math.min(most, 5 + near(e, 265) / thin); sum += e.m * n / Math.max(least, near(e, reach)); } all[who] = Math.round(sum); }
  return all;
}
export function figures() {
  const core = open('core.bin'), outer = open('outer.bin'), [nx, ny] = core.tiles, ids = new Set(), add = l => { for (const b of l || []) if (!b.open && b.a >= 20 && b.type !== 'roof') ids.add(b.whole || b.id); };
  for (let k = 0; k < nx * ny; k++) add(first(`tiles/${k % nx}_${k / nx | 0}.bin`).buildings); let parked = PARKED; const roads = [...core.roads]; for (const [i, j] of outer.wards) { const w = first(`wards/${i}_${j}.bin`); add(w.buildings); parked += w.props.cars.length; roads.push(...w.roads); } const all = living(roads, core.frame);
  const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, size = d => fs.readdirSync(d, { withFileTypes: true }).reduce((s, f) => s + (f.isDirectory() ? size(new URL(f.name + '/', d)) : fs.statSync(new URL(f.name, d)).size), 0);
  return { houses: ids.size, km2: Math.round(Math.abs(outer.area.reduce((s, r) => s + area(r), 0)) / 1e6), landmarks: BY_HAND.length + MARKS.filter(m => !m.minor).length, rooms, cars: parked + all.cars, people: all.walkers + all.bikes + STILL, bytes: size(new URL('public/', ROOT)) - size(new URL('public/radio/', ROOT)) /* the radio's songs: one at a time, only for those who turn it on */ };
}
if (process.argv[1]?.endsWith('figures.mjs')) { const f = figures(); fs.writeFileSync(new URL('src/figures.json', ROOT), JSON.stringify(f) + '\n'); console.log(f); }
