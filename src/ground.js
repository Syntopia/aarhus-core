import { NORTH, SOUTH } from './rail-plan.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAYER as L } from './textures.js';
import { Pen, meshOf, tilesOf } from './mesh.js';
import { raw, rise, isHigh } from './levels.js';
import { parkPaint } from './prispark-plan.js';
import { arrow as arrowOf } from './arrows.js';
import { pave } from './paving.js';
import { custom, railing, riverside } from './river.js';
import { repairs, drawRepairs, drawWear, dents } from './repairs.js';
import { waterMaterial } from './water.js';
import { W } from './weather.js';
import { layPlains } from './distant.js';
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export const KERB = .12, WATER = -2.05;
const FLOOR = { brick: [KERB, L.clinker, '#a56757'], lot: [0, L.asphalt, '#7c7d7e'], tar: [KERB, L.asphalt, '#85868a'], paint: [KERB + .012, L.asphalt, '#dcdbd6'], fanroad: [0, L.fan, '#a89c8f'], fan: [KERB, L.fan, '#ad9688'], road: [0, L.asphalt, '#77787a'], settRoad: [0, L.sett, '#a29b94'], cycle: [KERB * .6, L.asphalt, '#7d7f82'], sett: [KERB, L.sett, '#bbad9c'], court: [KERB, L.clinker, '#c2a083'], green: [KERB, L.grass, '#6d8550'], field: [KERB, L.grass, '#8b8c58'], slab: [KERB, L.slab, '#a8a297'], stone: [KERB, L.clinker, '#b0a590'], band: [KERB, L.sett, '#6f7072'], yard: [KERB, L.clinker, '#988e82'], bed: [KERB, L.grass, '#8a6a4a'], gravel: [KERB, L.asphalt, '#b5a488'], ballast: [KERB, L.grass, '#7d7062'], sand: [KERB, L.grass, '#b9a988'], walk: [KERB, L.asphalt, '#8a8a87'], pier: [KERB, L.wood, '#9c9284'], pebble: [KERB, L.cobble, '#b9aa95'] };
// everything about the ground as plain numbers. It takes about a second, so a worker does it (build.js), one tile of 512 m at a time, and ground() below makes it something to draw
// open land all round, with a hole for the railway cutting, which lies deeper
// it lies at -2.6, but the streets and quays under Sankt Clemens Bro go deeper: there it is 2 m lower
const DIP = [[0, -95], [110, -95], [110, 60], [0, 60]].map(p => new THREE.Vector2(...p));
const openLand = () => { const R = 14000, s = new THREE.Shape([[-R, -R], [R, -R], [R, R], [-R, R]].map(p => new THREE.Vector2(...p))); s.holes.push(new THREE.Path([...NORTH, ...[...SOUTH].reverse()].map(p => new THREE.Vector2(...p))), new THREE.Path(DIP)); return mergeGeometries([new THREE.ShapeGeometry(s), new THREE.ShapeGeometry(new THREE.Shape(DIP)).translate(0, 0, -2)]); };
// what is worked out once for the whole town: repairs, water, benches at the river, and the land outside
export function layRest(city) {
  city.seats = []; const list = repairs(city), bank = riverside(city, KERB);
  return { bank: bank.n ? bank.whole() : null, water: layWater(city), list, seats: city.seats, beyond: beyond(city), country: city.hills ? country(city) : null, plains: layPlains(city, FLOOR, rise) };
}
export function layWater(city) {
  const wp = new Pen(); for (const p of city.ground.water) { const [x, y] = p[0][0], near = city.lakes.map(l => [Math.min(...l.r.map(q => Math.hypot(q[0] - x, q[1] - y))), l.h, l.quay]).sort((a, b) => a[0] - b[0])[0], l = near && (rise(x, y) > 1 || near[2] === 2 && near[0] < 6) && near; flat(wp, [p], l ? l[1] : WATER, 0, [0, 0, 0]); } if (city.bridge) { const [a, b, c, d] = city.bridge; flat(wp, [[[a, d, c, b]]], WATER, 0, [0, 0, 0]); }
  if (city.shore) for (const p of city.ground.pier || []) if (rise(...p[0][0]) < 1) flat(wp, [p], WATER, 0, [0, 0, 0]); // the map cuts jetties out of the water, but it runs on below them
  for (const p of city.sea) { const o = p[0].map(q => new THREE.Vector2(...q)), h = p.slice(1).map(r => r.map(q => new THREE.Vector2(...q))), all = [o, ...h].flat(), i0 = wp.n; for (const q of all) wp.v(q.x, WATER, -q.y, 0, 1, 0, q.x, -q.y, [0, 0, 0], 0, 0); for (const t of THREE.ShapeUtils.triangulateShape(o, h)) wp.I.push(i0 + t[0], i0 + t[1], i0 + t[2]); }
  return wp.whole();
}
const flat = (pen, polys, y, lay, col, mine = () => true) => { for (const p of polys) { if (!mine(...p[0][0])) continue; const [o, ...h] = p.map(r => r.map(q => new THREE.Vector2(q[0], q[1]))), all = [o, ...h].flat(), tri = THREE.ShapeUtils.triangulateShape(o, h), i0 = pen.n; for (const q of all) pen.v(q.x, y, -q.y, 0, 1, 0, q.x, -q.y, col, lay, 0); for (const t of tri) pen.I.push(i0 + t[0], i0 + t[1], i0 + t[2]); } };
// slabs follow the street (paving.js)
const slabs = (pen, polys, y, lay, col, mine, city) => { for (const p of polys) { if (!mine(...p[0][0])) continue; const [o, ...h] = p.map(r => r.map(q => new THREE.Vector2(q[0], q[1]))), all = [o, ...h].flat(), tri = THREE.ShapeUtils.triangulateShape(o, h).map(t => { const q = t.map(i => [all[i].x, all[i].y]), turn = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); return turn < 0 ? [q[0], q[2], q[1]] : q; }); pave(city, p, tri, (q, uv) => { const i0 = pen.n; for (const e of q) { const [u, v] = uv(e); pen.v(e[0], y, -e[1], 0, 1, 0, u, v, col, lay, 0); } for (let i = 2; i < q.length; i++) pen.I.push(i0, i0 + i - 1, i0 + i); }); } };
// a jetty: a beam along its edge and posts down into the water
function jetties(pen, polys, mine) {
  const WOOD = hex('#7d7467'), POST = hex('#5d564c'); for (const p of polys) for (const r of p) { let t = 1.5; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05 || !mine(...a)) continue; const dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; pen.quad([a[0], KERB - .3, -a[1]], [b[0], KERB - .3, -b[1]], [b[0], KERB, -b[1]], [a[0], KERB, -a[1]], [dy, 0, dx], [0, 0, l, 0, l, .3, 0, .3], WOOD, L.wood, 0); for (; t < l; t += 4.2) { const x = a[0] + dx * t - dy * .25, y = a[1] + dy * t + dx * .25; pen.box([x, -3.4, -y], [dx, -dy], [dy, dx], .24, 3.45, .24, POST, L.wood, 0); } t -= l; } }
}
// the paving, kerbs and paint of one tile: mine(x, y) tells what belongs to it, o is its zero point, list the repairs
export function layGround(city, list, mine, o) {
  const pen = new Pen(o); drawWear(pen, list, hex(FLOOR.road[2]), mine);
  Object.entries(FLOOR).forEach(([k, [y, lay, c]], i) => (k === 'slab' ? slabs : flat)(pen, city.ground[k] || [], y - i * .0006, lay, hex(c), mine, city)); // rounding leaves slivers where two kinds overlap: each kind lies a hair lower than the one before
  for (const [a, polys] of city.lanes || []) { const c = Math.cos(a), s = Math.sin(a), i0 = pen.n; flat(pen, polys, 0, L.cobble, hex('#a3a19e'), mine); for (let i = i0; i < pen.n; i++) { const x = pen.P[i * 3], y = -pen.P[i * 3 + 2]; pen.U[i * 2] = -x * s + y * c; pen.U[i * 2 + 1] = x * c + y * s; } } // courses run across each street
  const G = hex('#aaa59b'), dark = hex('#8d8a84');
  const rim = city.area.flatMap(r => r.map((a, i) => [a, r[(i + 1) % r.length]])), onRim = p => rim.some(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dy * u) < .1; }), edge = (a, b) => onRim(a) && onRim(b) && onRim([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  const bank = new Map(); for (let i = 0; i < (city.shore?.length || 0); i += 3) bank.set(city.shore[i] + ',' + city.shore[i + 1], city.shore[i + 2]); // in the outer town each corner of the shore says what it is
  const sandy = p => p[0] > 960 && p[0] < 1141 && p[1] > 1505 && !city.shore || bank.get(p[0] + ',' + p[1]) === 1, wooden = p => bank.get(p[0] + ',' + p[1]) === 2; // the beach below Riis Skov has no quay
  const own = custom(city), strip = (r, face, lo, top0, top, wide, col, lay) => { // stone edge around a polygon whose inside lies to the left
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .02 || !mine(...a) || edge(a, b) || lo < -1 && (own(a, b) || (sandy(a) || wooden(a)) && (sandy(b) || wooden(b)))) continue; const dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, n = [-dy, 0, -dx], out = p => [p[0] + dy * wide, p[1] - dx * wide], A = out(a), B = out(b), hi = top0 + pen.hair();
      pen.quad([b[0], lo, -b[1]], [a[0], lo, -a[1]], [a[0], hi, -a[1]], [b[0], hi, -b[1]], n, [0, lo, l, lo, l, hi, 0, hi], face, lay, 0); pen.quad([b[0], hi, -b[1]], [a[0], hi, -a[1]], [A[0], hi, -A[1]], [B[0], hi, -B[1]], [0, 1, 0], [0, 0, l, 0, l, wide, 0, wide], col, L.granite, 0);
      if (hi > KERB + .03) pen.quad([A[0], KERB, -A[1]], [B[0], KERB, -B[1]], [B[0], hi, -B[1]], [A[0], hi, -A[1]], [dy, 0, dx], [0, 0, l, 0, l, .1, 0, .1], col, L.granite, 0); } };
  for (const r of city.kerbs) strip(r, G, 0, KERB + .006, 0, .16, G, L.granite);
  for (const r of city.river) strip(r, dark, -3, KERB + .14, 0, .42, G, L.stone);
  // sand sloping into the water instead: [metres out, height, colour, wet]
  { const SAND = [[-.3, KERB - .012, '#b9a988'], [3, -.75, '#b9a988'], [7.3, -1.8, '#b9a988'], [9, -2.12, '#93846a'], [17, -3.2, '#7d705a']];
    for (const r of city.river) { const n = r.length, seg = i => { const a = r[(i + n) % n], b = r[(i + 1 + n) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, at = (i, [d, y]) => { const p = seg(i - 1), q = seg(i), m = [p[0] + q[0], p[1] + q[1]], k = Math.min(1.4, 2 / (m[0] ** 2 + m[1] ** 2)), j = (i + n) % n, end = !sandy(r[(j - 1 + n) % n]) ? q : !sandy(r[(j + 1) % n]) ? p : [m[0] * k, m[1] * k]; return [r[j][0] + end[0] * d, y, -(r[j][1] + end[1] * d)]; };
      for (let i = 0; i < n; i++) if (mine(...r[i]) && (sandy(r[i]) || sandy(r[(i + 1) % n])) && (sandy(r[i]) || wooden(r[i])) && (sandy(r[(i + 1) % n]) || wooden(r[(i + 1) % n]))) for (let k = 0; k + 1 < SAND.length; k++) { const A = at(i, SAND[k]), B = at(i + 1, SAND[k]), C = at(i + 1, SAND[k + 1]), D = at(i, SAND[k + 1]), s = seg(i), t = (SAND[k][1] - SAND[k + 1][1]) / (SAND[k + 1][0] - SAND[k][0]), l = Math.hypot(t, 1); pen.quad(A, B, C, D, [s[0] * t / l, 1 / l, -s[1] * t / l], [A[0], A[2], B[0], B[2], C[0], C[2], D[0], D[2]], hex(SAND[k + 1][2]), L.grass, 0); } } }
  if (city.ground.pier) jetties(pen, city.ground.pier, mine);
  drawRepairs(pen, list, { 1: hex(FLOOR.road[2]), 2: hex(FLOOR.settRoad[2]), 3: hex(FLOOR.sett[2]) }, mine);
  // markings
  let coat = 0; const over = () => (coat = (coat + 1) % 11) * .0006; // lines cross: each lies a hair above the last
  const W = hex('#dcdbd6'), mark = (x, y, a, l, w) => { if (!mine(x, y)) return; const z = .012 + over(), c = Math.cos(a), s = Math.sin(a), p = (u, v) => [x + c * u * l / 2 - s * v * w / 2, z, -(y + s * u * l / 2 + c * v * w / 2)]; pen.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), [0, 1, 0], [0, 0, l, 0, l, w, 0, w], W, L.asphalt, 0); };
  for (const [x, y, a, w, long = 2.6] of city.props.crossings) for (let v = -w / 2 + .5; v < w / 2 - .2; v += 1) mark(x - Math.sin(a) * v, y + Math.cos(a) * v, a, long, .5);
  for (const [x, y, a] of city.props.bays || []) for (const o of [-1.27, 1.27]) mark(x - Math.sin(a) * o, y + Math.cos(a) * o, a, 4.7, .1);
  for (const r of city.roads) if (r.d) for (const o of r.d) { let run = 0; const total = r.g.reduce((s, p, i) => i ? s + Math.hypot(p[0] - r.g[i - 1][0], p[1] - r.g[i - 1][1]) : 0, 0); for (let i = 1; i < r.g.length; i++) { const a = r.g[i - 1], b = r.g[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let u = (6 - run % 6) % 6; u < l; u += 6) { const s = run + u; if (s < 9 || s > total - 9) continue; const e = o + (r.s || 0), near = s < 26 && r.d.length > 1 || s > total - 26 && r.d.length > 1; mark(a[0] + (b[0] - a[0]) * u / l - Math.sin(h) * e, a[1] + (b[1] - a[1]) * u / l + Math.cos(h) * e, h, near ? 6 : 2.4, .12); } run += l; } }
  if (!city.shore) parkPaint(pen, mine, hex, L.asphalt); // the car park behind Prismet
  // stop lines and turn arrows in front of the signals; u metres forward, v metres to the left
  const sheet = (x, y, a) => { if (!mine(x, y)) return Object.assign(() => {}, { at() {} }); const c = Math.cos(a), s = Math.sin(a), at = (z, ...q) => { const p = (u, v) => [x + c * u - s * v, z, -(y + s * u + c * v)], [A, B, C, D = C] = q.map(k => p(...k)); pen.quad(A, B, C, D, [0, 1, 0], q.concat(q.length < 4 ? [q[2]] : []).flat(), W, L.asphalt, 0); }; return Object.assign((...q) => at(.013 + over(), ...q), { at }); };
  const arrow = (x, y, a, turn) => { const d = sheet(x, y, a); for (const part of arrowOf(turn)) { const z = .013 + over(); for (const piece of part) d.at(z, ...piece); } };
  for (const [x, y, a, lw, half, back, turns] of city.props.stoplines) { const n = turns.length, C = Math.cos(a), S = Math.sin(a), at = (u, v) => [x + C * u - S * v, y + S * u + C * v]; const from = -half + .15, to = -half + lw * n - .15; mark(...at(0, (from + to) / 2), a + Math.PI / 2, to - from, .5); turns.forEach((t, i) => { if (!t && n < 2) return; const v = -half + lw * (n - i - .5); for (const u of [-5, -17]) if (-u < back) arrow(...at(u, v), a, t); }); }
  // Europaplads: broken guide lines across the junction and a bus lane
  const X = (u, v) => [225 + u / 8.533, -260 - v / 8.533], broken = l => { let c = 0; for (let i = 1; i < l.length; i++) { const p = X(...l[i - 1]), q = X(...l[i]), m = Math.hypot(q[0] - p[0], q[1] - p[1]), h = Math.atan2(q[1] - p[1], q[0] - p[0]); for (; c < m; c += 1) mark(p[0] + (q[0] - p[0]) * c / m, p[1] + (q[1] - p[1]) * c / m, h, .5, .14); c -= m; } };
  broken([[470, 350], [510, 410]]); broken([[582, 350], [520, 430], [455, 505]]); broken([[605, 368], [545, 445], [480, 520]]); broken([[655, 455], [600, 515], [545, 580], [500, 645]]); broken([[628, 430], [655, 470]]);
  for (const [u, v] of [[358, 752], [270, 900]]) { const d = sheet(...X(u, v), .93), bar = (u0, u1, v0, v1) => d([u0, v0], [u1, v0], [u1, v1], [u0, v1]); for (const [o, parts] of [[.95, [[-1, 1, .22, .36], [-1, -.75, -.3, .3], [-.12, .12, -.3, .3], [.75, 1, -.3, .3], [-.85, .85, -.36, -.22]]], [0, [[-1, 1, .22, .36], [-1, 1, -.36, -.22], [-1, -.75, -.3, .3]]], [-.95, [[-1, -.75, -.36, .36], [-.12, .12, -.36, .36], [.75, 1, -.36, .36], [0, 1, .22, .36], [-1, 0, -.36, -.22]]]]) for (const [a, b, e, f] of parts) bar(a, b, o + e, o + f); }
  const steel = hex('#7d7f80'); for (const g of city.rails) for (const side of [-.72, .72]) for (let i = 1; i < g.length; i++) { const a = g[i - 1], b = g[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .1 || !mine(...a)) continue; const dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, p = (q, w) => [q[0] - dy * (side + w), KERB + .012, -(q[1] + dx * (side + w))]; pen.quad(p(a, -.05), p(b, -.05), p(b, .05), p(a, .05), [0, 1, 0], [0, 0, l, 0, l, .1, 0, .1], steel, L.smooth, 0); }
  // railings along the river, not the harbour basins
  const big = r => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); };
  for (const r of city.river) { if (big(r) > 9000) continue; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3 || !mine(...a) || edge(a, b) || own(a, b) || sandy(a) || sandy(b) || wooden(a) || wooden(b)) continue; railing(pen, a, b, KERB + .14); } }
  for (const l of city.lakes || []) l.quay === 2 ? strip(l.r, hex('#8b887f'), -1.2, KERB + .03, 0, .38, hex('#a3a096'), L.plaster) : l.quay ? strip(l.r, hex('#6b5d4c'), -2.6, KERB + .1, 0, .4, hex('#8d8374'), L.wood) : strip(l.r, hex('#5b5a46'), -.7, KERB, 0, .35, hex('#6f7257'), L.grass);
  pen.bend(raw, isHigh, (x, y) => rise(x, y) ? 5.5 : 3);
  return pen.cut(128); // sixteen to a tile
}
export function ground(d, city, mat) {
  const group = new THREE.Group(); if (d.bank) group.add(meshOf(d.bank, mat));
  const wet = waterMaterial(), w = meshOf(d.water, wet); w.renderOrder = 1; /* after the streets that hide most of it */ w.castShadow = false; group.add(w);
  // land beyond the mapped area, so the edge never shows the void
  const far = new THREE.Mesh(openLand(), gardens(new THREE.MeshStandardMaterial({ color: 0x77806a, roughness: 1 }))); far.rotation.x = -Math.PI / 2; far.position.y = -2.6; group.add(far);
  const bare = (a, m) => { const g = new THREE.BufferGeometry(); for (const k in a) k === 'index' ? g.setIndex(new THREE.BufferAttribute(a[k], 1)) : g.setAttribute(k, new THREE.BufferAttribute(a[k], k === 'aWall' ? 2 : 3)); return new THREE.Mesh(g, new THREE.MeshStandardMaterial(m)); };
  const town = bare(d.beyond, { vertexColors: true, roughness: .95 }); town.material.onBeforeCompile = windows; group.add(town); if (d.country) { const m = bare(d.country, { color: 0x6f7560, roughness: 1 }); gardens(m.material); m.receiveShadow = true; group.add(m); } return { group, wet, seats: d.seats, ...dents(d.list) };
}
// the hills go on outside the map: a coarse sheet of land, a little lower than the streets where the two meet
const inRing = (x, y, r) => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) k = !k; return k; };
function country(city) {
  const { x, y, c, w, h } = city.hills, P = [], I = [], rings = [...city.whole?.area || city.area], within = (x, y) => rings.some(r => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) k = !k; return k; });
  const inn = [], up = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x + i * c, Y = y + j * c, v = rise(X, Y); inn.push(within(X, Y)); up.push(v); P.push(X, v - .12, -Y); }
  for (let j = 0; j + 1 < h; j++) for (let i = 0; i + 1 < w; i++) { const q = j * w + i, k = [q, q + 1, q + w + 1, q + w], n = k.filter(v => inn[v]).length; if (n === 4 || k.every(v => up[v] < .05)) continue; if (n) for (const v of k) P[v * 3 + 1] = up[v] - .9; I.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
  // beyond the grid it goes on level as far as one can see, or down to the shore
  const sea = city.sea || [], wet = (x, y) => sea.some(p => p.reduce((c, r) => c !== inRing(x, y, r), false)), reach = (x, y, a, b) => { for (let d = 0; d < 5900; d += 25) if (wet(x + a * d, y + b * d)) return d; return 6000; };
  const last = w * h, rim = [...Array.from({ length: w }, (_, i) => [i, 0, 0, -1]), ...Array.from({ length: h }, (_, j) => [w - 1, j, 1, 0]), ...Array.from({ length: w }, (_, i) => [w - 1 - i, h - 1, 0, 1]), ...Array.from({ length: h }, (_, j) => [0, h - 1 - j, -1, 0]), [0, 0, 0, -1]]; rim.forEach(([i, j, a, b], n) => { const v = up[j * w + i], d = reach(x + i * c, y + j * c, a, b); P.push(x + i * c, v - .12, -(y + j * c), x + i * c + a * d, d < 6000 ? -2.6 : v * .8 - .12, -(y + j * c) - b * d); if (!n || v < .05 && P[P.length - 11] < 0) return; const q = last + n * 2; I.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return { position: g.attributes.position.array, normal: g.attributes.normal.array, index: g.index.array };
}
// the land there as it looks from the air: lawns, gardens and crowns of trees as dark tufts, no roads. Fades to one colour in the distance
function gardens(m) {
  m.onBeforeCompile = s => { s.vertexShader = 'varying vec2 vLand;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvLand=(modelMatrix*vec4(transformed,1.)).xz;');
    s.fragmentShader = `varying vec2 vLand;float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
float tuft(vec2 p,float r){vec2 i=floor(p),f=fract(p);float d=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),q=i+o;d=min(d,length(o+vec2(gh(q),gh(q+7.3))-f)+.5*step(r,gh(q+3.1)));}return d;}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{vec2 p=mod(vLand+4096.,8192.);float w=max(fwidth(p.x),fwidth(p.y)),k=smoothstep(7.,1.5,w),b=gn(p/46.),g=gn(p/11.);vec3 c=mix(vec3(.085,.125,.04),vec3(.17,.19,.085),smoothstep(.3,.7,g*.45+b*.55));float r=.3+.6*b,d=tuft(p/8.5,r),n=gn(p*1.3);c=mix(c,vec3(.035,.066,.018)*(.7+.7*n),smoothstep(.46,.36,d+.12*n)*.65);diffuseColor.rgb=mix(vec3(.095,.128,.055),c,k);}`); }; m.customProgramCacheKey = () => 'gardens'; return m;
}
// the windows of the houses outside the map: a pane with a pale frame for each 2.7 m and storey, some lit at night
export function windows(s) {
  s.uniforms.wNight = W.wNight; s.vertexShader = 'attribute vec2 aWall;varying vec2 vWall;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall=aWall;');
  s.fragmentShader = 'uniform float wNight;varying vec2 vWall;float vLit;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
vLit=0.;if(vWall.y>=0.){vec2 c=vec2(vWall.x/2.7,vWall.y),g=abs(fract(c)-vec2(.5,.56)),w=max(fwidth(c),vec2(1e-4));float dim=smoothstep(.9,.3,max(w.x,w.y)),h=fract(sin(dot(floor(c),vec2(12.9898,78.233)))*43758.5453);vec2 e=smoothstep(w,-w,g-vec2(.24,.27)),i=smoothstep(w,-w,g-vec2(.205,.24))*smoothstep(-w,w,abs(g-vec2(0.,.1))-vec2(.013,.012));
float f=e.x*e.y,p=i.x*i.y;diffuseColor.rgb*=.93+.07*step(.06,fract(c.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.61,.57),f*dim);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.055,.065)+.05*h,mix(.24,p,dim));vLit=p*step(.66,h)*dim;}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=wNight*vLit*vec3(1.,.66,.34)*.55;');
}
// the town outside the map: plain blocks, their windows drawn by the shader above. aWall: metres along the wall and storeys above its foot, below 0 on roofs
function beyond(city) {
  const P = [], N = [], C = [], S = [], tint = ['#a5604a', '#c9b48c', '#b98a63', '#d8d3c6', '#8f5a48', '#bfb9ab', '#a98f78'].map(c => new THREE.Color(c)), dark = new THREE.Color('#55585b'), put = (a, b, c, n, k, w) => { for (const u of w || [0, 0, 0]) S.push(...(u || [0, -1])); for (const p of [a, b, c]) { P.push(...p); N.push(...n); C.push(k.r, k.g, k.b); } };
  for (const [h, t, r] of city.back) { if (r.length < 3) continue; const G = rise(...r[0]), from = P.length; const wall = tint[t], n = Math.max(1, Math.round(h / 3.2));
    r.forEach((a, i) => { const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .5) return; const nn = [(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l], at = (y, o = 0) => p => [p[0] + nn[0] * o, y, -p[1] + nn[2] * o], quad = (y0, y1) => { const f = at(y0), g = at(y1), m = Math.max(1, Math.round(l / 2.7)) * 2.7, e = y0 < 0 || l < 2 ? -1 : 0, t = e < 0 ? -1 : n - .001; put(f(a), f(b), g(b), nn, wall, [[0, e], [m, e], [m, t]]); put(f(a), g(b), g(a), nn, wall, [[0, e], [m, t], [0, t]]); }; quad(-3, 0); quad(0, h); });
    for (const t of THREE.ShapeUtils.triangulateShape(r.map(q => new THREE.Vector2(...q)), [])) put(...t.map(i => [r[i][0], h, -r[i][1]]), [0, 1, 0], dark); if (G) for (let i = from + 1; i < P.length; i += 3) P[i] += G; }
  return { position: new Float32Array(P), normal: new Float32Array(N), color: new Float32Array(C), aWall: new Float32Array(S) };
}
