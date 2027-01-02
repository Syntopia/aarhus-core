// Decides what each building looks like and assembles it from the parts library.
import { ROOFKIND } from './roofkinds.js';
import { gapsIn } from './tunnels.js';
import { ROOM, STEP, shopRoom } from './rooms.js';
import { MAGASIN } from './magasin.js';
import { Kit, arch } from './kit.js';
import { oldLook, oldWall, oldGable, mansard } from './gamleby.js';
import { lift, onDeck } from './levels.js';
import * as THREE from 'three';
import { hash, LAYER as L } from './textures.js';
import { Pen, PARTS, LETTERS, RAINBOW } from './mesh.js';
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const pick = (a, r) => a[Math.min(a.length - 1, r * a.length | 0)];
const NAMED = { white: '#e9e6de', black: '#2b2b2c', red: '#9c4636', yellow: '#d9b368', grey: '#9a9a96', gray: '#9a9a96', brown: '#6f4a36', beige: '#d8c8a8', orange: '#c98352', green: '#7c8f74', blue: '#7f97a8' };
const colour = c => { if (!c) return null; c = NAMED[c.toLowerCase()] || c; return /^#[0-9a-f]{6}$/i.test(c) ? hex(c) : null; };
const REDS = ['#a9543c', '#9c4a36', '#b2614a', '#8f4534', '#a85a44'].map(hex), YELLOWS = ['#d9bb85', '#d2b27a', '#dfc697', '#cdb084'].map(hex), DARKS = ['#5d4238', '#4b4240', '#6b4a3c'].map(hex);
const LIME = ['#e2c078', '#d99f5b', '#e8dcc0', '#c9735a', '#e6d3a4', '#b9c3c2', '#eee9dd', '#d8b7a0', '#a9b59f', '#dcae6c', '#efe6d2', '#bf5f47'].map(hex), PALE = ['#e4e0d6', '#d3cec2', '#eceae4', '#c4bfb4', '#b7b4ac'].map(hex);
const WINDOWS = ['#f4f2ec', '#f4f2ec', '#f1eee6', '#3f5248', '#5a2f28', '#33424a'].map(hex), DOORS = ['#2f4a3f', '#6a2a25', '#2c3f52', '#4a3226', '#7c5a38', '#23282a', '#8a3b2c', '#58707a'].map(hex), FASCIA = ['#23282a', '#2f4a3f', '#ece7dc', '#6a2a25', '#2c3f52', '#d8d2c4', '#3a3230', '#b98d3e', '#f0eee8', '#44545a'].map(hex);
const BUFF = ['#d8bf92', '#cfb27e', '#d6c6a2', '#c9ab78'].map(hex), PANEL = ['#c9c5bb', '#bdb9af', '#d6d2c7', '#b4b2ab'].map(hex), SHEET = ['#a9adae', '#7e8487', '#c9c9c4', '#5f676c', '#8c4a3e', '#d9d6cd', '#46505a'].map(hex);
const SUBURB = new Set(['villa', 'row', 'flats', 'estate', 'hall', 'office']), FRONT = ['#8f3b2e', '#d9a441', '#3f6f7d', '#e6e3da', '#6f8a5b', '#4a5560'].map(hex); // what ward.mjs calls the houses outside the inner town
const ROOFED = new Set([107346228]); // these have their own in roofs.js
const TILES = ['#b5563a', '#a94d35', '#bd6243', '#a0503c', '#8c4a3a'].map(hex), GREY = hex('#5c6064'), FELT = hex('#6b6a67'), GRANITE = hex('#a9a59d'), ZINC = hex('#8b9296'), WHITE = hex('#efece4'), COPPER = hex('#7fae9c');

function describe(b, i) {
  const id = b.whole ?? b.id, s = hash(id % 99991, 1), r = k => hash(id % 99991, k), t = colour(b.col), old = Math.hypot(b.c[0] - 60, b.c[1] - 230) < 260 || Math.hypot(b.c[0] + 330, b.c[1] - 210) < 170, big = b.a > 900 || !!b.whole; if (b.look === 'museum') return oldLook(b, r);
  let kind = b.mat === 'timber_framing' ? 'timber' : b.mat === 'glass' || b.mat === 'metal' ? 'glass' : /church|cathedral/.test(b.type) || /Kirke|Domkirke|Kloster/i.test(b.name || '') ? 'church' : b.mat === 'marble' ? 'marble'
    : /ARoS/.test(b.name || '') ? 'gallery' : /Dokk1/.test(b.name || '') || b.roof.flat && b.n >= 7 ? 'modern' : b.n <= 1 && b.a < 60 ? (b.a > 18 && (b.col || b.rmat === 'roof_tiles') && b.w.some(w => w[5]) ? 'town' : 'shed') // a small house on a street is no shed
   
    : b.n <= 3 && !big ? (old && s < .12 ? 'timber' : s < (old ? .72 : .4) ? 'town' : 'brick') : b.roof.flat && b.a > 260 ? (s < .5 ? 'modern' : 'plainb') : b.c[0] > 330 ? (s < .5 ? 'plainb' : 'brick') : s < .56 ? 'brick' : s < .8 ? 'town' : 'plainb';
  if (b.mat === 'brick' && !['church', 'gallery'].includes(kind)) kind = b.roof.flat ? 'plainb' : 'brick';
  if (b.mat === 'plaster') kind = 'town';
  if (b.c[0] > 850 && b.c[1] > 640 && ['town', 'brick', 'timber', 'shed'].includes(kind)) kind = b.mat === 'brick' ? 'plainb' : 'modern'; // no old houses on the harbour islands
  if (b.look) kind = b.look;
  const d = { kind, seed: r(2) * 100, frame: kind === 'modern' || kind === 'plainb' ? pick([hex('#f0eee9'), hex('#4a4d4f'), hex('#2f3335')], r(3)) : pick(WINDOWS, r(3)), door: pick(DOORS, r(4)), trim: r(5) < .6 ? WHITE : GRANITE, dark: 0 };
  const brick = r(6) < .66 ? pick(REDS, r(7)) : pick(YELLOWS, r(7));
  Object.assign(d, {
    brick: { wall: brick, lay: L.brick, win: r(8) < .55 ? 'cross' : 'tall', pitch: 2.15 + .4 * r(9), band: r(10) < .6, lintel: 1 },
    town: { wall: pick(LIME, r(7)), lay: L.plaster, win: b.n <= 2 ? 'small' : r(8) < .7 ? 'cross' : 'tall', pitch: 1.95 + .4 * r(9), band: r(10) < .7, surround: r(11) < .5 },
    timber: { wall: pick([hex('#e9dcc0'), hex('#dcb165'), hex('#c4664b'), hex('#ece8dc')], r(7)), lay: L.plaster, win: 'small', pitch: 1.75, timber: 1, frame: WHITE },
    plainb: { wall: brick, lay: L.brick, win: r(8) < .5 ? 'wide' : 'plain', pitch: 2.9 + .4 * r(9), dark: 0 },
    modern: { wall: r(6) < .3 ? pick(DARKS, r(7)) : pick(PALE, r(7)), lay: r(6) < .3 ? L.brick : r(6) < .6 ? L.stone : L.smooth, win: r(8) < .55 ? 'modern' : 'ribbon', pitch: r(8) < .55 ? 2.7 : 2.75, dark: 1 },
    marble: { wall: hex('#b9bab6'), lay: L.stone, win: 'plain', pitch: 2.5 }, glass: { wall: hex('#8d999c'), lay: L.metal, win: 'ribbon', pitch: 2.45, frame: hex('#8a9092') },
    campus: { wall: pick(['#d8ba80', '#d3b478', '#dcc08a'].map(hex), r(7)), lay: L.brick, win: r(8) < .7 ? 'plain' : 'cross', pitch: 2.25 + .3 * r(9), frame: hex('#f1efe8'), trim: hex('#cdb07a') }, // C.F. Møller's university: yellow brick and yellow tile, windows set straight into the wall, no cornice
    // the outer town, by rule: villas of brick or painted, rows and blocks of flats in brick, the concrete estates, halls of steel sheet or brick, schools and offices
    villa: { wall: r(6) < .22 ? pick(LIME, r(7)) : r(6) < .34 ? pick(PALE, r(7)) : r(6) < .72 ? pick(REDS, r(7)) : pick(BUFF, r(7)), lay: r(6) < .34 ? L.plaster : L.brick, win: r(8) < .3 ? 'small' : r(8) < .55 ? 'cross' : 'plain', pitch: 2.9 + .8 * r(9) },
    row: { wall: r(6) < .6 ? pick(REDS, r(7)) : r(6) < .85 ? pick(BUFF, r(7)) : pick(PALE, r(7)), lay: r(6) < .85 ? L.brick : L.plaster, win: r(8) < .5 ? 'plain' : 'cross', pitch: 2.7 + .3 * r(9) },
    flats: { wall: r(6) < .62 ? pick(REDS, r(7)) : r(6) < .9 ? pick(BUFF, r(7)) : pick(PALE, r(7)), lay: r(6) < .9 ? L.brick : L.plaster, win: r(8) < .4 ? 'wide' : r(8) < .7 ? 'cross' : 'plain', pitch: 2.75 + .3 * r(9), rail: r(14) < .5 ? pick(FRONT, r(15)) : 0 },
    estate: { wall: pick(PANEL, r(7)), lay: L.smooth, win: 'wide', pitch: 3, rail: r(14) < .6 ? pick(PANEL, r(15)).map(v => v * .93) : pick(FRONT, r(15)) },
    hall: { wall: r(6) < .62 ? pick(SHEET, r(7)) : r(6) < .85 ? pick(BUFF, r(7)) : pick(REDS, r(7)), lay: r(6) < .62 ? L.metal : L.brick, win: 'ribbon', pitch: 6 + 3 * r(9) },
    office: { wall: r(6) < .5 ? pick(BUFF, r(7)) : r(6) < .8 ? pick(REDS, r(7)) : pick(PALE, r(7)), lay: r(6) < .8 ? L.brick : L.stone, win: r(8) < .6 ? 'wide' : 'ribbon', pitch: 2.9 + .3 * r(9) },
    church: { wall: hex('#a85c45'), lay: L.brick, none: 1 }, gallery: { wall: hex('#a2523b'), lay: L.brick, none: 1 }, shed: { wall: r(6) < .5 ? brick : hex('#6d6257'), lay: r(6) < .5 ? L.brick : L.wood, none: 1 },
  }[kind]);
  if (t && kind !== 'campus') { d.wall = t; if (b.mat !== 'brick' && d.lay === L.brick && Math.min(...t) > 175) d.lay = L.plaster; }
  d.shopy = !['church', 'gallery', 'shed', 'marble', 'glass', 'campus'].includes(kind) && b.n >= 2;
  if (SUBURB.has(kind)) { d.shopy = b.w.some(w => w[7]?.length); d.frame = pick([WHITE, WHITE, hex('#4a4d4f'), hex('#5a3f30'), hex('#2f3335')], r(3)); }
  const rc = colour(b.rcol), seen0 = b.rt; d.roof = b.rmat === 'copper' || kind === 'church' && b.roof.h > 25 ? [L.metal, COPPER] : kind === 'marble' ? [L.metal, COPPER] : /metal|zinc/.test(b.rmat || '') ? [L.metal, ZINC] : /slate|eternit|tar/.test(b.rmat || '') || b.rmat !== 'roof_tiles' && r(12) < (kind === 'town' ? .1 : .24) && kind !== 'church' ? [L.slate, rc || GREY] : [L.pantile, rc || pick(TILES, r(13))];
  if (!seen0 && b.g && d.roof[0] === L.pantile && !rc) d.roof = [L.pantile, pick(['#c26a42', '#b75f3b', '#c97650', '#ad5538', '#bd6243'].map(hex), r(13))]; // Øgaderne's roofs are more orange than the old town's
  if ((kind === 'villa' || kind === 'row' || kind === 'flats') && !rc && !b.rmat) d.roof = r(12) < .42 ? [L.slate, pick([GREY, hex('#4c4f52'), hex('#6d6e6c')], r(13))] : [L.pantile, r(12) < .55 ? hex('#4b4644') : pick(['#c26a42', '#b75f3b', '#a94d35', '#ad5538', '#bd6243'].map(hex), r(13))];
  if (kind === 'campus') d.roof = b.rt === 'r' ? [L.pantile, pick(TILES, r(13))] : b.rt < 150 ? [L.slate, GREY] : [L.pantile, pick(['#cc9f54', '#c4964c', '#d0a65e'].map(hex), r(13))];
  // roofs as they look from above: red tile, green copper, or a grey tone for slate and felt
  const seen = b.rt, tone = typeof seen === 'number' ? Math.max(54, Math.min(150, seen * .63)) : 88; d.felt = [tone * .97, tone, tone * 1.04].map(Math.round);
  if (kind !== 'marble' && kind !== 'church' && kind !== 'campus') { if (seen === 'c') { d.roof = [L.metal, COPPER]; d.felt = COPPER; d.tin = 1; } else if (seen === 'r') { if (d.roof[0] !== L.pantile) d.roof = [L.pantile, pick(TILES, r(13))]; d.felt = hex('#8b5f4f'); } else if (seen === 'y') d.roof = [L.pantile, pick(['#cc9f54', '#c4964c', '#d0a65e'].map(hex), r(13))]; else if (seen && !/metal|zinc|glass/.test(b.rmat || '') && !(b.rmat === 'roof_tiles' && b.a < 90)) d.roof = [L.slate, d.felt]; }
  return d;
}

export const absent = b => b.a < .8 && b.H < 30 || b.gone;
export const looks = (b, bi) => { const d = describe(b, bi); if (b.id === MAGASIN) { d.wall = hex('#2b3034'); d.lay = L.smooth; d.none = 1; } /* its street faces are built in magasin.js */ if (b.dress) Object.assign(d, b.dress); /* set by hand in landmarks.js */ return d; };
const plainRoof = (b, d) => !b.fine && !['church', 'marble', 'glass', 'gallery'].includes(d.kind);
const place = (b, i) => { const r = b.r[0], p = r[(i * 3 + 1) % r.length]; return [b.c[0] + (p[0] - b.c[0]) * .45, b.c[1] + (p[1] - b.c[1]) * .45]; };
// the ridges of a pitched roof: [one end, the other end, length]
function ridgesOf(b) {
  const { v, f, g } = b.roof, top = b.roof.h, edges = new Map(), out = [];
  f.forEach((q, i) => { if (g[i]) return; for (let k = 0; k < q.length; k++) { const a = q[k], c = q[(k + 1) % q.length], id = Math.min(a, c) + ',' + Math.max(a, c); edges.set(id, (edges.get(id) || 0) + 1); } });
  for (const [id, n] of edges) { if (n < 2) continue; const [a, c] = id.split(',').map(k => v[k]), l = Math.hypot(a[0] - c[0], a[1] - c[1]); if (Math.min(a[2], c[2]) < top * .55 || l < 1.5 || Math.abs(a[2] - c[2]) > .22 * l) continue; out.push([a, c, l]); }
  return out;
}
// where the chimneys stand: two never closer than 1.8 m, also across a party wall. That needs all houses in order, so it is settled first; after this every tile can be built on its own
export function chimneys(city) {
  const all = new Map(), near = new Map(); city.buildings.forEach((b, bi) => { if (absent(b) || b.noRoof || b.look === 'hall' || /^(church|chapel)$/.test(b.type) || b.roof.flat || b.a <= 75 || !plainRoof(b, looks(b, bi))) return; const ridges = ridgesOf(b).sort((a, c) => c[2] - a[2]), list = []; if (!ridges.length) return;
    for (let i = 0, k = Math.min(6, 1 + (b.a / 150 | 0)); i < k; i++) { const [a, c, l] = ridges[Math.min(ridges.length - 1, i ? hash(bi, i) * ridges.length | 0 : 0)], t = .12 + .76 * hash(i, bi, 8), x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t, z = a[2] + (c[2] - a[2]) * t, X = Math.floor(x / 2), Y = Math.floor(y / 2); let ok = true; for (let p = -1; p < 2 && ok; p++) for (let q = -1; q < 2 && ok; q++) for (const s of near.get((X + p) * 65536 + Y + q) || []) if (Math.hypot(s[0] - x, s[1] - y) < 1.8) ok = false; if (!ok) continue; const id = X * 65536 + Y; near.has(id) || near.set(id, []); near.get(id).push([x, y]); list.push([i, a, c, l, x, y, z]); }
    all.set(bi, list); }); return all;
}
// the tiles of 110 m the houses are sorted into: key -> indices of the houses
export function plots(city) { const m = new Map(); city.buildings.forEach((b, bi) => { const k = Math.floor(b.c[0] / 110) + ',' + Math.floor(b.c[1] / 110); m.has(k) || m.set(k, []); m.get(k).push(bi); }); return m; }
// a number that changes when anything about a house does. The hand-made places alter some ordinary houses (a shorter wall, another height), and the workers must hear of it
export const trace = b => { let s = b.H * 3.1 + b.y * 1.7 + (b.n || 0) * 5.3 + Object.keys(b).length * 1e3, k = 1; for (const w of b.w) { k++; for (let i = 0; i < 7; i++) s += (+w[i] || 0) * (k + i * .37); for (const p of w[7] || []) s += p[0] * k; } for (const p of b.roof.v || []) { k++; s += p[0] * k + p[1] + p[2] * 7; } return s; };
export const wallColour = (b, bi) => absent(b) ? null : looks(b, bi).wall;
// Returns a function that builds one tile. Runs in a worker (build.js), so it takes and gives plain data: parts and letters are places on the sheets,
// shops the lit windows (rooms.js), bits the small things on the roofs (skyline.js)
// stacks: from chimneys(). city.buildings needs only those in the list; o is the tile's own zero point
export function builder(city, parts, letters, stacks = chimneys(city)) {
  const holes = city.under.filter(p => p.c);
  return (list, o) => { const pen = new Pen(o), lit = [], BITS = { pot: [], yagi: [], dish: [], vent: [], cowl: [], hatch: [], mast: [], smoke: [] }; for (const bi of list) { const b = city.buildings[bi]; if (absent(b)) continue; const d = looks(b, bi), top = b.H, ring = /ARoS/.test(b.name || '') && b.y > 40 && b.mat === 'glass';
    const n0 = pen.n, low = b.g || (b.H < 6 && b.y < 1 ? lift(...b.c) : 0); // little houses move whole; on the hills each house stands at its own height
    if (b.open === 2) canopy(b); else for (const w of b.w) if ((b.id !== MAGASIN || !w[5]) && !b.skip?.(w)) wall(b, d, w);
    if (!b.noRoof) roof(b, d);
    if (low) for (let i = n0; i < pen.n; i++) pen.P[i * 3 + 1] += low;

    // A roof without walls in the outer town: an edge all round on thin posts, a little way in. Until 2 January 2027 such roofs stood there as small brick houses. By rule
    function canopy(b) {
      const r = b.r[0], edge = hex('#d9dad6'), steel = hex('#8f9698'), foot = -(b.fall || 0) - .4, posts = [];
      r.forEach((p, i) => { const q = r[(i + 1) % r.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < .05) return; const dx = (q[0] - p[0]) / len, dy = (q[1] - p[1]) / len; new Kit(pen, p, q).box(0, len, b.H - .3, b.H + .06, -.1, .03, edge, L.smooth);
        const n = Math.max(1, Math.round((len - .8) / 6)); if (len > 1.6) for (let k = 0; k <= n; k++) { const u = .4 + (len - .8) * k / n, x = p[0] + dx * u - dy * .4, y = p[1] + dy * u + dx * .4; if (!posts.some(s => Math.hypot(s[0] - x, s[1] - y) < 1.5)) { posts.push([x, y]); pen.box([x, foot, -y], [dx, -dy], [dy, dx], .13, b.H - .26 - foot, .13, steel, L.metal, 0); } } });
    }
    function wall(b, d, [ax, ay, bx, by, base, street, party, shops, plates]) {
      const taken = plates && [[-1, .3, 0, 99]], doors = []; // where a plate cannot hang (the first is the downpipe), and the doors
      const len = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / len, dz = -(by - ay) / len, n = [-dz, 0, dx], y0 = Math.max(base, b.y), H = top; // outward normal
      if (len < .05 || H - y0 < .1) return; const nx = n[0], nz = n[2], az = -ay;
      // on a slope the ground floor follows the street and the storeys above even it out
      const near = Math.min(.6, len / 3), out = u => [ax + dx * u + nx * .8, ay - dz * u - nz * .8], G = b.g || 0, [t0, t1] = b.y > 1 || b.H < 6 || b.stiff ? [0, 0] : [lift(...out(near), true) - G, lift(...out(len - near), true) - G], sunk = t0 || t1;
      const bend = (u, y) => sunk ? y + (t0 + (t1 - t0) * u / len) * (y <= 4.3 ? 1 : Math.max(0, (H - y) / (H - 4.3))) : y;
      const at = (u, y, o = 0) => [ax + dx * u + nx * o, bend(u, y), az + dz * u + nz * o], su = ax * dx + az * dz;
      const gaps = base < 1 ? gapsIn([ax, ay], [bx, by], holes) : [], free = (a, e) => !gaps.some(g => g[0] < e + .1 && g[1] > a - .1);
      const plane = (u0, u1, v0, v1, o = 0, col = d.wall, lay = d.lay) => { const g = gaps.find(g => g[0] < u1 - .01 && g[1] > u0 + .01 && v0 < g[2] - .01 && v1 > .01); if (g) { if (g[0] > u0) plane(u0, g[0], v0, v1, o, col, lay); if (g[1] < u1) plane(g[1], u1, v0, v1, o, col, lay); plane(Math.max(u0, g[0]), Math.min(u1, g[1]), g[2], v1, o, col, lay); return; } if (u1 - u0 > .01 && v1 - v0 > .01) pen.quad(at(u0, v0, o), at(u1, v0, o), at(u1, v1, o), at(u0, v1, o), n, [su + u0, v0, su + u1, v0, su + u1, v1, su + u0, v1], col, lay, d.seed, d.dark); };
      if (G && !sunk && y0 < 1 && !gaps.length) plane(0, len, -(b.fall || 0) - 1, y0, d.old ? .012 : 0, d.kind === 'campus' || SUBURB.has(b.look) && b.fall > .9 ? d.wall : GRANITE.map(v => v * .8), d.kind === 'campus' || SUBURB.has(b.look) && b.fall > .9 ? d.lay : L.granite);
      if (sunk && y0 < 1) { plane(0, len, -.8, y0); if (onDeck(...out(len / 2))) pen.quad([ax, -3.6, az], [bx, -3.6, -by], [bx, 1.7, -by], [ax, 1.7, az], n, [0, 0, len, 0, len, 5.3, 0, 5.3], [168, 163, 154], L.plaster, d.seed); } // foundations, and the storey below the bridge
      const ledge = (u0, u1, v, h, out, col = d.trim, lay = L.smooth) => { taken?.push([u0, u1, v, v + h]); const g = gaps.find(g => g[0] < u1 - .01 && g[1] > u0 + .01 && v < g[2]); if (g) { if (g[0] - u0 > .05) ledge(u0, g[0], v, h, out, col, lay); if (u1 - g[1] > .05) ledge(g[1], u1, v, h, out, col, lay); return; } { const e = pen.hair(); v -= e; h += 2 * e; out += e; u0 -= e; u1 += e; } plane(u0, u1, v, v + h, out, col, lay); pen.quad(at(u0, v + h, out), at(u1, v + h, out), at(u1, v + h, 0), at(u0, v + h, 0), [0, 1, 0], [0, 0, u1 - u0, 0, u1 - u0, out, 0, out], col, lay, 0); pen.quad(at(u0, v, 0), at(u1, v, 0), at(u1, v, out), at(u0, v, out), [0, -1, 0], [0, 0, u1 - u0, 0, u1 - u0, out, 0, out], col, lay, 0); for (const [u, s] of [[u0, -1], [u1, 1]]) { const q = [at(u, v, s < 0 ? 0 : out), at(u, v, s < 0 ? out : 0), at(u, v + h, s < 0 ? out : 0), at(u, v + h, s < 0 ? 0 : out)]; pen.quad(...q, [dx * s, 0, dz * s], [0, 0, out, 0, out, h, 0, h], col, lay, 0); } };
      if (d.old) { oldWall({ gaps, pen, at, n, dx, dz, len, y0, H, d, plane, ledge, party, street, parts, letters, lit, b, k: b.roof.flat || d.old.mansard || y0 > 3 ? 0 : slope(b, ax, ay, bx, by) }, shops); return; }
      if (ring) { const a = Math.atan2(-(b.c[1] + 235.6), b.c[0] + 489) / 6.2832 + .5, c = new THREE.Color().setHSL(a, .95, .52); plane(0, len, y0, H, 0, [c.r * 255, c.g * 255, c.b * 255], RAINBOW); return; }
      if (d.none || party || len < 1.3 || H - y0 < 2.3) { plane(0, len, y0, H); if (street && !party && H > 6) cornice(); if (d.kind === 'church' && street && len > 4 && H - y0 > 6) { const kit = new Kit(pen, [ax, ay], [bx, by]), k = Math.max(1, len / 5 | 0), ww = Math.min(1.9, len / k * .45), v0 = y0 + Math.min(3, (H - y0) * .3), v1 = Math.max(v0 + .8, Math.min(H - 1.2 - ww * .87, v0 + 6)); for (let i = 0; i < k; i++) { const u = (i + .5) * len / k, out = arch(u, ww + .5, v0 - .1, v1, 'point'), inn = arch(u, ww, v0, v1, 'point'); kit.ring(inn, out, 0, .12, d.wall.map(v => v * .72), L.brick); kit.poly(inn, [], .02, hex('#262d31'), L.smooth); for (const m of [-1, 0, 1]) kit.box(u + m * ww / 4 - .035, u + m * ww / 4 + .035, v0, v1 + ww * (m ? .5 : .8), .02, .07, hex('#6b625a')); for (let v = v0 + 1; v < v1; v += 1) kit.box(u - ww / 2, u + ww / 2, v, v + .05, .02, .06, hex('#6b625a')); if (i) kit.box(i * len / k - .4, i * len / k + .4, y0, H - .9, 0, .55, d.wall, L.brick); } } return; }
      const floors = Math.max(1, Math.round(b.y > 0 ? (H - y0) / 3.3 : Math.max(b.n - Math.round(y0 / 3.3), 1))), ground = y0 < 1 && b.y < 1, tall = ground && floors > 1 && d.shopy ? 3.9 : 0, fh = floors > (tall ? 1 : 0) ? (H - y0 - tall - .3) / (floors - (tall ? 1 : 0)) : H - y0;
      const cols = Math.max(1, Math.floor((len - .35) / d.pitch)), cw = len / cols, live = [];
      const opening = (f, y, h, list, wallCol = d.wall, wallLay = d.lay) => { // one storey of wall with its openings
        if (gaps.length) list = list.filter(o => o.bot > Math.max(...gaps.map(g => g[2])) + .1 || free(o.u - o.p.w * o.s / 2, o.u + o.p.w * o.s / 2)); list.sort((p, q) => p.u - q.u); let u = 0;
        for (const o of list) {
          const { p, bot } = o, a = o.u - p.w * o.s / 2, e = o.u + p.w * o.s / 2, t = Math.min(y + h - .06, bot + p.h * (o.sy || o.s)), dep = street ? o.deep ?? .13 : 0, tint = o.tint || d.frame; taken?.push([a - .15, e + .15, bot - .12, t + .1]); if (o.door) doors.push([o.u, (e - a) / 2, t]);
          plane(u, a, y, y + h, 0, wallCol, wallLay); { const q = pen.n; plane(a, e, y, bot, 0, wallCol, wallLay); if (o.sill && pen.n > q) pen.drip(); } plane(a, e, t, y + h, 0, wallCol, wallLay); u = e;
          pen.quad(at(a, bot, -dep), at(e, bot, -dep), at(e, t, -dep), at(a, t, -dep), n, [p.u0, p.v0, p.u1, p.v0, p.u1, p.v1, p.u0, p.v1], tint, PARTS + (o.room ?? (d.kind === 'modern' || d.kind === 'glass' ? ROOM.office : ROOM.home)) * STEP, o.seed, o.shop ? 1 : 0); if (o.head || o.shop) pen.loc(e - a, t - bot); if (o.shop) { const p = at(a, 0), q = at(e, 0); lit.push([p[0], -p[2], q[0], -q[2], n[0], -n[2], o.room, false]); }
          if (dep) { const c = o.shop ? tint : wallCol, l = o.shop ? L.smooth : wallLay;
            pen.quad(at(a, bot, 0), at(a, bot, -dep), at(a, t, -dep), at(a, t, 0), [dx, 0, dz], [0, bot, dep, bot, dep, t, 0, t], c, l, 0); pen.quad(at(e, bot, -dep), at(e, bot, 0), at(e, t, 0), at(e, t, -dep), [-dx, 0, -dz], [0, bot, dep, bot, dep, t, 0, t], c, l, 0);
            pen.quad(at(a, t, -dep), at(e, t, -dep), at(e, t, 0), at(a, t, 0), [0, -1, 0], [a, 0, e, 0, e, dep, a, dep], c, l, 0);
            if (o.sill) ledge(a - .07, e + .07, bot - .08, .08, .06, d.kind === 'brick' || d.kind === 'plainb' ? GRANITE : d.trim); else pen.quad(at(a, bot, 0), at(e, bot, 0), at(e, bot, -dep), at(a, bot, -dep), [0, 1, 0], [a, 0, e, 0, e, dep, a, dep], GRANITE, L.granite, 0);
            if (o.head && d.lintel) ledge(a - .1, e + .1, t, .2, .025, d.band ? d.trim : d.wall.map(v => v * .82), L.smooth); if (o.head && d.surround) { ledge(a - .13, e + .13, t, .13, .05); plane(a - .13, a, bot, t, .03, d.trim, L.smooth); plane(e, e + .13, bot, t, .03, d.trim, L.smooth); } }
        }
        plane(u, len, y, y + h, 0, wallCol, wallLay);
      };
      const win = (f, y, h) => { const list = [], set = parts[d.win]; for (let i = 0; i < cols; i++) { const sd = hash(b.id % 9973 + i * 3.1, f, len), p = set[sd * set.length | 0], s = Math.min(1.08, (cw - .3) / p.w, (h - .75) / p.h); if (s < .45) continue; list.push({ p, u: (i + .5) * cw, s, bot: y + Math.max(.25, Math.min(.85, h - p.h * s - .4)), seed: sd * 100 + i, sill: 1, head: 1, deep: d.kind === 'modern' ? .2 : .13 }); } return list; };
      let y = y0;
      if (ground) {
        const h = tall || fh + (floors === 1 ? 0 : 0), shop = shops && d.shopy ? shops : null;
        const nearShop = shop || street && d.shopy && tall && hash(b.id % 997, 21) < .28 && Math.hypot(b.c[0], b.c[1]) < 330;
        if (nearShop && len > 2.6) {
          const k = Math.max(1, Math.round(len / 3.9)), bw = len / k, list = [], fh2 = .62, sc = Math.min(1.12, (bw - .35) / 3.4), names = shop ? shop.slice().sort((p, q) => p[0] - q[0]) : [], doorAt = Math.floor(hash(b.id % 991, len) * k);
          const g = d.kind === 'town' || d.kind === 'timber' ? d.wall : hash(b.id % 983, 4) < .5 ? d.trim : d.wall.map(v => v * .8), base = d.lay === L.brick && g === d.trim ? L.plaster : d.lay;
          for (let i = 0; i < k; i++) {
            if (!free(i * bw + .1, (i + 1) * bw - .1)) continue;
            const who = names.length ? names[Math.min(names.length - 1, i * names.length / k | 0)] : null, what = who ? shopRoom(who[2], hash(b.id % 919, i)) : [ROOM.office, ROOM.office, ROOM.clothes, ROOM.gifts, ROOM.furniture][hash(b.id % 919, 5) * 5 | 0], cosy = what === ROOM.cafe || what === ROOM.restaurant || what === ROOM.bakery || what === ROOM.bar;
            const own = who ? names.filter((_, q) => true).indexOf(who) : 0, first = who && (i === 0 || names[Math.min(names.length - 1, (i - 1) * names.length / k | 0)] !== who), set = parts.shop, sd = hash(b.id % 977, i, 6), col = pick(FASCIA, hash(b.id % 971, own, 8));
            if (!who && i === doorAt && k > 1) { const p = parts.double[sd * 3 | 0]; list.push({ p, u: (i + .5) * bw, s: 1, bot: y0 + .13, seed: sd * 99, tint: d.door, deep: .28, door: 1 }); continue; }
            list.push({ p: set[(first || !who ? 2 : 0) + (sd * 2 | 0)], u: (i + .5) * bw, s: sc, sy: Math.min(1.08, (h - fh2 - .35) / 2.75), bot: y0 + .13, seed: sd * 100 + i, tint: col, shop: 1, room: what, deep: .22 });
            if (who) { ledge(i * bw + .12, (i + 1) * bw - .12, y0 + h - fh2 - .08, fh2 - .08, .09, col); if (first) { const q = letters.get(who[1]); if (q) { const run = names.length ? Math.ceil(k / names.length) : 1, hh = Math.min(.5, bw * Math.min(run, 2) * .86 / q.r), ww = hh * q.r, m = Math.min(Math.max((i + Math.min(run, 2) / 2) * bw, ww / 2 + .1), len - ww / 2 - .1), yy = y0 + h - fh2 - .08 + (fh2 - .08 - hh) / 2, lum = col[0] + col[1] + col[2] < 420; const so = .1 + pen.hair(); if (ww < len) pen.quad(at(m - ww / 2, yy, so), at(m + ww / 2, yy, so), at(m + ww / 2, yy + hh, so), at(m - ww / 2, yy + hh, so), n, [q.u0, q.v0, q.u1, q.v0, q.u1, q.v1, q.u0, q.v1], col, LETTERS, 0, lum ? 1 : 0); }
              if (cosy && hash(b.id % 967, i) < .6 || hash(b.id % 967, i) < .15) awning(i * bw + .15, (i + 1) * bw - .15, y0 + h - fh2 - .15, pick([hex('#8f2f28'), hex('#2f4a3f'), hex('#e8e0cf'), hex('#2c3f52'), hex('#c99a3a')], sd)); } }
          }
          opening(0, y0, h, list, g, base); if (floors > 1) ledge(0, len, y0 + h - .06, .16, .1); y += h;
        } else {
          const list = win(0, y0, h).map(o => ({ ...o, bot: o.bot + (tall ? .25 : 0) })); if (street && len > 3.4 && list.length) { const i = Math.floor(hash(b.id % 953, Math.round(len)) * list.length), g = cw > 2.95 && hash(b.id % 947, 3) < .4 || false, set = g ? parts.gate : b.n >= 4 && cw > 2 ? parts.double : parts.door, p = set[hash(b.id % 941, 2) * set.length | 0]; list[i] = { p, u: list[i].u, s: Math.min(1, (cw - .25) / p.w, (h - .3) / p.h), bot: y0 + .13, seed: 0, tint: d.door, deep: .22, door: 1 }; }
          opening(0, y0, h, list); if (street && !d.timber) ledge(0, len, y0, .5, .04, GRANITE.map(v => v * .8), L.granite); if (d.band && street && floors > 1) ledge(0, len, y0 + h - .06, .14, .06); y += h;
        }
      }
      // balconies along the side that gets the sun: on the estates the whole length, on other blocks one for every other window
      const sunny = d.rail && len > 9 && nz - nx * .4 > .25, balcony = y => { if (!sunny) return; const slab = (a, e) => { ledge(a, e, y - .16, 1.06, 1.15, d.rail, L.smooth); }; if (d.kind === 'estate') { const k = Math.max(1, Math.round(len / 7.5)), w = len / k; for (let i = 0; i < k; i++) slab(i * w + .12, (i + 1) * w - .12); } else for (let i = 0; i < cols; i += 2) slab(i * cw + .15, (i + 1) * cw - .15); };
      for (let f = ground ? 1 : 0; f < floors && H - y > 1.4; f++) { opening(f, y, fh, win(f, y, fh)); balcony(y); y += fh; }
      plane(0, len, y, H);
      if (d.timber && street) { const c = hex('#3b2b22'); for (let i = 0; i <= cols * 2; i++) { const u = Math.min(len - .08, Math.max(.08, i * cw / 2)); if (i % 2 === 0) plane(u - .08, u + .08, y0 + .4, H, .025, c, L.wood); } for (let v = y0 + .4; v < H; v += Math.max(.9, (H - y0 - .5) / Math.max(2, floors * 2))) plane(0, len, v, v + .15, .03, c, L.wood); }
      const cosy = b.a < 90 && b.rmat === 'roof_tiles'; // the low houses round Møllestien each have a dormer
      if (street) cornice();
      if (street && !b.roof.flat && !b.fine && ['brick', 'town', 'plainb', 'timber', 'campus', 'villa', 'row', 'flats'].includes(d.kind) && y0 < 1 && !b.part) { // gutter and downpipe
        const zinc = hash(b.id % 971, 3) < .12 ? COPPER.map(q => q * .8) : ZINC; ledge(-.02, len + .02, H - .05, .1, .37, zinc, L.metal); if (len > 3) for (let u = .13, k = 0; u < len - .1 && k < 3; u += 16, k++) { const a = at(u, y0 + .1, .1), t = at(u, H - .3, .1); if (free(u - .2, u + .2)) pen.box(a, [dx, dz], [nx, nz], .085, t[1] - a[1], .085, zinc, L.metal, 0); } }
      if (plates) hang();
      // house numbers beside or over the door, street names near the corner: at the nearest spot that nothing else takes up
      function hang() {
        const R = hash(b.id % 9833, 31), tone = R < .7 ? [[30, 62, 138], .7] : R < .88 ? [[232, 233, 229], 0] : [[44, 47, 50], .7], o = (d.timber ? .05 : .018), nearDoor = doors.length && plates.filter(q => !q[2]).map(q => [Math.min(...doors.map(k => Math.abs(k[0] - q[0]))), q]).sort((a, c) => a[0] - c[0])[0]?.[1];
        for (const p of plates) {
          const [u0, text, street] = p, q = letters.get((street ? '@' : '#') + text); if (!q || !street && nearDoor && p !== nearDoor) continue; const hh = street ? Math.min(.22, 1.8 / q.r) : .17, ww = hh * q.r, spots = [];
          if (street) for (let v = 2.3; v < 4.7; v += .1) for (let s = 0; s < 3.2; s += .2) for (const k of [1, -1]) spots.push([u0 + s * k, v, s + Math.abs(v - 2.9) * 1.5]);
          else if (nearDoor) { const [u, half, t] = doors.slice().sort((a, c) => Math.abs(a[0] - u0) - Math.abs(c[0] - u0))[0], side = hash(b.id % 9817, 5) < .5 ? 1 : -1; for (const [s, c] of [[side, 0], [-side, .1]]) for (const v of [t - .4, t - .8, 1.7]) spots.push([u + s * (half + ww / 2 + .2), v, c + Math.abs(v - t + .4) * .1]); spots.push([u, t + .13, hash(b.id % 9811, 3) < .4 ? -.1 : .3]); }
          else for (const v of [2.1, 1.8, 2.5]) for (let s = 0; s < 2.4; s += .15) for (const k of [1, -1]) spots.push([u0 + s * k, v, s + Math.abs(v - 2.1)]);
          const at0 = spots.sort((a, c) => a[2] - c[2]).find(([u, v]) => u - ww / 2 > .06 && u + ww / 2 < len - .06 && v + hh < H - .35 && free(u - ww / 2, u + ww / 2) && !taken.some(k => u - ww / 2 < k[1] + .03 && u + ww / 2 > k[0] - .03 && v < k[3] + .03 && v + hh > k[2] - .03)); if (!at0) continue;
          const [u, v] = at0, a = u - ww / 2, e = u + ww / 2, [c, ink] = street ? [[232, 233, 229], 0] : tone; taken.push([a, e, v, v + hh]); pen.quad(at(a, v, o), at(e, v, o), at(e, v + hh, o), at(a, v + hh, o), n, [q.u0, q.v0, q.u1, q.v0, q.u1, q.v1, q.u0, q.v1], c, LETTERS, 0, ink);
        }
      }
      function cornice() { if (b.y > 4 && b.part || ring) return; if (b.roof.flat) { ledge(0, len, H - .12, .3, .05, ZINC, L.metal); return; } if (d.kind === 'brick' || d.kind === 'town') { ledge(-.02, len + .02, H - .42, .2, .1, d.kind === 'brick' && !d.band ? d.wall.map(v => v * .85) : d.trim); ledge(-.02, len + .02, H - .22, .24, .26, d.kind === 'brick' && !d.band ? d.wall.map(v => v * .9) : d.trim); } ledge(-.02, len + .02, H - .02, .12, .38, ZINC, L.metal); const u = .12; if (len > 5 && H > 5) pen.box(at(u, y0, .08), [dx, dz], [nx, nz], .09, H - y0, .09, ZINC, L.smooth, 0); }
      function awning(u0, u1, v, col) { taken?.push([u0 - .3, u1 + .3, v - .9, v + .15]); const a = at(u0, v, .1), e = at(u1, v, .1), f = at(u1, v - .55, 1.35), g = at(u0, v - .55, 1.35), nn = [nx * .4, .9, nz * .4]; pen.quad(g, f, e, a, nn, [0, 0, 2, 0, 2, 1.4, 0, 1.4], col, L.smooth, 0); pen.quad(a, e, f, g, nn.map(q => -q), [0, 0, 2, 0, 2, 1.4, 0, 1.4], col.map(q => q * .6), L.smooth, 0); const h = at(u1, v - .78, 1.36), k = at(u0, v - .78, 1.36); pen.quad(k, h, at(u1, v - .55, 1.36), at(u0, v - .55, 1.36), n, [0, 0, 2, 0, 2, .2, 0, .2], col, L.smooth, 0); pen.loose(0, 1); }
      // dormers sit on the roof slope above a street wall
      if (street && !b.roof.flat && (b.n >= 2 || cosy) && len > 4.2 && ['brick', 'town', 'plainb', 'timber', 'flats'].includes(d.kind) && (cosy || hash(b.id % 937, 5) < .7)) {
        const k = slope(b, ax, ay, bx, by); if (k > .55 && k < 2) { const step = d.kind === 'plainb' ? 4.6 : 3.5, m = Math.floor((len - 1.2) / step), set = parts[d.kind === 'plainb' ? 'plain' : 'small'], room = b.roof.h; if (room > 2.6) for (let i = 0; i < m; i++) {
          const u = len / 2 + (i - (m - 1) / 2) * step, p = set[hash(i, b.id % 929) * set.length | 0], back = .55, W = Math.min(1.35, p.w + .24), hh = p.h * .98 + .22, yb = H + back * k - .1, dep = Math.min((hh + .15) / k, 5); const side = d.roof[0] === L.pantile ? ZINC : GREY;
          const q = (s, o, v) => at(u + s * W / 2, v, -back - o); pen.quad(q(-1, 0, yb), q(1, 0, yb), q(1, 0, yb + hh), q(-1, 0, yb + hh), n, [0, 0, W, 0, W, hh, 0, hh], WHITE, L.smooth, 0);
          pen.quad(at(u - p.w * .45, yb + .12, -back + .02), at(u + p.w * .45, yb + .12, -back + .02), at(u + p.w * .45, yb + hh - .1, -back + .02), at(u - p.w * .45, yb + hh - .1, -back + .02), n, [p.u0, p.v0, p.u1, p.v0, p.u1, p.v1, p.u0, p.v1], d.frame, PARTS, i * 7.7 + d.seed); pen.loc(p.w * .9, hh - .22);
          pen.quad(q(1, 0, yb), q(1, dep, yb + dep * k), q(1, dep, yb + hh), q(1, 0, yb + hh), [dx, 0, dz], [0, 0, dep, dep * k, dep, hh, 0, hh], side, L.metal, 0); pen.quad(q(-1, dep, yb + dep * k), q(-1, 0, yb), q(-1, 0, yb + hh), q(-1, dep, yb + hh), [-dx, 0, -dz], [0, dep * k, dep, 0, dep, hh, 0, hh], side, L.metal, 0);
          const e = (s, o, v) => at(u + s * (W / 2 + .1), v, -back + .14 - o); pen.quad(e(-1, 0, yb + hh + .02), e(1, 0, yb + hh + .02), e(1, dep + .2, yb + hh + .1), e(-1, dep + .2, yb + hh + .1), [0, 1, 0], [0, 0, W, 0, W, dep, 0, dep], side, L.metal, 0); pen.quad(e(-1, 0, yb + hh - .1), e(1, 0, yb + hh - .1), e(1, 0, yb + hh + .02), e(-1, 0, yb + hh + .02), n, [0, 0, W, 0, W, .1, 0, .1], WHITE, L.smooth, 0);
        } }
      }
    }
    function slope(b, ax, ay, bx, by) { const { v, f, g } = b.roof, mx = (ax + bx) / 2, my = (ay + by) / 2; for (let i = 0; i < f.length; i++) { if (g[i]) continue; const q = f[i]; for (let k = 0; k < q.length; k++) { const p = v[q[k]], r = v[q[(k + 1) % q.length]]; if (p[2] > .01 || r[2] > .01) continue; const l = Math.hypot(r[0] - p[0], r[1] - p[1]); if (Math.abs((mx - p[0]) * (r[1] - p[1]) - (my - p[1]) * (r[0] - p[0])) / l < .3 && Math.hypot(mx - (p[0] + r[0]) / 2, my - (p[1] + r[1]) / 2) < l / 2 + .5) { let best = 0; for (const j of q) if (v[j][2] > .01) { const dd = Math.abs((v[j][0] - p[0]) * (r[1] - p[1]) - (v[j][1] - p[1]) * (r[0] - p[0])) / l; if (dd > .1) best = Math.max(best, v[j][2] / dd); } return best; } } } return 0; }
    // a grid of skylights in line with the longest wall, and a few vent pipes, clear of the edge
    // how far a point on the roof is from its edges, yards included; -1 beside it
    function clear(b, [x, y]) { let d = 1e9, c = false; for (const r of b.r) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const [a, e] = [r[k], r[i]], dx = e[0] - a[0], dy = e[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u)); if ((e[1] > y) !== (a[1] > y) && x < (a[0] - e[0]) * (y - e[1]) / (a[1] - e[1]) + e[0]) c = !c; } return c ? d : -1; };
    function rooflights(b, H, ax, az, bi) {
      if (b.a < 120 || b.y > 1 || ROOFED.has(b.id)) return; const out = (x, y) => clear(b, [x, y]);
      const X = [ax[0], -ax[1]], Y = [az[0], -az[1]], R = Math.sqrt(b.a), step = b.a > 900 ? 9 : 6, long = hash(bi, 21) < .4 && b.a > 700; let n = 0;
      for (let i = -Math.ceil(R / step); i <= R / step && n < 26; i++) for (let j = -Math.ceil(R / step); j <= R / step && n < 26; j++) { const x = b.c[0] + X[0] * i * step + Y[0] * j * step, y = b.c[1] + X[1] * i * step + Y[1] * j * step, h = hash(i * 7 + bi, j * 5 + 2), o = out(x, y); if (o < 2) continue;
        if (o > 3 && h < .42) { const w = long ? 5.2 : 1.5, e = long ? 1.3 : 1.1; pen.box([x, H, -y], ax, az, w, .35, e, hex('#c4c8c9'), L.smooth, 0); pen.box([x, H + .35, -y], ax, az, w - .3, .06, e - .3, hex('#7e98a2'), L.smooth, 0); n++; } else if (h > .8) pen.box([x, H, -y], ax, az, .3, .7, .3, hex('#8c9092'), L.metal, 0); }
    }
    // what stands and lies on a pitched roof: ridge tiles, chimneys, roof windows, vents, an aerial
    function onTop(b, d, v, f, g, H) {
      const R = k => hash(b.id % 98993, k), top = b.roof.h, ridges = ridgesOf(b), brick = d.lay === L.brick ? d.wall : REDS[0], P = p => [p[0], H + p[2] + low, -p[1]];
      for (const [a, c, l] of ridges) {
        const u = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], w = .17, m = b.H < 30 && d.roof[0] !== L.metal ? d.roof[1].map(q => q * .88) : ZINC, at = (p, s, z) => [p[0] - u[1] * s, H + p[2] + z, -(p[1] + u[0] * s)], k = d.roof[0] === L.pantile ? L.plaster : L.metal; if (top > 1) for (const s of [1, -1]) { const q = [at(a, s * w, -.07), at(c, s * w, -.07), at(c, 0, .09), at(a, 0, .09)]; if (s > 0) q.reverse(); const n = [-u[1] * s * .5, .85, -u[0] * s * .5]; pen.quad(...q, n, [0, 0, l, 0, l, .2, 0, .2], m, k, d.seed); } }
      ridges.sort((a, c) => c[2] - a[2]);
      if (b.a > 75 && ridges.length) for (const [i, a, c, l, x, y, z] of stacks.get(bi) || []) {
        const u = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], ax = [u[0], -u[1]], az = [u[1], u[0]], n = hash(i, bi, 5) < .45 ? 1 : hash(i, bi, 5) < .8 ? 2 : 3, W = .5 + n * .26, h = 1.05 + .6 * hash(bi, i, 6), o = [x, H + z - .6, -y], col = hash(i, bi, 7) < .2 && d.kind === 'town' ? d.wall : brick;
        pen.box(o, ax, az, W, h + .6, .6, col, col === d.wall && d.lay !== L.brick ? L.plaster : L.brick, d.seed); pen.box([o[0], H + z + h - .22, o[2]], ax, az, W + .1, .12, .7, col.map(q => q * .82), L.brick, d.seed); pen.box([o[0], H + z + h, o[2]], ax, az, W + .16, .07, .76, hex('#8f8c86'), L.stone, 0); pen.box([o[0], H + z - .28, o[2]], ax, az, W + .08, .34, .68, ZINC, L.metal, 0);
        for (let q = 0; q < n; q++) { const e = (q - (n - 1) / 2) * .27; if (!d.old && hash(q + i, bi, 11) < .82) BITS.pot.push([x + u[0] * e, H + z + h + .06 + low, -(y + u[1] * e), 0, .75 + .4 * hash(q, bi)]); }
        if (hash(i, bi, 9) < .2) BITS.smoke.push([x, H + z + h + .5 + low, -y, hash(bi, i, 10)]);
        if (!d.old && R(31 + i) < .4) BITS.yagi.push([x + u[0] * (W / 2 + .04), H + z + h * .35 + low, -(y + u[1] * (W / 2 + .04)), .5 + R(33) * .5]); }
      else if (!d.old && ridges.length && R(35) < .3) { const [a, c] = ridges[0], t = .2 + .6 * R(36); BITS.yagi.push([a[0] + (c[0] - a[0]) * t, H + a[2] + (c[2] - a[2]) * t - .1 + low, -(a[1] + (c[1] - a[1]) * t), .5 + R(33) * .5]); }
      if (d.old) return;
      // roof windows and pipes lie on the slopes, above the dormers
      let n = 0; const most = Math.min(16, 2 + b.a / 42), used = []; f.forEach((q, i) => { if (g[i] || q.length < 3) return; const p = q.map(k => v[k]); let nx = 0, ny = 0, nz = 0; for (let k = 0; k < p.length; k++) { const a = p[k], c = p[(k + 1) % p.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]); } const l = Math.hypot(nx, ny, nz); if (l < 6) return; nx /= l; ny /= l; nz /= l; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; } const m = Math.hypot(nx, ny); if (m < .25 || m > .93) return;
        const lx = p.map(a => a[0]), ly = p.map(a => a[1]), x0 = Math.min(...lx), x1 = Math.max(...lx), y0 = Math.min(...ly), y1 = Math.max(...ly), rim = (x, y) => { let e = 1e9, c = false; for (let k = 0, j = p.length - 1; k < p.length; j = k++) { const a = p[j], r = p[k], dx = r[0] - a[0], dy = r[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); e = Math.min(e, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); if ((r[1] > y) !== (a[1] > y) && x < (a[0] - r[0]) * (y - r[1]) / (a[1] - r[1]) + r[0]) c = !c; } return c ? e : -1; }, tries = Math.min(160, 8 + l / 2.5 | 0);
        for (let k = 0; k < tries && n < most; k++) { const x = x0 + (x1 - x0) * hash(k + i * 13, bi, 14), y = y0 + (y1 - y0) * hash(bi, k + i * 13, 15), z = p[0][2] - (nx * (x - p[0][0]) + ny * (y - p[0][1])) / nz, e = rim(x, y); if (z < Math.max(top * .42, top > 2.6 ? 2.75 : .5) || z > top * .86 || e < .5 || used.some(s => Math.hypot(s[0] - x, s[1] - y) < 1.9)) continue; used.push([x, y]); n++;
          if (e > .95 && hash(k, bi, 16) < .55 && d.kind !== 'shed') { const hx = -ny / m, hy = nx / m, X = new THREE.Vector3(hx, 0, -hy), N = new THREE.Vector3(nx, nz, -ny), Z = X.clone().cross(N); BITS.hatch.push(new THREE.Matrix4().makeBasis(X, N, Z).setPosition(x, H + z + low, -y).elements); } else BITS.vent.push([x, H + z + low, -y, 0]); } });
      if (R(37) < .05 && ridges.length) { const [a] = ridges[0]; BITS.dish.push([...P(a), 2.4 + .3 * R(38)]); }
    }
    function roof(b, d) {
      const H = b.H;
      if (b.roof.flat) {
        const [o, ...h] = b.r.map(r => r.map(p => new THREE.Vector2(p[0], p[1]))), all = [o, ...h].flat(); let tri; try { tri = THREE.ShapeUtils.triangulateShape(o, h); } catch { return; }
        const cover = b.cover ?? ROOFKIND.get(b.id), col = ring ? hex('#cfd6d8') : cover === 'planted' ? hex('#7f7752') : cover === 'green' ? hex('#8c9a86') : cover === 'terrace' ? hex('#8e9296') : d.felt, lay = cover === 'planted' ? L.grass : d.kind === 'marble' || d.tin ? L.metal : L.plaster, c = d.kind === 'marble' ? COPPER : col, i0 = pen.n; for (const p of all) pen.v(p.x, H, -p.y, 0, 1, 0, p.x, -p.y, c, lay, d.seed); for (const t of tri) pen.I.push(i0 + t[0], i0 + t[1], i0 + t[2]);
        if (b.y > 2 || b.open) { const j = pen.n; for (const p of all) pen.v(p.x, b.open ? H - .25 : b.y, -p.y, 0, -1, 0, p.x, -p.y, PALE[1], L.smooth, 0); for (const t of tri) pen.I.push(j + t[0], j + t[2], j + t[1]); }
        const far = b.r[0].reduce((m, p, i, r) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return l > m[0] ? [l, (q[0] - p[0]) / l, (q[1] - p[1]) / l] : m; }, [0, 1, 0]), ax = [far[1], -far[2]], az = [far[2], far[1]];
        if (b.a > 90 && b.y < 1 && cover !== 'terrace' && cover !== 'solar' && !b.fine && !ROOFED.has(b.id)) { for (let i = 0; i < Math.min(9, 2 + b.a / 160); i++) { const q = place(b, i + 7); if (q && clear(b, q) > .7) BITS[hash(i, bi, 3) < .6 ? 'cowl' : 'vent'].push([q[0], H + low, -q[1], hash(i, bi) * 6]); } const m = place(b, 23); if (m && clear(b, m) > 1.5 && hash(bi, 17) < (b.H > 18 ? .3 : .06)) BITS[b.H > 18 ? 'mast' : 'dish'].push([m[0], H + low, -m[1], 2.5]); }
        if (cover === 'terrace') return; if (b.a > 300 && b.y < 1 && !b.part) for (let i = 0; i < Math.min(6, b.a / 300); i++) { const q = place(b, i); if (q && clear(b, q) > 1.6) pen.box([q[0], H, -q[1]], ax, az, 1.6 + hash(i, bi) * 2, 1 + hash(i, bi, 2), 1.5 + hash(bi, i) * 1.5, hex('#9b9f9f'), L.metal, 0); }
        if (cover === 'solar') { // tilted rows along the longest side, a metre and a half in from the edge
          const u = [far[1], far[2]], w = [-far[2], far[1]], on = (x, y) => { let c = false; for (const r of b.r) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }, R = Math.hypot(...[0, 1].map(k => Math.max(...b.r[0].map(p => Math.abs(p[k] - b.c[k]))))), PV = hex('#26364f'), rack = hex('#8f9496');
          for (let p = -R; p < R; p += 2.3) for (let q = -R; q < R; q += 5.2) { if ((Math.round(q / 5.2) + 40) % 5 === 0) continue; const at = (i, j) => [b.c[0] + u[0] * (q + i) + w[0] * (p + j), b.c[1] + u[1] * (q + i) + w[1] * (p + j)]; if (![[-1, -1.3], [6.1, -1.3], [6.1, 2.8], [-1, 2.8], [2.5, .8]].every(k => on(...at(...k)))) continue; const v = (i, j, z) => { const k = at(i, j); return [k[0], H + z, -k[1]]; }; pen.quad(v(0, 0, .12), v(5, 0, .12), v(5, 1.6, .5), v(0, 1.6, .5), [w[0] * -.23, .97, w[1] * .23], [0, 0, 5, 0, 5, 1.6, 0, 1.6], PV, L.smooth, 0); pen.quad(v(5, 1.6, 0), v(0, 1.6, 0), v(0, 1.6, .5), v(5, 1.6, .5), [w[0], 0, -w[1]], [0, 0, 5, 0, 5, .5, 0, .5], rack, L.metal, 0); }
          return;
        }
        rooflights(b, H, ax, az, bi);
        return;
      }
      if (d.old?.mansard) { mansard(pen, d, b.r[0], H); return; }
      const { v, f, g } = b.roof, [lay, col] = d.roof;
      f.forEach((q, i) => {
        const p = q.map(k => [v[k][0], H + v[k][2], -v[k][1]]); let nx = 0, ny = 0, nz = 0; for (let k = 0; k < p.length; k++) { const a = p[k], c = p[(k + 1) % p.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
        let l = Math.hypot(nx, ny, nz); if (l < 1e-6) return; nx /= l; ny /= l; nz /= l;
        if (g[i]) { const cx = p.reduce((s, a) => s + a[0], 0) / 3 - b.c[0], cz = p.reduce((s, a) => s + a[2], 0) / 3 + b.c[1], flip = nx * cx + nz * cz < 0; if (flip) { nx = -nx; nz = -nz; p.reverse(); } if (g[i] === 2) for (const a of p) { a[0] -= nx * .07; a[2] -= nz * .07; } if (d.old && p.length === 3) { const k = p.reduce((s, a, j) => a[1] > p[s][1] ? j : s, 0), a = p[(k + 1) % 3], c = p[(k + 2) % 3], N = [nx, 0, nz], turn = (c[0] - a[0]) * nz - (c[2] - a[2]) * nx > 0; oldGable(pen, d, turn ? a : c, turn ? c : a, p[k], N); } const e = [-nz, nx], m = Math.hypot(...e) || 1, i0 = pen.n; for (const a of p) pen.v(...a, nx, ny, nz, (a[0] * nz - a[2] * nx) / m, a[1], d.wall, d.lay, d.seed, d.dark); pen.I.push(i0, i0 + 1, i0 + 2); return; }
        if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; p.reverse(); }
        const m = Math.hypot(nx, nz) || 1, ex = nz / m, ez = -nx / m, up = 1 / Math.max(.15, ny), i0 = pen.n; for (const a of p) pen.v(...a, nx, ny, nz, a[0] * ex + a[2] * ez, -(a[0] * nx + a[2] * nz) / m * up, col, lay, d.seed);
        let tri = []; try { tri = THREE.ShapeUtils.triangulateShape(p.map(a => new THREE.Vector2(a[0], -a[2])), []); } catch { }
        for (const t of tri) { const [a, c, e] = t.map(k => p[k]), cr = (c[2] - a[2]) * (e[0] - a[0]) - (c[0] - a[0]) * (e[2] - a[2]); cr > 0 ? pen.I.push(i0 + t[0], i0 + t[1], i0 + t[2]) : pen.I.push(i0 + t[0], i0 + t[2], i0 + t[1]); }
      });
      if (plainRoof(b, d)) onTop(b, d, v, f, g, H);
    }
  } return { pen, shops: lit, bits: BITS }; };
}
