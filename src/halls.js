// The other rooms one can walk into: the town hall, the theatre, the tropical greenhouse, Dokk1, the foyer of Musikhuset, the crypt church below Vor Frue Kirke and a merchant's rooms in Den Gamle By.
// Here is only what has to be known before one comes near: where the doors are, the light by the hour, what to fetch. inside.js has the doors and the change of scene, hall-<id>.js the rooms themselves (in a worker), hall-room.js how they are drawn.
// Own coordinates of a house: u in through its door, w to the left, z up from `base`. A door: [u, w, which way in (0 = u), half its width, height, floor, more]. A spot: [u, w, z, heading, tilt].
import { MINT } from './moentmester.js';
import * as THREE from 'three';

const PI = Math.PI, SKY = [[[.94, .97, 1], 1, 1], [[1, .74, .54], .36, .55], [[.35, .45, .8], .02, 0], [[1, .82, .70], .5, .55]]; // by day, in the evening, at night, at sunrise: [the sky's colour, how bright, the sun]
// The open door is drawn just before the house's own door, so the outside needs no hole.
function hall({ id, name, sign = name, at, turn, base, doors, spots, sunny = true, lamps = [.75, .95, 1, .9], tint = [1, .86, .68], glow = .85, bright = 2.7, sound = {} }) {
  const c = Math.cos(turn), s = Math.sin(turn), toTown = (u, w) => [at[0] + c * u - s * w, at[1] + s * u + c * w], toRoom = (x, y) => [(x - at[0]) * c + (y - at[1]) * s, (y - at[1]) * c - (x - at[0]) * s]; let lit = '';
  return {
    id, name, doors: doors.map(([u, w, dir, half, high, z, more]) => ({ at: toTown(u, w), turn: turn + dir, sill: base + z, half, high, deep: -.12, start: .9, reach: 1.4, ...more })), sign: (inn, p, z) => { const [u, w] = toRoom(p.x, p.y); return typeof sign === 'function' ? sign(u, w, z - base) : sign; }, toTown, toRoom, base, turn,
    spots: Object.fromEntries(Object.entries(spots).map(([k, [u, w, z, h, tilt = 0]]) => { const [x, y] = toTown(u, w); return [k, { x, y, z: base + z, h: turn + h, tilt }]; })),
    async load({ renderer, folk }) {
      const team = new Worker(new URL('./hall-work.js', import.meta.url), { type: 'module' }), data = new Promise((ok, no) => { team.onmessage = e => e.data.error ? no(new Error(e.data.error)) : ok(e.data); team.onerror = e => no(new Error(name + ': ' + e.message)); }).finally(() => team.terminate()); team.postMessage(id);
      const [d, { room }, { visitors }, noise] = await Promise.all([data, import('./hall-room.js'), import('./guests.js'), import('./hall-sound.js')]);
      return () => { const inn = room(d, sunny), { u } = inn; inn.took = d.took;
        // what one sees of the town through the open doorways; hidden while the room itself is drawn as seen from outside
        inn.doors = doors.map(([u, w, dir, half, high, z]) => { const g = new THREE.PlaneGeometry(2 * half + .3, high + .15); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(4).fill(2), 1)); const m = new THREE.Mesh(g, inn.pane), a = Math.cos(dir), b = Math.sin(dir); m.position.set(u - a * .44, z + high / 2, -(w - b * .44)); m.rotation.y = dir + PI / 2; inn.group.add(m); return m; });
        inn.group.position.set(at[0], base, -at[1]); inn.group.rotation.y = turn; u.uAx.value.set(c, 0, -s); lit = '';
        inn.free = (x, y, z) => { const [a, b] = toRoom(x, y), h = z - base, W = d.walls; let r = 9; for (let i = 0; i < W.length; i += 7) { if (W[i + 4] > h + 1.5 || W[i + 5] < h + .3) continue; const ax = W[i], ay = W[i + 1], dx = W[i + 2] - ax, dy = W[i + 3] - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((a - ax) * dx + (b - ay) * dy) / l)) : 0, q = Math.hypot(a - ax - dx * t, b - ay - dy * t) - W[i + 6]; if (q < r) r = q; } return r; };
        inn.floor = (x, y, z) => { const [a, b] = toRoom(x, y), h = z - base; let top = -1e9; for (const f of d.floors) { const e = f.c + f.gu * a + f.gw * b; if (e > h + .6 || e <= top) continue; const p = f.p; let on = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > b) !== (p[j + 1] > b) && a < (p[j] - p[i]) * (b - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) on = !on; if (on) top = e; } return top < h - 2.5 ? z : top + base; };
        const crowd = d.people.length ? visitors(inn.scene, folk(), d.people, toTown, turn, base) : null; inn.crowd = crowd; inn.data = d; inn.things = () => crowd?.things() || []; inn.see = camera => { inn.camera = camera; crowd?.see(camera); }; inn.seen = () => crowd?.hide(); inn.ready = () => { for (const k of ['uArt', 'uDay', 'uLamp']) renderer.initTexture(u[k].value); }; inn.enter = () => { inn.fresh = true; };
        const drop = inn.dispose; inn.dispose = () => { crowd?.dispose(); drop(); };
        return { inn, sound: noise.voice(sound, toRoom, base) }; };
    },
    light(inn, { time, look, dir }) {
      const [col, day, sun] = SKY[time], grey = look.veil, k = inn.u; k.uTime.value = performance.now() / 1000 % 3600;
      if (inn.camera) { const p = inn.camera.position, [a, b] = toRoom(p.x, -p.z), m = inn.mean(a, p.y - base, -b), v = k.uDayC.value, l = k.uLampC.value; inn.air.color.setRGB(v.x * m[0] + l.x * m[1], v.y * m[0] + l.y * m[1], v.z * m[0] + l.z * m[1]).multiplyScalar(1.25); inn.air.groundColor.copy(inn.air.color).multiplyScalar(.55); inn.air.intensity = PI; }
      const key = time + '|' + [look.sun, look.veil, dir.x, dir.y].map(v => v.toFixed(3)); if (key === lit) return; lit = key; inn.fresh = true;
      const d = day * (1 - .22 * grey), g = [[0, .9], [1, .95], [2, 1]].map(([i, v]) => col[i] + (v - col[i]) * grey * .6); k.uDayC.value.set(...g).multiplyScalar(d * bright); k.uLampC.value.set(...tint).multiplyScalar(lamps[time] * glow); k.uLampOn.value = lamps[time]; k.uGlass.value.set(...g).multiplyScalar(d * 1.25 + .012);
      const l = inn.sun, on = sunny ? sun * Math.max(0, 1 - grey * 1.6) : 0, m = inn.middle, [x, y] = toTown(m.x, -m.z); l.intensity = on * 4.2; l.color.setRGB(...col); if (on) { l.target.position.set(x, base + m.y, -y); l.position.copy(l.target.position).addScaledVector(dir, inn.R + 40); l.shadow.needsUpdate = true; }
    },
    // the eye gets used to a bright room: how much of the light is let in, from the mean light where one stands, changed over about half a second
    eye(inn) { const a = inn.air.color, want = Math.min(1, (.62 / Math.max(.05, a.r * .21 + a.g * .72 + a.b * .07)) ** .9), now = performance.now(), k = inn.lid && now - inn.lidAt < 400 ? 1 - Math.exp(-(now - inn.lidAt) / 450) : 1; inn.lidAt = now; return inn.lid = (inn.lid || want) + (want - (inn.lid || want)) * k; },
    tick(inn, dt, p, z) { inn.crowd?.tick(dt, p, z); },
    // the town as seen through the windows, taken from just outside them when one comes in or the sky changes
    look(inn, { renderer, scene, sky }) { if (!inn.fresh) return; inn.fresh = false; const v = inn.data.view; if (!v) return; const [x, y] = toTown(v[0], v[1]), tone = renderer.toneMapping; inn.eye.position.set(x, base + v[2], -y); renderer.toneMapping = THREE.NoToneMapping; const auto = renderer.autoClear; renderer.autoClear = true; inn.eye.update(renderer, scene); renderer.autoClear = auto; renderer.toneMapping = tone; inn.u.uSeen.value = 1; void sky; },
  };
}

export const HALLS = [
  hall({ id: 'raadhus', name: 'Aarhus Rådhus', at: [-264.5, -369.7], turn: Math.atan2(-.9637, -.267), base: .62, doors: [[0, 0, 0, 1.5, 2.4, 0, { reach: 3.3, leave: -3.1 }]], spots: { start: [3.2, 0, 0, .12, .05] }, sign: (u, w) => u > 33.5 ? 'Aarhus Rådhus, the offices' : 'Aarhus Rådhus, the hall', sound: { echo: 2.4, talk: .05 } }),
  hall({ id: 'teater', name: 'Aarhus Teater', at: [204.25, 17.0], turn: Math.atan2(-.881, .473), base: .77, sunny: false, doors: [[0, 2.4, 0, 1.3, 2.9, 0, { reach: 3.6, leave: -3.4 }], [0, -2.4, 0, 1.3, 2.9, 0, { reach: 3.6, leave: -3.4 }]], spots: { start: [2.2, 0, 0, 0, .05], hall: [7.1, .2, .82, 0, .1] }, lamps: [.95, 1, 1, 1], tint: [1, .74, .46], glow: .48, sign: u => u < 5.6 ? 'Aarhus Teater, the foyer' : 'Aarhus Teater, Store Scene', sound: { echo: 1.3, talk: .07 } }),
  hall({ id: 'tropic', name: 'the tropical house', sign: (u, w, z) => z > 6 ? 'The tropical house, up in the crowns' : 'Væksthusene, the tropical house', at: [-898.77, 430.01], turn: .6813, base: 14.42, doors: [[0, 0, 0, 1.1, 2.3, 0, { deep: -.2, reach: 1.6 }]], spots: { start: [2.6, 0, 0, -.1, .1], top: [25.2, -7.4, 9.6, 2.4, -.15] }, lamps: [0, .5, .8, .3], bright: 1.15, sound: { echo: 1.1, talk: 0, drip: 1 } }),
  hall({ id: 'dokk', name: 'Dokk1', at: [418, -229.3], turn: Math.atan2(-.9616, .2743), base: 6.62, doors: [[0, 0, 0, 1.6, 2.6, 0]], spots: { start: [3, 0, 0, -.12, .06], gong: [40, 9, 5.53, .2, .16] }, tint: [1, .9, .78], bright: .95, glow: .6, sign: (u, w, z) => z > 4 ? 'Dokk1, the hall above' : 'Dokk1, the library', sound: { echo: 1.8, talk: .05, gong: [52, 12, 9] } }),
  hall({ id: 'foyer', name: 'Musikhuset', at: [-489.2, -373.3], turn: Math.atan2(.5296, -.8483), base: 3.32, doors: [[0, 0, 0, 1.5, 2.5, 0]], spots: { start: [2.6, 0, 0, -.75, .12] }, lamps: [.5, 1, 1, .85], bright: 1.1, glow: .6, sign: 'Musikhuset, the foyer', sound: { echo: 2.6, talk: .07, piano: [5.6, -12, 1] } }),
  hall({ id: 'krypt', name: 'the crypt church', sign: 'Sankt Nikolaj, the crypt church', at: [-138, 223.2], turn: Math.atan2(.996, .088), base: .15, sunny: false, doors: [[0, 0, 0, .75, 2.1, 0]], spots: { start: [11.2, .7, -2.9, -PI / 2, .06] }, lamps: [.8, .95, 1, .9], tint: [1, .68, .40], glow: .7, sound: { echo: 2.2, talk: 0 } }),
  hall({ id: 'stue', name: 'the Mintmaster’s house', sign: 'Møntmestergården', at: MINT.at, turn: MINT.turn, base: MINT.base, doors: [[0, 0, 0, .56, 2.0, 0, { deep: .3, reach: 1.7 }]], spots: { start: [1.5, 0, 0, 0, 0], shop: [4, -4.4, 0, -PI / 2, 0] }, lamps: [.45, .9, 1, .8], tint: [1, .70, .42], glow: .6, bright: 2.3, sound: { echo: .5, talk: 0, clock: 1 } }),
];
