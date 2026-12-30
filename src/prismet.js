// Prismet on Silkeborgvej: two prisms of blue-green mirror glass on either side of a dark slab, their glass roofs falling away from it, and a long low house of red brick at its foot.
// Outlines are OpenStreetMap's. The height of the slab too; how far the roofs fall was measured from the aerial photo. Storeys, bays, bands of windows and colours are judged from three pictures the user gave. By rule: the northern side of the low house west of the tower, the door, what stands on the roofs. The tenant's sign is left out.
import { workshop } from './workshop.js';
import { Kit, face, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, beam, column, flat, rnd } from './shapes.js';
import { MIRROR, paneMesh } from './rooms.js';
import { rise } from './levels.js';

const BRICK = hex('#a4553a'), BAR = hex('#39474c'), FIN = hex('#7c858a'), BLACK = hex('#15181a'), COPING = hex('#3b3e40'), FELT = hex('#2c2d2e'), STEEL = hex('#a5acaf'), FRAME = hex('#23282b'), WHITE = hex('#d3d6d6');
// from the foot (4.73 m above the sea of the map) up; S: a storey, of which GLASS is the tall pane and the rest a strip in front of the floor
const FOOT = 4.73, TOP = FOOT + 63, S = 3.5, GLASS = 2.62, BAY = 2.95;
// the two prisms: sides from the slab round to the slab again, how steeply the roof falls, and where the glass begins
const P0 = [-904.18, 166.91], P1 = [-933.74, 184.26], Q0 = [-902.99, 168.95], Q1 = [-932.55, 186.28], SOUTH = [-926.05, 161.16], NORTH = [[-905.37, 178.02], [-923.82, 188.59]];
const N = [.5062, .8624], from = (o, p) => Math.abs((p[0] - o[0]) * N[0] + (p[1] - o[1]) * N[1]);
// the low house, from the tower to the west: height of the roof above the map's zero, height of its floor, outline
const LOW = [
  { top: 18.88, g: 4.9, r: [[-944.62, 198.54], [-944, 193.33], [-932.55, 186.28], [-923.82, 188.59], [-905.37, 178.02], [-902.99, 168.95], [-901.02, 167.64], [-885.55, 171.96], [-941.55, 203.52]] },
  { top: 17.35, g: 5.6, r: [[-957.88, 205.85], [-944.62, 198.54], [-941.55, 203.52], [-955.02, 211.13]] },
  { top: 17.02, g: 7.7, r: [[-955.02, 211.13], [-1005.44, 241.31], [-1001.17, 225.29], [-967.1, 205.71], [-964.25, 203.98], [-957.88, 205.85]] },
];

export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen, kit, block, group } = shop, coated = [], tower = (a, b) => new Kit(pen, a, b, coated);

  // ---------- the glass ----------
  // one face from a to b, its upper edge a slanting line from za to zb; what the edge cuts through is glass without a room behind it
  const curtain = (a, b, z0, za, zb) => {
    const k = tower(a, b), n = Math.max(1, Math.round(k.L / BAY)), w = k.L / n, lid = u => za + (zb - za) * u / k.L, high = Math.max(za, zb);
    const cell = (u0, u1, v0, v1, room) => { const l0 = lid(u0), l1 = lid(u1); if (Math.max(l0, l1) <= v0 + .02) return; if (Math.min(l0, l1) >= v1) { if (room) return k.pane(u0, u1, v0, v1, 0, 1); coated.push([k.at(u0, v0), k.at(u1, v0), k.at(u1, v1), k.at(u0, v1), k.N, .3, [0, 0], MIRROR]); return; }
      const out = [], c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; c.forEach((p, i) => { const q = c[(i + 1) % 4], dp = lid(p[0]) - p[1], dq = lid(q[0]) - q[1]; if (dp >= 0) out.push(p); if (dp * dq < 0) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
      for (let i = 1; i < out.length - 1; i++) coated.push([k.at(...out[0]), k.at(...out[i]), k.at(...out[i + 1]), k.at(...out[i + 1]), k.N, .3, [0, 0], MIRROR]); };
    for (let f = Math.floor((z0 - FOOT) / S); FOOT + f * S < high; f++) { const z = FOOT + f * S; for (let i = 0; i < n; i++) { cell(i * w, (i + 1) * w, Math.max(z, z0), z + S - GLASS, 0); cell(i * w, (i + 1) * w, z + S - GLASS, z + S, 1); }
      for (const v of [z, z + S - GLASS]) if (v > z0) { const far = za === zb ? k.L : (v - za) / (zb - za) * k.L, u0 = zb > za ? Math.max(0, far) : 0, u1 = zb < za ? Math.min(k.L, far) : k.L; if (u1 > u0 + .1) k.box(u0, u1, v - .035, v + .035, -.02, .07, BAR, L.metal); } }
    for (let i = 0; i <= n; i++) { const u = Math.min(k.L - .03, Math.max(.03, i * w)); k.box(u - .035, u + .035, z0, lid(u), -.02, .09, BAR, L.metal); }
    beam(pen, [...a, za], [...b, zb], .16, .16, BAR, L.metal);
  };
  // a sloping roof of glass over an outline, with a grid that follows it
  const lean = (ring, o, fall) => { const z = p => TOP - from(o, p) * fall, run = Math.hypot(1, fall), n = [N[0] * Math.sign((ring[1][0] - o[0]) * N[0] + (ring[1][1] - o[1]) * N[1]) * fall / run, 1 / run, 0]; n[2] = -N[1] * Math.sign(n[0]) * fall / run;
    for (let i = 1; i < ring.length - 1; i++) coated.push([V(ring[0], z(ring[0])), V(ring[i], z(ring[i])), V(ring[i + 1], z(ring[i + 1])), V(ring[i + 1], z(ring[i + 1])), n, .3, [0, 0], MIRROR]);
    const e = [N[1], -N[0]], lines = (d, step) => { const v = p => p[0] * d[0] + p[1] * d[1], all = ring.map(v), lo = Math.min(...all), hi = Math.max(...all); for (let s = lo + step; s < hi - .3; s += step) { const hit = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = v(p) - s, b = v(q) - s; if (a * b < 0) { const t = a / (a - b); hit.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); if (hit.length === 2) beam(pen, [...hit[0], z(hit[0]) + .02], [...hit[1], z(hit[1]) + .02], .08, .1, BAR, L.metal); } };
    lines(e, BAY); lines(N, 2.4); };
  const drop = 17 / from(P0, SOUTH), ease = 4.4 / from(Q0, NORTH[0]), podium = LOW[0].top - .4, low = rise(...SOUTH) - .4, zs = TOP - 17, zn = TOP - 4.4;
  curtain(P1, SOUTH, low, TOP, zs); curtain(SOUTH, P0, low, zs, TOP); lean([P0, P1, SOUTH], P0, drop); yield;
  curtain(Q0, NORTH[0], podium, TOP, zn); curtain(NORTH[0], NORTH[1], podium, zn, zn); curtain(NORTH[1], Q1, podium, zn, TOP); lean([Q1, Q0, ...NORTH], Q0, ease); yield;

  // ---------- the slab ----------  dark, set back at both ends between grey fins
  { const a0 = [-905.7, 167.79], a1 = [-904.51, 169.83], b1 = [-931.39, 185.61], b0 = [-932.58, 183.59], top = TOP + .5, z0 = low; for (const [p, q] of [[a0, a1], [b1, b0]]) { const k = kit(p, q); k.rect(0, k.L, z0, top, 0, BLACK, L.metal); for (let z = FOOT + S; z < top; z += S) k.box(0, k.L, z - .3, z, 0, .12, BLACK, L.metal); }
    for (const [p, q] of [[a1, b1], [b0, a0]]) kit(p, q).rect(0, Math.hypot(p[0] - q[0], p[1] - q[1]), TOP - 1, top, 0, BLACK, L.metal); flat(pen, [a0, a1, b1, b0], top, FELT, L.slab);
    // the prisms' flanks in the slots, and the fins along their edges
    for (const [p, q] of [[P0, a0], [a1, Q0], [Q1, b1], [b0, P1]]) { const k = kit(p, q); k.rect(0, k.L, z0, TOP, 0, BLACK, L.metal); }
    for (const p of [P0, P1, Q0, Q1]) pen.box([p[0], z0, -p[1]], [N[1], N[0]], [N[0], -N[1]], .5, TOP + .5 - z0, .14, FIN, L.metal, 0);
    for (const [t, l, h] of [[.2, 2.2, 1], [.42, 3.4, 1.5], [.7, 2, .8]]) pen.box([a0[0] + (b1[0] - a0[0]) * t, top, -(a0[1] + (b1[1] - a0[1]) * t)], [N[1], N[0]], [N[0], -N[1]], l, h, 1.3, STEEL, L.metal, 0); }

  // ---------- the low house ----------  brick with dark windows in bands
  const bands = (a, b, top, rows, groups, slot) => { const k = kit(a, b), hole = (u0, u1, v0, v1, step) => { k.holes.push([[[u0, v0], [u1, v0], [u1, v1], [u0, v1]], .2]); const n = Math.max(1, Math.round((u1 - u0) / step)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) k.pane(u0 + i * w, u0 + (i + 1) * w, v0, v1, -.18, 1); for (let i = 0; i <= n; i++) { const u = u0 + i * w; k.box(Math.max(u0, u - .04), Math.min(u1, u + .04), v0, v1, -.18, -.1, FRAME, L.metal); } for (const v of [v0, v1 - .07]) k.box(u0, u1, v, v + .07, -.18, -.1, FRAME, L.metal); };
    for (const [z, h, small] of rows) { if (z + h > top - .5) continue; for (const [u0, u1] of groups) { if (u1 > k.L - .3) continue; if (rise(...k.plan((u0 + u1) / 2)) > z - .35) continue; if (small) { for (let u = u0 + .4; u < u1 - .7; u += 1.9) hole(u, u + .8, z, z + h, .8); } else hole(u0, u1, z, z + h, 1.35); } }
    if (slot) { hole(...slot, 1.5); for (let z = slot[2] + 1.5; z < slot[3] - .4; z += 1.65) k.box(slot[0], slot[1], z, z + .08, -.18, -.08, FRAME, L.metal); }
    k.wall([0, k.L, Math.min(rise(...a), rise(...b)) - .6, top], BRICK, L.brick); k.box(0, k.L, top - .02, top + .14, -.35, .06, COPING, L.metal); return k; };
  const evenly = (l, w, gap, first = 1.6) => { const o = []; for (let u = first; u + w < l - 1; u += w + gap) o.push([u, u + w]); return o; };
  { const [A, B, C] = LOW, r = A.r, rows = [[A.g + .5, 1, 1], [A.g + 3.3, 1.75], [A.g + 6.6, 1.65], [A.g + 9.75, 1.6]];
    bands(r[7], r[8], A.top, rows, [[3.6, 9], [9.9, 15.6], [16.5, 21.5], ...evenly(64.3, 5, .9, 28.2)], [22.7, 27.1, A.g + .4, A.g + 11.35]); bands(r[6], r[7], A.top, rows.slice(1), evenly(16, 5, .9)); bands(r[5], r[6], A.top, [], []); bands(r[0], r[1], A.top, rows.slice(1), [[.8, 4.4]]); bands(r[1], r[2], A.top, rows.slice(1), evenly(13.4, 4.6, .9)); yield;
    // two storeys west of there, higher up the slope
    const up = [[C.g + 1, 1.7], [C.g + 5.3, 1.6]], k2 = bands(B.r[2], B.r[3], B.top, up, evenly(15.5, 5.6, .9)); bands(B.r[0], B.r[1], B.top, up, evenly(15.1, 5.4, .9)); bands(C.r[0], C.r[1], C.top, up, evenly(58.8, 5.4, .9)); bands(C.r[1], C.r[2], C.top, [[C.g + 2.6, 1.2]], [[9, 10.4]]); const yard = bands(C.r[2], C.r[3], C.top, up, evenly(39.3, 5.2, 1.1, 2.2)); bands(C.r[3], C.r[4], C.top, [], []); bands(C.r[4], C.r[5], C.top, up, [[.9, 5.6]]);
    for (const [p, q, z, t] of [[r[8], r[0], B.top, A.top], [B.r[3], B.r[0], C.top, B.top]]) { const k = kit(p, q); k.rect(0, k.L, z - .5, t, 0, BRICK, L.brick); k.box(0, k.L, t - .02, t + .14, -.35, .06, COPING, L.metal); }
    for (const { r, top } of LOW) flat(pen, r, top - .02, FELT, L.asphalt);
    for (const [x, y, w, d] of [[-951, 204.6, 3.4, 2.6], [-975, 217, 5.6, 2.8], [-988, 225, 3.2, 2.4]]) pen.box([x, B.top - .4, -y], [N[1], N[0]], [N[0], -N[1]], w, 1.9, d, WHITE, L.metal, 0);
    // a dark porch over the way in from the yard, and a small roof of glass and steel at the foot of the tower
    { const u = yard.L - 6.5, z = rise(...yard.plan(u + 2, 1)) + 2.9; yard.box(u, u + 5, z, z + .28, 0, 2.6, FRAME, L.metal); yard.box(u + 1.5, u + 3.5, z - 2.9, z - .4, 0, .06, FRAME, L.metal); for (const q of [u + .2, u + 4.8]) { const p = yard.plan(q, 2.4); column(pen, p, z - 3.2, z, .07, FRAME, L.metal, .07, 8); block.push([...p, .12]); } }
    { const k = kit(P1, SOUTH), u = 6, z = rise(...k.plan(u + 3, 1)) + 3; for (const q of [u, u + 2.5, u + 5]) { const p = k.plan(q, 2.3); beam(pen, [...k.plan(q, .1), z + .5], [...p, z], .09, .14, STEEL, L.metal); column(pen, p, z - 3.3, z, .055, STEEL, L.metal, .055, 8); block.push([...p, .12]); } k.box(u, u + 5, z - .02, z + .1, 2.24, 2.36, STEEL, L.metal); coated.push([k.at(u, z + .06, 2.3), k.at(u + 5, z + .06, 2.3), k.at(u + 5, z + .56, .1), k.at(u, z + .56, .1), [k.N[0] * .22, .97, k.N[2] * .22], .3, [0, 0], MIRROR]);
      for (const q of [u + 1.2, u + 2.5, u + 3.8]) k.box(q - .05, q + .05, z - 3, z - .5, .02, .14, STEEL, L.metal); k.box(u + 1.2, u + 3.8, z - .55, z - .45, .02, .14, STEEL, L.metal); } }
  group.add(paneMesh(coated, [.28, .49, .46, .5])); // the coating takes red out of all it mirrors and all that shines through
  yield { ...shop.finish(mat, 64), lamps: [] };
}
