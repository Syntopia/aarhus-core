// The houses as one sees them from afar: walls in one colour with windows drawn by a shader, and the real shape of the roof. The whole town takes about 10 MB this way.
// layDistant works them out in a worker (build.js), distant() draws them and settles, for each tile of 110 m, whether the plain or the real houses are shown.
import { MARKS } from './marks/plan.js';
import * as THREE from 'three';
import { absent, looks, plots } from './buildings.js';
import { LAYER as L } from './textures.js';
import { lift } from './levels.js';
import { windows } from './ground.js';

// how light each surface is on average, since here the picture of it is missing
const TONE = { [L.pantile]: .8, [L.slate]: 1, [L.plaster]: .97, [L.metal]: .92, [L.stone]: .9 }, seen = (c, lay) => c.map(v => lay === L.brick ? v * .76 + 30 /* the joints are paler than the bricks */ : v * (TONE[lay] ?? .95));
// Sets for each tile: ordinary houses, those that stand for hand-made ones, and one for each place that is built only after the start (b.late, main.js): in one set with the others, the station's stand-in stayed until its last neighbour had come, through the finished station
export function layDistant(city) {
  const out = []; for (const [key, list] of plots(city)) { const [i, j] = key.split(',').map(Number), o = [i * 110, -(j + 1) * 110], sets = [set(o), set(o)], late = [], into = (b, own) => { if (!own) return sets[0]; if (!b.late) return sets[1]; const k = late.indexOf(b.late); if (k >= 0) return sets[k + 2]; late.push(b.late); sets.push(set(o)); return sets.at(-1); };
    for (const bi of list) { const b = city.buildings[bi], made = b.gone === 2; if (b.a < .8 && b.H < 30 || b.gone && !made || b.open) continue; const d = looks(b, bi), G = b.g || (b.H < 6 && b.y < 1 ? lift(...b.c) : 0), wall = seen(made ? d.wall.map(v => v * .5 + 70) : d.wall, d.lay), n = Math.max(1, b.n || Math.round(b.H / 3.2)), blind = d.none || b.H < 3 || made;
      for (const w of b.w) { let [ax, ay, bx, by, base, , party] = w; const y0 = Math.max(base, b.y), l = Math.hypot(bx - ax, by - ay); if (l < .3 || b.H - y0 < .3) continue; const own = made || b.skip?.(w), s = into(b, own), m = Math.max(1, Math.round(l / 2.7)) * 2.7, N = [(by - ay) / l, 0, (bx - ax) / l]; if (own) { /* a little inside the real wall, which may still be there */ ax -= N[0] * .3; bx -= N[0] * .3; ay += N[2] * .3; by += N[2] * .3; } const low = y0 < 1 ? -1.5 - (b.fall || 0) : y0, at = y => party || blind || l < 1.6 ? -1 : y < 0 ? -.01 : y / b.H * n - .004; const foot = low < 0 && !(party || blind || l < 1.6);
        // the wall begins below the street, its windows at the street
        if (foot) { s.quad([ax, G + low, -ay], [bx, G + low, -by], [bx, G, -by], [ax, G, -ay], N, wall, [0, -1, m, -1, m, -1, 0, -1]); s.quad([ax, G, -ay], [bx, G, -by], [bx, G + b.H, -by], [ax, G + b.H, -ay], N, wall, [0, 0, m, 0, m, n - .004, 0, n - .004]); }
        else s.quad([ax, G + low, -ay], [bx, G + low, -by], [bx, G + b.H, -by], [ax, G + b.H, -ay], N, wall, [0, at(low), m, at(low), m, at(b.H), 0, at(b.H)]); }
      const own = made || b.noRoof, s = into(b, own), H = G + b.H - (own ? .3 : 0); if (b.roof.flat || !b.roof.v) { const rings = b.r.map(r => r.map(p => new THREE.Vector2(p[0], p[1]))); let tri = []; try { tri = THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1)); } catch { continue; } s.face(rings.flat().map(p => [p.x, H, -p.y]), tri, [0, 1, 0], seen(d.felt || [110, 110, 110], L.plaster)); continue; }
      const { v, f, g } = b.roof; f.forEach((q, k) => { let p = q.map(e => [v[e][0], H + v[e][2], -v[e][1]]), nx = 0, ny = 0, nz = 0; for (let e = 0; e < p.length; e++) { const a = p[e], c = p[(e + 1) % p.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]); } const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return;
        let turn = ny < 0; if (g[k]) { const cx = p.reduce((s, a) => s + a[0], 0) / p.length - b.c[0], cz = p.reduce((s, a) => s + a[2], 0) / p.length + b.c[1]; turn = nx * cx + nz * cz < 0; } if (turn) { nx = -nx; ny = -ny; nz = -nz; p.reverse(); }
        // seen along its steepest axis the face is flat enough to be cut into triangles
        const [U, V] = Math.abs(ny) > .1 * l ? [0, 2] : Math.abs(nx) > Math.abs(nz) ? [2, 1] : [0, 1]; let tri = []; try { tri = p.length === 3 ? [[0, 1, 2]] : THREE.ShapeUtils.triangulateShape(p.map(a => new THREE.Vector2(a[U], a[V])), []); } catch { return; }
        const N = [nx / l, ny / l, nz / l]; tri = tri.map(([a, c, e]) => { const A = p[a], C = p[c], E = p[e], u = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], w = [E[0] - A[0], E[1] - A[1], E[2] - A[2]]; return (u[1] * w[2] - u[2] * w[1]) * N[0] + (u[2] * w[0] - u[0] * w[2]) * N[1] + (u[0] * w[1] - u[1] * w[0]) * N[2] > 0 ? [a, c, e] : [a, e, c]; }); s.face(p, tri, N, g[k] ? wall : seen(d.roof[1], d.roof[0])); }); }
    out.push({ key, o, late, sets: sets.map(s => s.done()) }); }
  return out;
}
export const set = ([ox, oz]) => { const P = [], N = [], C = [], S = [], I = []; const v = (p, n, c, u, w) => { P.push(p[0] - ox, p[1], p[2] - oz); N.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); C.push(c[0], c[1], c[2], 255); S.push(Math.round(u * 64), Math.round(w * 64)); return P.length / 3 - 1; };
  return { quad(a, b, c, d, n, col, s) { const i = v(a, n, col, s[0], s[1]); v(b, n, col, s[2], s[3]); v(c, n, col, s[4], s[5]); v(d, n, col, s[6], s[7]); I.push(i, i + 1, i + 2, i, i + 2, i + 3); }, face(p, tri, n, col) { const i = P.length / 3; for (const a of p) v(a, n, col, 0, -1); for (const t of tri) I.push(i + t[0], i + t[1], i + t[2]); },
    done: () => I.length ? { position: new Float32Array(P), normal: new Int8Array(N), color: new Uint8Array(C), aWall: new Int16Array(S), index: P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I) } : null }; };

// the ground from afar: each kind in one colour, a little below the real one, which hides it wherever that is drawn
export function layPlains(city, floor, height) {
  const out = new Map(); for (const [k, [, , c]] of Object.entries(floor)) { const n = parseInt(c.slice(1), 16), col = [n >> 16, n >> 8 & 255, n & 255].map(v => v * .86); for (const p of city.ground[k] || []) { const [x, y] = p[0][0], key = Math.floor(x / 256) + ',' + Math.floor(y / 256); if (!out.has(key)) { const o = [Math.floor(x / 256) * 256, -(Math.floor(y / 256) + 1) * 256]; out.set(key, { o, s: set(o) }); }
    const rings = p.map(r => r.map(q => new THREE.Vector2(q[0], q[1]))); let tri = []; try { tri = THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1)); } catch { continue; } out.get(key).s.face(rings.flat().map(q => { const h = height(q.x, q.y); return [q.x, h - (h > .5 ? 1.2 : .5), -q.y]; }), tri, [0, 1, 0], col); } }
  return [...out.values()].map(({ o, s }) => ({ o, set: s.done() }));
}

const shape = (d, o, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.normal, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(d.color, 4, true)); g.setAttribute('aWall', new THREE.BufferAttribute(d.aWall, 2)); g.setIndex(new THREE.BufferAttribute(d.index, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); const m = new THREE.Mesh(g, mat); m.position.set(o[0], 0, o[1]); m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(); return m; };
// made: metres beyond which the hand-made houses are plain too. paved: the same for the ground
export function distant(list, plains, { made, paved }) {
  const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), tiles = new Map(), floor = []; const linear = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=pow(vColor.rgb,vec3(2.2));'); }; /* the colours are kept as they look, like those of the real houses */ mat.onBeforeCompile = s => { windows(s); linear(s); s.vertexShader = s.vertexShader.replace('vWall=aWall;', 'vWall=aWall/64.;'); }; mat.customProgramCacheKey = () => 'distant'; flat.onBeforeCompile = linear; flat.customProgramCacheKey = () => 'distant ground';
  const show = (m, on) => { if (m) m.layers.mask = on ? 1 : 0; }, tail = new THREE.Vector3(); let veil = null, late = null;
  const add = ({ key, o, sets, late: places = [] }, of = '') => { const t = { of, marked: MARKS.some(m => Math.hypot(m.at[0] - o[0] - 55, m.at[1] + o[1] + 55) < m.r + 60), x: o[0] + 55, z: o[1] + 55, real: false, places, m: sets.map(s => s && shape(s, o, mat)) }; for (const m of t.m) if (m) { m.name = 'distant'; group.add(m); } for (const m of t.m.slice(1)) show(m, false); tiles.set(of + key, t); return t.m.filter(Boolean); }; for (const t of list) add(t);
  /* marked: near a landmark at the edge of the inner town, which is not there until somebody comes near */ if (paved < Infinity) for (const { o, set } of plains) { const m = shape(set, o, flat); m.name = 'distant ground'; group.add(m); floor.push([m, m.geometry.boundingSphere.center.clone().add(m.position), m.geometry.boundingSphere.radius]); }
  return { group, meshes: [...tiles.values()].flatMap(t => t.m.filter(Boolean)),
    // tiles of the outer town come and go (wards.js). of: goes before their names
    add, remove(key) { const t = tiles.get(key); if (!t) return; tiles.delete(key); for (const m of t.m) if (m) { group.remove(m); m.geometry.dispose(); } },
    // f(x, z): a landmark of the outer town built by hand (marks.js) stands there, so its plain stand-in is hidden
    veil(f) { veil = f; },
    // f(n): the hand-made houses of place n are still on their way (main.js), so their stand-ins show however near one is
    wait(f) { late = f; },
    // one shape of the far view (far.js), with windows or as ground
    view: (d, o, ground) => { const m = shape(d, o, ground ? flat : mat); m.name = 'far view'; return m; },
    // the real houses of a tile stand, or are gone again
    real(key, on) { const t = tiles.get(key); if (t) { t.real = on; show(t.m[0], !on); } },
    tick(p) { for (const t of tiles.values()) { if (t.m.length < 2) continue; const far = Math.hypot(t.x - p.x, t.z - p.z) > made; if (t.m[1]) show(t.m[1], !veil?.(t.x, t.z) && (t.of || far || t.marked)); t.places.forEach((n, i) => show(t.m[i + 2], far || !!late?.(n))); } for (const [m, c, r] of floor) show(m, tail.copy(c).sub(p).length() + r > paved - 80); } };
}
