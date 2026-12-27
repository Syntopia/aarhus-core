// The people behind the windows: eight of the town's own people (people.js) walking past, standing and talking, or sitting at half a table. They move all the time, so they are drawn anew
// for every picture, onto one sheet that all windows share (rooms.js reads it). Nothing of it is downloaded.
// The sheet is 8.4 by 6.3 m: walkers in the lowest row, 1.68 m for each, then those who stand and those who sit, 1.05 m for each.
import * as THREE from 'three';
import { merge, box, cyl } from './props.js';
import { R, FOLK } from './rooms.js';
import { W } from './weather.js';
import { lean } from './lean.js';
const { who: WHO, SEATED, CELL: CW, WIDE, HIGH: CH } = FOLK;
// what everybody does while standing there: the kind of loop of ROLES in people.js. Most listen or wait, two talk, two are on the phone
const DOES = ['idle', 'solo', 'talk', 'solo', 'solo', 'talk', 'idle', 'idle'], PACE = [.95, .8, .9, .85, 1]; // metres a second, indoors
export async function windowFolk(renderer, cast) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 8 * CW, 3 * CH, 0, .1, 10); cam.position.z = 5; scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8078, 2.1)); const key = new THREE.DirectionalLight(0xfff4e6, 1.9); key.position.set(-1.5, 3, 4); scene.add(key);
  const kinds = cast.map(c => { const g = new THREE.BufferGeometry(), own = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; }; for (const [k, a] of Object.entries(c.mesh.geometry.attributes)) if (k !== 'aPose' && k !== 'aNext') g.setAttribute(k, a); g.setIndex(c.mesh.geometry.index); for (const q of c.mesh.geometry.groups) g.addGroup(q.start, q.count, q.materialIndex); g.setAttribute('aPose', own(3, 3)); g.setAttribute('aNext', own(3, 2));
    const mats = c.mesh.material.map(m => { const q = m.clone(); q.onBeforeCompile = m.userData.plain; q.customProgramCacheKey = () => 'visitor'; return q; }), m = new THREE.InstancedMesh(g, mats, 3); m.count = 0; m.frustumCulled = false; scene.add(m); return m; });
  // a chair and the half of a round table that lies in the cell; the other half comes with whoever sits opposite
  const half = (r, h, y, c) => { const g = new THREE.CylinderGeometry(r, r, h, 20, 1, false, Math.PI, Math.PI).translate(.72, y, 0).toNonIndexed(), col = new THREE.Color(c); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => col.toArray()).flat(), 3)); g.deleteAttribute('uv'); return g; };
  const own = [half(.36, .03, .74, '#d9d2c4'), half(.03, .72, .37, '#26282a'), half(.2, .02, .01, '#26282a')], mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), wood = '#a5794c', chairs = [merge([box(.42, .035, .42, 0, .44, 0, wood), box(.03, .36, .4, -.21, .56, 0, wood), ...[[-.19, -.18], [-.19, .18], [.19, -.18], [.19, .18]].map(([x, z]) => box(.026, .44, .026, x, .22, z, '#26282a')), cyl(.035, .03, .08, .5, .755, .06, '#f1eee6')]), ...own].map(g => { const m = new THREE.InstancedMesh(g, mat, SEATED); m.count = 0; m.frustumCulled = false; scene.add(m); return m; });
  // at full size fine enough to need no smoothing of edges: smaller copies (mipmaps) do that
  const px = lean.on ? 128 : 256, sheet = new THREE.WebGLRenderTarget(8 * px, 6 * px, { colorSpace: THREE.SRGBColorSpace, samples: lean.on ? 2 : 0, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), m4 = new THREE.Matrix4(), clear = new THREE.Color();
  // everybody has a fixed place; only the time in their loop changes
  const loop = (i, kind) => cast[i].clips.find(c => c.kind === kind), all = [], add = (i, x, row, turn, at, n, secs) => { const m = kinds[i], k = m.count++; m.setMatrixAt(k, m4.makeRotationY(turn).setPosition(x, row * CH + .01, 0)); all.push({ a: m.geometry.attributes.aPose, k, at, n, secs }); };
  WHO.forEach((i, j) => add(i, (j + .5) * WIDE, 0, 0, 0, 20, cast[i].stride / PACE[j])); for (let i = 0; i < 8; i++) { const l = loop(i, DOES[i]); add(i, (i + .5) * CW, 1, -Math.PI / 2 + (i % 3 - 1) * .45, l.at, l.n, l.len); }
  for (let j = 0; j < SEATED; j++) { const l = loop(7 - j, 'sit'), x = (j + .5) * CW - .195; add(7 - j, x, 2, 0, l.at, l.n, l.len * (1 + .07 * j)); for (const q of chairs) q.setMatrixAt(q.count++, m4.makeTranslation(x, 2 * CH + .01, 0)); }
  R.uWalk.value.forEach((v, j) => v.set(cast[WHO[j]].stride, PACE[j])); R.uPeople.value = sheet.texture; await renderer.compileAsync(scene, cam);
  return () => {
    for (const p of all) { p.a.setXYZ(p.k, p.at, p.n, W.wTime.value / p.secs % 1); p.a.needsUpdate = true; }
    const was = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(), auto = renderer.autoClear, shade = renderer.shadowMap.autoUpdate; renderer.getClearColor(clear); renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setClearColor(0, 0); renderer.setRenderTarget(sheet); renderer.render(scene, cam);
    renderer.setRenderTarget(was); renderer.setClearColor(clear, alpha); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = shade; R.uFolk.value = 1;
  };
}
