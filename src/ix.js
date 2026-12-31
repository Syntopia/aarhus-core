// Institut for (X) behind Godsbanen: a village of old containers and home-made huts on the ground of the goods yard, with a pond, a place to skate, strings of lamps between poles, and the car park P-hus Nord behind it.
// Every outline, the pond, the boardwalk, the paths and the concrete to skate on are OpenStreetMap's. Which container has which colour, what stands on top of what, and the tower are judged from five pictures the user gave and panoramas on Mapillary (tryl, January 2020; beer119, 2025; CC BY-SA), all for reference only; people here build all the time, so some of it has surely changed. By rule: most windows and doors, tubs, planks, where the poles stand, the back of the car park. The masks and tags are our own.
import * as THREE from 'three';
import { yard } from './yard.js';
import { graffiti } from './graffiti.js';
import { workshop } from './workshop.js';
import { face, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { V, flat, rnd } from './shapes.js';
import { ccw, frame, grow, inside, rect, tools } from './marks/kit.js';
import { rail } from './masonry.js';
import { growth } from './hedge.js';
import { leafOf } from './trees.js';

const N = 1009323000, O = 1029405000, G = .1, BOX = 2.62;
const RUST = '#8a4a34', RED = '#a13a2c', BLUE = '#2f5f93', SKY = '#7fb0c4', YELLOW = '#d9b22e', PINK = '#d2488c', PURPLE = '#65447f', GREEN = '#2f6a45', DARK = '#2b2f31', CREAM = '#d8cfae', WHITE = '#d9d9d2', ORANGE = '#cf6a28', TEAL = '#3f8f8c', GREY = '#7d8587', TIMBER = '#8d7a62', PINE = '#b98d55', OLD = '#7b7266', STEEL = '#8f979a';
// what stands on each outline: colour, and what else it has. steel (nothing said), wood or plaster; up: what stands on top [colour, from and to along the house, from and to across it, kind], in shares of its half length and width; rail: a terrace on the roof; deck: a floor of planks before it, on that side
const HOUSES = {
  [N + 584]: { c: DARK, up: [[TIMBER, -1.05, .45, -1.15, 1.15, 'wood', { wide: 1, porch: 1 }]], rail: 1 }, [N + 585]: { c: TEAL, up: [[BLUE, -1, 1, -1, 1]] }, [N + 586]: { c: RED }, [N + 587]: { c: YELLOW, up: [[RED, -1, .9, -1, 1]] }, [N + 588]: { c: GREY, up: [[PURPLE, -.6, .75, -1, 1]] }, [N + 589]: { c: GREEN }, [N + 590]: { c: SKY }, [N + 591]: { c: DARK, wood: 1, deck: 1 },
  [N + 592]: { c: '#4a6078', up: [[YELLOW, -.95, .8, -1, 1]], stair: 1 }, [N + 593]: { c: PINK, rail: 'white', sign: 'SKATE' }, [N + 594]: { c: WHITE, plaster: 1, stripes: 1, porch: 1 }, [N + 595]: { c: '#1f5a3c', up: [[DARK, -1, 1, -1, 1, 0, { big: 1, sign: 'OUT OF|OFFICE' }]], awning: 1, over: 1 },
  [N + 598]: { c: DARK, trim: YELLOW, rail: 1 }, [N + 599]: { c: GREY, wood: 1 }, [N + 600]: { c: PINE, wood: 1 }, [N + 601]: { c: RUST }, [N + 602]: { c: WHITE, glass: 1, up: [[GREEN, -1.05, 1.25, -1.1, 1.1]] }, [N + 603]: { c: ORANGE }, [N + 604]: { c: RED, rail: 1 }, [N + 605]: { c: SKY }, [N + 606]: { c: PURPLE }, [N + 607]: { c: CREAM },
  [N + 608]: { c: YELLOW, lid: GREEN }, [N + 609]: { c: RUST, tall: 4.3, shed: 1 }, [N + 610]: { c: PINK }, [N + 611]: { c: ORANGE, deck: 1 }, [N + 612]: { c: SKY, up: [['#56707f', -.8, 1.2, -1, 1, 0, { big: 1 }]], stair: 1 }, [N + 613]: { c: YELLOW, deck: 1 }, [N + 614]: { c: WHITE },
  [N + 615]: { c: TIMBER, wood: 1, tall: 2.9, up: [[TIMBER, -.95, .95, -.75, 1, 'wood', { wide: 1 }]], rail: 1, stair: 1 }, [N + 616]: { c: '#a9b48c', plaster: 1, tall: 5.6, ivy: 1, flag: 1, sign: 'MENNESKE|FREMFOR|PROFIT.' }, [N + 617]: { c: PINE, wood: 1, up: [[OLD, -.55, .75, -.8, .8, 'wood', { wide: 1, gable: 1 }]], rail: 1, deck: 1 }, [N + 619]: { c: OLD, wood: 1, up: [[OLD, -.9, .8, -1, .8, 'wood', { wide: 1 }]], deck: 1 },
  [N + 624]: { c: BLUE, ends: PINK, crown: 1 }, 915644682: { c: DARK, big: 1 }, 369650858: { c: OLD, wood: 1 },
  [O + 20]: { c: CREAM, deck: 1 }, [O + 21]: { c: '#3a4a3a', porch: 1 }, [O + 22]: { c: SKY, deck: 1 }, [O + 23]: { c: '#3b464d', wood: 1, tall: 3.2, big: 1, up: [[PINE, -.3, .95, -.9, .75, 'wood', { wide: 1 }]], rail: 'wood', deck: 1 }, [O + 26]: { c: GREY, up: [[SKY, -.9, .2, -.8, .8]] },
  1432564342: { c: DARK, wood: 1, tall: 4.9, sign: '(X) MARKS|the|SPOT!', chalk: 1, up: [[TEAL, -.7, .6, -.9, .7]], rail: 'wood' },
};
const RAILS = [[[-1044.2, -536.3], [-1036, -531.3]], [[-1021, -521.6], [-1013.4, -513.5], [-998.3, -494], [-983.2, -474.4], [-977.8, -467.4], [-966.3, -452.4], [-948.4, -429]], [[-942.4, -418.6], [-939.5, -412.9], [-932.2, -404.4], [-924.9, -397.2], [-920.4, -392.1]]];
const POLES = [[-1040, -526], [-1022, -508.5], [-1003, -487], [-990, -470.5], [-973, -455], [-955.5, -437], [-934.5, -423], [-934, -403.5], [-917, -399], [-908, -416], [-918.5, -431.5], [-934.3, -454.5], [-951, -457.5], [-960.5, -478.2], [-950, -489], [-977, -499.5]], STRINGS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [6, 9], [10, 11], [11, 12], [12, 4], [12, 13], [13, 14], [13, 3], [3, 15], [15, 14]];
const TABLES = [[-945.4, -404.6], [-951.1, -406.2], [-966.2, -446.7], [-944.9, -413.3], [-956.55, -411.3], [-932.5, -407.4], [-938, -408.4], [-995, -481], [-988, -494], [-1014, -506.5], [-1046.5, -533.5]];

export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen, block } = shop, t = tools(shop, 0), extra = { night, moving: [], lamps: [] }, green = [], outlines = Object.keys(HOUSES).map(id => [+id, shop.B(+id)?.r[0]]).filter(q => q[1]).map(([id, r]) => [id, ccw(r)]), taken = (x, y, id) => outlines.some(q => q[0] !== id && inside(x, y, q[1]));
  const frameOf = r => { let b = [0]; r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > b[0]) b = [l, Math.atan2(q[1] - p[1], q[0] - p[0])]; }); const g = frame(r[0], b[1]), l = r.map(p => g.to(...p)), U = l.map(p => p[0]), W = l.map(p => p[1]), f = frame(g((Math.min(...U) + Math.max(...U)) / 2, (Math.min(...W) + Math.max(...W)) / 2), b[1]); return { f, hu: (Math.max(...U) - Math.min(...U)) / 2, hv: (Math.max(...W) - Math.min(...W)) / 2 }; };
  const shade = (c, k) => c.map(v => Math.min(255, v * k));
  const pane = (k, u, w, y0, y1, fr = WHITE, cols = 1, o = 0) => { const F = hex(fr); k.pane(u - w / 2, u + w / 2, y0, y1, o + .05, 1); for (const [a, b, c, d] of [[u - w / 2 - .07, u + w / 2 + .07, y0 - .07, y0], [u - w / 2 - .07, u + w / 2 + .07, y1, y1 + .07], [u - w / 2 - .07, u - w / 2, y0, y1], [u + w / 2, u + w / 2 + .07, y0, y1]]) k.box(a, b, c, d, o - .03, o + .1, F, L.smooth); for (let i = 1; i < cols; i++) { const x = u - w / 2 + w * i / cols; k.box(x - .03, x + .03, y0, y1, o, o + .08, F, L.smooth); } };
  const door = (k, u, y, col, glass) => { k.box(u - .5, u + .5, y + .05, y + 2.15, -.02, .06, hex(col), L.smooth); if (glass) { k.pane(u - .36, u + .36, y + .95, y + 2, .075, 1); k.box(u - .36, u + .36, y + 1.45, y + 1.5, .06, .09, hex(col), L.smooth); } k.box(u + .36, u + .42, y + 1, y + 1.12, .06, .12, hex(STEEL), L.metal); };
  const lines = (k, s, u, y, h, ink = '#eceae2', o = .09, font = '700 120px "Avenir Next Condensed",Futura,Arial') => s.split('|').forEach((q, i) => t.text(k, q, u, y - i * h * 1.12, h, { ink, o, font }));
  const paint = graffiti(shop.group, 'Institut for X'), walls = [];
  // One storey: walls folded like those of a container, or of boards or plaster. blank(wall) says where another one stands against it
  const storey = (r, y, h, c, { id = 0, kind = '', seed = 1, big = 0, wide = 0, glass = 0, ends, lid, trim, blank = () => false, few = 0, open = 1 } = {}) => {
    const C = hex(c), long = Math.max(...r.map((p, i) => Math.hypot(r[(i + 1) % r.length][0] - p[0], r[(i + 1) % r.length][1] - p[1]))); let doors = 0, nth = 0;
    t.round(r, (k, i) => {
      const e = k.L < long * .72, w = ends && e ? hex(ends) : C, off = blank(k), q = rnd(seed * 3.7 + i, i * 1.3 + seed), T = hex(trim || c), y1 = y + h;
      if (kind === 'wood') { k.rect(0, k.L, y, y1, 0, w, L.wood); k.box(-.03, k.L + .03, y1 - .16, y1 + .03, -.1, .1, shade(w, .6), L.wood); }
      else if (kind === 'plaster') { k.rect(0, k.L, y, y1, 0, w, L.plaster); k.box(-.03, k.L + .03, y1 - .2, y1 + .04, -.1, .12, hex(DARK), L.metal); }
      else { // folds .3 m apart, deeper than they are on the real thing by a hair so that they still show some way off
        const m = Math.max(1, Math.round((k.L - .2) / .31)), s = (k.L - .2) / m, a = y + .14, b = y1 - .1; for (let j = 0; j < m; j++) { const u = .1 + j * s, P = [[0, 0], [.3, 0], [.45, -.045], [.85, -.045], [1, 0]]; for (let n = 0; n < 4; n++) { const [p, o] = P[n], [p2, o2] = P[n + 1]; face(pen, k.at(u + p * s, a, o), k.at(u + p2 * s, a, o2), k.at(u + p2 * s, b, o2), k.at(u + p * s, b, o), w, L.metal); } }
        k.box(.012, k.L - .012, y + .004, y + .15, -.07, .02, shade(T, .92), L.metal); k.box(.012, k.L - .012, y1 - .12, y1 - .004, -.07, .02, shade(T, .96), L.metal); for (const u of [0, k.L - .13]) k.box(u, u + .13, y, y1, -.08, .025, T, L.metal);
      }
      if (off || k.L < 1.8 || !open) return; const fr = kind === 'wood' ? [WHITE, DARK, '#6d5a45'][seed % 3] : [WHITE, DARK][seed % 2];
      if (glass && !e && !nth++) { const n = Math.round((k.L - .6) / 1.2), s = (k.L - .6) / n; for (let j = 0; j < n; j++) pane(k, .3 + s * (j + .5), s - .16, y + .25, y + h - .3, WHITE); return; }
      if (e) { if (big || wide || q < .4) pane(k, k.L / 2, Math.min(k.L - .7, big ? 1.5 : wide ? 1.7 : 1.1), y + (wide ? .7 : .95), y + 2.05, fr, wide ? 2 : 1); else if (!kind) { for (const u of [.16, .36, .64, .84]) k.box(k.L * u - .02, k.L * u + .02, y + .1, y + h - .08, .02, .06, hex(STEEL), L.metal); k.box(k.L / 2 - .02, k.L / 2 + .02, y + .14, y + h - .1, 0, .03, shade(w, .5), L.metal); } return; }
      const n = Math.max(1, Math.floor(k.L / 2.6)), bay = k.L / n, d = doors++ ? -1 : Math.floor(q * n);
      const free = id && !HOUSES[id].sign && !HOUSES[id].stripes && bay > 2.1;
      for (let j = few ? n - 1 : 0; j < n; j++) {
        const u = bay * (j + .5), left = Math.max(.14, bay * j), right = Math.min(k.L - .14, bay * (j + 1));
        if (j === d && !few) door(k, u, y, [DARK, WHITE, '#7a3b2c', '#c9a227'][Math.floor(q * 40) % 4], q > .3);
        else if (few || rnd(j * 5.1 + seed, i + 2) < (wide || big ? .85 : .55)) {
          const w2 = wide ? 1.8 : big ? 1.35 : .8 + .5 * rnd(j, seed), sill = y + (wide ? .75 : .95);
          pane(k, u, Math.min(w2, bay - .35), sill, y + 2.1, fr, w2 > 1.05 ? 2 : 1);
          if (free && q < .82) paint.cover(k, left, right, y + .17, sill - .09);
        } else if (free) walls.push({ k, u, left, right, rank: rnd(id + j, i + 13) });
      }
    });
    flat(pen, r, y + h - .015, lid ? hex(lid) : kind ? hex('#5d6062') : shade(C, .82), kind ? L.plaster : L.metal); if (y > 1) t.under(r, y + .01, '#4b4a46', L.metal);
  };
  const planks = (r, y0, y1, col = '#85735f') => { flat(pen, r, y1, hex(col), L.wood); t.round(r, k => k.rect(0, k.L, y0, y1, 0, shade(hex(col), .75), L.wood)); };
  const steps = (a, b, y0, y1, w = .9, col = '#7b6a56') => { const n = Math.round((y1 - y0) / .21), g = frame(a, Math.atan2(b[1] - a[1], b[0] - a[0])), l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const s of [-w / 2, w / 2]) { t.bar([...g(0, s), y0], [...g(l, s), y1], .06, .22, col, L.wood); t.bar([...g(0, s), y0 + .95], [...g(l, s), y1 + .95], .05, .07, col, L.wood); for (const u of [.05, l / 2, l - .05]) t.bar([...g(u, s), y0 + (y1 - y0) * u / l], [...g(u, s), y0 + (y1 - y0) * u / l + .95], .05, .05, col, L.wood); } for (let i = 0; i < n; i++) { const q = rect(g, l * i / n, l * (i + 1.2) / n, -w / 2, w / 2), y = y0 + (y1 - y0) * (i + 1) / n; flat(pen, q, y, hex(col), L.wood); t.under(q, y - .04, col, L.wood); } };
  const tub = (x, y, h = .5, s = 1, col = '#4a4038') => { t.post([x, y], 0, h + .1, .3 * s, col, L.wood, .36 * s, 9); green.push([x, h + .1, y, .38 * s, rnd(x, y), 1 + rnd(y, x)]); t.stop(x, y, .36 * s); };
  // ---------- the houses ----------
  let made = 0; for (const [id, r0] of outlines) {
    const o = HOUSES[id], r = grow(r0, -.035), { f, hu, hv } = frameOf(r), seed = id % 97, h = o.tall || BOX, kind = o.wood ? 'wood' : o.plaster ? 'plaster' : '', top = G + h, blank = k => { const p = k.plan(k.L / 2, .7); return taken(...p, id); };
    storey(r, G, h, o.c, { id, kind, seed, big: o.big, glass: o.glass, ends: o.ends, lid: o.lid, trim: o.trim, blank, open: !o.chalk });
    if (o.over) planks(rect(f, -hu - .6, hu + .5, hv, hv + 1.9), 0, G + .1, '#a08a68');
    // which long side is free, for doors, decks and stairs
    const side = [1, -1].map(s => [s, taken(...f(0, s * (hv + 1.2)), id) ? 1 : 0]).sort((a, b) => a[1] - b[1])[0][0], S = s => side * s;
    for (const [c, a, b, v0, v1, kd, q = {}] of o.up || []) { const p = rect(f, a * hu, b * hu, v0 * hv, v1 * hv), hh = kd ? 2.55 : BOX - .02; storey(p, top + .02, hh, c, { kind: kd || '', seed: seed + 5, wide: q.wide, big: q.big, few: q.sign, blank: () => false });
      if (q.gable) t.pitch(p, top + hh, top + hh + 1.1, { col: '#54585a', lay: L.metal, over: .35, wall: c, wlay: L.wood, thick: .1, trim: '#4c4a45', verge: .3 });
      if (q.sign) { const k = t.kit(p[side < 0 ? 0 : 2], p[side < 0 ? 1 : 3]); lines(k, q.sign, k.L * .3, top + 1.6, .62); }
      if (q.porch) { const w = rect(f, b * hu, hu, v0 * hv, v1 * hv); planks(grow(w, .1), top - .06, top + .08, '#8f7f68'); }
      for (const [u, v] of [[a * hu, v0 * hv], [b * hu, v0 * hv], [b * hu, v1 * hv], [a * hu, v1 * hv]]) if (Math.abs(u) > hu + .05 || Math.abs(v) > hv + .05) t.bar([...f(u * .97, v * .95), 0], [...f(u * .97, v * .95), top], .12, .12, '#5d5549', L.wood);
    }
    if (o.rail) { const y = top + .08, p = [f(-hu, -hv), f(hu, -hv), f(hu, hv), f(-hu, hv)].map(q => [...q, y]); if (o.rail === 'white') { t.round(rect(f, -hu, hu, -hv, hv), k => { for (let u = .06; u < k.L; u += .16) k.box(u - .05, u + .05, y, y + 1, -.04, 0, hex(WHITE), L.wood); }); } else rail(t, [...p, p[0]], { h: 1, step: 1.6, bars: 3, col: o.rail === 'wood' ? '#8a7558' : '#3b4042' }); if (o.up) for (let i = 0; i < 3; i++) green.push([f(hu * .8, hv * (.7 - i * .6))[0], y + .1, f(hu * .8, hv * (.7 - i * .6))[1], .3, rnd(i, seed), 1.2]); }
    if (o.stair) steps(f(-hu * .9 + 3.6, S(hv + .6)), f(-hu * .9, S(hv + .6)), .1, top);
    if (o.deck) { const w = 1.5 + rnd(seed, 4), p = rect(f, -hu * .85, hu * .7, side > 0 ? hv : -hv - w, side > 0 ? hv + w : -hv); if (!taken(...f(0, S(hv + w)), id)) { planks(p, 0, .24); tub(...f(hu * .55, S(hv + w * .6)), .45); } }
    if (o.porch || o.awning) { const w = o.awning ? 1.1 : 2.3, y0 = o.awning ? 2.35 : 2.65, d = o.awning ? .45 : .2, P = (u, v, y) => V(f(u, side * v), y), q = [[-hu * .8, hv + w, y0 - d], [hu * .9, hv + w, y0 - d], [hu * .9, hv, y0], [-hu * .8, hv, y0]], l = side < 0 ? q : [...q].reverse().map((_, i) => q[[1, 0, 3, 2][i]]);
      if (o.awning) for (let i = 0; i < 14; i++) { const a = -hu * .8 + hu * 1.7 * i / 14, b = a + hu * 1.7 / 14, m = [[a, hv + w, y0 - d], [b, hv + w, y0 - d], [b, hv, y0], [a, hv, y0]], n = side < 0 ? m : [m[1], m[0], m[3], m[2]]; face(pen, ...n.map(e => P(...e)), hex(i % 2 ? '#a8463c' : '#dcd6c8'), L.smooth); face(pen, ...[n[1], n[0], n[3], n[2]].map(e => P(e[0], e[1], e[2] - .02)), hex('#8d8478'), L.smooth); }
      else { face(pen, ...l.map(e => P(e[0], e[1], e[2] + .12)), hex('#3b3d3e'), L.plaster); face(pen, ...[l[1], l[0], l[3], l[2]].map(e => P(...e)), hex('#5a4c3c'), L.wood); t.bar([...f(-hu * .8, side * (hv + w)), y0 - d], [...f(hu * .9, side * (hv + w)), y0 - d], .1, .16, '#33302c', L.wood); for (const u of [-hu * .75, hu * .85]) { t.bar([...f(u, side * (hv + w - .1)), 0], [...f(u, side * (hv + w - .1)), y0 - d], .12, .12, '#33302c', L.wood); t.stop(...f(u, side * (hv + w - .1)), .2); } planks(rect(f, -hu * .85, hu * .95, side > 0 ? hv : -hv - w - .4, side > 0 ? hv + w + .4 : -hv), 0, .24, '#8a5a48'); } }
    if (o.stripes) { const k = side < 0 ? t.kit(f(-hu, -hv), f(hu, -hv)) : t.kit(f(hu, hv), f(-hu, hv)), end = t.kit(f(hu, -hv), f(hu, hv)); for (const [w, m] of [[k, 26], [end, 14]]) for (let i = 0; i < m; i++) { const u = w.L * (i + .1) / m, a = .3 + 1.7 * rnd(i, seed), c = ['#8aa9bf', '#b3a48f', '#c8333a', '#8aa9bf', '#d6c84a', '#a9b6bd'][Math.floor(rnd(i + 3, 2) * 6)]; w.strip([u, a], [u + w.L / m * .8, a], .5 + .5 * rnd(i, 8), .01, .025, hex(c), L.smooth); } }
    if (o.sign) { const k = side < 0 ? t.kit(rect(f, -hu, hu, -hv, hv)[0], rect(f, -hu, hu, -hv, hv)[1]) : t.kit(rect(f, -hu, hu, -hv, hv)[2], rect(f, -hu, hu, -hv, hv)[3]); if (o.chalk) { for (const e of [k, t.kit(f(hu, -hv), f(hu, hv))]) lines(e, o.sign, e.L / 2, 4, .62, '#7fd0c4', .1, 'italic 600 120px "Avenir Next",Futura,Arial'); } else if (o.ivy) { lines(k, o.sign, k.L * .5, 3.95, .34, '#26282a', .04); } else lines(k, o.sign, k.L / 2, top + .62, .7, '#e08a2a', .05); }
    if (o.ivy) t.round(rect(f, -hu, hu, -hv, hv), (k, i) => { if (!blank(k)) shop.ivy(k, 0, k.L, .1, top + .15, (u, y) => { const e = Math.min(u, k.L - u); return e < .7 + .6 * Math.sin(y * 2 + i) ? .95 : y > top - .7 ? .7 : 0; }, 11); });
    if (o.flag) t.flag(f(hu * .8, hv * .7), top + 3.4, { size: 1.1, col: '#c8323f' });
    if (o.crown) for (let i = 0; i < 9; i++) { const p = f(-hu * .7 + i * .5, hv * .8); t.bar([...p, top], [...p, top + .5 + .25 * (i % 2)], .3, .06, [PINK, YELLOW, SKY][i % 3], L.wood); }
    if (o.shed) t.pitch(rect(f, -hu, hu, -hv, hv), top, top + .75, { col: '#43484a', lay: L.metal, over: .3, wall: o.c, wlay: L.metal, thick: .12, trim: '#3b3e40', verge: .25 });
    if (rnd(seed, 11) < .5) { const p = f(hu * (rnd(seed, 1) - .5), S(hv + .55)); if (!taken(...p, id) && !o.deck && !o.porch && !o.awning) tub(...p, .4 + .3 * rnd(seed, 2), .8 + .5 * rnd(seed, 3)); }
    if (++made % 6 === 0) yield;
  }
  // ---------- the tower at the entrance: a hut on four black posts, with stairs up and a frame above ----------
  { const { f, hu, hv } = frameOf(ccw(shop.B(1432564321)?.r[0] || [[-915, -426], [-910, -426], [-910, -421.5], [-915, -421.5]])), H = 5.5, r = rect(f, -hu, hu, -hv, hv); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = f(u * (hu - .15), v * (hv - .15)); t.bar([...p, 0], [...p, H + 5.2], .2, .2, '#26282c'); t.stop(...p, .25); } for (const y of [H, H + 5.1]) t.round(rect(f, -hu + .15, hu - .15, -hv + .15, hv - .15), k => k.box(0, k.L, y - .22, y, -.1, .1, hex('#26282c'), L.metal));
    storey(grow(r, -.3), H, 2.6, '#d1b59a', { kind: 'wood', seed: 7, wide: 1 }); rail(t, [...rect(f, -hu, hu, -hv, hv), f(-hu, -hv)].map(p => [...p, H + 2.65]), { h: 1, step: 1.5, bars: 3, col: '#2f3336' }); steps(f(hu + 1.6, -hv - 3.4), f(hu + 1.6, hv - .6), .1, 2.8, .9, '#4a4e50'); steps(f(hu + .5, hv - .6), f(hu + .5, -hv + .4), 2.8, H, .9, '#4a4e50'); planks(rect(f, hu, hu + 2.1, hv - .7, hv + .5), 2.68, 2.8, '#6d6a62'); for (const v of [hv - .6, hv + .4]) t.bar([...f(hu + 2, v), 0], [...f(hu + 2, v), 3.8], .1, .1, '#26282c'); }
  // ---------- two round tents of felt ----------
  for (const [id, c] of [[1432564329, '#b9b598'], [1432564341, '#cfcabb']]) { const r = shop.B(id)?.r[0]; if (!r) continue; const p = [0, 1].map(i => (Math.min(...r.map(q => q[i])) + Math.max(...r.map(q => q[i]))) / 2), R = Math.max(...r.map(q => q[0])) - p[0], ring = t.circle(p, R, 28), m = 1.75, C = hex(c); planks(t.circle(p, R + .35, 28), 0, .3, '#7d6d59'); t.round(ring, (k, i) => { k.rect(0, k.L, .3, m, 0, i % 7 === 3 ? hex('#7a4a2c') : C, i % 7 === 3 ? L.wood : L.plaster); k.box(0, k.L, 1.1, 1.16, 0, .02, hex('#8b8468'), L.smooth); }); let lo = [R + .12, m]; for (const hi of [[R * .62, m + R * .3], [.5, m + R * .52]]) { const a = t.circle(p, lo[0], 28), b = t.circle(p, hi[0], 28); a.forEach((q, i) => { const j = (i + 1) % 28; face(pen, V(q, lo[1]), V(a[j], lo[1]), V(b[j], hi[1]), V(b[i], hi[1]), shade(C, i % 7 ? 1 : .86), L.plaster); }); lo = hi; } flat(pen, t.circle(p, .5, 28), lo[1], hex('#6d8f86'), L.smooth); t.post([p[0] + .5, p[1]], m, m + R * .52 + 1.1, .07, '#3a3d3e'); }
  yield;
  // ---------- the pond: reeds, water lilies, a boat, planks along the water and the boardwalk ----------
  { const pond = (city.lakes || []).find(l => l.quay === 2); if (pond) { const r = ccw(pond.r), y = pond.h, reeds = [], pads = []; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; for (let s = .4; s < l; s += .42) { const x = a[0] + (b[0] - a[0]) * s / l, z = a[1] + (b[1] - a[1]) * s / l; if (Math.sin(x * .33 + 1) + Math.sin(z * .41) < .25) continue; for (let j = 0; j < 3; j++) { const d = .5 + 2.1 * rnd(x + j, z); reeds.push([x + n[0] * d, z + n[1] * d, rnd(z, x + j) * 6.28, .6 + .35 * rnd(j + x, 3)]); } } }
      t.reeds(reeds.filter(q => inside(q[0], q[1], r) && Math.hypot(q[0] + 1008.8, q[1] + 517.3) > 3.4), y - .15); const box = [0, 1].flatMap(i => [Math.min(...r.map(q => q[i])), Math.max(...r.map(q => q[i]))]); for (let i = 0; i < 2600; i++) { const x = box[0] + (box[1] - box[0]) * rnd(i, 1.7), z = box[2] + (box[3] - box[2]) * rnd(i, 9.1); if (Math.sin(x * .55) + Math.sin(z * .7 + 2) > .3 && inside(x, z, r)) pads.push([x, z]); }
      for (const [x, z] of pads) { const q = .1 + .12 * rnd(x, z), a = rnd(z, x) * 6; flat(pen, t.circle([x, z], q, 6, a), y + .012 + .006 * rnd(x, 3), hex(['#6f8a3c', '#5d7c35', '#8a9a4a'][Math.floor(rnd(z, 5) * 3)]), L.smooth); }
      // the orange rowing boat, drawn up to the bank
      const g = frame([-1008.8, -517.3], .85), W = u => .78 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - .2) / 1.9) ** 2)) * (u < -1 ? .82 : 1), H = y + .02, K = 12, P = (i, s, q, h) => { const u = -1.7 + 3.8 * i / K; return V(g(u, s * W(u) * q), H + h + .14 * Math.max(0, u) ** 1.5 * .5); }, OR = hex('#d4682c'), IN = hex('#c9824e'); for (let i = 0; i < K; i++) for (const s of [1, -1]) { const q = (a, b, c, d, col, lay) => s > 0 ? face(pen, b, a, d, c, col, lay) : face(pen, a, b, c, d, col, lay); q(P(i, s, .7, -.1), P(i + 1, s, .7, -.1), P(i + 1, s, 1, .45), P(i, s, 1, .45), OR, L.smooth); q(P(i + 1, s, .62, .02), P(i, s, .62, .02), P(i, s, .93, .45), P(i + 1, s, .93, .45), IN, L.smooth); q(P(i, s, 1, .45), P(i + 1, s, 1, .45), P(i + 1, s, .93, .45), P(i, s, .93, .45), OR, L.smooth); q(P(i, s, .62, .02), P(i + 1, s, .62, .02), P(i + 1, 0, 0, .02), P(i, 0, 0, .02), IN, L.wood); }
      { const k = t.kit(g(-1.7, .64), g(-1.7, -.64)); k.slab([[0, H - .05], [k.L, H - .05], [k.L, H + .45], [0, H + .45]], -.06, 0, OR, L.smooth); t.back(k, 0, k.L, H, H + .45, -.06, IN); } for (const u of [-.9, .3]) flat(pen, rect(g, u - .14, u + .14, -.66, .66), H + .32, hex('#8a7a66'), L.wood); } }
  planks([[-1034.6, -531.6], [-1033.4, -533.4], [-1027.6, -529.6], [-1027, -530.6], [-1022.8, -527.8], [-1024.6, -525.2], [-1029.9, -528.6]], -.3, .26, '#9a8468'); { const k = t.kit([-1001.1, -504], [-986.8, -511]); k.box(0, k.L, 0, .48, -.17, .17, hex('#a5a299'), L.plaster); t.fence([-1000.5, -504.3], [-988, -510.4], .25); }
  walls.sort((a, b) => a.rank - b.rank);
  walls.forEach(({ k, u, left, right }, j) => {
    paint.cover(k, left, right, .27, 2.32 + .18 * rnd(u, j));
    if (j < 12) {
      const width = .65 + .32 * rnd(j, u);
      paint.panel(k, 25 + j, u - width, u + width, .44, .44 + 2 * width);
      paint.tag(k, u - .62, .32, .98, .62);
      paint.tag(k, u + .68, 1.7, .85, .58);
    } else {
      paint.tag(k, u, .55 + .5 * rnd(j), 1.6 + .6 * rnd(j, u), 1.05);
      if (j % 2) paint.tag(k, u + .46, .38, 1.1, .6, .031);
    }
  });
  // ---------- the place to skate: smooth concrete, banks and quarter pipes ----------
  { const A = [[-970.3, -488.4], [-966, -482.8], [-964.3, -481.9], [-962.3, -482.5], [-957.3, -486.4], [-956.1, -489.2], [-957.5, -493.4], [-964.5, -497.7], [-969.8, -494.4]], B = [[-980.2, -482.5], [-982.1, -483.2], [-985.4, -486.5], [-985.4, -489.4], [-979.7, -495], [-974.8, -496.8], [-971.9, -496.3], [-969.8, -494.4], [-970.3, -488.4], [-974.4, -486.9]]; for (const r of [A, B]) flat(pen, ccw(r), .15, hex('#aaa89f'), L.plaster);
    let back = 8;
    for (const [x, y, a, w, h] of [[-958.6, -489.6, 3, 4.6, 1.2], [-977.6, -494.2, 1.1, 5, 1], [-966, -484.6, -1.9, 3.4, .8], [-983.2, -488, -.2, 4.4, 1.3]]) { const g = frame([x, y], a), n = 7, R = h * 1.6, p = i => { const q = i / n * 1.05; return [R * Math.sin(q), R - R * Math.cos(q)]; }, z = p(n); for (let i = 0; i < n; i++) { const [u0, y0] = p(i), [u1, y1] = p(i + 1), Q = (u, v, q) => V(g(-u, v), .15 + q); face(pen, Q(u0, w / 2, y0), Q(u0, -w / 2, y0), Q(u1, -w / 2, y1), Q(u1, w / 2, y1), hex('#b3b1a8'), L.plaster); for (const s of [-1, 1]) { const c = [Q(u0, s * w / 2, 0), Q(u1, s * w / 2, 0), Q(u1, s * w / 2, y1), Q(u0, s * w / 2, y0)]; face(pen, ...s < 0 ? [c[1], c[0], c[3], c[2]] : c, hex('#8f8d85'), L.plaster); } } const T = rect(g, -z[0] - .9, -z[0], -w / 2, w / 2); flat(pen, T, .15 + z[1], hex('#a5a39a'), L.plaster); t.round(T, k => k.rect(0, k.L, 0, .15 + z[1], 0, hex('#8f8d85'), L.plaster));
      if (h > 1) paint.panel(t.kit(T[3], T[0]), back++, .03, w - .03, .17, .14 + z[1]);
      else {
        const k = t.kit(T[3], T[0]);
        paint.cover(k, 0, w, .15, .14 + z[1]);
        for (const u of [.8, w / 2, w - .8]) paint.tag(k, u, .17, 1.55, z[1] - .05);
      }
      t.rod([...g(-z[0], -w / 2), .16 + z[1]], [...g(-z[0], w / 2), .16 + z[1]], .03, STEEL); t.fence(g(-z[0] - .3, -w / 2), g(-z[0] - .3, w / 2), .5); } }
  yield;
  // ---------- the old rails in the gravel ----------
  for (const l of RAILS) for (let i = 0; i + 1 < l.length; i++) { const k = t.kit(l[i], l[i + 1]); for (const o of [-.75, .75]) for (const [a, b, c, y] of [[-.035, .035, '#8c7a6c', .152], [.05, .11, '#4d4640', .146]]) { const q = [k.plan(0, o + a * 1), k.plan(k.L, o + a), k.plan(k.L, o + b), k.plan(0, o + b)]; flat(pen, ccw(q), y, hex(c), L.metal); } }
  // ---------- poles, and lamps on strings between them ----------
  const lamps = [], high = POLES.map((p, i) => 6.2 + 1.3 * rnd(i, 4)); POLES.forEach((p, i) => { if (i % 5 === 2) { const H = high[i] = 11, leg = (j, y) => { const a = j * 2.0944 + i, q = .4 - .2 * y / H; return [p[0] + q * Math.cos(a), p[1] + q * Math.sin(a), y]; }; for (let j = 0; j < 3; j++) { t.rod(leg(j, 0), leg(j, H), .03, STEEL, 4); for (let n = 0; n < 14; n++) t.rod(leg(j + n % 2, H * n / 14), leg(j + 1 - n % 2, H * (n + 1) / 14), .013, STEEL, 3); } } else t.post(p, 0, high[i] + .3, .13, '#4a4138', L.wood, .1, 8); t.stop(...p, .3); });
  for (const [a, b] of STRINGS) { const p = POLES[a], q = POLES[b], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 1.6), ya = Math.min(high[a], 8), yb = Math.min(high[b], 8), at = s => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, ya + (yb - ya) * s - l * .22 * s * (1 - s)]; for (let i = 0; i < n; i++) { t.rod(at(i / n), at((i + 1) / n), .012, '#26282a', 3); if (i) { const c = at(i / n); lamps.push([c[0], c[1], c[2] - .1]); } } } t.bulbs(lamps, extra, { r: .085, bright: 5, col: '#ffd9a0' });
  // Visitors by the long tables, beside the skate park and along the old rails.
  const { locals, table, chat, stroll, guest } = yard();
  chat(-948.2, -408.2, .4, G, true);
  chat(-941.8, -410.7, 1.1, G, true);
  chat(-952.8, -410, .6);
  chat(-935.4, -406.1, -.4);
  chat(-949.5, -427, .8, G, true);
  chat(-940, -436, -.4);
  chat(-954, -442, .45);
  chat(-965.4, -452.9, -.35, G, true);
  chat(-962, -459, .2);
  chat(-974, -465, 1.3);
  chat(-963.5, -479.5, .15, G, true);
  chat(-979.4, -476.6, .9);
  chat(-991.6, -482.7, .4, G, true);
  chat(-993, -490, -.5);
  chat(-1008.5, -509.6, .4);
  stroll([-954.7, -407.8], [-949.9, -408.6]);
  stroll([-951, -410.1], [-944.2, -410.1]);
  stroll([-939.6, -410.3], [-933, -410.4]);
  stroll([-947.5, -424], [-939.5, -432]);
  stroll([-957, -434], [-952, -438]);
  stroll([-968, -456.9], [-958.4, -456.6]);
  stroll([-980, -475.2], [-969, -475.1]);
  stroll([-995, -489], [-991, -484]);
  // ---------- what stands about ----------
  for (const [i, p] of TABLES.entries()) { if (taken(...p, 0)) continue; const g = frame(p, i * 1.3), col = i % 4 === 1 ? '#6f8f6a' : '#8f7f68'; table(g, G, .72, .42, i, taken); for (const [v, w, h] of [[0, .38, .74], [-.72, .14, .44], [.72, .14, .44]]) { const r = rect(g, -.95, .95, v - w, v + w); flat(pen, r, h + .1, hex(col), L.wood); t.under(r, h + .05, col, L.wood); t.round(r, k => k.rect(0, k.L, h + .05, h + .1, 0, shade(hex(col), .75), L.wood)); } for (const u of [-.7, .7]) for (const s of [-1, 1]) t.bar([...g(u, s * .75), .05], [...g(u, s * .2), .8], .06, .08, col, L.wood); t.stop(...p, .95); }
  for (const [x, y, a] of [[-990.5, -474.5, .4], [-986.5, -472, .7], [-972.5, -478.6, -.3], [-954.5, -487.6, .7], [-915.8, -452.4, .8], [-921, -457.8, .8], [-892.5, -431.2, .8], [-998.6, -478.4, .8]]) { const g = frame([x, y], a), k = t.kit(g(-1.1, -.26), g(1.1, -.26)), m = t.kit(g(1.1, .26), g(-1.1, .26)); if (x < -950) for (const u of [-.42, .42]) guest(g(u, -.08), .17, a - Math.PI / 2 + u * .35, true);
    for (const q of [k, m]) q.poly([[0, 0], [2.2, 0], [2.2, .3], [2.05, .62], [.15, .62], [0, .3]], [], 0, hex('#aba89e'), L.plaster); flat(pen, rect(g, -.95, .95, -.26, .26), .62, hex('#b4b1a7'), L.plaster); for (const s of [-1, 1]) { const Q = (u, v, h) => V(g(u * s, v), h), q = [Q(1.1, -.26, .3), Q(1.1, .26, .3), Q(.95, .26, .62), Q(.95, -.26, .62)], w = [Q(1.1, -.26, 0), Q(1.1, .26, 0), Q(1.1, .26, .3), Q(1.1, -.26, .3)]; for (const e of [q, w]) face(pen, ...s > 0 ? e : [e[1], e[0], e[3], e[2]], hex('#a29f95'), L.plaster); } for (const u of [-.7, 0, .7]) t.stop(...g(u), .4); }
  for (const [x, y, r] of [[-1001, -486.4, .5], [-1002.2, -487.3, .65], [-1003.2, -486.2, .45], [-1002, -488.6, .5], [-1019, -513.4, .4], [-996.5, -484.7, .35], [-929.6, -411.8, .35], [-928.2, -412.1, .3], [-926.8, -410.8, .32]]) { t.rock(x, y, .25, r, '#99948a', 1); t.stop(x, y, r); }
  // the white cross of beams and the red star of the pictures, a barrel for fires, planks in a heap
  for (const [x, y, c, s] of [[-1011.4, -505.4, '#e4e1d8', 1], [-985.6, -500.6, '#c02f2a', 1.1]]) { for (const d of [[1, .2, .8], [-1, .3, .8], [.1, 1, .7], [-.2, -1, .8]]) { const l = Math.hypot(...d), v = d.map(q => q / l * s); t.bar([x - v[0], y - v[1], .75 - v[2] * .75], [x + v[0], y + v[1], .75 + v[2] * .75], .13, .13, c, L.wood); } t.stop(x, y, .7); }
  for (const [x, y] of [[-956.8, -482.4], [-930, -420.6]]) { t.post([x, y], 0, .92, .3, '#7a4027', L.metal, .3, 14); flat(pen, t.circle([x, y], .27, 14), .925, hex('#1f1c1a'), L.smooth); t.stop(x, y, .4); }
  for (const [x, y, a] of [[-926, -461.5, .8], [-955.6, -468.8, .6]]) { const g = frame([x, y], a); for (let i = 0; i < 7; i++) t.bar([...g(-1.5 + .3 * rnd(i, x), -.4 + .22 * (i % 4)), .2 + .14 * (i >> 2)], [...g(1.4 + .4 * rnd(x, i), -.4 + .22 * (i % 4) + .1), .2 + .14 * (i >> 2)], .18, .09, ['#8f7f68', '#a58a62', '#77695a'][i % 3], L.wood); t.stop(...g(-.7), .5); t.stop(...g(.7), .5); }
  for (const p of [[-962.5, -456], [-947.8, -456.6], [-936, -448.6], [-930.5, -432.2], [-927.6, -431], [-956.6, -446.2], [-969, -458.2], [-984.2, -477.6], [-1016.6, -506], [-944.6, -409.4], [-941, -407.8], [-907.6, -428.6], [-895.6, -429.5], [-935.4, -413.6]]) if (!taken(...p, 0)) tub(...p, .35 + .3 * rnd(...p), .9 + .5 * rnd(p[1], p[0]), ['#4a4038', '#3a3d3f', '#7a5a3c'][Math.floor(rnd(p[0], 2) * 3)]);
  for (const [x, y, a] of [[-941.5, -424, 1.2], [-924, -418, .3], [-953, -427, .8]]) { const g = frame([x, y], a); for (let i = 0; i < 14; i++) { const p = g((rnd(i, x) - .5) * 5, (rnd(y, i) - .5) * 2.4); if (!taken(...p, 0)) green.push([p[0], .1, p[1], .3 + .35 * rnd(i, 7), rnd(i, 5), 1 + rnd(i, 6)]); } }
  // grass and weeds along the pond, the rails and the feet of the houses
  { const tufts = []; for (let i = 0; i < 900; i++) { const x = -1060 + 175 * rnd(i, 3.3), y = -545 + 150 * rnd(i, 7.9); if (taken(x, y, 0) || Math.sin(x * .21) + Math.sin(y * .27 + 1) < .75) continue; const p = city.lakes.find(l => l.quay === 2); if (p && inside(x, y, p.r) || !inside(x, y, [[-1058, -540], [-1000, -482], [-972, -446], [-944, -424], [-918, -398], [-893, -426], [-950, -486], [-990, -510], [-1040, -545]])) continue; tufts.push([x, y, rnd(i, 1) * 6, .16 + .2 * rnd(i, 2)]); } t.reeds(tufts, .1); }
  shop.group.add(...growth(green, leafOf()));
  yield;
  // ---------- P-hus Nord: open decks behind tall sheets of rusty metal with holes, green along the foot ----------
  for (const [n, h] of [[26, 16.4], [27, 14.2], [28, 18.6], [29, 10], [30, 13], [31, 7], [32, 3.8]]) { const b = shop.B(1225688500 + n); if (!b) continue; const r = ccw(b.r[0]), others = [26, 27, 28, 29, 30, 31, 32].filter(m => m !== n).map(m => shop.B(1225688500 + m)?.r[0]).filter(Boolean); t.round(r, (k, i) => { const p = k.plan(k.L / 2, .6), hid = others.find(q => inside(...p, q)); const low = hid ? [16.4, 14.2, 18.6, 10, 13, 7, 3.8][[26, 27, 28, 29, 30, 31, 32].find(m => shop.B(1225688500 + m)?.r[0] === hid) - 26] : 0; if (low >= h) return; const y0 = hid ? low : 0; k.rect(0, k.L, y0, h, -.25, hex('#4b4642'), L.plaster); if (!hid && h > 5) { k.box(0, k.L, 0, .4, -.25, .02, hex('#a7a298'), L.plaster); const m = Math.max(1, Math.round(k.L / 3.6)); for (let j = 0; j < m; j++) { const a = k.L * j / m + .1, e = k.L * (j + 1) / m - .1; if ((j + i) % 5 === 3) k.box(a, e, .4, 3.2, -.25, -.05, hex('#a7a298'), L.plaster); else { k.pane(a, e, .45, 3.2, -.12, 1); k.box(a - .1, a, .4, 3.7, -.2, .02, hex('#3a3d3c'), L.metal); } } k.box(0, k.L, 3.2, 3.8, -.25, .03, hex('#4d7a5c'), L.metal); }
      const y1 = Math.max(y0, 3.8); if (h - y1 < .5) return; const rows = Math.max(1, Math.round((h - y1) / 3)), hh = (h - y1) / rows; for (let q = 0; q < rows; q++) { let u = 0, j = 0; while (u < k.L - .05) { const w = Math.min(k.L - u, .55 + .95 * rnd(q * 7 + j, i + n)), c = ['#8a4b34', '#9a5a40', '#7a4230', '#a4674b'][Math.floor(rnd(j + n, q + i) * 4)], gap = rnd(j * 3 + q, n + i) < .07; if (gap) { k.box(u, u + w, y1 + q * hh, y1 + q * hh + .9, -.1, .02, hex('#b0633f'), L.metal); } else k.box(u + .02, u + w - .02, y1 + q * hh + .04, y1 + (q + 1) * hh - .04, -.1, .02 + .1 * ((j + q) % 2), hex(c), L.metal); u += w; j++; } } });
    flat(pen, r, h - 1, hex('#77756f'), L.asphalt); t.round(r, k => t.back(k, 0, k.L, h - 1, h, -.25, hex('#6b4a3c'), L.metal)); }
  { const r = shop.B(1225688528)?.r[0]; if (r) { const q = ccw(r); let b = null; t.round(q, k => { if (!b || k.at(0, 0)[0] + k.at(k.L, 0)[0] < b.at(0, 0)[0] + b.at(b.L, 0)[0]) b = k; }); if (b.L > 4) t.text(b, 'P-HUS nord', b.L / 2, 17.4, 1.1, { ink: '#e9e4da', o: .2, lamp: .9 }); } }
  // ---------- the railway's low halls on the other side of the lane: grey sheets of metal with a band of windows ----------
  for (const [id, h, c] of [[110585640, 7.2, '#8d9596'], [110585658, 5.2, '#7f8789'], [1027362729, 4.6, '#a3a69f']]) { const b = shop.B(id); if (!b) continue; const r = ccw(b.r[0]); t.round(r, (k, i) => { if (k.L > 6) for (let j = 0, n = Math.floor(k.L / 5); j < n; j++) if ((j + i) % 7 === 5) { k.box(k.L * (j + .5) / n - 1.7, k.L * (j + .5) / n + 1.7, 0, 3.8, 0, .06, hex('#5f6d74'), L.metal); for (let y = .6; y < 3.8; y += .6) k.box(k.L * (j + .5) / n - 1.7, k.L * (j + .5) / n + 1.7, y, y + .03, .06, .08, hex('#4b575d'), L.metal); } else k.win(k.L * (j + .5) / n, 3.6, h - 2.4, h - 1.2, { cols: 3, rows: 1, frame: '#4c5254', deep: .14 }); k.wall([0, k.L, .5, h], hex(c), L.metal); k.box(0, k.L, 0, .5, -.1, .04, hex('#8b877d'), L.plaster); k.box(-.05, k.L + .05, h - .1, h + .3, -.2, .1, hex('#5d6567'), L.metal); }); flat(pen, r, h + .05, hex('#6f7373'), L.asphalt); }
  paint.finish();
  const done = shop.finish(mat, 48), tick = done.tick; return yield { ...done, locals, tick() { tick(); for (const m of extra.moving) m(); }, lamps: [] };
}
