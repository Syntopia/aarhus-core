// Cuts the finished town into files for the game (called by build-data.mjs): public/data/core.bin, what is needed everywhere, and public/data/tiles/x_y.bin, one for each 512 m,
// with the houses, ground and props there and the two grids (distance to walls, kind of ground) in four blocks of 256 m. src/tiles.js reads them.
// A tile: the length of its text and of each block (five numbers of 4 bytes), then the parts, each gzipped by itself so that a block can stay packed in memory until somebody comes near.
import fs from 'fs'; import zlib from 'zlib';
import { TILE, BLOCK, SIDE, join } from '../src/tiles.js';
const gz = d => zlib.gzipSync(d, { level: 9 }), first = v => { while (Array.isArray(v) && Array.isArray(v[0])) v = v[0]; return v; };
export function split(city, grid, dir = 'public/data') {
  const { buildings, ground, props, ...core } = city, [W, H] = city.grid, [x0, y0] = city.frame, nx = Math.ceil(W / SIDE / 2), ny = Math.ceil(H / SIDE / 2), tiles = Array.from({ length: nx * ny }, () => ({ b: [], g: {}, p: {} }));
  const at = (x, y) => tiles[Math.max(0, Math.min(ny - 1, Math.floor((y - y0) / TILE))) * nx + Math.max(0, Math.min(nx - 1, Math.floor((x - x0) / TILE)))];
  // each thing is stored with its number in the whole list, as steps from the one before: the town must come out in the same order, since much is drawn by lot from those numbers
  const put = (o, k, i, v) => { const l = o[k] ||= { i: [], v: [], n: 0 }; l.i.push(i - l.n); l.n = i; l.v.push(v); };
  buildings.forEach((b, i) => put(at(...b.c), 'b2', i, b)); for (const [k, l] of Object.entries(ground)) l.forEach((p, i) => put(at(...first(p)).g, k, i, p));
  core.props = {}; for (const [k, l] of Object.entries(props)) { if (l.every(v => typeof first(v)?.[0] === 'number' && typeof first(v)[1] === 'number')) l.forEach((v, i) => put(at(...first(v)).p, k, i, v)); else core.props[k] = l; }
  core.many = { buildings: buildings.length, ground: Object.fromEntries(Object.entries(ground).map(([k, l]) => [k, l.length])), props: Object.fromEntries(Object.entries(props).filter(([k]) => !core.props[k]).map(([k, l]) => [k, l.length])) };
  core.tiles = [nx, ny]; fs.rmSync(dir + '/tiles', { recursive: true, force: true }); fs.mkdirSync(dir + '/tiles', { recursive: true }); let total = 0, most = 0;
  const texts = tiles.map((t, k) => { const o = { b: t.b2 || { i: [], v: [] }, g: t.g, p: t.p }; for (const l of [o.b, ...Object.values(o.g), ...Object.values(o.p)]) delete l.n; const parts = [gz(JSON.stringify(o))], tx = k % nx, ty = k / nx | 0;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const d = Buffer.alloc(SIDE * SIDE * 2), a = (tx * 2 + i) * SIDE, b = (ty * 2 + j) * SIDE; d.fill(1, SIDE * SIDE); for (let y = 0; y < SIDE && b + y < H; y++) { const n = Math.min(SIDE, W - a); if (n <= 0) break; grid.copy(d, y * SIDE, (b + y) * W + a, (b + y) * W + a + n); grid.copy(d, (SIDE + y) * SIDE, W * H + (b + y) * W + a, W * H + (b + y) * W + a + n); } parts.push(gz(d)); }
    const head = Buffer.alloc(20); parts.forEach((p, i) => head.writeUInt32LE(p.length, i * 4)); const f = Buffer.concat([head, ...parts]); fs.writeFileSync(`${dir}/tiles/${tx}_${ty}.bin`, f); total += f.length; most = Math.max(most, f.length); return JSON.parse(JSON.stringify(o)); });
  const c = gz(JSON.stringify(core)); fs.writeFileSync(dir + '/core.bin', c);
  // put together again it must be the same town
  if (JSON.stringify(sorted(join(JSON.parse(JSON.stringify(core)), texts))) !== JSON.stringify(sorted(JSON.parse(JSON.stringify(city))))) throw new Error('the tiles do not add up to the town');
  return `core ${(c.length / 1e6).toFixed(2)} MB, ${tiles.length} tiles ${(total / 1e6).toFixed(2)} MB, the largest ${most / 1e3 | 0} KB`;
}
const sorted = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, ['props', 'ground'].includes(k) ? sorted(o[k]) : o[k]]));
