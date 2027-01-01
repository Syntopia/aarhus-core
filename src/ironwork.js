// What lies in streets and pavements of cast iron: round covers over the sewers, plates over cables, small caps over the water's valves, and a drain at the kerb every 25 to 40 m.
// The patterns are our own drawings after open photos from Aarhus on Wikimedia Commons (GardarRurak, CC BY-SA; Letterix, CC BY-SA) and one from the user: rings and blocks, the town's arms, a Greek key, studs round a star. No maker's name.
// By rule: where each one lies and which pattern it has. Sizes are judged.
import * as THREE from 'three';
import { hash } from './textures.js';
import { painted, sheet, lean, far as further } from './lean.js';
import { lift } from './levels.js';
import { weatherize } from './weather.js';
export const IRON = 6;
const RINGS = 0, ARMS = 1, KEY = 2, STUDS = 3, PLATE = 4, DRAIN = 5, SQUARE = 6, CAP = 7;
// metres along and across, and corners (0: a rectangle)
export const SIZE = [[.68, .68, 30], [.68, .68, 30], [.74, .74, 30], [.74, .74, 30], [1.26, .64, 0], [.46, .46, 0], [.78, .78, 0], [.17, .17, 12]];
const KERB = .12, ROAD = [1, 2], PAVED = [3, 4, 7, 9]; // as the grid of repairs.js counts the kinds of ground

// ---------- where: plain numbers, in the worker. at(x, y): the kind of ground ----------
export function layIron(city, at) {
  const list = [], P = city.props, cells = new Map(), key = (x, y) => Math.floor(x / 4) * 65536 + Math.floor(y / 4), put = (x, y, r) => { const k = key(x, y); cells.has(k) || cells.set(k, []); cells.get(k).push([x, y, r]); };
  const clear = (x, y, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of cells.get(key(x + i * 4, y + j * 4)) || []) if (Math.hypot(q[0] - x, q[1] - y) < q[2] + r) return false; return true; };
  for (const [k, r] of Object.entries({ trees: .9, lamps: .3, benches: .9, bins: .4, bikes: .9, bollards: .2, signals: .3, men: .2, signs: .2, stops: 1.6, planters: .8, boards: .5, tables: 1 })) for (const p of P[k] || []) put(p[0], p[1], r);
  for (const g of [...city.rails || [], ...city.steel || []]) for (let i = 1; i < g.length; i++) { const [a, b] = [g[i - 1], g[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5) || 1; for (let j = 0; j < n; j++) put(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, 1); }
  // the ground is known by the metre: the same kind all round means it lies wholly on it
  const same = (x, y, m, kinds) => { const k = at(x, y); return kinds.includes(k) && at(x + m, y) === k && at(x - m, y) === k && at(x, y + m) === k && at(x, y - m) === k; };
  const add = (look, x, y, a, paved) => { const [l, w] = SIZE[look], r = Math.hypot(l, w) / (SIZE[look][2] ? 2.83 : 2); if (!clear(x, y, r + .05)) return false; put(x, y, r); list.push({ t: IRON, x, y, a, l, w, z: paved || look === CAP ? 0 : look === DRAIN ? -.022 : -.014, look, paved: paved ? 1 : 0, iron: 1 }); return true; };
  // in the roadway: where the map's builder put them, often two together, one for rain and one for waste water
  P.covers.forEach(([x, y, kind], i) => { const R = k => hash(Math.round(x * 10), Math.round(y * 10), k), k = at(x, y), paved = kind === 1 || PAVED.includes(k), look = k === 1 || k === 0 ? (R(1) < .72 ? RINGS : ARMS) : R(1) < .5 ? KEY : R(1) < .78 ? STUDS : ARMS, a = R(2) * 6.283; if (!add(look, x, y, a, paved)) return;
    const b = R(4) * 6.283, d = 1.3 + 1.6 * R(5), X = x + Math.cos(b) * d, Y = y + Math.sin(b) * d; if (R(3) < .42 && same(X, Y, 1, [k])) add(look, X, Y, R(6) * 6.283, paved); else if (R(3) < .7 && same(X, Y, 1, [k])) add(CAP, X, Y, b, paved); });
  // along the kerbs: their outline runs round the roadway, which lies to the left; the kerbstone and the pavement lie to the right
  city.kerbs?.forEach((r, n) => { let next = 6 + 14 * hash(n, 1), walk = 9 + 16 * hash(n, 2), run = 0, c = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue; const dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, h = Math.atan2(dy, dx), on = (u, o) => [a[0] + dx * u - dy * o, a[1] + dy * u + dx * o];
      for (; next < run + l; next += 24 + 14 * hash(n, ++c, 3)) { const u = next - run; if (u < .5 || u > l - .5) { next += .8 - 24; continue; } const [x, y] = on(u, 1.2), k = at(x, y), e = on(u, 2.6); if (ROAD.includes(k) && at(...e) === k) add(DRAIN, ...on(u, .25), h, 0); }
      for (; walk < run + l; walk += 17 + 30 * hash(n, ++c, 4)) { const u = walk - run, R = k => hash(n, c, k); if (u < 1 || u > l - 1) continue; const q = R(5), o = -.8 - .9 * R(6), [x, y] = on(u, o); if (!same(x, y, .8, PAVED) || !ROAD.includes(at(...on(u, 1.5)))) continue; const old = at(x, y) === 3 || at(x, y) === 7;
        if (q < .34) add(PLATE, x, y, h, 1); else if (q < .5) add(old ? STUDS : KEY, x, y, R(7) * 6.283, 1); else if (q < .62) add(SQUARE, x, y, h, 1); else for (let j = 0; j < 1 + R(8) * 3; j++) { const p = on(u + j * (.35 + .4 * R(9)), o + (R(10 + j) - .5) * .35); if (PAVED.includes(at(...p))) add(CAP, ...p, h, 1); } }
      run += l; } });
  return list;
}

// ---------- how they look: one sheet of eight patterns, light where the iron stands up and is worn, dark where dirt lies. The same sheet is the relief ----------
const N = 384, TOP = '#8d8883', MID = '#67625e', LOW = '#2b2827', TAU = Math.PI * 2;
function draw(g) {
  const cell = (n, f) => { g.save(); g.translate((n % 4 + .5) * N, ((n >> 2) + .5) * N); g.beginPath(); g.rect(-N / 2, -N / 2, N, N); g.clip(); g.fillStyle = MID; g.fillRect(-N / 2, -N / 2, N, N); f(); g.restore(); };
  const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); }, ring = (r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
  // a block between two circles, and a frame of one
  const block = (r0, r1, a0, a1, c, gap = 3) => { const p = gap / 2; g.fillStyle = c; g.beginPath(); g.arc(0, 0, r1 - p, a0 + p / r1, a1 - p / r1); g.arc(0, 0, r0 + p, a1 - p / r0, a0 + p / r0, true); g.closePath(); g.fill(); }, blocks = (r0, r1, n, c, off = 0, gap = 5) => { for (let i = 0; i < n; i++) block(r0, r1, (i + off) * TAU / n, (i + 1 + off) * TAU / n, c, gap); };
  // the Greek key: one hook, drawn in a box of 1 x 1 that runs along (u) and outward (v)
  const HOOK = [[0, 0], [0, 1], [.82, 1], [.82, .3], [.36, .3], [.36, .64], [.56, .64]], hook = (to, w) => { g.strokeStyle = TOP; g.lineWidth = w; g.lineJoin = 'miter'; g.lineCap = 'butt'; g.beginPath(); HOOK.forEach(([u, v], i) => { const o = HOOK[i - 1]; for (let k = o ? 1 : 4; k <= 4; k++) { const s = o ? [o[0] + (u - o[0]) * k / 4, o[1] + (v - o[1]) * k / 4] : [u, v], p = to(...s); i || k < 4 && o ? g.lineTo(...p) : g.moveTo(...p); } }); g.stroke(); };
  const meander = (r0, r1, n, w) => { for (let i = 0; i < n; i++) hook((u, v) => { const a = (i + u) * TAU / n, r = r0 + (r1 - r0) * v; return [Math.cos(a) * r, Math.sin(a) * r]; }, w); };
  const star = (x, y, r, n = 7) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * .42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
  // the town's arms, simply: two towers and a wall above water, a gate with two figures, an anchor between them, moon and star
  const arms = s => { g.save(); g.scale(s, s); const sh = k => { g.beginPath(); g.moveTo(-62 * k, -74 * k); g.lineTo(62 * k, -74 * k); g.lineTo(62 * k, 22 * k); g.quadraticCurveTo(58 * k, 62 * k, 0, 82 * k); g.quadraticCurveTo(-58 * k, 62 * k, -62 * k, 22 * k); g.closePath(); }; g.fillStyle = TOP; sh(1); g.fill(); g.fillStyle = LOW; sh(.93); g.fill(); g.save(); sh(.93); g.clip(); g.fillStyle = TOP;
    for (const k of [-1, 1]) { g.fillRect(k * 42 - 13, -34, 26, 72); g.beginPath(); g.moveTo(k * 42 - 17, -36); g.lineTo(k * 42, -64); g.lineTo(k * 42 + 17, -36); g.fill(); } g.fillRect(-60, 26, 120, 14); g.beginPath(); g.moveTo(-30, 28); g.lineTo(-30, -14); g.arc(0, -14, 30, Math.PI, 0); g.lineTo(30, 28); g.fill(); g.fillStyle = LOW; g.beginPath(); g.moveTo(-24, 27); g.lineTo(-24, -12); g.arc(0, -12, 24, Math.PI, 0); g.lineTo(24, 27); g.fill();
    g.strokeStyle = LOW; g.lineWidth = 1.6; for (let y = -26; y < 40; y += 8) { g.beginPath(); for (const k of [-1, 1]) { g.moveTo(k * 42 - 13, y); g.lineTo(k * 42 + 13, y); for (let x = -9 + (y / 8 & 1) * 5; x < 13; x += 10) { g.moveTo(k * 42 + x, y); g.lineTo(k * 42 + x, y + 8); } } g.stroke(); }
    g.fillStyle = TOP; for (const k of [-1, 1]) { g.beginPath(); g.arc(k * 12, -13, 5, 0, TAU); g.fill(); g.beginPath(); g.moveTo(k * 7, -8); g.lineTo(k * 16, -8); g.lineTo(k * 21, 26); g.lineTo(k * 5, 26); g.fill(); } g.strokeStyle = TOP; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, 22); g.moveTo(-6, 14); g.quadraticCurveTo(0, 28, 6, 14); g.stroke();
    g.beginPath(); g.arc(-17, -58, 8, 0, TAU); g.fill(); g.fillStyle = LOW; g.beginPath(); g.arc(-13, -59, 7, 0, TAU); g.fill(); g.fillStyle = TOP; star(17, -58, 10); g.lineWidth = 2.4; for (let y = 48; y < 78; y += 8) { g.beginPath(); for (let x = -60; x <= 60; x += 4) g.lineTo(x, y + Math.sin(x * .32) * 2); g.stroke(); } g.restore(); g.restore(); };
  const lift2 = (r, a) => { g.save(); g.rotate(a); g.fillStyle = '#0d0c0c'; g.fillRect(r - 7, -9, 14, 18); g.restore(); }; // the holes for the hook that lifts it
  cell(RINGS, () => { ring(174, 22, MID); disc(163, LOW); [[132, 160, 32], [102, 129, 32], [72, 99, 16], [43, 69, 16]].forEach(([a, b, n]) => blocks(a, b, n, TOP)); disc(40, LOW); disc(36, MID); g.strokeStyle = TOP; g.lineWidth = 5; for (const y of [-12, 0, 12]) { g.beginPath(); for (let x = -22; x <= 22; x += 2) g.lineTo(x, y + Math.sin(x * .2) * 4); g.stroke(); } });
  cell(ARMS, () => { ring(174, 20, TOP); disc(164, LOW); blocks(130, 161, 24, TOP); blocks(98, 127, 24, TOP); disc(95, MID); arms(1.02); });
  cell(KEY, () => { ring(172, 24, MID); ring(160, 4, LOW); disc(157, LOW); meander(112, 148, 16, 8); ring(104, 3, TOP); g.font = '700 30px "Avenir Next",Futura,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; const T = 'ÅRHUS'; for (let i = 0; i < 18; i++) { const a = i * TAU / 18, k = i < 5 ? i : i >= 9 && i < 14 ? i - 9 : -1; g.save(); g.rotate(a - 2 * TAU / 18); g.translate(0, -84); g.fillStyle = TOP; g.fillRect(-13, -16, 26, 32); g.fillStyle = LOW; if (k < 0) g.fillRect(-8, -11, 16, 22); else g.fillText(T[k], 0, 1, 24); g.restore(); } disc(65, MID); arms(.72); lift2(166, .5); lift2(166, .5 + Math.PI); });
  cell(STUDS, () => { ring(176, 16, TOP); disc(169, LOW); meander(134, 164, 22, 6.5); ring(127, 5, TOP); [[104, 122, 34], [84, 101, 32], [66, 81, 30], [50, 63, 28]].forEach(([a, b, n]) => blocks(a, b, n, TOP, 0, 7)); ring(43, 5, TOP); disc(40, LOW); g.fillStyle = TOP; star(0, 0, 20, 8); for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(Math.cos(i * TAU / 6) * 30, Math.sin(i * TAU / 6) * 30, 4, 0, TAU); g.fill(); } lift2(150, 0); lift2(150, Math.PI); });
  // the plate fills its cell though it is twice as long as broad: everything in it is drawn twice as high
  cell(PLATE, () => { const H = 182, line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }; g.fillStyle = TOP; g.fillRect(-H, -H, H * 2, H * 2); g.fillStyle = LOW; g.fillRect(-H + 5, -H + 10, H * 2 - 10, H * 2 - 20); g.fillStyle = TOP; for (let x = -H + 8; x < H - 8; x += 10.6) for (const s of [-1, 1]) for (const r of [0, 1]) g.fillRect(x + r * 4, s * (H - 21 - r * 15) - 5, 6.4, 10); for (let y = -H + 52; y < H - 50; y += 21) for (const s of [-1, 1]) for (const r of [0, 1]) g.fillRect(s * (H - 11 - r * 8) - 3, y + r * 8, 5.4, 13);
    g.fillRect(-H + 26, -H + 48, H * 2 - 52, H * 2 - 96); g.fillStyle = MID; g.fillRect(-H + 29, -H + 54, H * 2 - 58, H * 2 - 108); g.save(); g.beginPath(); g.rect(-H + 31, -H + 58, H * 2 - 62, H * 2 - 116); g.clip(); g.strokeStyle = TOP; g.lineWidth = 3.4; for (let c = -H * 3; c < H * 3; c += 17) { line(c - H, -H * 2, c + H, H * 2); line(c + H, -H * 2, c - H, H * 2); } g.restore(); g.strokeStyle = LOW; g.lineWidth = 4; line(-62, -H + 48, -62, H - 48); line(62, -H + 48, 62, H - 48); g.fillStyle = '#0d0c0c'; for (const x of [-134, -18, 18, 134]) { g.beginPath(); g.ellipse(x, 0, 6, 12, 0, 0, TAU); g.fill(); } });
  cell(DRAIN, () => { g.fillStyle = '#a5a198'; g.fillRect(-186, -186, 372, 372); g.fillStyle = MID; g.fillRect(-154, -154, 308, 308); g.fillStyle = TOP; g.fillRect(-148, -148, 296, 296); g.fillStyle = '#070707'; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const x = -126 + i * 42; g.beginPath(); g.moveTo(x - 9, s * 10); g.lineTo(x + 15, s * 10); g.lineTo(x + 11, s * 132); g.lineTo(x - 13, s * 132); g.fill(); } });
  cell(SQUARE, () => { g.fillStyle = TOP; g.fillRect(-182, -182, 364, 364); g.fillStyle = MID; g.fillRect(-176, -176, 352, 352); ring(168, 5, LOW); disc(166, TOP); disc(160, LOW); meander(122, 153, 16, 7.5); ring(114, 4, TOP); blocks(80, 110, 18, TOP); disc(76, MID); arms(.84); lift2(158, .5); lift2(158, .5 + Math.PI); });
  cell(CAP, () => { disc(182, TOP); disc(160, LOW); disc(150, MID); g.fillStyle = TOP; for (let i = -3; i < 4; i++) for (let j = -3; j < 4; j++) if (Math.hypot(i, j) < 3.3 && (i || j)) g.fillRect(i * 40 - 13, j * 40 - 13, 26, 26); g.fillStyle = '#0d0c0c'; g.fillRect(-26, -9, 52, 18); });
  // rust, and dirt that never quite goes: faint, as the relief reads the same sheet
  for (let i = 0; i < 2600; i++) { const r = k => hash(i, k, 9); g.fillStyle = r(1) < .55 ? `rgba(122,72,40,${.05 + .1 * r(2)})` : `rgba(20,17,15,${.04 + .09 * r(2)})`; g.beginPath(); g.arc(r(3) * N * 4, r(4) * N * 2, 2 + 16 * r(5) ** 3, 0, TAU); g.fill(); }
}

// ---------- on the page: a shape for each square of 48 m, made when one comes near and thrown away again ----------
export const EDGE = .965; // the share of a cell of the sheet that a pattern fills
// corners of one of them: [along, across] in metres
export const outline = look => { const [l, w, n] = SIZE[look]; return n ? Array.from({ length: n }, (_, i) => [Math.cos(i * TAU / n) * l / 2, Math.sin(i * TAU / n) * w / 2]) : [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]]; };
export function shapeOf(list, [ox, oy], up = lift) {
  const P = [], U = [], I = []; for (const f of list) { const o = outline(f.look), [l, w] = SIZE[f.look], c = Math.cos(f.a), s = Math.sin(f.a), i0 = P.length / 3, y = f.paved ? KERB + .016 : .021; /* above the paint */
    for (const [u, v] of o) { const X = f.x + c * u - s * v, Y = f.y + s * u + c * v; P.push(X - ox, up(X, Y) + y, oy - Y); U.push((f.look % 4 + .5 + u / l * EDGE) / 4, 1 - ((f.look >> 2) + .5 - v / w * EDGE) / 2); } for (let i = 2; i < o.length; i++) I.push(i0, i0 + i - 1, i0 + i); }
  return { P: new Float32Array(P), U: new Float32Array(U), I: new Uint16Array(I) };
}
export function ironwork() {
  const group = new THREE.Group(), C = 48, FAR = (lean.on ? 42 : 85) * further, cells = new Map(), k = lean.on ? 2 : 1, make = () => painted(N * 4, N * 2, draw, k), map = sheet(new THREE.CanvasTexture(make()), make); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; group.name = 'ironwork';
  const mat = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: .52, metalness: .3, polygonOffset: true, polygonOffsetFactor: -2 }); weatherize(mat);
  const geo = d => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(d.P.length).map((_, i) => i % 3 === 1 ? 127 : 0), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(d.U, 2)); g.setIndex(new THREE.BufferAttribute(d.I, 1)); g.computeBoundingSphere(); return g; };
  const add = m => { m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(true); group.add(m); return m; };
  add(new THREE.Mesh(geo({ P: new Float32Array(9), U: new Float32Array(6), I: new Uint16Array([0, 1, 2]) }), mat)).frustumCulled = false; // so that its shader is ready at the start
  const was = new THREE.Vector3(1e9, 0, 0), drop = c => { if (!c.mesh) return; group.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = null; };
  const each = (list, f) => { for (const e of list) if (e.t === IRON) { const i = Math.floor(e.x / C), j = Math.floor(e.y / C); f(i + ',' + j, i, j, e); } };
  return { group,
    add(list) { each(list, (k, i, j, e) => { let c = cells.get(k); if (!c) cells.set(k, c = { i, j, list: [], mesh: null }); c.list.push(e); drop(c); }); was.x = 1e9; },
    remove(list) { const gone = new Set(list), hit = new Set(); each(list, k => hit.add(k)); for (const k of hit) { const c = cells.get(k); if (!c) continue; drop(c); c.list = c.list.filter(e => !gone.has(e)); if (!c.list.length) cells.delete(k); } was.x = 1e9; },
    get here() { return [...cells.values()].filter(c => c.mesh).length; }, get size() { return cells.size; },
    // p: the camera. Only once it has moved a little
    tick(p) { if (was.distanceToSquared(p) < 9) return; was.copy(p); const i0 = Math.floor(p.x / C), j0 = Math.floor(-p.z / C), n = Math.ceil(FAR / C);
      for (const c of cells.values()) if (c.mesh && Math.max(Math.abs(c.i - i0), Math.abs(c.j - j0)) > n + 1) drop(c);
      for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) { const c = cells.get(i + ',' + j); if (!c) continue; const dx = Math.max(0, Math.abs((i + .5) * C - p.x) - C / 2), dz = Math.max(0, Math.abs((j + .5) * C + p.z) - C / 2), on = Math.hypot(dx, dz, Math.max(0, p.y - 30)) < FAR;
        if (on && !c.mesh) { const o = [(i + .5) * C, (j + .5) * C], m = new THREE.Mesh(geo(shapeOf(c.list, o)), mat); m.position.set(o[0], 0, -o[1]); m.name = 'iron'; c.mesh = add(m); } if (c.mesh) c.mesh.visible = on; } } };
}
