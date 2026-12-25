// Navitas: long triangles with white bands and dark glass, two arms raised on columns, three yards and a glass roof between them.
// Outlines are in navitas-plan.js; the look follows photos. Everything is generated here; no picture is used in the game.
import * as THREE from 'three';
import { LAYER as L } from './textures.js';
import { hex } from './kit.js';
import { workshop } from './workshop.js';
import { table } from './terraces.js';
import { inside } from './levels.js';
import * as A from './art.js';
import { LOW, STOREY, P, yards, TOP, roofs, parts, HUTS, SLOPE, pillars, posts } from './navitas-plan.js';

const WHITE = hex('#e3e7e8'), ALU = hex('#b9c0c4'), CONC = hex('#a3a39e'), SOFFIT = hex('#8f9291'), FELT = hex('#6d7072'), WOOD = hex('#a39883'), GREY = hex('#777d80');
const NIGHT = [22, 30, 43], PLATE = [27, 37, 52], CELL = [38, 47, 60], SKY = [58, 92, 122];
const rnd = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return s - Math.floor(s); };
// one storey from its floor up: white panels between thin lines, a dark strip, the windows
const BANDS = [[0, .1, 'alu'], [.1, .42, 'dark'], [.42, .56, 'white'], [.56, .62, 'dark'], [.62, 1.62, 'white'], [1.62, 2.02, 'dark'], [2.02, 3.5, 'glass'], [3.5, STOREY, 'dark']];

export function navitas(city, mat, night) {
  const shop = workshop(city, night), { group, pen, block, kit, own, B, decal } = shop, V = (p, z) => [p[0], z, -p[1]], shiny = { P: [], N: [], C: [], I: [] };
  const take = id => { const b = B(id); if (b) { own([id], () => true); b.noRoof = true; } };
  parts.forEach((_, j) => take(j ? 633412600 + j : 6334126)); [...HUTS, SLOPE].forEach(take);
  // dark glass in front of walls, solar cells and roof glass: smooth and mirroring
  const gloss = (a, b, c, d, n, col) => { const i = shiny.P.length / 3; for (const p of [a, b, c, d]) { shiny.P.push(...p); shiny.N.push(...n); shiny.C.push(...col.map(v => (v / 255) ** 2.2)); } shiny.I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const dark = (k, u0, u1, v0, v1, o = 0, col = NIGHT) => gloss(k.at(u0, v0, o), k.at(u1, v0, o), k.at(u1, v1, o), k.at(u0, v1, o), k.N, col);
  const flat = (r, holes, z, col, lay, down) => { const v2 = l => l.map(p => new THREE.Vector2(...p)), all = [...r, ...holes.flat()], i = pen.n; for (const p of all) pen.v(...V(p, z), 0, down ? -1 : 1, 0, p[0], p[1], col, lay, 0);
    for (const t of THREE.ShapeUtils.triangulateShape(v2(r), holes.map(v2))) { const [a, b, c] = t.map(j => all[j]), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; pen.I.push(i + t[0], i + t[ccw !== !!down ? 1 : 2], i + t[ccw !== !!down ? 2 : 1]); } };

  // ---------- facades ----------
  // a stretch of windows: rooms of up to 7 m behind them, slim bars every 1.2 m, now and then a dark panel in the row
  const windows = (k, v0, v1, f) => { const n = Math.max(1, Math.round(k.L / 1.2)), w = k.L / n, solid = i => i < 1 || i >= n - 1 || rnd(Math.floor(i / 2) + k.a[0], f) < .13; let from = -1;
    for (let i = 0; i <= n; i++) { const s = i === n || solid(i); if (from >= 0 && (s || i - from >= 6)) { k.pane(from * w, i * w, v0, v1, 0, .5); from = -1; } if (!s && from < 0) from = i; if (s && i < n) dark(k, i * w, (i + 1) * w, v0, v1, 0, PLATE); if (i && i < n) k.rect(i * w - .025, i * w + .025, v0, v1, .03, ALU, L.smooth); } };
  const facade = (a, b, z0, z1, eave = true) => { const k = kit(a, b), end = eave ? z1 - .75 : z1;
    for (let f = Math.floor((z0 - LOW) / STOREY + .001); LOW + f * STOREY < end - .02; f++) for (const [lo, hi, what] of BANDS) { const z = LOW + f * STOREY, v0 = Math.max(z0, z + lo), v1 = Math.min(end, z + hi); if (v1 - v0 < .03) continue;
      if (what === 'glass' && v1 - v0 > 1.2) { windows(k, v0, v1, f); k.box(0, k.L, v0 - .03, v0 + .03, 0, .07, ALU); k.box(0, k.L, v1 - .03, v1 + .03, 0, .07, ALU); } else if (what === 'white' || what === 'alu') { k.rect(0, k.L, v0, v1, .02, what === 'alu' ? ALU : WHITE, L.smooth); if (v1 - v0 > .5) for (let u = 3.6; u < k.L - 1; u += 3.6) k.rect(u - .012, u + .012, v0, v1, .03, GREY, L.smooth); } else dark(k, 0, k.L, v0, v1); }
    if (eave) { k.rect(0, k.L, end, end + .08, .01, GREY, L.smooth); k.box(0, k.L, end + .08, z1, -.3, .05, WHITE); const r = kit(b, a); r.rect(0, r.L, z1 - .7, z1, .3, WHITE, L.smooth); } };
  // the two lowest storeys: runs of [end in metres, 'glass' or 'wall'], dark glass above; h is where the concrete stops
  const foot = (a, b, runs, { h = 3.9, doors = [] } = {}) => { const k = kit(a, b); let u = 0;
    for (const [to, what] of runs) { const e = Math.min(to, k.L), n = Math.max(1, Math.round((e - u) / 2.4)), w = (e - u) / n;
      if (what === 'glass') { for (let i = 0; i < n; i++) { k.pane(u + i * w, u + (i + 1) * w, .12, 3.5, 0, .5); (rnd(i, u) < .5 ? dark(k, u + i * w, u + (i + 1) * w, 3.62, LOW, 0, PLATE) : k.pane(u + i * w, u + (i + 1) * w, 3.62, LOW, 0, .5)); k.box(u + i * w - .04, u + i * w + .04, 0, LOW, 0, .07, ALU); } k.box(u, e, 3.5, 3.62, 0, .09, ALU); k.box(u, e, 0, .14, 0, .06, GREY); }
      else { k.rect(u, e, 0, h, 0, CONC, L.plaster); for (let i = 1; i < n; i += 2) k.rect(u + i * w - .012, u + i * w + .012, 0, h, .012, GREY, L.smooth); k.box(u, e, h, h + .14, 0, .1, WHITE); dark(k, u, e, h + .14, LOW, 0, PLATE); for (let v = h + 1.3; v < LOW - .4; v += 1.3) k.box(u, e, v - .025, v + .025, 0, .05, ALU); for (let i = 1; i < n; i++) k.rect(u + i * w - .02, u + i * w + .02, h + .14, LOW, .02, ALU, L.smooth);
        for (let i = 1; i < n - 1; i += 4) { k.box(u + i * w + .3, u + i * w + 1.9, 2.05, 3.05, 0, .04, ALU); k.pane(u + i * w + .37, u + i * w + 1.83, 2.12, 2.98, .06, .5); } }
      u = e; }
    for (const d of doors) { k.box(d - 1.05, d + 1.05, 0, 2.5, 0, .1, ALU); k.pane(d - .95, d - .04, .12, 2.4, .12, .5); k.pane(d + .04, d + .95, .12, 2.4, .12, .5); } };
  const { W, S, NE, TIP, WEST, E1, E2, SE, Q, U1, U2 } = P;
  for (const [a, b] of [[W, WEST], [WEST, S]]) facade(a, b, LOW, TOP.west); for (const [a, b] of [[E1, E2], [E2, NE]]) facade(a, b, LOW, TOP.mid); for (const [a, b] of [[NE, TIP], [TIP, W]]) facade(a, b, LOW, TOP.north); for (const [a, b] of [[S, SE], [SE, E1]]) facade(a, b, LOW, TOP.south);
  facade(W, S, TOP.west - .5, TOP.mid); facade(S, E1, TOP.south - .5, TOP.mid); facade(W, NE, TOP.mid - .5, TOP.north);
  foot(W, WEST, [[43, 'wall'], [99, 'glass']], { doors: [6, 49] }); foot(WEST, S, [[24, 'glass'], [58, 'wall'], [70, 'glass'], [99, 'wall']], { h: 3.2, doors: [4, 64] }); foot(Q, W, [[99, 'glass']], { doors: [38] }); foot(NE, Q, [[18, 'wall'], [99, 'glass']], { doors: [24] });
  foot(S, U1, [[99, 'glass']], { doors: [10] }); foot(U1, U2, [[99, 'glass']]); foot(U2, E1, [[99, 'wall']]); foot(E1, E2, [[12, 'glass'], [99, 'wall']], { doors: [6] }); foot(E2, NE, [[99, 'wall']], { doors: [12] });
  // the yards: the ring runs clockwise, so the walls face the open middle. Where a yard touches a higher part, that wall goes all the way up
  const yard = (r, top, z, high = () => top) => { r.forEach((a, i) => { const b = r[(i + 1) % r.length]; facade(a, b, z, high(i)); }); };
  yard(yards.west, TOP.west, 0, i => i === 2 ? TOP.mid : TOP.west); yard(yards.mid, TOP.mid, 0); yard(yards.north, TOP.north, 11);

  // ---------- roofs ----------
  const top = z => z - .5; flat(roofs.west, [], top(TOP.west), FELT, L.asphalt); flat(roofs.mid, [yards.mid], top(TOP.mid), FELT, L.asphalt); flat(roofs.north, [yards.north], top(TOP.north), FELT, L.asphalt); flat(roofs.south, [], top(TOP.south), WOOD, L.wood);
  flat([W, Q, TIP], [], LOW, SOFFIT, L.smooth, true); flat([U1, SE, U2], [], LOW, SOFFIT, L.smooth, true);
  const seg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); }, edge = (x, y, r) => Math.min(...r.map((a, i) => seg(x, y, a, r[(i + 1) % r.length])));
  const sun = [[476.4, 311], [472, 305], [499, 283], [505.4, 305], [500, 312.2]], plant = [[531, 297], [547, 290.3], [549.6, 296], [533.6, 302.7]], deck = [[515.5, 301.8], [530, 296], [534, 304.3], [520, 309.8]], dx = [.9988, .0489], dy = [-.0489, .9988];
  // rows of solar cells, all parallel to the south front, on every roof but the low one
  const cells = (r, z, off) => { const xs = r.map(p => p[0] * dx[0] + p[1] * dx[1]), ys = r.map(p => p[0] * dy[0] + p[1] * dy[1]); for (let v = Math.min(...ys) + 1.6; v < Math.max(...ys); v += 1.56) for (let u = Math.floor(Math.min(...xs) / 1.7) * 1.7; u < Math.max(...xs); u += 1.7) { const q = (s, t) => [(u + s) * dx[0] + (v + t) * dy[0], (u + s) * dx[1] + (v + t) * dy[1]], m = q(.8, .5); if (!inside(...m, r) || edge(...m, r) < 1.9 || off.some(o => inside(...m, o) || edge(...m, o) < 1.7) || rnd(Math.floor(u / 5), Math.floor(v / 4)) < .03) continue;
    const a = q(0, 0), b = q(1.62, 0), c = q(1.62, 1), d = q(0, 1), i = (s, t, h) => V(q(s, t), z + h); pen.quad(V(a, z + .16), V(b, z + .16), V(c, z + .4), V(d, z + .4), [.01, .97, .23], [0, 0, 1, 0, 1, 1, 0, 1], ALU, L.smooth, 0); gloss(i(.07, .07, .197), i(1.55, .07, .197), i(1.55, .93, .403), i(.07, .93, .403), [.01, .97, .23], CELL); } };
  cells(roofs.west, top(TOP.west), []); cells(roofs.mid, top(TOP.mid), [yards.mid, sun, plant, deck, [[534, 303], [549, 291], [560, 295], [540, 303]]]); cells(roofs.north, top(TOP.north), [yards.north]);
  // glass roofs: blue panes in a white grid
  const bar = (a, b, z, w, h) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) return; const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; pen.box(V([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z), [d[0], -d[1]], [d[1], d[0]], l, w, h, WHITE, L.smooth, 0); };
  const cut = (r, d, at) => { const n = [-d[1], d[0]], hit = []; r.forEach((a, i) => { const b = r[(i + 1) % r.length], s = a[0] * n[0] + a[1] * n[1] - at, t = b[0] * n[0] + b[1] * n[1] - at; if (s * t < 0) hit.push([a[0] + (b[0] - a[0]) * s / (s - t), a[1] + (b[1] - a[1]) * s / (s - t)]); }); return hit; };
  const lights = (r, z, rim) => { const tri = THREE.ShapeUtils.triangulateShape(r.map(p => new THREE.Vector2(...p)), []); for (const t of tri) { let [a, b, c] = t.map(j => r[j]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b]; gloss(V(a, z), V(b, z), V(c, z), V(c, z), [0, 1, 0], SKY); }
    r.forEach((a, i) => rim && bar(a, r[(i + 1) % r.length], z - rim, .3, rim + .16)); for (const [d, step, w, h] of [[dx, 6.8, .3, .14], [dx, 1.7, .05, .05], [dy, 1.15, .05, .05]]) { const n = [-d[1], d[0]], s = r.map(p => p[0] * n[0] + p[1] * n[1]); for (let q = Math.min(...s) + step; q < Math.max(...s); q += step) { const e = cut(r, d, q); if (e.length === 2) bar(...e, z, w, h); } } };
  lights(sun, top(TOP.mid) + .7, .7); lights([[527, 267.8], [535, 268.1], [535, 261.6]].reverse(), top(TOP.south) + .7, .7); lights([...yards.north].reverse(), 11.02, 0);
  // the plant room, decks, stair heads and boxes up there
  { const z = top(TOP.mid), r = [plant[0], plant[1], plant[2], plant[3]]; r.forEach((a, i) => { const k = kit(a, r[(i + 1) % 4]); k.rect(0, k.L, z, z + 3.1, 0, GREY, L.metal); k.box(0, k.L, z + 2.95, z + 3.2, -.2, .06, WHITE); }); flat(r, [], z + 3.1, FELT, L.asphalt); flat(deck, [], z + .1, WOOD, L.wood); }
  const crate = (x, y, z, w, d, h, c = ALU) => pen.box(V([x, y], z), [dx[0], -dx[1]], [dx[1], dx[0]], w, d, h, c, L.metal, 0); for (const [x, y, z, w, d, h] of [[545, 275, TOP.mid, 2.2, 1.6, 1.3], [508, 272.5, TOP.mid, 2, 1.5, 1.2], [452, 296, TOP.west, 1.8, 1.8, 1], [459, 269.7, TOP.west, 2.6, 1, .9], [500.5, 269, TOP.west, 5.6, 1.3, 1.5], [488, 341, TOP.north, 3.4, 2, 1.4], [494, 322.5, TOP.north, 3, 1.6, 1.4], [534.5, 257, TOP.south, 2.4, 1.2, 1.1]]) crate(x, y, z - .5, w, d, h);
  for (const [x, y, a] of [[529, 256.5, .5], [532, 254, .5], [535, 250, 1], [540, 249, 1], [543, 243, 1], [543.4, 257, 0], [543.6, 251, 0], [521, 304, .4], [527, 303, .4]]) table(pen, x, y, top(x < 528 && y > 300 ? TOP.mid : TOP.south) + (y > 300 ? .1 : 0), a, rnd(x, y));

  // ---------- below the raised arms ----------
  const column = ([x, y], z0, z1, r) => { const n = 14, ring = Array.from({ length: n + 1 }, (_, i) => i / n * Math.PI * 2); for (let i = 0; i < n; i++) { const p = (a, z) => [x + Math.cos(a) * r, z, -(y + Math.sin(a) * r)], a = ring[i], b = ring[i + 1], j = pen.n; for (const [q, z] of [[a, z0], [b, z0], [b, z1], [a, z1]]) pen.v(...p(q, z), Math.cos(q), 0, -Math.sin(q), q * r, z, CONC, L.plaster, 0); pen.I.push(j, j + 1, j + 2, j, j + 2, j + 3); } };
  for (const p of pillars) { column(p, 0, LOW, .42); block.push([...p, .5]); } for (const p of posts) column(p, 2.1, LOW, .34);
  const bench = [U1, SE, U2]; flat(bench, [], 2.1, CONC, L.slab); for (const [a, b] of [[U1, SE], [SE, U2]]) { const k = kit(a, b); k.rect(0, k.L, 0, 2.1, 0, CONC, L.plaster); for (let u = .1; u < k.L; u += 1.5) k.box(u - .02, u + .02, 2.1, 3.1, -.12, -.08, GREY, L.metal); for (const v of [2.6, 3.1]) k.box(0, k.L, v - .025, v + .025, -.13, -.07, GREY, L.metal); }
  // lifts and stairs of the car park below, in raw concrete with a P
  for (const id of HUTS) { const b = B(id); if (!b) continue; const r = b.r[0], H = 4.4; flat(r, [], H, SOFFIT, L.plaster); r.forEach((a, i) => { const e = r[(i + 1) % r.length], k = kit(a, e); k.rect(0, k.L, 0, H, 0, CONC, L.plaster); if (k.L > 2.2) { if (i % 2) decal(k, A.text('P', '#75649c', '700 190px Arial'), k.L / 2 - 5.3, k.L / 2 + 5.3, 2.1, 4.1, .02); else { k.box(k.L / 2 - .75, k.L / 2 + .75, 0, 2.3, 0, .05, GREY, L.metal); k.pane(k.L / 2 - .65, k.L / 2 + .65, .12, 2.2, .07, .5); } } }); }
  { const b = B(SLOPE); if (b) { const r = b.r[0], lo = p => .7 + 2.7 * Math.max(0, Math.min(1, (p[0] - 458) / 26)), z = r.map(lo), i = pen.n; for (let j = 0; j < r.length; j++) pen.v(...V(r[j], z[j]), -.1, .99, 0, ...r[j], WHITE, L.smooth, 0); for (const t of THREE.ShapeUtils.triangulateShape(r.map(p => new THREE.Vector2(...p)), [])) { const [p, q, s] = t.map(j => r[j]), ccw = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]) > 0; pen.I.push(i + t[0], i + t[ccw ? 1 : 2], i + t[ccw ? 2 : 1]); } r.forEach((a, j) => { const k = kit(a, r[(j + 1) % r.length]), h0 = z[j], h1 = z[(j + 1) % r.length]; k.poly([[0, 0], [k.L, 0], [k.L, h1], [0, h0]], [], 0, WHITE, L.smooth); }); } }
  // the timber deck before the southern arm, white lines of the ball courts, a basket
  flat([[479.8, 258.5], [481, 254.9], [499, 247.8], [515.8, 237.9], [534.8, 228.6], [545.5, 233.9], [510, 265.3], [499, 263.6]], [], .15, WOOD, L.wood);
  for (const [x, y, r] of [[432.4, 308.9, 5.3], [444, 301.8, 1.7], [435.2, 290.7, 5], [561.8, 272.1, 2.5]]) { const n = 48, p = (i, q) => V([x + Math.cos(i / n * Math.PI * 2) * q, y + Math.sin(i / n * Math.PI * 2) * q], .145); for (let i = 0; i < n; i++) pen.quad(p(i, r - .06), p(i, r + .06), p(i + 1, r + .06), p(i + 1, r - .06), [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], WHITE, L.smooth, 0); }
  { const x = 444, y = 298.6, k = kit([x - .9, y + .9], [x + .9, y + .9]); column([x, y], 0, 3.1, .07); block.push([x, y, .25]); const t = kit([x + .9, y + .4], [x - .9, y + .4]); for (const [q, o] of [[k, .45], [t, .05]]) q.box(0, 1.8, 2.9, 3.95, o - .03, o + .03, WHITE); pen.box(V([x, y + .25], 3), [1, 0], [0, 1], .1, .5, .1, GREY, L.metal, 0); for (let i = 0; i < 12; i++) { const c = j => [x + Math.cos(j * Math.PI / 6) * .23, y + .82 + Math.sin(j * Math.PI / 6) * .23]; const a = c(i), b = c(i + 1), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; pen.box(V(m, 3.05), [d[0], -d[1]], [d[1], d[0]], l, .025, .025, hex('#c4432b'), L.smooth, 0, true); } }

  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', shiny.P], ['normal', shiny.N], ['color', shiny.C]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(shiny.I); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .13 })); m.castShadow = m.receiveShadow = true; group.add(m);
  return shop.finish(mat);
}
