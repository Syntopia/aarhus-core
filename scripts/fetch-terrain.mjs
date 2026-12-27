// The lie of the land outside the area the 2006 city model reaches: heights from Mapterhorn (CC BY 4.0, for Denmark made from Danmarks Højdemodel, © Klimadatastyrelsen).
// Writes data/terrain/dem.f32: metres above our zero (3.6 m below theirs), one value every 10 m, row by row from the south-west corner. Needs sips, which comes with macOS, to open the pictures.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
import { LAT0, LON0, KX, KY } from './geo.mjs';
export const DEM = { x: -6700, y: -4200, c: 10, w: 891, h: 851, zero: 3.6 };
if (process.argv[1]?.endsWith('fetch-terrain.mjs')) {
  const Z = 13, N = 2 ** Z, S = 512, place = (x, y) => { const lat = (LAT0 + y / KY) * Math.PI / 180, lon = LON0 + x / KX; return [(lon + 180) / 360 * N, (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * N]; }, open = new Map(); fs.mkdirSync('data/terrain', { recursive: true });
  const tile = async (i, j) => { const f = `data/terrain/${Z}_${i}_${j}`; if (!fs.existsSync(f + '.webp')) { const r = await fetch(`https://tiles.mapterhorn.com/${Z}/${i}/${j}.webp`, { headers: { 'user-agent': 'city-prototype/0.1' } }); if (!r.ok) throw new Error(`tile ${i} ${j}: ${r.status}`); fs.writeFileSync(f + '.webp', Buffer.from(await r.arrayBuffer())); }
    execFileSync('sips', ['-s', 'format', 'bmp', f + '.webp', '--out', f + '.bmp'], { stdio: 'ignore' }); const b = fs.readFileSync(f + '.bmp'); fs.unlinkSync(f + '.bmp'); const at = b.readUInt32LE(10), w = b.readInt32LE(18), h = b.readInt32LE(22), n = b.readUInt16LE(28) / 8, row = Math.ceil(w * n / 4) * 4; if (w !== S) throw new Error('a tile of ' + w);
    return (x, y) => { const q = at + (h > 0 ? h - 1 - y : y) * row + x * n; return b[q + 2] * 256 + b[q + 1] + b[q] / 256 - 32768; }; };
  const px = async (x, y) => { const i = Math.floor(x / S), j = Math.floor(y / S), k = i + ',' + j; if (!open.has(k)) open.set(k, await tile(i, j)); return open.get(k)(x - i * S, y - j * S); };
  const out = new Float32Array(DEM.w * DEM.h); for (let j = 0; j < DEM.h; j++) for (let i = 0; i < DEM.w; i++) { const [u, v] = place(DEM.x + i * DEM.c, DEM.y + j * DEM.c), x = u * S - .5, y = v * S - .5, a = Math.floor(x), b = Math.floor(y), s = x - a, t = y - b; out[j * DEM.w + i] = ((await px(a, b)) * (1 - s) + (await px(a + 1, b)) * s) * (1 - t) + ((await px(a, b + 1)) * (1 - s) + (await px(a + 1, b + 1)) * s) * t - DEM.zero; }
  fs.writeFileSync('data/terrain/dem.f32', Buffer.from(out.buffer)); console.log('tiles', open.size, 'lowest', out.reduce((a, b) => Math.min(a, b)).toFixed(1), 'highest', out.reduce((a, b) => Math.max(a, b)).toFixed(1));
}
