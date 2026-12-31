// What both map builders use (build-data.mjs: the inner town in one piece, outer.mjs: the town round it, tile by tile): shapes on the plane, roofs, traffic lights, bus lines.
import CL from 'clipper-lib';
import { ShapeUtils, Vector2 } from 'three';
import { LAT0, LON0, KX, KY } from './geo.mjs';
globalThis.self = globalThis.window = globalThis; // the roof library is a browser build
const { default: SKEL } = await import('straight-skeleton'), { SkeletonBuilder } = SKEL; await SkeletonBuilder.init();
export const P = g => [(g.lon - LON0) * KX, (g.lat - LAT0) * KY];
export const r2 = v => Math.round(v * 100) / 100;
export const rnd = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const same = (a, b) => a[0] === b[0] && a[1] === b[1];

// ---------- geometry helpers ----------
export const S = 100;
export const toC = r => r.map(p => ({ X: Math.round(p[0] * S), Y: Math.round(p[1] * S) }));
export const fromC = r => r.map(p => [p.X / S, p.Y / S]);
export const { ctUnion, ctDifference, ctIntersection } = CL.ClipType;
export function clip(a, b, type) {
  const c = new CL.Clipper(), out = new CL.Paths(), nz = CL.PolyFillType.pftNonZero;
  if (a.length) c.AddPaths(a, CL.PolyType.ptSubject, true);
  if (b.length) c.AddPaths(b, CL.PolyType.ptClip, true);
  c.Execute(type, out, nz, nz);
  return CL.Clipper.CleanPolygons(out, 3).filter(p => p.length > 2);
}
export const union = a => clip(a, [], ctUnion), minus = (a, b) => clip(a, b, ctDifference), inter = (a, b) => clip(a, b, ctIntersection);
export function offset(paths, d, open) {
  const o = new CL.ClipperOffset(2, 8), out = new CL.Paths();
  o.AddPaths(paths, open ? CL.JoinType.jtRound : CL.JoinType.jtMiter, open ? CL.EndType.etOpenRound : CL.EndType.etClosedPolygon);
  o.Execute(out, d * S); return out;
}
export function tree(paths) { // -> [{outer, holes}]
  const c = new CL.Clipper(), t = new CL.PolyTree();
  c.AddPaths(paths, CL.PolyType.ptSubject, true);
  c.Execute(ctUnion, t, CL.PolyFillType.pftNonZero, CL.PolyFillType.pftNonZero);
  return CL.JS.PolyTreeToExPolygons(t).filter(e => Math.abs(CL.Clipper.Area(e.outer)) > 0.3 * S * S)
    .map(e => [fromC(e.outer), ...e.holes.map(fromC)]);
}
export const onIsles = p => p[1] > 640 && p[0] > 850 + Math.max(0, p[1] - 1050) * .35; // the harbour islands: everything there is from this century
export const area = r => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
export const orient = (r, ccw) => (area(r) > 0) === ccw ? r : r.slice().reverse();
export const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const centre = r => { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; };
export function chain(lines) { // join ways end to end
  lines = lines.map(l => l.slice()); const out = [];
  while (lines.length) {
    let l = lines.pop(), hit = true;
    while (hit && !same(l[0], l.at(-1))) {
      hit = false;
      for (let i = 0; i < lines.length; i++) {
        const m = lines[i];
        if (same(l.at(-1), m[0])) l = l.concat(m.slice(1)); else if (same(l.at(-1), m.at(-1))) l = l.concat(m.slice().reverse().slice(1));
        else if (same(l[0], m.at(-1))) l = m.concat(l.slice(1)); else if (same(l[0], m[0])) l = m.slice().reverse().concat(l.slice(1)); else continue;
        lines.splice(i, 1); hit = true; break;
      }
    }
    out.push(l);
  }
  return out;
}
export function rings(e) { // polygon element -> [outer, ...holes][]
  if (e.type === 'way') { if (!e.geometry) return []; const g = e.geometry.map(P); return g.length > 3 && same(g[0], g.at(-1)) ? [[g.slice(0, -1)]] : []; }
  if (!e.members) return [];
  const get = role => chain(e.members.filter(m => m.type === 'way' && m.geometry && (m.role || 'outer') === role).map(m => m.geometry.filter(Boolean).map(P))).filter(l => l.length > 3 && same(l[0], l.at(-1))).map(l => l.slice(0, -1));
  const inn = get('inner');
  return get('outer').map(o => [o, ...inn.filter(h => inside(h[0], o))]);
}

// ---------- roofs ----------
export function roof(b) {
  const flat = () => ({ flat: 1 });
  if (/flat|dome|round|onion/.test(b.shape)) return flat();
  if (b.shape === 'skillion') return flat();
  const ring = b.r.map((r, i) => { const s = r.filter((p, k) => { const u = r[(k + r.length - 1) % r.length], v = r[(k + 1) % r.length]; return Math.abs((p[0] - u[0]) * (v[1] - p[1]) - (p[1] - u[1]) * (v[0] - p[0])) > .02 * Math.hypot(v[0] - u[0], v[1] - u[1]); }); return [...s, s[0]]; });
  // roof:orientation=across: the ridge crosses the longer side, as in the row along Møllestien. The skeleton puts it along the longer side, so stretch the
  // plan until the other side is the longer one, and undo that afterwards.
  let undo = p => p; if (b.t['roof:orientation'] === 'across' && b.a < 400 && !onIsles(b.c)) {
    let L = 0, u = [1, 0]; const o = ring[0]; for (let i = 1; i < o.length; i++) { const dx = o[i][0] - o[i - 1][0], dy = o[i][1] - o[i - 1][1], l = Math.hypot(dx, dy); if (l > L) { L = l; u = [dx / l, dy / l]; } }
    const ext = (a, c) => { const q = o.map(p => p[0] * a + p[1] * c); return Math.max(...q) - Math.min(...q); }, m = 1.7 * ext(u[0], u[1]) / ext(-u[1], u[0]), pull = k => p => { const e = ((p[0] - b.c[0]) * -u[1] + (p[1] - b.c[1]) * u[0]) * (k - 1); return [p[0] - u[1] * e, p[1] + u[0] * e, ...p.slice(2)]; };
    if (m > 1) { undo = pull(1 / m); for (const r of ring) r.forEach((p, i) => { r[i] = pull(m)(p); }); }
  }
  if (ring.some(r => r.length < 4)) return flat();
  let sk; try { sk = SkeletonBuilder.buildFromPolygon(ring); } catch { return flat(); }
  if (!sk) return flat();
  const V = sk.vertices.map(v => [v[0], v[1], v[2]]), F = sk.polygons, top = Math.max(...V.map(v => v[2]));
  if (!(top > .3)) return flat();
  if (b.shape !== 'hipped' && b.shape !== 'pyramidal') {
    const tri = F.filter(f => f.length === 3 && f.filter(i => V[i][2] < .01).length === 2), uses = new Map();
    for (const f of tri) { const k = f.find(i => V[i][2] >= .01); uses.set(k, (uses.get(k) || 0) + 1); }
    for (const f of tri) {
      const k = f.find(i => V[i][2] >= .01), [p, q] = f.filter(i => i !== k).map(i => V[i]);
      if (uses.get(k) > 1 || Math.hypot(undo(p)[0] - undo(q)[0], undo(p)[1] - undo(q)[1]) > 17) continue;
      const nb = new Set(); for (const g of F) { const i = g.indexOf(k); if (i >= 0) for (const m of [g[(i + 1) % g.length], g[(i + g.length - 1) % g.length]]) if (V[m][2] >= .01) nb.add(m); }
      let t = .5;
      if (nb.size === 1) { const m = V[[...nb][0]], K = V[k], dx = K[0] - m[0], dy = K[1] - m[1], ex = q[0] - p[0], ey = q[1] - p[1], det = dx * ey - dy * ex; if (Math.abs(det) > 1e-6) { const s = ((p[1] - K[1]) * dx - (p[0] - K[0]) * dy) / -det; if (s > .15 && s < .85) t = s; } }
      V[k][0] = p[0] + (q[0] - p[0]) * t; V[k][1] = p[1] + (q[1] - p[1]) * t; f.gable = 1;
    }
  }
  const want = b.RH > 0 ? (b.src === 'measured' ? Math.min(b.RH, top * 1.7) : b.RH) : Math.min(top * (b.a < 300 ? 1.05 : .95), /church|cathedral/.test(b.t.building) ? 13 : 7.5), k = want / top;
  return { v: V.map(undo).map(v => [r2(v[0]), r2(v[1]), r2(v[2] * k)]), f: F.map(f => f.slice()), g: F.map(f => f.gable ? 1 : 0), h: r2(want) };
}

// ---------- lanes, stop lines and arrows ----------
export function split(w) { // lanes in and against the direction of the way, with their turn arrows
  const t = w.t, n = +t.lanes || (t.oneway === 'yes' ? 1 : 2), f = t['turn:lanes:forward'], k = t['turn:lanes:backward'], arr = (s, m) => s ? s.split('|') : Array(m).fill('');
  if (t.oneway === 'yes') return [arr(t['turn:lanes'], n), []]; const nk = k ? k.split('|').length : f ? n - f.split('|').length : Math.floor(n / 2); return [arr(f, Math.max(1, n - nk)), arr(k, Math.max(1, nk))];
}
export function dividers(w, wid) { if (!/tertiary|secondary|primary|unclassified/.test(w.t.highway) || wid(w) < 6) return; const [f, k] = split(w), n = f.length + k.length; if (n < 2) return; return Array.from({ length: n - 1 }, (_, i) => r2(wid(w) / 2 - wid(w) / n * (i + 1))); } // metres left of the centre line
// stop lines in front of the crossings with lights
export function stopLines({ props, nodes, roadsAll, minor, wid }) { const deg = new Map(), key = p => Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4), sig = nodes(t => t.highway === 'traffic_signals' || t.crossing === 'traffic_signals').map(P); props.stoplines = [];
  for (const w of roadsAll.filter(w => !minor(w))) w.g.forEach((p, i) => deg.set(key(p), (deg.get(key(p)) || 0) + (i && i < w.g.length - 1 ? 2 : 1)));
  const where = (w, x, y) => w.g.findIndex(p => Math.hypot(p[0] - x, p[1] - y) < 1.6), roadsHere = (x, y) => roadsAll.filter(w => !minor(w) && where(w, x, y) >= 0);
  for (const [x, y, , , long = 2.6] of props.crossings) { if (!sig.some(s => Math.hypot(s[0] - x, s[1] - y) < 28)) continue;
    // arms leading away from the crossing: how far to the next junction, and the lanes that come in along them
    const arms = roadsHere(x, y).flatMap(w => [1, -1].flatMap(s => { const g = w.g, i = where(w, x, y); if (!g[i + s]) return []; let l = 0, far = 1e3; for (let j = i; g[j + s]; j += s) { l += Math.hypot(g[j + s][0] - g[j][0], g[j + s][1] - g[j][1]); if (deg.get(key(g[j + s])) > 2) { far = l; break; } } return [{ w, far, q: g.slice(0).filter((_, k) => (k - i) * s > 0).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y)).find(p => Math.hypot(p[0] - x, p[1] - y) > 4) || g[i + s], len: l, L: split(w)[s > 0 ? 1 : 0] }]; }));
    const near = Math.min(...arms.map(a => a.far)); for (const { w, q, L, far, len } of arms) { if (!L.length || near < 40 && far <= near) continue; const l = Math.hypot(x - q[0], y - q[1]); if (l < 3) continue; const [f, k] = split(w), lw = wid(w) / (f.length + k.length), d = [(x - q[0]) / l, (y - q[1]) / l]; props.stoplines.push([r2(x - d[0] * (long / 2 + 1.1)), r2(y - d[1] * (long / 2 + 1.1)), r2(Math.atan2(d[1], d[0])), r2(lw), r2(wid(w) / 2), r2(Math.min(26, Math.min(len, far) - 3)), L]); } }
}

// ---------- traffic lights ----------
export function trafficLights({ props, nodes, roadsAll, minor, wid, near, free, clearOf, WALK, out = () => false }) { const junctions = []; props.men = [];
  const isSig = e => e.tags.highway === 'traffic_signals', all = nodes(t => t.highway === 'traffic_signals' || t.crossing === 'traffic_signals').map(e => ({ e, p: P(e) })).filter(q => near(q.p) && !out(q.p)), heaps = []; for (const q of all) { const hit = heaps.filter(h => h.some(o => Math.hypot(o.p[0] - q.p[0], o.p[1] - q.p[1]) < 32)); for (const h of hit) heaps.splice(heaps.indexOf(h), 1); heaps.push([q, ...hit.flat()]); }
  const apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), main = roadsAll.filter(w => !minor(w)), missing = [];
  for (const heap of heaps) { const s = [], x = [];
    for (const { e, p } of heap) if (isSig(e)) { const here = main.flatMap(w => { const i = w.g.findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .3); return i < 0 ? [] : [[w, i]]; }), deg = here.reduce((n, [w, i]) => n + (i > 0) + (i < w.g.length - 1), 0), way = e.tags['traffic_signals:direction'] || e.tags.direction;
      for (const [w, i] of here) for (const k of [1, -1]) { if (w.t.oneway === 'yes' ? k < 0 : way === 'forward' && k < 0 || way === 'backward' && k > 0) continue; let n = i - k; while (w.g[n - k] && w.g[n] && Math.hypot(w.g[n][0] - p[0], w.g[n][1] - p[1]) < 4) n -= k; const q = w.g[n]; if (!q) continue; const l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (l < .5) continue; const d = [(p[0] - q[0]) / l, (p[1] - q[1]) / l], h = Math.atan2(d[1], d[0]), knot = deg > 2;
        // the line on the street, where the crossing has one; otherwise a new one
        const line = props.stoplines.map(o => { const dx = o[0] - p[0], dy = o[1] - p[1]; return [o, dx * d[0] + dy * d[1], Math.abs(dy * d[0] - dx * d[1])]; }).filter(([o, u, v]) => apart(o[2], h) < .6 && v < 5 && (knot ? u > -26 && u < 2 : Math.abs(u) < 14)).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]))[0]; let at; if (line) at = line[0].slice(0, 3); else { const o = knot ? 8 : 0; at = [r2(p[0] - d[0] * o), r2(p[1] - d[1] * o), r2(h)]; const lanes = split(w)[k > 0 ? 0 : 1], [f, b] = split(w); if (lanes.length) props.stoplines.push([...at, r2(wid(w) / (f.length + b.length)), r2(wid(w) / 2), 4, lanes.map(() => '')]); }
        if (!s.some(o => Math.hypot(o[0] - at[0], o[1] - at[1]) < 3 && apart(o[2], at[2]) < .6)) s.push([...at, r2(wid(w) / 2)]); } }
    for (const c of props.crossings) if (heap.some(q => Math.hypot(q.p[0] - c[0], q.p[1] - c[1]) < (isSig(q.e) ? 12 : 6))) x.push([c[0], c[1], c[2], c[3], c[4] || 2.6]);
    if (!s.length) { missing.push(heap[0].p.map(Math.round)); continue; } const real = x.length; for (const o of s) if (!x.some(c => Math.hypot(c[0] - o[0], c[1] - o[1]) < 10)) x.push([o[0], o[1], o[2], r2(o[3] * 2), 0]); // no zebra there, but people cross all the same
    // two phases: split the headings (as axes, either way round) into the two groups that hold together best
    const ax = s.map(o => o[2] * 2), dev = (l, m) => l.reduce((n, v) => n + apart(v, m) ** 2, 0); let best = [1e9]; for (const m of ax) for (const n of ax.concat(m + Math.PI)) { const g = ax.map(v => apart(v, m) <= apart(v, n) ? 0 : 1), e = ax.reduce((t, v, i) => t + apart(v, g[i] ? n : m) ** 2, 0) + (apart(m, n) < .9 ? 50 : 0); if (e < best[0]) best = [e, m, n]; }
    const lanes = [0, 0], of = h => apart(h * 2, best[1]) <= apart(h * 2, best[2]) ? 0 : 1; for (const o of s) lanes[of(o[2])] += o[3]; const flip = lanes[1] > lanes[0] ? 1 : 0; for (const o of s) o.push(of(o[2]) ^ flip); const id = junctions.length;
    const post = (list, x, y, a, p) => { if (!free(x, y, .2, WALK) || !clearOf(x, y, .9, 'trees', 'lamps', 'bikes', 'signals', 'men')) return false; props[list].push([r2(x), r2(y), r2(a), id, p]); return true; };
    for (const [X, Y, h, half, p] of s) { const C = Math.cos(h), S = Math.sin(h), at = (u, v) => [X + C * u - S * v, Y + S * u + C * v], back = h + Math.PI; // beside the line on the right, and one more across the junction
      near1: for (let v = half + .5; v < half + 5; v += .4) for (const u of [.8, .2, 1.6, 2.6]) if (post('signals', ...at(u, -v), back, p)) break near1;
      far1: for (let u = 16; u < 34; u += 1.5) for (let v = half + .5; v < half + 4; v += .7) for (const k of [1, -1]) if (post('signals', ...at(u, v * k), back, p)) break far1; }
    x.forEach((c, i) => { const [X, Y, a, w, long] = c, p = of(a) ^ flip; c.length = 4; c.push(p); if (i >= real) return; const C = Math.cos(a), S = Math.sin(a); for (const k of [1, -1]) post1: for (const u of [long / 2 + .5, -long / 2 - .5, long / 2 + 1.2, -long / 2 - 1.2]) for (const o of [.6, 1, 1.6, 2.4]) { const v = k * (w / 2 + o); if (post('men', X + C * u - S * v, Y + S * u + C * v, a - k * Math.PI / 2, p)) break post1; } });
    const c = [0, 1].map(i => r2([...s, ...x].reduce((n, q) => n + q[i], 0) / (s.length + x.length))); junctions.push({ c, s, x }); }
  console.log('junctions with lights', junctions.length, 'approaches', junctions.reduce((n, j) => n + j.s.length, 0), 'posts', props.signals.length, 'for people', props.men.length, 'phases', junctions.map(j => j.s.map(o => o[4]).join('')).join(' '), 'left out', JSON.stringify(missing));
  return junctions;
}

// ---------- bus lines ----------
export function busLines({ roadList, els, routes }) {
const mend = chains => { const end = k => { const g = roadList[Math.abs(k) - 1].g; return k > 0 ? g.at(-1) : g[0]; }, start = k => end(-k), id = p => p.map(v => v.toFixed(1)).join(), from = new Map();
  roadList.forEach((r, i) => { if (!/tertiary|secondary|primary|residential|unclassified|living_street/.test(r.k)) return; for (const k of r.o ? [i + 1] : [i + 1, -i - 1]) { const q = id(start(k)); from.has(q) ? from.get(q).push(k) : from.set(q, [k]); } });
  const long = k => { const g = roadList[Math.abs(k) - 1].g; let s = 0; for (let i = 1; i < g.length; i++) s += Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); return s; };
  for (let i = 0; i + 1 < chains.length;) { const a = chains[i].r.at(-1), b = chains[i + 1].r[0], p = end(a), q = start(b), gap = Math.hypot(p[0] - q[0], p[1] - q[1]), most = Math.min(320, gap * 2 + 60), best = new Map([[id(p), 0]]), open = [[0, id(p), []]]; let way = null;
    if (gap < 200) while (open.length) { open.sort((u, v) => u[0] - v[0]); const [d, n, l] = open.shift(); if (n === id(q)) { way = l; break; } for (const k of from.get(n) || []) { if (k === -(l.at(-1) ?? a)) continue; const m = id(end(k)), D = d + long(k); if (D < most && D < (best.get(m) ?? 1e9)) { best.set(m, D); open.push([D, m, [...l, k]]); } } }
    if (way) { chains[i].r.push(...way, ...chains[i + 1].r); chains.splice(i + 1, 1); } else i++; } };
{ const of = new Map(), way = new Map(els.filter(e => e.type === 'way' && e.tags?.highway).map(e => [e.id, e])), out = [], seen = new Set(); roadList.forEach((r, i) => of.has(r.id) ? of.get(r.id).push(i) : of.set(r.id, [i]));
  for (const e of routes) { const t = e.tags; if (!/Midttrafik/.test(t.network || '') || !t.ref) continue; // coaches to other countries are left out
    const ends = t.name.replace(/^[^:]*:\s*/, '').split(/\s*(?:<=>|=>| - )\s*/), two = /<=>/.test(t.name), short = n => n.replace(/ indg\. H| ?\/.*| via .*/g, '').trim(), to = short(ends.at(-1)), from = short(ends[0]);
    const l = e.members.filter(m => m.type === 'way' && !/platform|stop/.test(m.role)).map(m => way.get(m.ref)), at = w => w.geometry.map(p => p.lat + ',' + p.lon), chains = []; let run = null;
    l.forEach((w, i) => { const r = w && of.get(w.id); if (!r) { run = null; return; } const g = at(w), prev = l[i - 1], next = l[i + 1], last = run && run.end, share = (v, q) => v && at(v).includes(q); let d = 0; if (last) d = g[0] === last ? 1 : g.at(-1) === last ? -1 : 0; if (!d) { run = null; d = next && share(next, g.at(-1)) ? 1 : next && share(next, g[0]) ? -1 : 0; }
      const against = d < 0 && w.tags.oneway === 'yes' && w.tags['oneway:bus'] !== 'no' && w.tags['oneway:psv'] !== 'no'; if (!d || against) { run = null; return; } if (!run) chains.push(run = { r: [] }); const part = d > 0 ? r : [...r].reverse(); part.forEach((k, n) => { if (n) chains.push(run = { r: [] }); run.r.push(d * (k + 1)); }); run.end = d > 0 ? g.at(-1) : g[0]; });
    mend(chains);
    // an old entry has one relation for both ways: driven back as well where no street is one-way
    const back = two ? chains.filter(c => c.r.every(k => !roadList[Math.abs(k) - 1].o)).map(c => ({ r: c.r.map(k => -k).reverse(), back: 1 })) : [];
    for (const c of chains.concat(back)) { const L = c.r.reduce((s, k) => { const g = roadList[Math.abs(k) - 1].g; for (let i = 1; i < g.length; i++) s += Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); return s; }, 0), dest = c.back ? from : to, id = t.ref + dest + c.r; if (L < 250 || seen.has(id)) continue; seen.add(id); for (const k of c.r) roadList[Math.abs(k) - 1].b = 1; out.push({ l: t.ref, to: dest, c: parseInt(t.ref) >= 100 ? 1 : 0, r: c.r }); } }
  console.log(`bus lines: ${out.length} ways of ${new Set(out.map(o => o.l)).size} lines`); return out; }
}

// ---------- walls ----------
// own: which house has each half metre, cell(x, y) its number, top(o, b) the roof edge of o as seen from the floor of b
export function raiseWalls({ B, own, kind, aloft, cell, top }) {
const bins = new Map(), key = (x, y) => Math.floor(x / 10) + ',' + Math.floor(y / 10);
B.forEach((b, i) => b.r.flat().forEach(p => { const k = key(...p); bins.has(k) || bins.set(k, []); bins.get(k).push([i, p]); }));
for (const [bi, b] of B.entries()) {
  b.walls = [];
  for (const r of b.r) for (let i = 0; i < r.length; i++) {
    const a = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < .05) continue;
    const d = [(q[0] - a[0]) / L, (q[1] - a[1]) / L], n = [d[1], -d[0]], cuts = new Set([0, L]);
    for (let gx = Math.floor((Math.min(a[0], q[0]) - 1) / 10); gx <= Math.floor((Math.max(a[0], q[0]) + 1) / 10); gx++) for (let gy = Math.floor((Math.min(a[1], q[1]) - 1) / 10); gy <= Math.floor((Math.max(a[1], q[1]) + 1) / 10); gy++)
      for (const [o, p] of bins.get(gx + ',' + gy) || []) if (o !== bi) { const u = (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1], v = Math.abs((p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]); if (v < .25 && u > .3 && u < L - .3) cuts.add(u); }
    const cs = [...cuts].sort((x, y) => x - y);
    for (let k = 0; k + 1 < cs.length; k++) {
      const u0 = cs[k], u1 = cs[k + 1]; if (u1 - u0 < .05) continue;
      // walls buried in, or sharing a plane with, a taller overlapping shape
      if ([.25, .5, .75].every(f => { const u = u0 + (u1 - u0) * f, c = cell(a[0] + d[0] * u - n[0] * .5, a[1] + d[1] * u - n[1] * .5), o = c < 0 ? -1 : own[c]; return o >= 0 && o !== bi && B[o].minH <= b.minH + .1 && u1 - u0 > 1 && !((onIsles(b.c) || b.many || b.minH > 2.5) && B[o].H < b.H - .6); })) continue;
      let base = b.minH, cover = 0, kin = 0;
      for (const f of [.25, .5, .75]) { const u = u0 + (u1 - u0) * f, c = cell(a[0] + d[0] * u + n[0] * .55, a[1] + d[1] * u + n[1] * .55), o = c < 0 ? -1 : own[c]; if (o >= 0 && o !== bi) kin = b.of && b.of === B[o].of || b.t.name && b.t.name === B[o].t.name; if (o >= 0 && o !== bi) cover = f === .25 ? top(B[o], b) : Math.min(cover, top(B[o], b)); else cover = 0, void 0; if (!cover) break; }
      if (cover >= b.H - .3) continue;
      if (cover) base = Math.max(base, cover - .3);
      // a tower standing on a lower house begins at that roof
      if (b.minH > 2.5) { const c = cell(a[0] + d[0] * (u0 + u1) / 2 - n[0] * .5, a[1] + d[1] * (u0 + u1) / 2 - n[1] * .5), o = c < 0 ? -1 : own[c]; if (o >= 0 && o !== bi && !cover && B[o].H < b.H - .6) { const e = cell(a[0] + d[0] * (u0 + u1) / 2 + n[0] * .55, a[1] + d[1] * (u0 + u1) / 2 + n[1] * .55); if (e >= 0 && own[e] === o) base = Math.max(base, B[o].H - .3); } }
      let street = 0;
      if (!cover) for (const s of [-.5, 0, .5]) {
        const u = (u0 + u1) / 2, dx = n[0] + d[0] * s, dy = n[1] + d[1] * s, m = Math.hypot(dx, dy);
        for (let z = .8; z < 24; z += .7) { const c = cell(a[0] + d[0] * u + dx / m * z, a[1] + d[1] * u + dy / m * z); if (c < 0 || own[c] >= 0 && own[c] !== bi) break; if (aloft[c] || [0, 4, 5, 2].includes(kind[c]) || kind[c] === 1 && z > 2) { street = 1; break; } }
        if (street) break;
      }
      b.walls.push({ a: [a[0] + d[0] * u0, a[1] + d[1] * u0], b: [a[0] + d[0] * u1, a[1] + d[1] * u1], n, L: u1 - u0, base, street, party: cover && !(kin && (onIsles(b.c) || b.many || b.minH > 2.5)) ? 1 : 0, shops: [] });
    }
  }
}
}
// walls and gables on one plane: the lower of two that face the same way steps back, or they flicker
export function stepBack(B) {
  const CS = S; { const S = [], bin = new Map(); let hidden = 0, moved = 0;
  // a low part inside a taller house has no roof or walls to show
  for (const b of B) { const o = B.find(o => o !== b && !o.gone && !(b.whole && b.whole === o.whole) && o.minH < 2.5 && b.minH < 2.5 && (o.H > b.H + .6 || o.H > b.H - .6 && B.indexOf(o) < B.indexOf(b)) && o.a > b.a * .97 && Math.hypot(o.c[0] - b.c[0], o.c[1] - b.c[1]) < 60 && inter([toC(b.r[0])], [toC(o.r[0])]).reduce((q, p) => q + Math.abs(CL.Clipper.Area(p)) / CS / CS, 0) > b.a * .97); if (o && b.a > 4) { b.gone = 1; b.walls = []; hidden++; } }
  for (const b of B) { if (b.gone) continue; for (const w of b.walls) if (w.L > .3) S.push({ b, w, a: w.a, d: [-w.n[1], w.n[0]], n: w.n, L: w.L, lo: w.base + b.g, hi: b.H + b.g });
    if (b.roof.v) b.roof.f.forEach((f, i) => { if (!b.roof.g[i]) return; let [p, q] = f.map(k => b.roof.v[k]).sort((s, t) => s[2] - t[2]); const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .3) return; let n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; if (n[0] * ((p[0] + q[0]) / 2 - b.c[0]) + n[1] * ((p[1] + q[1]) / 2 - b.c[1]) < 0) { [p, q] = [q, p]; n = n.map(v => -v); } S.push({ b, i, a: p, d: [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n, L, lo: b.H + b.g, hi: b.H + b.g + b.roof.h }); }); }
  S.forEach((s, k) => { const m = new Set(); for (let u = 0; ; u += 3) { const t = Math.min(u, s.L); m.add(Math.floor((s.a[0] + s.d[0] * t) / 5) + ',' + Math.floor((s.a[1] + s.d[1] * t) / 5)); if (u >= s.L) break; } for (const c of m) { bin.has(c) || bin.set(c, []); bin.get(c).push(k); } });
  const done = new Set(); for (const l of bin.values()) for (const x of l) for (const y of l) { if (x >= y) continue; const key = x * 1e6 + y; if (done.has(key)) continue; done.add(key); const p = S[x], q = S[y]; if (p.b === q.b || p.n[0] * q.n[0] + p.n[1] * q.n[1] < .9995) continue;
    const f = P => [(P[0] - p.a[0]) * p.d[0] + (P[1] - p.a[1]) * p.d[1], (P[0] - p.a[0]) * p.n[0] + (P[1] - p.a[1]) * p.n[1]], a = f(q.a), b = f([q.a[0] + q.d[0] * q.L, q.a[1] + q.d[1] * q.L]); if (Math.max(Math.abs(a[1]), Math.abs(b[1])) > .06 || Math.min(p.L, b[0]) - Math.max(0, a[0]) < .1 || Math.min(p.hi, q.hi) - Math.max(p.lo, q.lo) < .1) continue;
    const s = p.w && !q.w ? q : q.w && !p.w ? p : p.b.H + p.b.g > q.b.H + q.b.g ? q : p; s.back = 1; }
  for (const s of S) if (s.back) { moved++; if (s.w) { const o = .04 + .05 * (B.indexOf(s.b) % 5); s.w.a = [s.a[0] - s.n[0] * o, s.a[1] - s.n[1] * o]; s.w.b = [s.w.b[0] - s.n[0] * o, s.w.b[1] - s.n[1] * o]; } else s.b.roof.g[s.i] = 2; }
  console.log('one plane: hidden', hidden, 'stepped back', moved); }
}
export function setApart(B) {
// houses drawn over each other with equally high flat roofs: the later one a little higher
{ let n = 0; const shape = new Map(), at = b => { if (!shape.has(b)) shape.set(b, [ring(b.r[0])]); return shape.get(b); }; B.forEach((b, i) => { if (b.gone) return; for (let j = 0; j < i; j++) { const o = B[j]; if (o.gone || Math.abs(o.H - b.H) > .012 || Math.hypot(o.c[0] - b.c[0], o.c[1] - b.c[1]) > 90) continue; if (inter(at(b), at(o)).reduce((s, r) => s + Math.abs(area(fromC(r))), 0) > .5) { b.H += .02; j = -1; n++; } } }); console.log('roofs set apart', n); }
// parts of one house that share an edge each brought the same wall: the tallest one is enough
{ let n = 0; const same = new Map(); for (const b of B) if (!b.gone) for (const w of b.walls) { const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], k = [Math.round(m[0]), Math.round(m[1])].join(); same.has(k) || same.set(k, []); same.get(k).push([b, w]); } const drop = new Set(), close = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .03; for (const l of same.values()) for (const [b, w] of l) for (const [c, v] of l) if (b !== c && !drop.has(v) && w.a !== v.a && close(w.a, v.a) && close(w.b, v.b) && v.base <= w.base && (c.H > b.H || c.H === b.H && B.indexOf(c) < B.indexOf(b))) { drop.add(w); n++; break; } for (const b of B) if (b.walls) b.walls = b.walls.filter(w => !drop.has(w)); console.log('double walls removed', n); }
}

// ---------- cutting the ground ----------
export const TILE = 160, cutUp = (v, x, y, w, h) => { const p = inter(v, [toC([[x, y], [x + w, y], [x + w, y + h], [x, y + h]])]); if (!p.length) return []; if (w <= TILE && h <= TILE) return [p]; const a = Math.ceil(w / TILE / 2) * TILE, b = Math.ceil(h / TILE / 2) * TILE; return w >= h ? [...cutUp(p, x, y, a, h), ...cutUp(p, x + a, y, w - a, h)] : [...cutUp(p, x, y, w, b), ...cutUp(p, x, y + b, w, h - b)]; };
// some outlines with holes come out wrong when the game cuts them into triangles, and then lie over their neighbours: halve those until they are right
export const R = r => r.map(p => p.map(r2)), ring = l => toC(orient(l, true));
const amiss = p => { const all = p.flat(), t = ShapeUtils.triangulateShape(...(([o, ...h]) => [o, h])(p.map(r => r.map(q => new Vector2(...q))))), tri = t.reduce((s, f) => s + Math.abs(area(f.map(i => all[i]))), 0); return Math.abs(tri - Math.abs(area(p[0])) + p.slice(1).reduce((s, h) => s + Math.abs(area(h)), 0)); };
export const sound = (p, deep = 0) => { const q = p.map(R); if (deep > 7 || amiss(q) < .03) return [q]; const X = p[0].map(v => v[0]), Y = p[0].map(v => v[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), wide = b - a > d - c, m = r2(wide ? (a + b) / 2 : (c + d) / 2), me = p.map((r, i) => toC(orient(r, !i))), box = (x0, y0, x1, y1) => tree(inter(me, [toC([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])])).flatMap(s => sound(s, deep + 1)); return wide ? [...box(a - 1, c - 1, m, d + 1), ...box(m, c - 1, b + 1, d + 1)] : [...box(a - 1, c - 1, b + 1, m), ...box(a - 1, m, b + 1, d + 1)]; };
