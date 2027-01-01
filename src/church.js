// Aarhus Domkirke as a room one can walk into (inside.js has the door and the change of scene): where the door is, what is fetched, and the light by the hour.
import * as THREE from 'three';

export const DOOR = [148.5, 112.3]; // the middle of the west door
const TURN = Math.atan2(-3.8, 15), door = { at: DOOR, turn: TURN, sill: .12, half: 1.15, high: 2.62, deep: .5, start: .85 }, c = Math.cos(TURN), s = Math.sin(TURN);
export const inward = TURN;
export const toChurch = (x, y) => [(x - DOOR[0]) * c + (y - DOOR[1]) * s, (y - DOOR[1]) * c - (x - DOOR[0]) * s]; // along the church and across it
export const toTown = (u, w) => [DOOR[0] + c * u - s * w, DOOR[1] + s * u + c * w];

// daylight and candlelight inside: day, evening, night, sunrise. [sky through the windows, how bright, candles, sun]
const HOURS = [[[1, .985, .96], 1, .30, 1], [[1, .74, .52], .34, .85, .55], [[.42, .52, .85], .035, 1, 0], [[1, .80, .66], .45, .7, .6]];
let lit = '';

function viewpoint(u, w, h, tilt) {
  const [x, y] = toTown(u, w);
  return { x, y, z: .12, h: TURN + h, tilt };
}

export const cathedral = {
  id: 'cathedral', name: 'the cathedral', doors: [door], spots: {
    start: viewpoint(3.9, 0, 0, .08),
    altar: viewpoint(66, 0, 0, .25),
    font: viewpoint(50, .1, .91, -.22),
    pulpit: viewpoint(37, .5, -.52, .26),
  }, sign: () => 'Aarhus Domkirke',
  async load({ renderer }) {
    const team = new Worker(new URL('./domkirke.js', import.meta.url), { type: 'module' }), data = new Promise((ok, no) => { team.onmessage = e => e.data.error ? no(new Error(e.data.error)) : ok(e.data); team.onerror = e => no(new Error('cathedral: ' + e.message)); }).finally(() => team.terminate()); team.postMessage(0);
    const [d, { room }, plan, sound] = await Promise.all([data, import('./domkirke-room.js'), import('./domkirke-plan.js'), import('./church-sound.js')]);
    return () => { const inn = room(d); inn.free = (x, y) => plan.free(...toChurch(x, y)); inn.floor = (x, y) => plan.floorAt(...toChurch(x, y)); inn.doors = [inn.door]; inn.group.position.set(DOOR[0], 0, -DOOR[1]); inn.group.rotation.y = TURN; inn.axis.value.set(c, 0, -s); lit = ''; inn.ready = () => renderer.initTexture(inn.u.uArt.value);
      inn.dispose = () => { const mats = new Set([inn.mat]); inn.scene.traverse(o => { o.geometry?.dispose(); o.dispose?.(); for (const m of [o.material || []].flat()) mats.add(m); }); for (const m of mats) m.dispose(); for (const k of ['uDay', 'uLamp', 'uArt']) inn.u[k].value.dispose(); inn.sun.shadow.map?.dispose(); };
      return { inn, sound: { ...sound, tick: (audio, dt, inn, p, z, volume) => { const [a, b] = toChurch(p.x, p.y); sound.tick(audio, dt, { u: a, w: b, h: p.h - TURN, volume }); } } }; };
  },
  // the light follows the hour and the weather of the town
  light(inn, { time, look, dir }) {
    inn.now = time; const key = time + '|' + [look.sun, look.veil, dir.x, dir.y].map(v => v.toFixed(3)); if (key === lit) return; lit = key;
    const [col, day, lamp, sun] = HOURS[time], grey = look.veil, k = inn.u, d = day * (1 - .32 * grey); k.uDayC.value.setRGB(...col).lerp(new THREE.Color(.86, .93, 1), grey * .6).multiplyScalar(d * 4.3); k.uLampC.value.setRGB(1, .66, .36).multiplyScalar(lamp * 2.4); k.uFlick.value = .45 + lamp; k.uPane.value.setRGB(...col).lerp(new THREE.Color(.9, .95, 1), grey * .6).multiplyScalar(d * 3.2);
    const l = inn.sun, on = sun * Math.max(0, 1 - grey * 1.6), [x, y] = toTown(46, 0); l.intensity = on * 5; l.color.setRGB(...col); if (on) { l.target.position.set(x, 6, -y); l.position.copy(l.target.position).addScaledVector(dir, 95); l.shadow.needsUpdate = true; }
  },
  tick(inn) { inn.u.uFlick.value += ((.45 + HOURS[inn.now][2]) * (1 + .05 * Math.sin(performance.now() * .011)) - inn.u.uFlick.value) * .3; },
};
