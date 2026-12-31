// What every hand-made facade needs: one mesh for walls, one for glass, pictures, lamps at night, and things a car can hit.
import * as THREE from 'three';
import { Pen } from './mesh.js';
import { Kit, arch, hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { reflect } from './cars.js';
import { rise } from './levels.js';
import * as A from './art.js';
import { ROOM, paneMesh } from './rooms.js';

export function workshop(city, night) {
  const group = new THREE.Group(), moving = [] /* what is done anew at every picture, lamps of t.bulbs for one */, pen = new Pen(), glass = [], block = [], glow = [], mats = new Map(), B = id => city.buildings.find(b => b.id === id), solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .65 });
  const kit = (a, b) => new Kit(pen, a, b, glass), near = (p, x, y) => Math.hypot(p[0] - x, p[1] - y) < 1.2;
  const own = (ids, test) => ids.forEach(id => { const b = B(id); if (b) { const old = b.skip; b.skip = w => old?.(w) || test(w, b); } }), dress = (ids, d) => ids.forEach(id => { const b = B(id); if (b) b.dress = { ...b.dress, ...d }; });
  const decal = (k, tex, u0, u1, v0, v1, o, { rep, lamp = 0, day = 0, cut = .4 } = {}) => { // picture on a face
    const key = tex.uuid + lamp; if (!mats.has(key)) { const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: cut, roughness: .75, emissive: lamp || day ? 0xffffff : 0, emissiveMap: lamp || day ? tex : null, emissiveIntensity: day }); if (lamp) glow.push([m, day, lamp]); mats.set(key, m); }
    const g = new THREE.PlaneGeometry(u1 - u0, v1 - v0); if (rep) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, rep[0] + (rep[1] - rep[0]) * uv.getX(i)); } const m = new THREE.Mesh(g, mats.get(key)); m.position.set(...k.at((u0 + u1) / 2, (v0 + v1) / 2, o)); m.rotation.y = Math.atan2(k.d[1], k.d[0]); m.receiveShadow = true; group.add(m); return m;
  };
  // s (0..1) picks what is sold and how the room is arranged
  const front = kinds => (k, u0, u1, v0, v1, o, s, kind) => { glass.push([k.at(u0, v0, o), k.at(u1, v0, o), k.at(u1, v1, o), k.at(u0, v1, o), k.N, .6 + .39 * ((((s * 7.31) % 1) + 1) % 1), [0, 0], ROOM[kind || kinds[Math.floor((((s * 3.77) % 1) + 1) % 1 * kinds.length)]]]); };
  const shopfront = front(['clothes', 'shoes', 'gifts', 'clothes', 'gold', 'furniture', 'beauty']), cafefront = front(['cafe', 'restaurant', 'bar', 'restaurant']);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), tint = new THREE.Color();
  const put = (geo, list, /* returns the crowd, in the order of the list */ { mat = solid, y = .12, shadow = true } = {}) => { if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, z, a = 0, s = 1, c], i) => { m.setMatrixAt(i, m4.compose(v.set(x, y + rise(x, z), -z), q.setFromAxisAngle(Y, a), sc.setScalar(s))); if (c) m.setColorAt(i, tint.set(c)); }); m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); group.add(m); return m; };
  // an ordinary town house front between u0 and u1
  const house = (k, u0, u1, o) => {
    const wall = hex(o.wall), lay = o.lay ?? L.brick, g = o.g ?? 3.5, H = o.H, W = u1 - u0, base = o.base ? hex(o.base) : wall, blay = o.blay ?? lay, n = o.n, cw = W / n, trim = o.trim || '#e9e4d6', T = hex(trim), m = o.doors ?? n;
    for (let i = 0; i < m; i++) { const bw = W / m, u = u0 + bw * (i + .5), w = Math.min(bw - .5, o.open ?? 3.2); k.win(u, w, .15, g - .85, { lit: null, kind: o.gkind || 'flat', cols: w > 2 ? 2 : 1, rows: 1, frame: o.gframe || '#22282a', deep: .3 }); if (o.dark) cafefront(k, u - w / 2 - .1, u + w / 2 + .1, .05, g - .4, -.31, ((k.a[0] * .13 + i * .17) % 1 + 1) % 1); else shopfront(k, u - w / 2 - .1, u + w / 2 + .1, .05, g - .4, -.31, (i * .125 + (o.s || 0)) % 1); }
    k.wall([u0, u1, 0, g], base, blay); k.box(u0, u1, 0, .3, 0, .06, hex('#77756f'), L.granite); if (o.fascia) { k.box(u0 + .1, u1 - .1, g - .62, g - .1, 0, .1, hex(o.fascia)); if (o.sign) decal(k, A.text(o.sign, o.ink || '#d9c48a', '600 105px Georgia'), (u0 + u1) / 2 - Math.min(W * .4, 2.6), (u0 + u1) / 2 + Math.min(W * .4, 2.6), g - .72, g + .02, .12, { lamp: .5 }); }
    const f = o.floors, fh = (H - g - .35) / f; for (let j = 0; j < f; j++) for (let i = 0; i < n; i++) { const u = u0 + cw * (i + .5), y = g + fh * j + fh * .2, hh = fh * (o.tall || .6), kind = o.kind || 'flat', w = Math.min(o.w || 1.15, cw - .35); k.win(u, w, y, y + hh - (kind === 'flat' ? 0 : w * (kind === 'low' ? .21 : .5)), { kind, cols: o.cols ?? 2, rows: o.rows ?? 3, frame: o.frame || '#f1eee6', trim: o.surround ? trim : undefined, tw: .12, sill: o.sill ?? trim, deep: .18 }); if (o.ped && j < f) k.box(u - w / 2 - .22, u + w / 2 + .22, y + hh + .12, y + hh + .26, 0, .2, T); }
    k.wall([u0, u1, g, H], wall, lay); k.box(u0, u1, g - .08, g + .1, 0, .16, T); k.box(u0, u1, H - .3, H + .06, -.2, .28, T); if (o.quoins) for (const [a, s] of [[u0, 1], [u1, -1]]) for (let v = g + .2, i = 0; v < H - .7; v += .5, i++) k.box(Math.min(a, a + s * (i % 2 ? .45 : .65)), Math.max(a, a + s * (i % 2 ? .45 : .65)), v, v + .43, 0, .06, T);
    if (o.mansard) { const c = hex(o.mansard), h = o.mh || 2.6; k.slab([[u0, H], [u1, H], [u1, H + h], [u0, H + h]], -.9, .02, c, L.slate); k.box(u0, u1, H + h, H + h + .15, -.9, .12, hex('#7d8488')); for (let i = 0; i < n; i++) { const u = u0 + cw * (i + .5); k.box(u - .62, u + .62, H + .35, H + 2.05, 0, .4, T); k.pane(u - .45, u + .45, H + .5, H + 1.85, .41, 1); k.box(u - .03, u + .03, H + .5, H + 1.85, .41, .45, T); } }
    if (o.awn) awning(k, u0 + .15, u1 - .15, g - .55, hex(o.awn), o.awnText);
  };
  const awning = (k, u0, u1, v, c, label, out = 1.9) => { const p = (u, h, o) => k.at(u, h, o), n = [k.N[0] * .35, .93, k.N[2] * .35], a = p(u0, v, .1), b = p(u1, v, .1), e = p(u1, v - .75, out), f = p(u0, v - .75, out), uv = [0, 0, 2, 0, 2, 1.4, 0, 1.4]; pen.quad(f, e, b, a, n, uv, c, L.smooth, 0); pen.quad(a, b, e, f, n.map(q => -q), uv, c.map(q => q * .55), L.smooth, 0); k.rect(u0, u1, v - 1.02, v - .75, out, c, L.smooth); if (!label) pen.loose(0, 1); if (label) decal(k, A.text(label, '#efe9da', '600 118px Georgia'), (u0 + u1) / 2 - Math.min(2.2, (u1 - u0) * .4), (u0 + u1) / 2 + Math.min(2.2, (u1 - u0) * .4), v - 1.12, v - .66, out + .02); };
  // ivy as leaf cards on a wall; where(u, v) says how likely a spot is covered
  let leafMat, leafGeo; const ivy = (k, u0, u1, v0, v1, where, dens = 9) => {
    if (!leafMat) { const t = A.canvas(256, 256, g => { const r = i => { const s = Math.sin(i * 91.7) * 4358.5; return s - Math.floor(s); }; for (let i = 0; i < 46; i++) { const x = 128 + (r(i) - .5) * 196, y = 128 + (r(i + 50) - .5) * 196, s = 17 + 11 * r(i + 99); g.save(); g.translate(x, y); g.rotate((r(i + 7) - .5) * 1.6); g.scale(s / 20, s / 20); g.fillStyle = `hsl(${92 + 16 * r(i + 3)} ${40 + 14 * r(i + 4)}% ${17 + 19 * r(i + 5)}%)`; g.fill(new Path2D('M0 22L-9 10L-22 8L-13 -4L-14 -17L0 -10L14 -17L13 -4L22 8L9 10Z')); g.strokeStyle = '#a9bd7f55'; g.lineWidth = 1.2; g.stroke(new Path2D('M0 -10V18M0 -2L-14 5M0 -2L14 5')); g.restore(); } }); leafMat = new THREE.MeshStandardMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide, roughness: .7 }); leafGeo = new THREE.PlaneGeometry(.78, .78); }
    const n = Math.round((u1 - u0) * (v1 - v0) * dens), l = [], h = i => { const s = Math.sin(i * 127.1 + u0 * 31 + k.a[0]) * 43758.5; return s - Math.floor(s); }, a = Math.atan2(k.d[1], k.d[0]); for (let i = 0; i < n; i++) { const u = u0 + (u1 - u0) * h(i), v = v0 + (v1 - v0) * h(i + .37); if (h(i + .61) < where(u, v)) l.push([k.at(u, v, .06 + .26 * h(i + .83)), a + (h(i + .11) - .5) * 1.1, (h(i + .23) - .6) * .9, h(i + .47) * 6.28, .75 + .5 * h(i + .29), .72 + .4 * h(i + .91)]); }
    if (!l.length) return; const m = new THREE.InstancedMesh(leafGeo, leafMat, l.length), e = new THREE.Euler(); l.forEach(([p, y, x, z, s, b], i) => { m.setMatrixAt(i, m4.compose(v.set(...p), q.setFromEuler(e.set(x, y, z, 'YXZ')), sc.setScalar(s))); m.setColorAt(i, tint.setRGB(b * .62, b * .66, b * .6)); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); group.add(m);
  };
  const finish = (mat, cut) => { // cut: size of the tiles for something spread over a large area
    for (const m of cut ? pen.tiles(mat, cut) : [pen.mesh(mat)]) if (m) { m.castShadow = true; group.add(m); } if (glass.length) group.add(paneMesh(glass)); pen.clear();
    let last = -1; return { group, block, tick() { for (const f of moving) f(); if (night.value === last) return; last = night.value; for (const [m, a, b] of glow) m.emissiveIntensity = a + (b - a) * last; } };
  };
  return { group, night, moving, pen, glass, block, solid, B, kit, near, own, dress, decal, shopfront, cafefront, put, house, awning, ivy, finish };
}
