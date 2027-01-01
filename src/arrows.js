// The arrows painted in a lane: a slender stem that grows broader towards the front, bends in an even curve, and ends in a broad head. Plain numbers, in the lane's own axes: u metres forward, v to the left.
// The long, curved kind used on Danish roads, 5 m from end to end; its exact proportions are judged.
// arrow('left;through') gives a list of parts; a part is a list of pieces with three or four corners, against the clock, that do not overlap
const B = (p, t) => { const s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t], d = [-3 * s * s, 3 * s * s - 6 * s * t, 6 * s * t - 3 * t * t, 3 * t * t]; const at = k => [0, 1].map(i => p.reduce((a, q, j) => a + q[i] * k[j], 0)), [x, y] = at(w), [dx, dy] = at(d), l = Math.hypot(dx, dy) || 1; return [x, y, dx / l, dy / l]; };
// a strip along the points [u, v, direction], w0 broad at its start and w1 at its end
const strip = (pts, w0, w1) => { const e = pts.map(([u, v, c, s], i) => { const w = (w0 + (w1 - w0) * i / (pts.length - 1)) / 2; return [[u + s * w, v - c * w], [u - s * w, v + c * w]]; }); return e.slice(1).map((b, i) => [e[i][0], b[0], b[1], e[i][1]]); };
const head = ([u, v, c, s], half, long, back = 0) => { const k = (m, n) => [u + m * c - n * s, v + m * s + n * c], tip = k(long, 0), a = k(-back, -half), b = k(-back, half), o = k(0, 0); return [[a, tip, o], [o, tip, b]]; }; // its back is drawn in a little at the sides
const turned = (from, side, w0, w1, size = 1, steps = 14) => { const p = [[from, 0], [from + 1.7, 0], [from + 2.5, .04 * side], [from + 2.68, .62 * side]], pts = Array.from({ length: steps + 1 }, (_, i) => B(p, i / steps)); return [...strip(pts, w0, w1), ...head(pts[steps], .6 * size, .6 * size, .1)]; };
export function arrow(turn = '') {
  const go = !turn || /through|none/.test(turn), l = turn.includes('left'), r = turn.includes('right'), parts = [];
  if (go) { const a = [[-2.5, 0, 1, 0], [1.3, 0, 1, 0]]; parts.push([...strip(a, .11, .19), ...head(a[1], .33, 1.2, .1)]); }
  else parts.push(strip([[-2.5, 0, 1, 0], [-.6, 0, 1, 0]], .11, .15));
  // beside a straight one the turn leaves the stem further back, so that the heads stay apart
  for (const [on, side] of [[l, 1], [r, -1]]) if (on) parts.push(turned(go ? -2.45 : -.6, side, go ? .11 : .15, go ? .17 : .2, go ? .78 : 1));
  return parts;
}
