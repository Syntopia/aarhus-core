// ARoS and the Dome as rooms one can walk into (inside.js has the doors and the change of scene): what is fetched, the light by the hour, the Dome's colours, the lift and the visitors.
import * as THREE from 'three';
import { DOORS, LEDGES, OUT, PASSAGE, spot, toHall, toTown, ORIGIN, turn, floorAt, distance, STAIR, TOWER, DOME, LOW, IN, FLOORS, ROOF, RINGZ } from './aros-plan.js';

const PI = Math.PI, C = STAIR.c, D = DOME.c;
// by day, in the evening, at night, at sunrise: [sky through the glass, how bright, lamps, sun, the sky seen from the Dome]
const HOURS = [[[.93, .97, 1], 1, .8, 1, [.30, .58, 1.05]], [[1, .74, .54], .36, .95, .5, [.42, .34, .55]], [[.35, .45, .8], .02, 1, 0, [.012, .022, .07]], [[1, .82, .70], .5, .9, .55, [.55, .48, .62]]];
// the Dome's own light, one colour after the other: the shell, and the line above the seats. Judged from photos of the opening; the order and the pace are made up
const SHOW = [[[.60, .59, .57], [.95, .92, .86]], [[1, .27, .035], [1, .55, .13]], [[.80, .07, .60], [1, .40, .95]], [[.03, .13, .78], [.95, .22, .75]], [[.05, .50, .12], [.45, 1, .5]], [[.22, .21, .42], [1, .56, .22]], [[1, .30, .52], [1, .72, .62]], [[.02, .42, .52], [.25, .85, 1]]], HOLD = 9, FADE = 8;
const smooth = x => x * x * (3 - 2 * x); let lit = '', clock = HOLD * .4;
const PEOPLE = [ // where visitors stand and stroll: made up
  [22.4, 14, IN, .2], [21.6, 12.2, IN, 0], [16, 38.2, IN, 2.9], { z: IN, way: [[20.6, 6], [18.5, 12], [18.8, 26], [22, 36], [29.5, 46]] }, { z: IN, way: [[29, 47], [23, 37], [27, 30]] }, { z: IN, way: [[6, 16], [7, 33], [12, 42]] }, [35.2, 22.6, IN, 1.5], [36.4, 26, IN, -1.5], [44.4, 24, IN, 0], [44.3, 29, IN, .2],
  ...[2, 3, 4].flatMap(n => { const z = FLOORS[n]; return [{ z, way: [[24.2, 18], [30, 18], [30.5, 27.5], [48, 27.6], [49.5, 12]] }, [49.6, 14 + 3 * n, z, 0], [48.7, 21 + n, z, .1], n < 4 ? [38 + n, 12.4, z, 1.6] : [38.4, 21.4, z, -2.4], n < 4 ? [36, 25.4, z, -1.5] : [44.6, 14, z, 2.9], { z, way: [[46.2, 33], [46.4, 44], [44, 48.6]] }, [49.7, 42, z, 0]]; }),
  { z: 10.6, way: [[25.5, 10.3], [22.6, 14.5], [22.4, 21]] }, { z: 16.3, way: [[30, 5.7], [16, 5.7]] }, { z: 22, way: [[36, 45.7], [22.4, 45.7]] }, [27, 11.8, LOW, 1.4], { z: LOW, way: [[22, 9], [18, 18], [24, 30]] }, { z: LOW, way: [[22, 4], [22.2, -14], [26, -40]] },
  ...[[0, 1.3, .5], [2.1, 3, 2.4], [3.6, 8, 3.4], [4.4, 11, 5], [5.3, 14.6, 5.2], [1.6, 13, 1.7], [.7, 9, 3.8], [2.6, 14.4, 2.7]].map(([a, r, h]) => [D[0] + r * Math.cos(a), D[1] + r * Math.sin(a), LOW - .35 * (1 - r / 15.6) - (r < 2.3 ? .12 : 0), h]), { z: LOW - .1, way: [[D[0] - 9, D[1] - 6], [D[0] + 4, D[1] - 11], [D[0] + 11, D[1] + 3]] },
];
const lifts = [['Roof and rainbow', null], ['New art', 22], ['Paintings', 16.3], ['Posters', 10.6], ['Entrance', IN], ['The Dome', LOW]], landing = z => spot(C[0] - 3.1, C[1], z, -PI / 2, 0);

// a small panel with the floors, open while one stands at the lift. Works with a click, a touch or the number keys
function panel() {
  const box = document.createElement('div'); box.id = 'lift'; box.hidden = true; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Lift'); box.innerHTML = lifts.map(([n], i) => `<button data-i="${i}"><b>${i + 1}</b> ${n}</button>`).join(''); const css = document.createElement('style'); css.textContent = '#lift{position:fixed;left:50%;bottom:112px;transform:translateX(-50%);z-index:3;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:8px;background:#15262cf2;border-radius:8px;max-width:92vw;box-sizing:border-box}#lift[hidden]{display:none}#lift button{font:inherit;font-size:14px;color:#fff;background:#ffffff1f;border:0;border-radius:6px;padding:8px 12px;cursor:pointer;min-height:36px}#lift button:hover,#lift button:focus-visible{background:#ffffff3d}#lift button[aria-current=true]{background:#e9e4d8;color:#15262c}#lift b{opacity:.6;font-weight:500;margin-right:4px}'; document.head.append(css); document.body.append(box); return box; }

export const aros = {
  id: 'aros', name: 'ARoS', doors: DOORS, spots: { start: spot(19.6, 9.6, IN, 1.62, .22), dome: spot(...PASSAGE[36], LOW, Math.atan2(PASSAGE[42][1] - PASSAGE[36][1], PASSAGE[42][0] - PASSAGE[36][0]), .05) /* at the end of the tunnel, a few steps before it */, stairhead: spot(TOWER.c[0], TOWER.c[1] + 1.55, ROOF, -PI / 2), ringstair: spot(TOWER.c[0], TOWER.c[1] + 1.55, RINGZ, -PI / 2), roof: { ...OUT.roof, ledge: 'roof' }, ring: { ...OUT.ring, ledge: 'ring' } },
  tone(i) { clock = i * (HOLD + FADE) + 1; }, // for looking at one of the Dome's colours; a half more is where it turns into the next
  sign(inn, p, z) { const [s, t] = toHall(p.x, p.y); return t < 6 && z < 3.6 ? Math.hypot(s - D[0], t - D[1]) < 20.6 ? 'The Dome: As Seen Below' : 'ARoS, the way to the Dome' : z > 3 && z < 9 ? 'ARoS' : z < 3 ? 'ARoS, lower hall' : 'ARoS, ' + (z < 16 ? 'posters' : z < 21.8 ? 'paintings' : z < 24 ? 'new art' : 'to the roof'); },
  async load({ renderer, folk }) {
    const team = new Worker(new URL('./aros-inside.js', import.meta.url), { type: 'module' }), data = new Promise((ok, no) => { team.onmessage = e => e.data.error ? no(new Error(e.data.error)) : ok(e.data); team.onerror = e => no(new Error('ARoS: ' + e.message)); }).finally(() => team.terminate()); team.postMessage(0);
    const [d, { room }, { visitors }, sound] = await Promise.all([data, import('./aros-room.js'), import('./guests.js'), import('./aros-sound.js')]);
    return () => { const inn = room(d); inn.group.position.set(ORIGIN[0], 0, -ORIGIN[1]); inn.group.rotation.y = turn; lit = ''; inn.free = (x, y, z) => distance(d.walls, ...toHall(x, y), z); inn.floor = (x, y, z) => floorAt(...toHall(x, y), z);
      const crowd = inn.crowd = visitors(inn.scene, folk(), PEOPLE, toTown, turn); inn.things = () => crowd?.things() || []; inn.see = camera => { inn.camera = camera; crowd?.see(camera); }; inn.seen = () => crowd?.hide(); inn.ready = () => { renderer.initTexture(inn.u.uArt.value); renderer.initTexture(inn.u.uDay.value); renderer.initTexture(inn.u.uLamp.value); };
      const box = this.panel ||= panel(); inn.leave = () => { box.hidden = true; }; inn.enter = () => { inn.fresh = true; };
      // the way out that is no door of the map: from the round stairhead onto the roof or into the ring
      inn.leaves = (p, z) => { const [s, t] = toHall(p.x, p.y), x = s - TOWER.c[0], y = t - TOWER.c[1]; return z > ROOF - .1 && y > 1.95 && Math.abs(x) < 1.3 && p.vx * Math.cos(turn + PI / 2) + p.vy * Math.sin(turn + PI / 2) > .2 ? Math.abs(z - ROOF) < .2 ? OUT.roof : z > RINGZ - .2 ? OUT.ring : null : null; };
      inn.dispose = () => { crowd?.dispose(); const mats = new Set([inn.mat]); inn.scene.traverse(o => { o.geometry?.dispose(); o.dispose?.(); for (const m of [o.material || []].flat()) mats.add(m); }); for (const m of mats) m.dispose(); for (const k of ['uDay', 'uLamp', 'uArt']) inn.u[k].value.dispose(); for (const v of inn.views) v.dispose(); inn.sun.shadow.map?.dispose(); };
      return { inn, sound: { ...sound, tick: (audio, dt, inn, p, z, volume) => { const [s, t] = toHall(p.x, p.y), r = Math.hypot(s - D[0], t - D[1]); sound.tick(audio, { deep: z > 4 ? 0 : t > 6 ? .05 : Math.max(.15, Math.min(1, (34 - r) / 14)), volume }); } } }; };
  },
  light(inn, { time, look, dir }) {
    const [col, day, lamp, sun, high] = HOURS[time], grey = look.veil, k = inn.u;
    // the Dome's colours never stand still for long
    const now = performance.now() / 1000; clock += Math.min(.1, Math.max(0, now - (inn.at || now))) * (window.PAUSE ? 0 : 1); inn.at = now; const step = clock / (HOLD + FADE), i = Math.floor(step), a = SHOW[(i + SHOW.length) % SHOW.length], b = SHOW[(i + 1) % SHOW.length], m = smooth(Math.max(0, Math.min(1, ((step - i) * (HOLD + FADE) - HOLD) / FADE))), mix = (v, p, q, s) => v.value.set(p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m, p[2] + (q[2] - p[2]) * m).multiplyScalar(s); mix(k.uDome, a[0], b[0], .62); mix(k.uRim, a[1], b[1], .72); k.uTime.value = now % 3600;
    const h = .5 + .5 * Math.sin(now * .07); k.uHallA.value.set(.34 + .3 * h, .10, .92); k.uHallB.value.set(.95, .14 + .16 * h, .66 - .2 * h);
    if (inn.camera) { const p = inn.camera.position, [s, t] = toHall(p.x, -p.z), under = t < 6 && p.y < 4.6, r = Math.hypot(s - D[0], t - D[1]); if (under) { const v = r < 20.6 ? k.uDome.value : k.uHallA.value; inn.air.color.setRGB(v.x, v.y, v.z); inn.air.groundColor.setRGB(v.x * .45, v.y * .45, v.z * .45); inn.air.intensity = 3.2; } else { const v = k.uDayC.value, l = k.uLampC.value, f = p.y > 9 && s > 27 ? .25 : .5; inn.air.color.setRGB(v.x * f + l.x * .45, v.y * f + l.y * .45, v.z * f + l.z * .45); inn.air.groundColor.copy(inn.air.color).multiplyScalar(.6); inn.air.intensity = 2.2; } }
    const key = time + '|' + [look.sun, look.veil, look.rain, dir.x, dir.y].map(v => v.toFixed(3)); if (key === lit) return; lit = key; inn.fresh = true;
    const d = day * (1 - .22 * grey), g = [col[0] + (.9 - col[0]) * grey * .6, col[1] + (.95 - col[1]) * grey * .6, col[2] + (1 - col[2]) * grey * .6]; k.uDayC.value.set(...g).multiplyScalar(d * 4); k.uLampC.value.set(1, .93, .84).multiplyScalar(lamp * 1.15); k.uLampOn.value = lamp; k.uGlass.value.set(...g).multiplyScalar(d * 1.25 + .01);
    const o = high.map((v, i) => v + ([.62, .68, .75][i] * day - v) * grey * .8); k.uOpen.value.set(...o); k.uCloud.value = .25 + .75 * grey; k.uLid.value = look.rain > .05 ? 1 : 0;
    const on = sun * Math.max(0, 1 - grey * 1.6), l = inn.sun, [x, y] = toTown(20, 26); l.intensity = on * 4.2; l.color.setRGB(...col); if (on) { l.target.position.set(x, 12, -y); l.position.copy(l.target.position).addScaledVector(dir, 85); l.shadow.needsUpdate = true; } const c = Math.cos(turn), s = Math.sin(turn); k.uSunD.value.set(dir.x * c - dir.z * s, dir.y, dir.x * s + dir.z * c); k.uSunC.value.set(...col).multiplyScalar(on * (k.uLid.value ? 0 : .8));
  },
  tick(inn, dt, p, z, through, enter) {
    inn.crowd?.tick(dt, p, z); const [s, t] = toHall(p.x, p.y), near = Math.hypot(s - C[0] + 2.6, t - C[1]) < 1.35 && FLOORS.some(f => Math.abs(f - z) < .12), box = this.panel; if (box.hidden === near || near && box.at !== z) { box.hidden = !near; box.at = z; if (near) for (const [i, b] of [...box.children].entries()) b.setAttribute('aria-current', Math.abs((lifts[i][1] ?? 99) - z) < .2); }
    box.onclick = e => { const b = e.target.closest('button'); if (!b) return; b.blur(); box.ride(+b.dataset.i); }; box.ride = i => { const f = lifts[i][1]; if (f !== null && Math.abs(f - z) < .2) return; box.hidden = true; through(() => enter(f === null ? this.spots.stairhead : landing(f))); };
  },
  // the town as seen through the glass at both ends, from the height of whoever looks: taken when one comes in, reaches another floor or the light changes
  look(inn, { renderer, scene, sky }) {
    const y0 = inn.camera?.position.y ?? IN + 1.7, floor = FLOORS.slice(1).reduce((a, b) => Math.abs(b + 1.7 - y0) < Math.abs(a + 1.7 - y0) ? b : a), high = floor + 1.7; if (inn.floor !== floor && Math.abs(y0 - (inn.floor ?? -99) - 1.7) > 3.4) { inn.floor = floor; inn.fresh = true; }
    if (!inn.fresh) return; inn.fresh = false; const cam = new THREE.PerspectiveCamera(96, 1, .5, 3000), old = renderer.getRenderTarget(), auto = renderer.autoClear; for (const [i, s, t, a] of [[1, 20.5, -1.2, -PI / 2], [0, 31, 53.5, PI / 2]]) { const [x, y] = toTown(s, t); cam.position.set(x, high, -y); cam.lookAt(x + Math.cos(a + turn), high, -(y + Math.sin(a + turn))); cam.updateMatrixWorld(); renderer.setRenderTarget(inn.views[i]); renderer.autoClear = true; renderer.render(scene, cam); const m = new THREE.Matrix4().extractRotation(cam.matrixWorldInverse); inn.u[i ? 'uMS' : 'uMN'].value.multiplyMatrices(cam.projectionMatrix, m); } renderer.setRenderTarget(old); renderer.autoClear = auto; inn.u.uSeen.value = 1; void sky;
  },
};
addEventListener('keydown', e => { const b = aros.panel, i = +e.key - 1; if (!b || b.hidden || e.repeat || !(i >= 0 && i < lifts.length)) return; e.stopImmediatePropagation(); e.preventDefault(); b.ride(i); }, true);
// ---------- on the roof and in the ring: visitors of flesh and blood instead of the simple figures one sees from the street ----------
const at = (a, r) => [-489.5 + r * Math.cos(a), -235.2 + r * Math.sin(a)], round = (a, b, r) => Array.from({ length: 13 }, (_, i) => at(a + (b - a) * i / 12, r)), UP = [];
for (let i = 0; i < 15; i++) { const a = i * .42 + .1, away = i % 3 ? 0 : PI; if (i % 4 === 1) UP.push({ z: RINGZ, way: round(a, a + 1.5, 24.7) }); else UP.push([...at(a, away ? 23.6 : 25.4), RINGZ, a + away - turn]); } UP.push([-477.5, -226.8, ROOF, 1.9], [-477.1, -226.1, ROOF, 2.2], { z: ROOF, way: [[-483.8, -212], [-479.2, -221.5], [-476, -234.6]] });
let up = null, asked = 0, simple = null;
LEDGES.find(l => l.id === 'ring').tend = (on, dt, camera, { scene, folk, walker, post }) => {
  const high = LEDGES.up ||= on; if (!high) { if (up) { up.hide(); for (const o of simple) o.visible = true; } return; } if (!up) { if (!asked) { asked = 1; import('./guests.js').then(({ visitors }) => { up = visitors(scene, folk(), UP, (x, y) => [x, y], turn); asked = 0; if (!up) return; simple = []; scene.traverse(o => { if (o.name === 'ring visitors') simple.push(o); }); const all = post.out.things, mine = () => { const l = all(); if (LEDGES.up) for (const t of up.things()) l.push(t); return l; }; post.out.things = mine; }); } return; }
  for (const o of simple) o.visible = false; up.tick(dt, walker.p, walker.p.z - 1.68); up.see(camera); };
LEDGES.find(l => l.id === 'roof').tend = on => { LEDGES.up = on; };
export { LEDGES };
