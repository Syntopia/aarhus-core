// Grundfos Kollegiet on Aarhus Ø (CUBO, 2012): twelve storeys of rooms behind upright strips of different panels: dark concrete with a pattern of pale dots, pale concrete, white pierced metal, gold metal. The strips end at different heights.
// Outline, height and storeys are OpenStreetMap's. The strips, their colours and windows are judged from nine open pictures; the pattern of dots is our own drawing. By rule: the order of the strips on the two sides no picture shows, the benches' places. The firm's mark is left out.
import * as THREE from 'three';
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { frame, rect, rnd, tools } from './marks/kit.js';
import { canvas, text } from './art.js';

const DARK = hex('#54565a'), PALE = hex('#b4b4af'), GREY = hex('#93959a'), WHITE = hex('#d6d7d2'), GOLD = hex('#ad7132'), FRAME = '#2c2e2f';
const KINDS = { dots: [DARK, L.smooth, FRAME], pale: [PALE, L.plaster, FRAME], grey: [GREY, L.plaster, FRAME], white: [WHITE, L.metal, '#e6e6e1'], gold: [GOLD, L.metal, '#8f5c28'], glass: [DARK, L.metal, FRAME] };
// each side from its left corner: [metres, kind, how far above the roof, windows on every storey (0: a tall strip of glass)]
const SIDES = [
  [[4.6, 'grey', 0, 2], [2.8, 'gold', .5, 1], [4.7, 'dots', 1.7, 2], [3.6, 'white', .3, 1], [1.6, 'glass', 2.6, 0], [5.6, 'pale', 2.1, 2]],
  [[4.9, 'pale', 2.1, 1], [4.2, 'white', .4, 2], [4.5, 'dots', 1.4, 2], [3, 'grey', 0, 1], [2.6, 'gold', .8, 1], [4.6, 'pale', .2, 2]],
  [[4.4, 'pale', .2, 1], [4.6, 'dots', 1.6, 2], [2.8, 'gold', .4, 1], [1.6, 'glass', 2.4, 0], [4.4, 'white', .4, 2], [4.9, 'grey', 1.2, 2]],
  [[4.8, 'grey', 1.2, 2], [4.4, 'dots', .2, 2], [3.8, 'white', 1.5, 1], [2.6, 'gold', .5, 1], [4.4, 'dots', 1.8, 2], [3.2, 'grey', 0, 1]]];
const H = 44.5, STOREY = 3.55, FOOT = 1.05;
export function* build(city, mat, night) {
  const shop = workshop(city, night), t = tools(shop, 0), f = frame([1013.62, 999.1], Math.atan2(982.7 - 999.1, 1029.3 - 1013.6)), W = 22.7, D = 23.75, r = rect(f, 0, W, 0, D);
  // dots 7.5 cm apart, left out along branching lines; one piece is 3 m wide and one storey high, and fits its neighbours
  const n = 40, m = 48, tex = canvas(n * 9, m * 9, g => { g.fillStyle = '#4d4f53'; g.fillRect(0, 0, n * 9, m * 9); g.fillStyle = '#d5d6d1'; const T = 2 * Math.PI; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = i / n * T, y = j / m * T, a = Math.sin(x * 2 + y + 1.3 * Math.sin(y * 2 + x)), b = Math.sin(x - y * 2 + 1.1 * Math.sin(x * 3 + .6) + 2), c = Math.sin(x * 3 + y * 3 + Math.sin(x * 2 - y)); if (Math.min(Math.abs(a), Math.abs(b) * 1.2, Math.abs(c) * 1.5) < .24 || rnd(i, j) < .09) continue; g.beginPath(); g.arc(i * 9 + 4.5, j * 9 + 4.5, 3.5, 0, T); g.fill(); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; const pos = [], nor = [], uv = [], idx = [];
  const dotted = (k, u0, u1, v0, v1) => { const i = pos.length / 3; for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) { pos.push(...k.at(u, v, .02)); nor.push(...k.N); uv.push(u / 3, v / 3.6); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  let side = 0; for (const list of SIDES) { const k = t.kit(r[side], r[(side + 1) % 4]), sum = list.reduce((s, q) => s + q[0], 0); let u0 = 0;
    list.forEach(([w0, kind, up, wins], j) => { const u1 = u0 + w0 * k.L / sum, [col, lay, fr] = KINDS[kind], top = H + up, w = u1 - u0, holes = [];
      if (kind === 'glass') { for (let s = 0; s < 12; s++) { k.win((u0 + u1) / 2, w - .3, FOOT + s * STOREY - .55, FOOT + s * STOREY + 2.75, { cols: 1, rows: 2, frame: fr, deep: .3, bar: .06 }); } if (side === 0 || side === 2) { k.box(u0 - .4, u1 + .4, 3.2, 3.4, 0, 1.3, DARK, L.metal); } }
      else for (let s = 0; s < 12; s++) for (let i = 0; i < wins; i++) { const ww = wins === 1 ? Math.min(2, w - .8) : 1, u = u0 + w * (i + .5) / wins + (kind === 'white' && wins === 2 ? (s % 2 ? .25 : -.25) : 0), y = FOOT + s * STOREY; k.win(u, ww, y, y + 1.65, { cols: ww > 1.3 ? 2 : 1, rows: 1, frame: fr, deep: .24, bar: .07 }); if (kind === 'dots') holes.push([u - ww / 2, u + ww / 2, y, y + 1.65]); }
      k.wall([u0, u1, 0, top], col, lay); k.box(u0, u1, H - .3, top - .01, -1.3, -.012, col.map(v => v * .9), lay);
      for (let s = 1; s <= 12; s++) { const y = FOOT - .75 + s * STOREY; if (y < top) k.box(u0, u1, y - .02, y + .015, 0, .012, col.map(v => v * .55), L.smooth); } k.box(u0, u0 + .03, 0, top, 0, .022, col.map(v => v * .5), L.smooth);
      if (kind === 'dots') { const ys = [0, ...holes.filter((_, i) => i % wins === 0).flatMap(h => [h[2], h[3]]), top], us = [u0 + .03, ...holes.slice(0, wins).flatMap(h => [h[0], h[1]]), u1]; for (let a = 0; a + 1 < ys.length; a++) { if (a % 2 === 0) dotted(k, us[0], us.at(-1), ys[a], ys[a + 1]); else for (let b = 0; b + 1 < us.length; b += 2) dotted(k, us[b], us[b + 1], ys[a], ys[a + 1]); } }
      if (side === 0 && j === 5 || side === 1 && j === 0) { const L0 = 13, q = shop.decal(k, text('GRUNDFOS KOLLEGIET', '#26282a', '700 110px Avenir Next, Helvetica, sans-serif'), side ? u0 + .75 - L0 / 2 : u0 + .7 - L0 / 2, side ? u0 + .75 + L0 / 2 : u0 + .7 + L0 / 2, 35.3, 36.5, .035); q.rotateZ(-Math.PI / 2); }
      u0 = u1; }); side++; yield; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const q = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: .85 })); q.name = 'dots'; q.receiveShadow = true; shop.group.add(q);
  // the roof: a skylight over the inner stairwell, plant and terraces, from the aerial photo
  t.top(r, H, { col: '#55585a', edge: 0 }); t.slabOf(rect(f, 7.6, 13.8, 9.2, 17), H, H + .7, '#8b9092', L.metal); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) t.slabOf(rect(f, 7.8 + i * 1.5, 9.1 + i * 1.5, 9.4 + j * 1.26, 10.5 + j * 1.26), H + .7, H + .78, '#2f4664', L.smooth); for (const [a, b, c, d, h] of [[2.5, 6, 3, 8, 1.6], [15.5, 20, 3, 7, 1.9], [16, 19.6, 15, 20.5, 1.4]]) t.slabOf(rect(f, a, b, c, d), H, H + h, '#7e8385', L.metal);
  // long benches of dark red boards on the paving outside
  for (let i = 0; i < 5; i++) { const u = 1 + i * 4.5, v = -4.4 - (i % 2) * .9; for (let b = 0; b < 4; b++) t.slabOf(rect(f, u, u + 3.9, v + b * .17, v + b * .17 + .13), .47, .53, '#7d3a2c', L.wood); for (const x of [.4, 3.3]) t.slabOf(rect(f, u + x, u + x + .12, v + .05, v + .6), .12, .47, '#3a3c3d', L.metal); for (let x = .5; x < 3.9; x += .75) t.stop(...f(u + x, v + .32), .34); }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
