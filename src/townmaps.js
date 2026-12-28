// The maps the shaders ask about the town: how far to the nearest wall, wall colours and heights, daylight between the houses, light from shops and lamps.
// They cover a square round whoever is being followed, not the whole town, in blocks of 256 m. The square wraps round: a block always lies in the same place of the picture (its number modulo K),
// so when one moves on only the blocks that come in are drawn, over those that went out. wMid (weather.js) says which part holds true just now; outside it the shaders take ordinary values.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { W } from './weather.js';
import { T, bakeLight, DAY } from './light.js';
import { deck, DECK, BEAM } from './levels.js';
import { terrace, SOFFIT } from './dokk-plan.js';
import { BLOCK, SIDE } from './tiles.js';

// K: blocks to a side. walls: colour of each house. spill(block): asks a worker to draw the light on the ground there
export function townMaps({ renderer, city, cells, walls, K, daylight = DAY }) {
  const [X0, Y0] = city.frame, { NX, NY } = cells, size = K * BLOCK, target = (n, o = {}) => { const t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, ...o }); return t; };
  const field = target(K * SIDE, { format: THREE.RGFormat }), town = target(size), spill = target(size), day = new THREE.WebGLArrayRenderTarget(K * daylight, K * daylight, 8, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  W.wField.value = field.texture; W.wTown.value = town.texture; W.uSpill.value = spill.texture; T.uLight.value = day.texture; W.wFrame.value.set(X0, -Y0, size, size); const mid = W.wMid.value;
  // which houses, and which roofs one can stand under, touch a block
  const lists = new Map(), low = [[terrace, SOFFIT], [deck, DECK - BEAM], ...city.under.map(u => [u.r, u.h])], span = r => { let a = 1 / 0, b = 1 / 0, c = -1 / 0, d = -1 / 0; for (const [x, y] of r) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d].map((v, i) => Math.floor((v - (i & 1 ? Y0 : X0) + (i < 2 ? -1 : 1)) / BLOCK)); };
  const file = (r, k, v) => { const [a, b, c, d] = span(r); for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) { const id = i + ',' + j; lists.has(id) || lists.set(id, { b: [], r: [] }); lists.get(id)[k].push(v); } };
  const houses = l => l.filter(b => !b.open && b.y < 2.5); houses(city.buildings).sort((a, b) => a.H - b.H).forEach(b => file(b.r[0], 'b', b)); for (const [r, h] of low) file(r, 'r', [r, h]);
  const canvas = document.createElement('canvas'), g = (canvas.width = canvas.height = BLOCK, canvas.getContext('2d', { willReadFrequently: true })), fill = (rings, c) => { g.fillStyle = c; g.beginPath(); for (const r of rings) { r.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); } g.fill('evenodd'); };
  const layer = (i, j, f) => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, BLOCK, BLOCK); g.setTransform(1, 0, 0, 1, -X0 - i * BLOCK, -Y0 - j * BLOCK); f(lists.get(i + ',' + j) || { b: [], r: [] }); return g.getImageData(0, 0, BLOCK, BLOCK).data; };

  // drawing a block into its place
  const data = (n, format) => { const t = new THREE.DataTexture(new Uint8Array(n * n * (format === THREE.RedFormat ? 1 : 4)), n, n, format); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; return t; }, dist = data(SIDE, THREE.RedFormat), roof = data(BLOCK, THREE.RGBAFormat), plain = data(BLOCK, THREE.RGBAFormat);
  const paint = code => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms: { a: { value: null }, b: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D a,b;void main(){gl_FragColor=' + code + ';}' });
  const two = paint('vec4(texture2D(a,u).r,texture2D(b,u).r,0.,1.)'), one = paint('texture2D(a,u)'), none = paint('vec4(0.)'), quad = new FullScreenQuad(two), bake = bakeLight(), mod = v => (v % K + K) % K;
  const into = (rt, n, i, j, mat, layer = 0) => { const old = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false; rt.viewport.set(mod(i) * n, mod(j) * n, n, n); rt.scissor.copy(rt.viewport); rt.scissorTest = true; quad.material = mat; renderer.setRenderTarget(rt, layer); quad.render(renderer); renderer.setRenderTarget(old); renderer.autoClear = auto; };
  const walk = (i, j) => { const inside = cells.has(i, j); dist.image.data.set(cells.at(i, j).subarray(0, SIDE * SIDE)); dist.needsUpdate = true; const c = layer(i, j, l => l.b.forEach(b => fill(b.r, `rgb(${(b.tone || walls.get(b) || [150, 140, 130]).map(v => v | 0).join()})`))), h = layer(i, j, l => l.b.forEach(b => fill(b.r, `rgb(${Math.min(255, b.H * 4) | 0},0,0)`)));
    for (let k = 0; k < c.length; k += 4) c[k + 3] = inside ? h[k] : 0; plain.image.data.set(c); plain.needsUpdate = true; roof.image.data.set(layer(i, j, l => l.r.forEach(([r, h]) => fill([r], `rgb(${h * 16 | 0},0,0)`)))); roof.needsUpdate = true;
    two.uniforms.a.value = dist; two.uniforms.b.value = roof; into(field, SIDE, i, j, two); one.uniforms.a.value = plain; into(town, BLOCK, i, j, one); into(spill, BLOCK, i, j, none); /* the lamps of the place that lay here before */ };
  const light = (i, j, k) => { bake.at(X0 + i * BLOCK, -Y0 - j * BLOCK, k); into(day, daylight, i, j, bake.mat, k); };
  const glow = (i, j, d) => { plain.image.data.set(d); plain.needsUpdate = true; one.uniforms.a.value = plain; into(spill, BLOCK, i, j, one); };

  // the square: a and b are the numbers of its first block. now: what holds true, in metres east and north from the corner of the grid
  let a = null, b = 0, now = null, ask = null, work = []; const lit = new Set(), dark = new Set(), key = (i, j) => i + ',' + j, holds = (i, j) => i >= a && j >= b && i < a + K && j < b + K;
  const show = () => mid.set(X0 + (now[0] + now[2]) / 2, -Y0 - (now[1] + now[3]) / 2, (now[2] - now[0]) / 2, (now[3] - now[1]) / 2), whole = () => [a * BLOCK, b * BLOCK, (a + K) * BLOCK, (b + K) * BLOCK];
  const wish = (i, j) => { if (!ask) return dark.add(key(i, j)); ask(i, j, X0 + i * BLOCK, Y0 + j * BLOCK); };
  const start = v => Math.round(v / BLOCK - K / 2);
  const move = (x, y, all) => { const u = x - X0, v = y - Y0, oa = a, ob = b; a = start(u); b = start(v); const kept = oa !== null && Math.abs(oa - a) < K && Math.abs(ob - b) < K, fresh = []; for (let j = b; j < b + K; j++) for (let i = a; i < a + K; i++) if (!kept || i < oa || j < ob || i >= oa + K || j >= ob + K) fresh.push([i, j]);
    const far = ([i, j]) => Math.hypot((i + .5) * BLOCK - u, (j + .5) * BLOCK - v); fresh.sort((p, q) => far(p) - far(q)); work = work.filter(w => holds(w.i, w.j)); for (const k of [...lit]) if (!holds(...k.split(',').map(Number))) lit.delete(k); for (const [i, j] of fresh) lit.delete(key(i, j));
    const jobs = fresh.map(([i, j]) => ({ i, j, k: -1 })); /* blocks beside new ones saw nothing on that side, so their light is worked out once more */ for (const [i, j] of kept ? fresh : []) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (holds(i + di, j + dj) && !fresh.some(f => f[0] === i + di && f[1] === j + dj) && !jobs.some(w => w.i === i + di && w.j === j + dj)) jobs.push({ i: i + di, j: j + dj, k: 0 });
    if (kept) { goal = [Math.max(oa, a) * BLOCK, Math.max(ob, b) * BLOCK, (Math.min(oa, a) + K) * BLOCK, (Math.min(ob, b) + K) * BLOCK]; shrink = 1; work.push(...jobs); }
    else { /* the four blocks round whoever has jumped, as one square, so that all of it holds true at once */ const centre = w => Math.abs(w.i + .5 - a - K / 2) < 1 && Math.abs(w.j + .5 - b - K / 2) < 1, first = all ? jobs : jobs.filter(centre); work = all ? [] : jobs.filter(w => !centre(w)); for (const w of first) walk(w.i, w.j); for (const w of first) { for (let k = 0; k < 8; k++) light(w.i, w.j, k); lit.add(key(w.i, w.j)); wish(w.i, w.j); } const i0 = Math.min(...first.map(w => w.i)), j0 = Math.min(...first.map(w => w.j)), i1 = Math.max(...first.map(w => w.i)) + 1, j1 = Math.max(...first.map(w => w.j)) + 1; now = [i0, j0, i1, j1].map(v => v * BLOCK); goal = now.slice(); shrink = 0; show(); } };
  let goal = null, shrink = 0;
  // a tile of the outer town has come: its houses, and its four blocks drawn anew wherever the square holds them. Those beside it see its walls too
  const redo = (i0, j0) => { if (now === null) return; for (let j = j0 - 1; j < j0 + 3; j++) for (let i = i0 - 1; i < i0 + 3; i++) { const own = i >= i0 && j >= j0 && i < i0 + 2 && j < j0 + 2; if (!holds(i, j)) continue; const w = work.find(w => w.i === i && w.j === j); if (w) w.k = own || w.k < 0 ? -1 : 0; else work.push({ i, j, k: own ? -1 : 0 }); if (own) lit.delete(key(i, j)); } };
  return {
    add(ti, tj, list) { const l = houses(list); for (const b of l) file(b.r[0], 'b', b); for (let j = tj * 2 - 1; j < tj * 2 + 3; j++) for (let i = ti * 2 - 1; i < ti * 2 + 3; i++) lists.get(key(i, j))?.b.sort((a, b) => a.H - b.H); redo(ti * 2, tj * 2); },
    remove(ti, tj, list) { const gone = new Set(list); for (let j = tj * 2 - 2; j < tj * 2 + 4; j++) for (let i = ti * 2 - 2; i < ti * 2 + 4; i++) { const l = lists.get(key(i, j)); if (l) l.b = l.b.filter(b => !gone.has(b)); } },
    // everything at once and from nothing: while the loading screen is up, and when the graphics card is new and empty
    fill(x, y) { a = null; lit.clear(); move(x, y, true); },
    // the workers can draw light from shops from now on
    lamps(f) { ask = f; const l = [...dark]; dark.clear(); for (const k of l) { const [i, j] = k.split(',').map(Number); if (holds(i, j)) wish(i, j); } }, glow(i, j, d) { if (holds(i, j)) glow(i, j, d); },
    // shops have been added near (x, y): the light there is drawn once more
    shine(x, y) { for (const [dx, dy] of [[8, 8], [8, -8], [-8, 8], [-8, -8]]) { const i = Math.floor((x + dx - X0) / BLOCK), j = Math.floor((y + dy - Y0) / BLOCK); if (holds(i, j)) dark.add(key(i, j)); } }, again() { if (!ask || !dark.size) return; const l = [...dark]; dark.clear(); for (const k of l) wish(...k.split(',').map(Number)); },
    // once for every picture: at most a few milliseconds of work
    tick(x, y, dt) { const u = (x - X0) / BLOCK - K / 2, v = (y - Y0) / BLOCK - K / 2, dx = x - X0, dy = y - Y0;
      // whoever has jumped out of what holds true starts afresh there, whatever was still to be done
      if (dx <= now[0] || dx >= now[2] || dy <= now[1] || dy >= now[3]) { a = null; lit.clear(); move(x, y, false); } else if (!work.length && !shrink && (Math.abs(u - a) > .62 || Math.abs(v - b) > .62)) move(x, y, false);
      let moving = false; for (let i = 0; i < 4; i++) { const d = goal[i] - now[i]; if (d) { now[i] += Math.sign(d) * Math.min(Math.abs(d), 420 * dt); moving = true; } } if (moving) show(); if (moving && shrink) return; shrink = 0; if (!work.length) return;
      const w = work[0]; if (w.k < 0) { walk(w.i, w.j); if (work.length > K * 2 && work[1].k < 0) { walk(work[1].i, work[1].j); work[1].k = 0; } w.k = 0; /* the light needs the walls all round it */ const n = work.findIndex(o => o.k < 0); if (n > 0) work.unshift(work.splice(n, 1)[0]); return; }
      const many = work.length > K * 2 ? 8 : 2; for (let n = 0; n < many && w.k < 8; n++) light(w.i, w.j, w.k++); if (w.k > 7) { work.shift(); if (!lit.has(key(w.i, w.j))) { lit.add(key(w.i, w.j)); wish(w.i, w.j); } if (!work.length) goal = whole(); } },
    // is a block within r metres still to be drawn?
    lacks: (x, y, r) => work.some(w => Math.max(Math.abs(X0 + (w.i + .5) * BLOCK - x), Math.abs(Y0 + (w.j + .5) * BLOCK - y)) < BLOCK / 2 + r),
    get busy() { return work.length; }, get square() { return { a, b, now, goal }; },
  };
}
