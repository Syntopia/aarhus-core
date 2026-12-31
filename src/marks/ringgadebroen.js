// Ringgadebroen (1938): seven arches of concrete below the raised street over the railway yard, thin walls standing on them, and brackets that carry the pavements.
// The street, its height and railings are src/overpass.js's, from the map; the arches spring between the tracks as OpenStreetMap has them. Their number, thickness and shape are judged from five pictures from the user. In reality it is some metres higher. At night the whole bridge is red, after three night pictures from the user: arches, walls below the deck and its edge, brightest and palest just above the feet and darker towards the crowns, with cold white streaks along the outer arches and warm lamps on the masts above (src/floodlight.js, src/glare.js). Where the floodlights stand is judged. Original lettering on the piers inspired by the user’s photo.
import { L, tools, C, rise, frame, len } from './kit.js';
import { over, LOW } from '../over.js';
import { glare } from '../glare.js';
import { graffiti } from '../graffiti.js';
import { ARCHED } from './plan.js';
import { floods, RED, yard } from '../volume-plan.js';
import { floodlit } from '../floodlight.js';

const CONC = '#aaa598', DARK = '#8d887c', STEEL = '#6e7678', HOT = [1, .2, .11], f = frame(ARCHED.at, ARCHED.a);
export default function* (w, extra) {
  const t = tools(w, 0), z = u => { const p = f(u, -3.5), q = f(u, 3.5); return Math.max(rise(...p) + over(...p), rise(...q) + over(...q)); }, g = (u, v = 0) => rise(...f(u, v)), feet = ARCHED.feet, ribs = [-10.4, -4.4, 2.6, 8.2], V0 = -12, V1 = 9.9, THICK = .95;
  // ---------- the piers ----------
  for (const u of feet) for (const v of ribs) { const p = f(u, v), y = g(u, v), r = [f(u - 1.5, v - .95), f(u + 1.5, v - .95), f(u + 1.5, v + .95), f(u - 1.5, v + .95)], s = [f(u - .55, v - .8), f(u + .55, v - .8), f(u + .55, v + .8), f(u - .55, v + .8)]; t.slabOf(r, y - 1.5, y + 1.5, CONC, L.plaster); t.round(s, k => k.rect(0, k.L, y + 1.4, z(u) - THICK + .06, 0, C(CONC), L.plaster)); t.stop(...p, 1.5, 0); }
  for (const u of feet) { const a = f(u, ribs[0]), b = f(u, ribs[3]), y = g(u) + 1.9; t.bar([...a, y], [...b, y], .7, .8, DARK, L.plaster); } yield;
  // The concrete feet and the narrow upright above each foot are different widths.
  const paint = graffiti(w.group, 'Ringgadebroen');
  for (let j = 0; j < feet.length; j++) {
    const u = feet[j], v = ribs[0], y = g(u, v), top = z(u) - THICK - .35;
    if (top > y + 3.8) {
      const k = t.kit(f(u - .55, v - .8), f(u + .55, v - .8));
      paint.panel(k, 41 + j, .02, 1.08, y + 1.83 + .23 * (j % 4), Math.min(top, y + 3.95 + .4 * (j % 3)));
      paint.tag(k, .55, y + 1.54, 1.07, .74);
    }
    const rib = ribs[1 + j % 3], foot = g(u, rib), side = j % 2 ? 1 : -1;
    const inside = t.kit(f(u + 1.5 * side, rib - .95 * side), f(u + 1.5 * side, rib + .95 * side));
    paint.cover(inside, 0, inside.L, foot, foot + 1.49);
    paint.panel(inside, 49 + j, .1, 1.8, foot + .21, foot + 1.28);
    // Both approaches and the faces between the tracks.
    for (const [i, r] of ribs.entries()) {
      const ground = g(u, r), s = i < 2 ? 1 : -1;
      const k = t.kit(f(u - 1.5 * s, r - .95 * s), f(u + 1.5 * s, r - .95 * s));
      const upright = t.kit(f(u - .55 * s, r - .8 * s), f(u + .55 * s, r - .8 * s));
      const high = Math.min(top, ground + 3.9 + (i + j) % 3 * .65);
      if (high > ground + 2.2) {
        paint.cover(upright, 0, upright.L, ground + 1.5, high);
        for (const dir of [-1, 1]) {
          const face = t.kit(f(u + dir * .55, r - dir * .8), f(u + dir * .55, r + dir * .8));
          paint.cover(face, 0, face.L, ground + 1.5, high);
          if (high > ground + 3.3) paint.tag(face, .8, high - 1.28, 1.55, .91);
        }
      }
      paint.cover(k, 0, k.L, ground, ground + 1.49);
      if (!i && (j === 3 || j === 5)) {
        paint.panel(k, j === 3 ? 10 : 11, .03, 2.97, y + .14, y + 1.39);
        paint.tag(k, 2.36, y + .93, 1.26, .55);
      } else {
        paint.tag(k, 1.04, ground + .17 + .13 * ((i + j) % 4), 2, 1);
        if ((i + j) % 3) paint.tag(k, 2.23, ground + .22, 1.5, .82, .032);
      }
    }
    const flank = t.kit(f(u - 1.5, v + .95), f(u - 1.5, v - .95));
    paint.cover(flank, 0, flank.L, y, y + 1.49);
    paint.tag(flank, .95, y + .22, 1.86, 1.07);
    if (j > 1 && j < 6) {
      const k = t.kit(f(u + 1.5, v - .95), f(u + 1.5, v + .95));
      paint.cover(k, 0, k.L, y, y + 1.49);
      paint.panel(k, 35 + j, .12, 1.78, y + .08, y + 1.46);
    }
  }
  paint.finish();
  const arcs = [], heads = [];
  // ---------- the arches, four beside each other in every span, with thin walls up to the deck ----------
  for (let i = 0; i + 1 < feet.length; i++) { const a = feet[i], b = feet[i + 1], n = 14, foot = (g(a) + g(b)) / 2 + 1.1, crown = Math.min(z(a), z(b), z((a + b) / 2)) - THICK - .45, arc = s => foot + (g(a) + (g(b) - g(a)) * s - (g(a) + g(b)) / 2) * (1 - Math.sin(Math.PI * s)) + (crown - foot) * (1 - (2 * s - 1) ** 2);
    arcs.push(arc); for (const v of ribs) { for (let j = 0; j < n; j++) { const s0 = j / n, s1 = (j + 1) / n, u0 = a + (b - a) * s0, u1 = a + (b - a) * s1; t.bar([...f(u0, v), arc(s0) - .02], [...f(u1, v), arc(s1) - .02], 1, .75 + .35 * Math.abs(s0 + s1 - 1), CONC, L.plaster); }
      const m = Math.round((b - a) / 3); for (let j = 1; j < m; j++) { const s = j / m, u = a + (b - a) * s, y0 = arc(s), y1 = z(u) - THICK + .06; if (y1 - y0 < .5) continue; const near = j === 1 || j === m - 1, h = near ? .42 : .16, q = [f(u - h, v - .45), f(u + h, v - .45), f(u + h, v + .45), f(u - h, v + .45)] /* narrower than the arch, or their sides and the light on them lie in one plane */; if (near) for (const d of [-1, 1]) t.bar([...f(u + d * .3, v), y1 - 1.5], [...f(u + d * 1.05, v), y1 - .12], .8, .34, CONC, L.plaster); /* the walls beside a pier are thick and spread below the deck */ t.round(q, k => k.rect(0, k.L, y0, y1, 0, C(CONC), L.plaster)); } }
    // beams across between them
    for (const s of [.16, .33, .67, .84]) { const u = a + (b - a) * s, y = arc(s); t.bar([...f(u, ribs[0]), y], [...f(u, ribs[3]), y], .45, .5, DARK, L.plaster); } yield; }
  // ---------- brackets below the pavements, a pipe along them, lamps ----------
  const from = feet[0] - 4, to = feet.at(-1) + 4, m = Math.round((to - from) / 3); for (let j = 0; j <= m; j++) { const u = from + (to - from) * j / m, y = z(u) - THICK; for (const [e, v] of [[V0, ribs[0]], [V1, ribs[3]]]) { const s = Math.sign(e); t.bar([...f(u, v), y - 1.5], [...f(u, e), y - .1], .22, .3, CONC, L.plaster); t.bar([...f(u, v), y - .12], [...f(u, e + s * .1), y - .12], .24, .28, CONC, L.plaster); { const o = Math.sign(e); t.rod([...f(u, v + o * .55), y - 2.5], [...f(u, e - o * .12), y - .2], .035, STEEL, 5); t.rod([...f(u, e - o * .5), y - .5], [...f(u, e - o * .5), y - .1], .03, STEEL, 5); } if (j < m) { const q = from + (to - from) * (j + 1) / m, Y = z(q) - THICK; for (const o of [.3, .75]) t.rod([...f(u, e - s * o), y - .42], [...f(q, e - s * o), Y - .42], .07, STEEL, 5); } } }
  // the long beams under the roadway
  for (const v of [-7.4, -1, 5.4]) for (let u = from; u < to; u += 6) t.bar([...f(u, v), z(u) - THICK - .2], [...f(Math.min(to, u + 6), v), z(Math.min(to, u + 6)) - THICK - .2], .35, .5, DARK, L.plaster);
  // concrete between the roadways and the pavements, which the map has as streets of their own with gaps between them
  { const low = u => { let y = 1e9; for (let v = V0 + .6; v < V1; v += .7) { const p = f(u, v), o = over(...p); if (o > LOW) y = Math.min(y, rise(...p) + o); } return y - .13; }; for (let u = from; u < to; u += 4) { const e = Math.min(to, u + 4), a = low(u), b = low(e); if (a > 900 || b > 900) continue; t.drape((x, y) => f(u + (e - u) * x, V0 + .25 + (V1 - V0 - .5) * y), 1, 1, '#8f8b82', L.plaster, (x, y) => (x ? b : a) - rise(...f(u + (e - u) * x, V0 + .25 + (V1 - V0 - .5) * y))); } }
  // lamps on masts between the roadways
  const below = t.pen.I.length; // what stands on the deck gets no light from under it
  for (let u = from + 10; u < to; u += 34) { const y = z(u), p = f(u, -1.6); t.post(p, y - .2, y + 8.6, .09, '#8a9092', L.metal, .05); for (const s of [-1, 1]) { t.bar([...p, y + 8.5], [...f(u, -1.6 + s * 2.1), y + 8.9], .07, .07, '#8a9092'); t.slabOf([f(u - .16, -1.6 + s * 2.1 - .35), f(u + .16, -1.6 + s * 2.1 - .35), f(u + .16, -1.6 + s * 2.1 + .35), f(u - .16, -1.6 + s * 2.1 + .35)], y + 8.82, y + 8.95, '#9aa0a2', L.metal); extra.lamps.push([...f(u, -1.6 + s * 2.1), y + 8.6 - g(u)]); heads.push([...f(u, -1.6 + s * 2.1), y + 8.82]); } }
  // ---------- the light at night ----------
  yield; const lamps = [...floods(rise).lamps], cold = [.62, .66, 1], put = (p, h, k, c, far) => lamps.push([p[0], p[1], h, c[0] * k, c[1] * k, c[2] * k, far]);
  // floodlights at the other feet as at those by Volume Village
  for (const u of feet.slice(0, 5)) for (const [i, v] of [-13.1, -7.4, -.9, 5.4, 10.9].entries()) for (const s of [-1, 1]) put(f(u + s * 2, v), g(u + s * 2, v) + 1.9, i % 4 ? 1.7 : 1.5, RED, 17);
  // small ones on the shoulders of the feet shine straight up the piers: pale at the lamp, red further up; and some higher ones redden the ground
  for (const [j, u] of feet.entries()) { for (const v of ribs) for (const s of [-1, 1]) if (j || s > 0) put(f(u + s * 1.25, v), g(u, v) + 2.6, 2.6, HOT, 6.5); for (const v of [ribs[0] - 1.5, ribs[3] + 1.5]) put(f(u, v), g(u, v) + 2.5, 2.4, HOT, 6.5); if (j < 5) for (const v of [-19, 17]) put(f(u, v), g(u, v) + 6, 2.6, RED, 24); }
  // others stand further out and wash the walls and the edge of the deck; a line of cold light lies along each outer arch
  const edge = (u, d) => { let v = d * 6; while (Math.abs(v) < 20 && over(...f(u, v + d * .25)) > LOW) v += d * .25; for (let k = .125; k > .01; k /= 2) if (over(...f(u, v + d * k)) > LOW) v += d * k; return v; };
  for (let u = from; u < to; u += 8) for (const d of [-1, 1]) { const v = edge(u, d) + d * 4.5; put(f(u, v), z(u) - 2.6, 1.7, RED, 13); }
  for (let i = 0; i + 1 < feet.length; i++) for (const s of [.14, .2, .26, .32, .68, .74, .8, .86]) { const a = feet[i], b = feet[i + 1], u = a + (b - a) * s, y = arcs[i](s); put(f(u, ribs[0] - 1.1), y + .25, .26, cold, 3); put(f(u, ribs[3] + 1.1), y + .25, .26, cold, 3); }
  const skins = [yield* floodlit(t.pen, lamps, w.group, { off: .036, size: 1.8, to: below })]; yield;
  // what others draw gets its light from a sheet of our own: the edge of the deck, its underside, the roadway and the ground
  const sheet = () => ({ P: [], N: [], T: [], I: [] }), quad = (q, a, n, tone) => { const k = q.P.length / 3; for (const p of a) { q.P.push(p[0], p[2], -p[1]); q.N.push(n[0] * 127, n[2] * 127, -n[1] * 127, 0); q.T.push(...tone, 0); } q.I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, under = sheet(), top = sheet(), P = (u, v, h) => [...f(u, v), h];
  for (let u = from; u < to; u += 3) { const e = Math.min(to, u + 3), a = z(u), b = z(e);
    for (const d of [-1, 1]) { const v0 = edge(u, d), v1 = edge(e, d); if (Math.abs(v0 - v1) > 1) continue; const c = [P(u, v0 + d * .05, a - THICK), P(e, v1 + d * .05, b - THICK), P(e, v1 + d * .05, b + .2), P(u, v0 + d * .05, a + .2)], n = f(u, d), m = f(u, 0); quad(under, d < 0 ? c : c.reverse(), [n[0] - m[0], n[1] - m[1], 0], [168, 164, 155]); }
    for (let v = -12; v < 10; v += 2.75) { const c = [P(u, v, a - THICK - .06), P(u, v + 2.75, a - THICK - .06), P(e, v + 2.75, b - THICK - .06), P(e, v, b - THICK - .06)]; quad(under, c, [0, 0, -1], [46, 44, 42]); const h = (u, v) => rise(...f(u, v)) + over(...f(u, v)) + .06, o = [P(u, v, h(u, v)), P(e, v, h(e, v)), P(e, v + 2.75, h(e, v + 2.75)), P(u, v + 2.75, h(u, v + 2.75))]; if (o.every(p => over(p[0], p[1]) > .1)) quad(top, o, [0, 0, 1], [120, 121, 124]); } }
  for (let u = feet[0] - 14; u < 130; u += 3) for (let v = -36; v < 33; v += 3) if (!yard(...f(u + 1.5, v + 1.5))) quad(under, [P(u, v, g(u, v) + .15), P(u + 3, v, g(u + 3, v) + .15), P(u + 3, v + 3, g(u + 3, v + 3) + .15), P(u, v + 3, g(u, v + 3) + .15)], [0, 0, 1], [92, 84, 74]);
  skins.push(yield* floodlit(under, lamps, w.group, { off: 0, size: 3 })); yield;
  skins.push(yield* floodlit(top, heads.map(p => [p[0], p[1], p[2] - .3, 3.4, 1.75, .62, 24]), w.group, { off: 0, size: 3 }));
  const disc = glare(heads.length); heads.forEach((p, i) => disc.set(i, p[0], p[2] - .12, -p[1], 1.1, 3.4, 1.7, .55)); disc.show(heads.length); disc.mesh.userData.moves = true; w.group.add(disc.mesh); t.bulbs(heads.map(p => [p[0], p[1], p[2] - .1]), extra, { col: '#ffb45e', r: .15, bright: 4 });
  extra.moving.push(() => { const on = extra.night.value > .02; for (const m of skins) if (m) m.visible = on; disc.mesh.visible = on; });
  yield;
}
