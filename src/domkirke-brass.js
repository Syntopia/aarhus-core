// The cathedral's chandeliers and what stands out from its memorials, after three pictures from the user (reference only). Runs in the worker, like domkirke.js, which calls it.
// A chandelier of the old Dutch kind: a polished ball with a knob, a turned stem, two rows of thin S-shaped arms with scrolls, wide thin pans, slim candles, gilded leaves on top. Judged: its measures, the number of arms, the leaves.
import * as THREE from 'three';
const WOOD = 1, GOLD = 2, PLAIN = 5, MARBLE = 12, FLAME = 13, BRASS = 14, YELLOW = '#c79a48', PALE = '#d9b061', GILT = '#c9973a';
// a bent tube that grows thinner: points [u, w, z], radius at either end
export function bent(s, pts, r0, r1, k, col, n = 16, seg = 6) {
  const c = new THREE.CatmullRomCurve3(pts.map(([u, w, z]) => new THREE.Vector3(u, z, -w))), g = new THREE.TubeGeometry(c, n, 1, seg), P = g.attributes.position, m = new THREE.Vector3(); // drawn 1 m thick, then drawn in to its real thickness
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, m); const r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= seg; j++) { const o = i * (seg + 1) + j; P.setXYZ(o, m.x + (P.getX(o) - m.x) * r, m.y + (P.getY(o) - m.y) * r, m.z + (P.getZ(o) - m.z) * r); } } s.add(g, k, col);
}
// smooth rings between the corners of a profile
const smooth = (prof, n = 4) => new THREE.SplineCurve(prof.map(p => new THREE.Vector2(...p))).getPoints((prof.length - 1) * n).map(p => [Math.max(0, p.x), p.y]);
const curl = (cx, cz, r, from, turns, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = from + turns * t * Math.PI * 2, R = r * (1 - .78 * t); return [cx + Math.cos(a) * R, cz + Math.sin(a) * R]; });
export function chandelier(s) {
  const ball = [[0, -.62], [.022, -.612], [.034, -.59], [.022, -.565], [.012, -.55], [.03, -.535], [.05, -.52]]; s.turned(smooth(ball, 3), BRASS, PALE, [0, 0, 0], 18);
  s.turned(Array.from({ length: 19 }, (_, i) => { const a = -1.36 + i / 18 * 2.72; return [Math.cos(a) * .225, -.31 + Math.sin(a) * .215]; }), BRASS, YELLOW, [0, 0, 0], 36); // the ball, 45 cm across
  s.turned(smooth([[.048, -.1], [.075, -.085], [.06, -.06], [.032, -.03], [.045, .02], [.09, .05], [.095, .075], [.05, .1], [.028, .15], [.04, .22], [.07, .27], [.06, .32], [.03, .36], [.024, .43], [.06, .47], [.068, .495], [.035, .53], [.022, .6], [.035, .68], [.05, .73], [.03, .78], [.018, .86], [.03, .92], [.012, .97]], 3), BRASS, YELLOW, [0, 0, 0], 16);
  for (const [n, r, z, o, sc] of [[8, .78, .06, 0, 1], [8, .5, .48, Math.PI / 8, .66]]) for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + o, c = Math.cos(a), q = Math.sin(a), at = l => l.map(([x, y]) => [c * x, q * x, y]), R = r - .06;
    bent(s, at([[.05, z], [.06 + R * .16, z + .085 * sc], [.06 + R * .34, z + .05 * sc], [.06 + R * .5, z - .09 * sc], [.06 + R * .68, z - .2 * sc], [.06 + R * .87, z - .17 * sc], [r - .008, z - .05 * sc], [r, z + .03 * sc]]), .0125, .0085, BRASS, YELLOW, 20, 6);
    bent(s, at(curl(.06 + R * .56, z - .055 * sc, .062 * sc, -2.3, 1.25)), .0085, .005, BRASS, YELLOW, 16, 5); bent(s, at(curl(.06 + R * .3, z - .03 * sc, .055 * sc, 1.4, -1.2)), .0075, .0045, BRASS, YELLOW, 14, 5); // scrolls below the bend
    s.add(new THREE.SphereGeometry(.014, 7, 5), BRASS, PALE, { at: [c * (.06 + R * .68), q * (.06 + R * .68), z - .222 * sc] });
    const Z = z + .03 * sc, w = sc < 1 ? .078 : .098; s.turned([[.008, -.022], [.02, -.012], [w * .7, .002], [w, .018], [w + .003, .022], [w - .008, .02], [w * .6, .009], [.02, .008]], BRASS, YELLOW, [c * r, q * r, Z], 16); s.turned([[.011, .006], [.02, .014], [.012, .026], [.017, .05], [.0195, .056], [.012, .057]], BRASS, PALE, [c * r, q * r, Z], 9);
    s.add(new THREE.CylinderGeometry(.0105, .0115, .15, 7), PLAIN, '#efe7d6', { at: [c * r, q * r, Z + .13] }); s.turned([[0, 0], [.009, .006], [.0125, .018], [.008, .038], [0, .062]], FLAME, '#ffd9a0', [c * r, q * r, Z + .207], 7); }
  // gilded leaves that turn outwards, and a small bird with open wings above
  for (const [z, n, r, o] of [[.8, 6, .15, .2], [.93, 5, .1, .6]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + o, c = Math.cos(a), q = Math.sin(a); bent(s, [[c * .015, q * .015, z], [c * r * .5, q * r * .5, z + .075], [c * r, q * r, z + .07], [c * r * 1.12, q * r * 1.12, z + .02], [c * r * .92, q * r * .92, z]], .015, .006, GOLD, GILT, 9, 5); s.add(new THREE.SphereGeometry(.034, 7, 5), GOLD, GILT, { at: [c * r * .62, q * r * .62, z + .075], size: [1, .35, 1] }); }
  s.add(new THREE.SphereGeometry(.036, 10, 7), GOLD, GILT, { at: [0, 0, 1.05], size: [1, 1.5, .8] }); s.add(new THREE.SphereGeometry(.019, 8, 6), GOLD, GILT, { at: [.014, 0, 1.115] }); for (const q of [-1, 1]) for (let i = 0; i < 4; i++) bent(s, [[0, q * .02, 1.07 - i * .012], [0, q * (.07 + .012 * i), 1.115 - i * .022], [-.01, q * (.145 - .014 * i), 1.135 - i * .036]], .011, .004, GOLD, GILT, 5, 4);
  s.add(new THREE.TorusGeometry(.028, .006, 6, 14), BRASS, PALE, { at: [0, 0, 1.155] });
}
// what stands out from a painted memorial: columns, cornices, an oval frame, figures and vases. u is its middle, v half its width, q the wall it hangs on, w that wall's face
export function memorial(s, u, q, w, z, h, dark) {
  const v = h * .27, up = y => z + h * (1 - y), out = d => w - q * d, box = (a, b, y0, y1, d, k, c) => s.box(u - v + a * 2 * v, u - v + b * 2 * v, Math.min(out(.1), out(d)), Math.max(out(.1), out(d)), up(y1), up(y0), k, c), stone = dark ? '#2b2a2c' : '#7a726a', red = dark ? '#5d2a22' : '#8a8176';
  for (const [y, d, a] of [[.285, .3, .15], [.268, .34, .135], [.255, .37, .12], [.65, .3, .15], [.668, .34, .13], [.69, .28, .17]]) box(a, 1 - a, y - .016, y, d, y === .268 || y === .668 ? GOLD : PLAIN, y === .268 || y === .668 ? GILT : stone);
  for (const x of [.2, .3, .7, .8]) { const r = h * (x === .3 || x === .7 ? .011 : .015), Z = up(.634), H = up(.285) - Z; s.turned([[r * 1.6, 0], [r * 1.6, H * .02], [r * 1.15, H * .045], [r * 1.05, H * .07], [r * 1.05, H * .4], [r * .85, H * .87], [r * 1.2, H * .9], [r * 1.0, H * .92], [r * 1.7, H * .97], [r * 1.7, H]], MARBLE, red, [u - v + x * 2 * v, out(.24), Z], 10); for (const [t, e] of [[.93, .055], [.03, .04]]) s.turned([[r * 1.1, 0], [r * 1.6, H * e * .5], [r * 1.25, H * e]], GOLD, GILT, [u - v + x * 2 * v, out(.24), Z + H * t], 10); }
  const oval = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; oval.push([u + Math.cos(a) * v * .43, out(.215), up(.46) + Math.sin(a) * h * .152]); } bent(s, oval, h * .0095, h * .0095, GOLD, GILT, 40, 6); for (let i = 0; i < 20; i++) { const [a, b, c] = oval[i * 2]; s.add(new THREE.SphereGeometry(h * .0085, 6, 4), GOLD, '#dcb054', { at: [u + (a - u) * 1.14, b, up(.46) + (c - up(.46)) * 1.12] }); }
  // the broken gable, its scrolls and what stands on it
  for (const t of [-1, 1]) { bent(s, [[u + t * v * .7, out(.26), up(.238)], [u + t * v * .56, out(.27), up(.19)], [u + t * v * .34, out(.27), up(.178)], [u + t * v * .2, out(.27), up(.2)], [u + t * v * .27, out(.27), up(.217)], [u + t * v * .33, out(.27), up(.2)]], h * .012, h * .006, GOLD, GILT, 16, 6);
    figure(s, u + t * v * .82, out(.24), up(.24), h * .13, t); figure(s, u + t * v * .84, out(.225), up(.63), h * .235, t); s.turned([[h * .012, 0], [h * .02, h * .018], [h * .008, h * .03], [h * .014, h * .045], [0, h * .06]], GOLD, GILT, [u + t * v * .8, out(.24), up(.76)], 8);
    bent(s, [[u + t * v * .62, out(.24), up(.69)], [u + t * v * .6, out(.25), up(.76)], [u + t * v * .36, out(.25), up(.81)], [u + t * v * .24, out(.24), up(.775)], [u + t * v * .36, out(.24), up(.755)]], h * .011, h * .005, GOLD, GILT, 16, 6); }
  figure(s, u, out(.26), up(.178), h * .15, 0); s.add(new THREE.SphereGeometry(h * .026, 10, 8), GOLD, GILT, { at: [u, out(.24), up(.74)], size: [1, 1.2, .8] }); for (const t of [-1, 1]) s.add(new THREE.SphereGeometry(h * .03, 8, 6), GOLD, GILT, { at: [u + t * h * .045, out(.22), up(.735)], size: [1.3, .55, .35] }); // a winged head
}
// a small carved figure in a robe, seen from afar
function figure(s, u, w, z, h, lean) {
  s.turned(smooth([[h * .17, 0], [h * .16, h * .1], [h * .115, h * .42], [h * .13, h * .6], [h * .12, h * .72], [h * .045, h * .8]], 2), GOLD, '#c79c4c', [u, w, z], 9); s.add(new THREE.SphereGeometry(h * .075, 8, 7), GOLD, '#d8b273', { at: [u, w, z + h * .88], size: [1, 1.2, 1] });
  for (const t of [-1, 1]) bent(s, [[u + t * h * .1, w, z + h * .7], [u + t * h * .2, w, z + h * (.55 + .12 * t * lean)], [u + t * h * (.16 + .1 * lean * t), w, z + h * (.42 + .3 * Math.max(0, t * lean))]], h * .035, h * .022, GOLD, '#c79c4c', 6, 5);
}
// a plain wooden chair with a woven seat; dir 1 looks towards +w
export function chair(s, u, w, z, dir, col = '#8a5a34') {
  for (const a of [-.19, .19]) { s.box(u + a - .016, u + a + .016, w + dir * .17 - .016, w + dir * .17 + .016, z, z + .44, WOOD, col); s.rod([u + a, w - dir * .19, z], [u + a, w - dir * .245, z + .9], .017, WOOD, col, 6); s.rod([u + a, w - dir * .18, z + .2], [u + a, w + dir * .17, z + .2], .011, WOOD, col, 5); }
  s.box(u - .215, u + .215, w - .2, w + .2, z + .43, z + .46, WOOD, '#b08a55'); for (const y of [.6, .72, .84]) s.box(u - .19, u + .19, Math.min(w - dir * (.2 + y * .05), w - dir * (.215 + y * .05)), Math.max(w - dir * (.2 + y * .05), w - dir * (.215 + y * .05)), z + y - .025, z + y + .03, WOOD, col); s.rod([u - .19, w + dir * .17, z + .28], [u + .19, w + dir * .17, z + .28], .011, WOOD, col, 5);
}
