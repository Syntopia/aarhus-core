// The figures on the start screen, counted in the finished town: src/figures.json, which vite.config.js writes into the page. Run after `npm run outer` and `npm run data`, or as `npm run figures`; `npm test` checks that they still hold.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { MARKS } from '../src/marks/plan.js';
const ROOT = new URL('../', import.meta.url), read = f => fs.readFileSync(new URL('public/data/' + f, ROOT)), open = f => JSON.parse(zlib.gunzipSync(read(f))), first = f => { const b = read(f); return JSON.parse(zlib.gunzipSync(b.subarray(20, 20 + b.readUInt32LE(0)))); };
// built by hand in the inner town, one name for each; those of the outer town are in src/marks/plan.js
export const BY_HAND = ['Aarhus Domkirke', 'Aarhus Teater', 'Hotel Royal', 'Magasin', 'Busgaden', 'Sankt Clemens Bro', 'Aarhus Rådhus', 'ARoS', 'The Dome', 'Musikhuset', 'Dokk1', 'Navitas', 'Salling Rooftop', 'Aarhus H', 'Bruuns Galleri', 'DOK8000', 'Lighthouse', 'AARhus', 'Isbjerget', 'Salling Tårnet', 'Aulaen', 'Bogtårnet', 'Søauditorierne', 'Væksthusene', 'Møntmestergården', 'The post mill', 'Vor Frue Kirke', 'Mindet', 'TRÆ', 'Kulbroen', 'Kultårnet', 'Aarhus City Tower', 'De Fem Søstre', 'Domen'];
// rooms one can walk into: the cathedral, ARoS, the Dome, and those in src/halls.js
const rooms = 3 + fs.readFileSync(new URL('src/halls.js', ROOT), 'utf8').match(/^ {2}hall\(\{ id: '/gm).length;
export function figures() {
  const core = open('core.bin'), outer = open('outer.bin'), [nx, ny] = core.tiles, ids = new Set(), add = l => { for (const b of l || []) if (!b.open && b.a >= 20 && b.type !== 'roof') ids.add(b.whole || b.id); };
  for (let k = 0; k < nx * ny; k++) add(first(`tiles/${k % nx}_${k / nx | 0}.bin`).buildings); for (const [i, j] of outer.wards) add(first(`wards/${i}_${j}.bin`).buildings);
  const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, size = d => fs.readdirSync(d, { withFileTypes: true }).reduce((s, f) => s + (f.isDirectory() ? size(new URL(f.name + '/', d)) : fs.statSync(new URL(f.name, d)).size), 0);
  return { houses: ids.size, km2: Math.round(Math.abs(outer.area.reduce((s, r) => s + area(r), 0)) / 1e6), landmarks: BY_HAND.length + MARKS.length, rooms, bytes: size(new URL('public/', ROOT)) };
}
if (process.argv[1]?.endsWith('figures.mjs')) { const f = figures(); fs.writeFileSync(new URL('src/figures.json', ROOT), JSON.stringify(f) + '\n'); console.log(f); }
