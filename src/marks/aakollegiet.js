// Aarhus Kollegiet on Karen Blixens Boulevard in Gellerup: student flats as a chain of brick blocks of different height and colour round an open court, with a tower of eight storeys at the southern corner, small steel balconies, tall panes before the common rooms, and a light frame of steel and timber across the court.
// The outline is OpenStreetMap's. Where one block ends and the next begins along the boulevard was worked out from a round-view picture on Mapillary (jenspeterhansen, 2023); storeys, colours, balconies and panes are judged from it and from six pictures by the builders. By rule: the sides no picture shows, the exact place of each window, planting. There is no aerial photo of it here.
import { C, L, V, face, flat, frame, len, mid, rise, tools } from './kit.js';
import { canvas } from '../art.js';
import { rail } from '../masonry.js';
import { SPLIT } from './plan.js';

const DARK = '#2b3033', STEEL = '#74797b', TIMBER = '#b98f5e', PALE = '#ddd7ca', MID = '#b6a592', TAN = '#c9ae8c', COAL = '#6b6059', GROUND = 3.9, S = 2.95;
export const height = n => GROUND + (n - 1) * S + .6;
export default function* (w, extra) {
  const A = SPLIT[665618128], B = SPLIT[665618129], corner = [-4587, 559.5], z = Math.max(rise(-4578.8, 514.2), rise(...corner), rise(-4594, 610)), t = tools(w, z), { pen } = t;
  // outline, storeys, colour, and the tall panes: number of the wall → [from, to, lowest storey, storeys]; shop: walls with a ground floor of glass
  const LIST = [
    { r: B[0], n: 8, col: MID, glass: { 0: [[.9, 5.5, 3, 2], [8.7, 12.1, 5, 2]], 3: [[1.2, 12.4, 3, 2]] }, shop: [0, 3] },
    { r: B[1], n: 5, col: PALE, glass: { 0: [[8.6, 13.1, 3, 1]], 2: [[4.5, 9, 1, 2]] }, shop: [0, 2] },
    { r: B[2], n: 4, col: COAL, glass: { 0: [[3.6, 10.3, 1, 2], [11.6, 18.3, 1, 2]], 3: [[2, 6.5, 1, 2]] }, shop: [0, 3], deck: 1, wedge: [[-4595.5, 556.3], [-4593.9, 547.5], 4.6] },
    { r: B[3], n: 5, col: PALE, glass: { 3: [[1.2, 14.6, 2, 1]], 1: [[9, 13.6, 2, 2]] }, shop: [1, 3] },
    { r: B[4], n: 4, col: COAL, glass: { 6: [[6, 10.5, 1, 2]], 1: [[3, 7.2, 1, 2]] }, shop: [1] },
    { r: B[5], n: 3, col: PALE, glass: { 1: [[1, 4.2, 1, 1]] }, shop: [], deck: 1, wedge: [[-4641.2, 536], [-4637, 530.3], 3.6] },
    { r: A[0], n: 4, col: TAN, glass: { 0: [[1.5, 6.8, 1, 2]], 2: [[6, 10.6, 1, 2]] }, shop: [0, 2], deck: 1 },
    { r: A[1], n: 5, col: PALE, glass: { 0: [[1.4, 5.8, 3, 2], [8.2, 13.6, 1, 2]], 2: [[7, 12, 1, 2]] }, shop: [0, 2] },
    { r: A[2], n: 5, col: COAL, glass: { 0: [[9.8, 14.6, 2, 1]], 3: [[.4, 2.9, 1, 3]] }, shop: [0] },
    { r: A[3], n: 4, col: MID, glass: { 3: [[3, 8.4, 1, 2]] }, shop: [3], deck: 1 },
    { r: A[4], n: 4, col: COAL, glass: { 0: [[10, 15, 1, 2]], 4: [[2, 6.5, 1, 1]] }, shop: [] },
    { r: A[5], n: 3, col: PALE, glass: { 0: [[12, 17, 1, 2]], 3: [[9, 13.5, 1, 1]] }, shop: [], deck: 1, wedge: [[-4641, 563.2], [-4636.6, 554.6], 4.8] },
  ];
  const off = (p, a, b) => { const l = len(a, b), u = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l)); return len(p, mid(a, b, u)); }, floor = f => f ? GROUND + (f - 1) * S : 0;
  const beside = (o, a, b) => LIST.find(q => q !== o && [.2, .5, .8].every(s => q.r.some((p, i) => off(mid(a, b, s), p, q.r[(i + 1) % q.r.length]) < .6))); // the block on the other side of a wall
  for (const [no, o] of LIST.entries()) { const H = height(o.n), W = C(o.col), lay = L.clinker;
    o.r.forEach((a, i) => { const b = o.r[(i + 1) % o.r.length]; if (len(a, b) < .05) return; const k = t.kit(a, b), by = beside(o, a, b), from = by ? by.n : 0, panes = (!by && o.glass[i] || []).map(([u0, u1, f, m]) => [Math.min(u0, k.L - 1), Math.min(u1, k.L - .5), f, m]).filter(q => q[1] - q[0] > 1.5), shop = !by && o.shop.includes(i);
      if (by && by.n >= o.n) return;
      for (const [u0, u1, f, m] of panes) { const y0 = floor(f) + .3, y1 = floor(f + m) - .25; k.win((u0 + u1) / 2, u1 - u0, y0, y1, { cols: Math.round((u1 - u0) / 1.05), rows: m * 2 - 1, frame: DARK, deep: .16, bar: .07, lit: 2 }); { const q = no % 2, g = Math.round((u1 - u0) / 1.05), e = (u1 - u0) / g, c = u0 + e * ((no * 2 + q * 3 + 1) % g); k.rect(c + .05, c + e - .05, y0 + .08, y1 - .08, -.145, C('#aab5b4'), L.smooth); } }
      if (shop) { const c = Math.max(1, Math.round((k.L - .8) / 4.4)), e = (k.L - .8) / c; for (let j = 0; j < c; j++) k.win(.4 + e * (j + .5), e - .55, .12, GROUND - .55, { cols: Math.round((e - .55) / .95), rows: 1, frame: DARK, deep: .28, bar: .07, lit: (j + no) % 3 ? 2 : 1 }); }
      const c = Math.max(1, Math.floor((k.L - .6) / 3.45)), e = (k.L - .6) / c; for (let f = by ? from : shop ? 1 : 0; f < o.n; f++) for (let j = 0; j < c; j++) { const u = .3 + e * (j + .5), y = floor(f), free = (x0, x1) => !(!no && i === 3 && f > 2 && f < 5 && x1 > 12) /* the name hangs there */ && !panes.some(([u0, u1, g, m]) => f >= g && f < g + m && x0 < u1 + .15 && x1 > u0 - .15); if (k.L < 3) continue;
        if (by) { if ((j + f) % 2 && free(u - .5, u + .5)) k.win(u, .6, y + .3, y + 2.35, { cols: 1, rows: 1, frame: DARK, deep: .2, bar: .06 }); continue; }
        if (free(u - 1.35, u - .6)) k.win(u - .95, .5, y + .12, y + 2.3, { cols: 1, rows: 1, frame: DARK, deep: .2, bar: .06 }); if (!free(u - .2, u + 1.25)) continue; k.win(u + .25, .98, y + .08, y + 2.3, { cols: 1, rows: 1, frame: DARK, deep: .2, bar: .08 }); if (f) { const q = u + .52; t.balcony(k, q, y + .06, 1.62, 1.02, { plate: '#5b6062', col: STEEL, high: 1.08, thick: .17 }); } }
      k.wall([0, k.L, by ? height(by.n) - .3 : -3, H], W, lay); });
    t.top(o.r, H, { col: o.deck ? '#8d877c' : '#5d5f60', lay: o.deck ? L.slab : L.plaster, edge: .1, rim: '#54585a' });
    if (o.deck) { const c = o.r.reduce((s, p) => [s[0] + p[0] / o.r.length, s[1] + p[1] / o.r.length], [0, 0]), q = o.r.map(p => mid(p, c, .035)); rail(t, [...q, q[0]].map(p => [...p, H + .05]), { h: 1.15, step: 1.8, col: STEEL, bars: 5 }); }
    // a dark wedge on the roof terrace: the head of a stair
    if (o.wedge) { const [a, b, wide] = o.wedge, f = frame(a, Math.atan2(b[1] - a[1], b[0] - a[0])), l = len(a, b), P = (u, v, h) => V(f(u, v), z + H + h), Q = C('#3c3b3b'), R = W.map(v => v * .95), h = wide * .5; face(pen, P(0, -h, .1), P(l, -h, 2.9), P(l, h, 2.9), P(0, h, .1), Q, L.metal); face(pen, P(l, -h, 0), P(l, h, 0), P(l, h, 2.9), P(l, -h, 2.9), R, lay); face(pen, P(0, -h, 0), P(l, -h, 0), P(l, -h, 2.9), P(0, -h, .1), R, lay); face(pen, P(l, h, 0), P(0, h, 0), P(0, h, .1), P(l, h, 2.9), R, lay); }
    if (no % 2) yield; }
  // ---------- the name at the corner, reading down ----------
  { const k = t.kit(B[0][3], B[0][0]), tex = canvas(160, 640, (g, W, Hh) => { g.translate(W / 2, Hh / 2); g.rotate(Math.PI / 2); g.fillStyle = '#c9ccc8'; g.font = '500 150px "Avenir Next", Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Kollegiet', 0, 8, 620); }); w.decal(k, tex, k.L - 2.05, k.L - 1.05, 10.7, 14.7, .06, { lamp: .5 }); }
  yield;
  // ---------- the link of glass over the way into the court ----------
  { const s = [-4589.3, 559.25], n = [-4589.5, 564.9], s2 = [-4599.6, 557.2], n2 = [-4600.2, 563.3], H = height(4) - .5, r = [s, n, n2, s2]; for (const [a, b] of [[s, n], [n2, s2]]) { const k = t.kit(a, b); for (let f = 1; f < 4; f++) k.win(k.L / 2, k.L - .5, floor(f) + .25, floor(f + 1) - .45, { cols: 5, rows: 1, frame: DARK, deep: .12, bar: .07, lit: 2 }); k.wall([0, k.L, GROUND - .4, H], C('#3a3f42'), L.metal); } flat(pen, r, z + H, C('#4a4d4f'), L.plaster); t.under(r, GROUND - .4, '#8a8780'); for (const p of [[-4593.5, 561.6], [-4597.5, 560.4]]) { t.ball(p, GROUND - .44, .13, '#f1ead6', L.smooth); extra.lamps.push([...p, z + GROUND - .7]); } }
  // ---------- the frame across the court ----------  posts of steel, laths of timber, one bay with a gable like a house
  { const a = [-4604.5, 561], b = [-4629.5, 550.8], f = frame(a, Math.atan2(b[1] - a[1], b[0] - a[0])), l = len(a, b), n = 6, e = l / n, W = 3, H = 4.3, P = (u, v, h) => { const p = f(u, v); return [...p, h]; }, foot = Math.min(rise(...a), rise(...b)) - z - .3;
    for (let i = 0; i <= n; i++) for (const v of [-W, W]) { const p = f(i * e, v); t.post(p, foot, H, .07, STEEL); t.stop(...p, .14); } for (const v of [-W, W]) { t.bar(P(0, v, H), P(l, v, H), .09, .16, STEEL); for (let i = 0; i < n; i++) { if (i === 2 || i === 3) continue; for (let y = .7; y < H - .3; y += .6) t.bar(P(i * e, v, y), P((i + 1) * e, v, y), .03, .06, TIMBER, L.wood); for (let q = 1; q < 4; q++) t.rod(P((i + q / 4) * e, v, foot), P((i + q / 4) * e, v, H), .018, STEEL, 4); } }
    for (let u = 0; u <= l + .1; u += e / 3) t.bar(P(u, -W - .25, H + .14), P(u, W + .25, H + .14), .07, .15, TIMBER, L.wood); for (let v = -2.2; v <= 2.3; v += 1.1) if (Math.abs(v) > .6) t.bar(P(0, v, H + .25), P(l * .68, v, H + .25), .05, .07, TIMBER, L.wood);
    for (const u of [2 * e, 3 * e]) { t.bar(P(u, -W, H), P(u, 0, H + 2.1), .08, .1, STEEL); t.bar(P(u, W, H), P(u, 0, H + 2.1), .08, .1, STEEL); } for (const [v, h] of [[0, H + 2.1], [-1.5, H + 1.05], [1.5, H + 1.05]]) t.bar(P(2 * e, v, h), P(3 * e, v, h), .07, .09, STEEL); }
  yield;
  // ---------- lawns, tufts and low edges in the court ----------
  const beds = [[-4611, 582.5, 6, 3.4, 2.7], [-4623.5, 576.5, 6.4, 3.2, 2.6], [-4611.5, 571, 4.6, 2.7, .3], [-4621.5, 547.5, 3.6, 2.2, .4], [-4607, 541.5, 5.6, 3, 1.75], [-4615.5, 535.5, 5.2, 2.6, .25]], tufts = [];
  for (const [x, y, a, b, h] of beds) { const c = Math.cos(h), s = Math.sin(h), at = (r, g) => { const u = a * r * Math.cos(g), v = b * r * Math.sin(g); return [x + u * c - v * s, y + u * s + v * c]; }; t.drape((g, r) => at(1 - r * .999, g * 2 * Math.PI), 20, 2, '#587a35', L.grass, .2); for (let i = 0; i < 20; i++) { const p = at(1, i / 20 * 2 * Math.PI), q = at(1, (i + 1) / 20 * 2 * Math.PI); t.bar([...p, rise(...p) - z + .16], [...q, rise(...q) - z + .16], .14, .16, '#9d9a92', L.plaster); } for (let i = 0; i < 9; i++) { const p = at(.45 + .4 * ((i * .618) % 1), i * 2.4); tufts.push([p[0], p[1], i, .5 + .25 * (i % 3)]); } }
  t.reeds(tufts.map(([x, y, a, s]) => [x, y, a, s]), .15, 260, true);
  for (const [x, y] of [[-4605.8, 585], [-4629, 581], [-4602, 548], [-4618.5, 527.5], [-4633, 566]]) { const g = rise(x, y) - z; t.post([x, y], g, g + 3.6, .055, DARK, L.metal, .045); t.slabOf(t.circle([x, y], .24, 10), g + 3.55, g + 3.68, DARK, L.metal); t.under(t.circle([x, y], .2, 10), g + 3.54, '#f1e6cc', L.smooth); extra.lamps.push([x, y, z + g + 3.3]); t.stop(x, y, .12); }
}
