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
// outer: outline, land and sea of the town round the inner one (scripts/outer.mjs), whose tiles come later (wards.js)
export async function fetchTown(told = () => {}) {
  const [core, outer] = await Promise.all([get('/data/core.bin'), get('/data/outer.bin')]), c = await openText(core), [nx, ny] = c.tiles; let n = 0;
  const tiles = await Promise.all(Array.from({ length: nx * ny }, async (_, k) => { const f = await get(`/data/tiles/${k % nx}_${k / nx | 0}.bin`), h = new DataView(f), parts = []; for (let i = 0, at = 20; i < 5; i++) { const l = h.getUint32(i * 4, true); parts.push(f.slice(at, at + l)); at += l; } told(++n, nx * ny); return { text: parts[0], blocks: parts.slice(1) }; }));
  return { core, outer, city: widen(c, await openText(outer)), tiles };
}
// the core with the lie of the land and the sea of the whole map. Heights come as steps along each row, in units of 5 cm
export function widen(city, o) {
  const { hills: h, area, sea, wards, words, bounds } = o, v = new Float32Array(h.v.length); for (let j = 0; j < h.h; j++) { let s = 0; for (let i = 0; i < h.w; i++) v[j * h.w + i] = (s += h.v[j * h.w + i]) / 20; }
  city.hills = { ...h, v }; city.sea = sea; city.back = []; city.whole = { area, wards, words, bounds }; return city;
}
// one tile of the outer town: [text, four blocks], all still packed; and what one sees of it from afar
export const fetchWard = async (i, j) => { const f = await get(`/data/wards/${i}_${j}.bin`), h = new DataView(f), parts = []; for (let k = 0, at = 20; k < 5; k++) { const l = h.getUint32(k * 4, true); parts.push(f.slice(at, at + l)); at += l; } return parts; };
export const fetchFar = () => get('/data/far.bin');
// puts opened tiles into the core: all of them give the whole town, some of them a list of houses with gaps
export function join(core, texts) {
  const { many, tiles, ...city } = core, fill = (l, { i, v }) => { let n = 0; i.forEach((d, k) => { l[n += d] = v[k]; }); };
  city.buildings = new Array(many.buildings); city.ground = {}; for (const k in many.ground) city.ground[k] = new Array(many.ground[k]); for (const k in many.props) city.props[k] = new Array(many.props[k]);
  for (const t of texts) { fill(city.buildings, t.b); for (const k in t.g) fill(city.ground[k], t.g[k]); for (const k in t.p) fill(city.props[k], t.p[k]); } return city;
}

// the grids. at(i, j) is a block: distances (0 to 255: 128 at the wall, 16 to a metre), then kinds
export async function cells(tiles, [nx, ny], [GW, GH, CELL]) {
  // two blocks to a tile each way, also where the inner town ends half way through one: the tile has the rest too, and nobody else does
  const NX = nx * 2, NY = ny * 2, packed = (i, j) => tiles[(j >> 1) * nx + (i >> 1)].blocks[(j & 1) * 2 + (i & 1)], open = new Array(NX * NY).fill(null), used = new Float64Array(NX * NY), N = SIDE * SIDE, wall = new Uint8Array(N * 2).fill(1, N);
  const more = new Map(), id = (i, j) => (i + 500) * 1000 + j + 500; // blocks of the outer town, by their number; what is not here is a wall
  const extra = (i, j) => { const e = more.get(id(i, j)); if (!e) return wall; e.used = performance.now(); return e.open ||= gunzipSync(new Uint8Array(e.packed)); };
  let li = -1e9, lj = 0, last = wall; const at = (i, j) => { if (i === li && j === lj) return last; if (i < 0 || j < 0 || i >= NX || j >= NY) { li = i; lj = j; return last = extra(i, j); } const k = j * NX + i; used[k] = performance.now(); li = i; lj = j; return last = open[k] ||= gunzipSync(new Uint8Array(packed(i, j))); };
  // at the start the hand-made places ask all over the town, so everything is opened, by the browser and beside the page
  await Promise.all(open.map(async (_, k) => { if (k % NX * SIDE >= GW || (k / NX | 0) * SIDE >= GH) return; /* outside the inner town: when somebody comes */ open[k] = new Uint8Array(await unzip(packed(k % NX, k / NX | 0)).arrayBuffer()); }));
  const raw = (i, j) => at(i >> 9, j >> 9)[(j & 511) * SIDE + (i & 511)];
  return { NX, NY, at, GW, GH, CELL,
    sdf: (i, j) => raw(i, j), kind: (i, j) => at(i >> 9, j >> 9)[N + (j & 511) * SIDE + (i & 511)],
    // the distance at a place between four cells, still as 0 to 255
    smooth(u, v) { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, x = i & 511, y = j & 511; if (x < 511 && y < 511) { const d = at(i >> 9, j >> 9), k = y * SIDE + x; return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + SIDE] * (1 - a) + d[k + SIDE + 1] * a) * b; } return (raw(i, j) * (1 - a) + raw(i + 1, j) * a) * (1 - b) + (raw(i, j + 1) * (1 - a) + raw(i + 1, j + 1) * a) * b; },
    // a tile of the outer town, with its four blocks, comes or goes
    async add(ti, tj, blocks) { await Promise.all(blocks.map(async (packed, k) => { if (!packed.byteLength) return; const open = new Uint8Array(await unzip(packed).arrayBuffer()); if (open.length === N * 2) more.set(id(ti * 2 + (k & 1), tj * 2 + (k >> 1)), { packed, open, used: performance.now() }); })); li = -1e9; },
    has: (i, j) => i >= 0 && j >= 0 && i < NX && j < NY || more.has(id(i, j)),
    remove(ti, tj) { for (let k = 0; k < 4; k++) more.delete(id(ti * 2 + (k & 1), tj * 2 + (k >> 1))); li = -1e9; },
    // lets go of what lies further than so many metres from (x, y), counted from the corner of the grid, unless somebody asked for it lately
    trim(x, y, far) { const now = performance.now(); let n = 0; for (const [k, e] of more) if (e.open && now - e.used > 10000 && Math.hypot(((k / 1000 | 0) - 499.5) * BLOCK - x, (k % 1000 - 499.5) * BLOCK - y) > far + BLOCK) { if (last === e.open) li = -1e9; e.open = null; } for (let k = 0; k < open.length; k++) { if (!open[k]) continue; const bx = k % NX * BLOCK, by = (k / NX | 0) * BLOCK; if (Math.hypot(Math.max(bx - x, 0, x - bx - BLOCK), Math.max(by - y, 0, y - by - BLOCK)) > far && now - used[k] > 10000) { if (k === lj * NX + li) li = -1e9; free(open[k]); open[k] = null; } else n++; } return n; } };
}
