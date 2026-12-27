// The town's data comes in tiles of 512 m, besides a core that is needed everywhere (scripts/tiles.mjs makes them). Here they are fetched, opened and put together.
// The two grids, how far it is to the nearest wall and what kind of ground lies there, stay packed in memory and are unpacked in blocks of 256 m round whoever moves.
import { free } from './lean.js';
import { asset } from './unpack.js';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
export const TILE = 512, BLOCK = 256, SIDE = 512; // metres to a tile and to a block, cells to a block
const unzip = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')));
export const openText = b => unzip(b).json();

// one file, tried again once: phones lose a connection easily
const get = async path => { for (let again = 0; ; again++) try { const r = await fetch(asset(path)); if (!r.ok) throw new Error(r.status); return await r.arrayBuffer(); } catch (e) { if (again) throw new Error(path + ' ' + e.message); await new Promise(ok => setTimeout(ok, 700)); } };
// the core as packed bytes and opened, and each tile as { text, blocks }, still packed
export async function fetchTown(told = () => {}) {
  const core = await get('/data/core.bin'), c = await openText(core), [nx, ny] = c.tiles; let n = 0;
  const tiles = await Promise.all(Array.from({ length: nx * ny }, async (_, k) => { const f = await get(`/data/tiles/${k % nx}_${k / nx | 0}.bin`), h = new DataView(f), parts = []; for (let i = 0, at = 20; i < 5; i++) { const l = h.getUint32(i * 4, true); parts.push(f.slice(at, at + l)); at += l; } told(++n, nx * ny); return { text: parts[0], blocks: parts.slice(1) }; }));
  return { core, city: c, tiles };
}
// puts opened tiles into the core: all of them give the whole town, some of them a list of houses with gaps
export function join(core, texts) {
  const { many, tiles, ...city } = core, fill = (l, { i, v }) => { let n = 0; i.forEach((d, k) => { l[n += d] = v[k]; }); };
  city.buildings = new Array(many.buildings); city.ground = {}; for (const k in many.ground) city.ground[k] = new Array(many.ground[k]); for (const k in many.props) city.props[k] = new Array(many.props[k]);
  for (const t of texts) { fill(city.buildings, t.b); for (const k in t.g) fill(city.ground[k], t.g[k]); for (const k in t.p) fill(city.props[k], t.p[k]); } return city;
}

// the grids. at(i, j) is a block: distances (0 to 255: 128 at the wall, 16 to a metre), then kinds
export async function cells(tiles, [nx], [GW, GH, CELL]) {
  const NX = Math.ceil(GW / SIDE), NY = Math.ceil(GH / SIDE), packed = (i, j) => tiles[(j >> 1) * nx + (i >> 1)].blocks[(j & 1) * 2 + (i & 1)], open = new Array(NX * NY).fill(null), used = new Float64Array(NX * NY), N = SIDE * SIDE, wall = new Uint8Array(N * 2).fill(1, N);
  let li = -1, lj = -1, last = wall; const at = (i, j) => { if (i === li && j === lj) return last; if (i < 0 || j < 0 || i >= NX || j >= NY) return wall; const k = j * NX + i; used[k] = performance.now(); li = i; lj = j; return last = open[k] ||= gunzipSync(new Uint8Array(packed(i, j))); };
  // at the start the hand-made places ask all over the town, so everything is opened, by the browser and beside the page
  await Promise.all(open.map(async (_, k) => { open[k] = new Uint8Array(await unzip(packed(k % NX, k / NX | 0)).arrayBuffer()); }));
  const raw = (i, j) => at(i >> 9, j >> 9)[(j & 511) * SIDE + (i & 511)];
  return { NX, NY, at, GW, GH, CELL,
    sdf: (i, j) => i < 0 || j < 0 || i >= GW || j >= GH ? 0 : raw(i, j), kind: (i, j) => i < 0 || j < 0 || i >= GW || j >= GH ? 1 : at(i >> 9, j >> 9)[N + (j & 511) * SIDE + (i & 511)],
    // the distance at a place between four cells, still as 0 to 255
    smooth(u, v) { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, x = i & 511, y = j & 511; if (x < 511 && y < 511) { const d = at(i >> 9, j >> 9), k = y * SIDE + x; return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + SIDE] * (1 - a) + d[k + SIDE + 1] * a) * b; } return (raw(i, j) * (1 - a) + raw(i + 1, j) * a) * (1 - b) + (raw(i, j + 1) * (1 - a) + raw(i + 1, j + 1) * a) * b; },
    // lets go of what lies further than so many metres from (x, y), counted from the corner of the grid, unless somebody asked for it lately
    trim(x, y, far) { const now = performance.now(); let n = 0; for (let k = 0; k < open.length; k++) { if (!open[k]) continue; const bx = k % NX * BLOCK, by = (k / NX | 0) * BLOCK; if (Math.hypot(Math.max(bx - x, 0, x - bx - BLOCK), Math.max(by - y, 0, y - by - BLOCK)) > far && now - used[k] > 10000) { if (k === lj * NX + li) li = -1; free(open[k]); open[k] = null; } else n++; } return n; } };
}
