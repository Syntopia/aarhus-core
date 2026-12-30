// Traffic lights: every junction in city.junctions shares its time between two directions. Cars, bikes, trams and people ask here.
// { s: stop lines [x, y, heading, half the road's width, phase], x: crossings [x, y, the road's heading, width, phase of the road] }
import * as THREE from 'three';
import { box, cyl, merge } from './props.js';
import { KERB } from './ground.js';
import { lift } from './levels.js';
import { hash } from './textures.js';
import { glare } from './glare.js';
export const YELLOW = 4, CLEAR = 2, READY = 2; // seconds: yellow, everybody red, red and yellow together
const RED = 1, AMBER = 2, GREEN = 4, near = (p, q, d) => Math.abs(p - q) < d;
export function signals(city, night, put, solid) {
  const group = new THREE.Group(), cars = city.props.signals, men = city.props.men;
  let made = 0; const plan = j => { const i = made++; const wide = Math.max(8, ...j.x.map(x => x[3])), walk = Math.min(16, wide / 1.25), g = Math.max(14, 7 + walk); const l = { ...j, i, walk, long: [g + 3, g], phase: hash(i, 3) < .5 ? 0 : 1, step: 0, t: hash(i, 7) * g, ask: null, x: j.x.map(x => Object.assign([...x], { busy: 0 })) }; l.R = Math.max(...[...l.s, ...l.x].map(p => Math.hypot(p[0] - l.c[0], p[1] - l.c[1]))); return l; }, list = city.junctions.map(plan), own = (l, js) => l.map(([x, y, h, j, p]) => [x, y, h, js[j], p]); /* each lamp with its junction */
  const light = (l, p) => p !== l.phase || l.step === 2 ? RED : [GREEN, AMBER, RED, RED | AMBER][l.step];
  const walk = (l, p) => p !== l.phase && l.step === 0 && (l.hold || l.t < l.long[l.phase] - l.walk); // people cross a road while its own cars have red
  const each = (x, y, far, f) => { for (const l of list) if (near(l.c[0], x, l.R + far) && near(l.c[1], y, l.R + far)) f(l); };

  // posts stand like other street things; the lamps are three draws for the whole town
  const car = merge([cyl(.06, .05, 3.5, 0, 0, 0, '#2f3536'), box(.2, .92, .3, .02, 3.0, 0, '#121517'), ...[3.29, 3, 2.71].map(h => box(.14, .015, .22, .18, h + .125, 0, '#121517'))]), man = merge([cyl(.05, .045, 2.75, 0, 0, 0, '#2f3536'), box(.18, .6, .27, .02, 2.42, 0, '#121517'), box(.07, .16, .1, .06, 1.05, 0, '#d9b233')]); const posts = (cars, men) => [[car, cars], [man, men]].map(([geo, l]) => ({ geo, placed: put(geo, solid, l.map(s => s.slice(0, 3)), { track: true }) })), standing = posts(cars, men);
  const pic = f => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; f(g); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  const disc = pic(g => { g.beginPath(); g.arc(32, 32, 29, 0, 7); g.fill(); }), stand = pic(g => { g.beginPath(); g.arc(32, 12, 6, 0, 7); g.fill(); g.lineWidth = 9; g.stroke(new Path2D('M32 25V38')); g.lineWidth = 5; g.stroke(new Path2D('M25 24L22 40M39 24L42 40M29 38V57M35 38V57')); }), go = pic(g => { g.beginPath(); g.arc(34, 11, 6, 0, 7); g.fill(); g.lineWidth = 8; g.stroke(new Path2D('M33 23L31 37')); g.lineWidth = 5; g.stroke(new Path2D('M34 23L45 33M31 23L21 34M32 37L42 46L45 57M31 37L26 47L17 56')); });
  // where a lamp sits, `out` metres in front of its post. A bent post (s.bent: angle, and the way it leans) carries its lamps along, by the same sum as `pose` in posts.js
  const lean = new THREE.Matrix4(), axis = new THREE.Vector3(), where = (m, s, z, out = .126) => { const [x, y, h] = s, c = Math.cos(h), n = Math.sin(h), H = KERB + lift(x, y); m.makeRotationY(h); if (!s.bent) return m.setPosition(x + c * out, z + H, -(y + n * out)); const [a, dx, dy] = s.bent, o = out * (dx * c + dy * n), r = .45 / a, far = z - .45, f = r * (1 - Math.cos(a)) + far * Math.sin(a) + o * (Math.cos(a) - 1); return m.premultiply(lean.makeRotationAxis(axis.set(-dy, 0, -dx).normalize(), a)).setPosition(x + c * out + dx * f, H + r * Math.sin(a) + far * Math.cos(a) - o * Math.sin(a), -(y + n * out + dy * f)); };
  const flats = {}, plane = s => flats[s] ||= new THREE.PlaneGeometry(s, s).rotateY(Math.PI / 2), mats = new Map(), glass = t => { mats.has(t) || mats.set(t, new THREE.MeshBasicMaterial({ map: t })); return mats.get(t); }, lamps = [], lens = (tex, size, l) => { if (!l.length) return; const m = new THREE.InstancedMesh(plane(size), glass(tex), l.length), a = new THREE.Matrix4(); l.forEach(([s, z], i) => { m.setMatrixAt(i, where(a, s, z)); m.setColorAt(i, new THREE.Color(0, 0, 0)); }); m.frustumCulled = false; group.add(m); lamps.push([m, l, tex === disc]); return m; };
  const COL = { [RED]: [1, .022, .012], [AMBER]: [1, .4, .015], [GREEN]: [.02, .85, .32] };
  const hang = (cars, men, js) => { const c = own(cars, js), m = own(men, js);
    // Keep the same post records as the lamps, including a knocked-down post's off flag.
    for (const post of m) (post[3].speakers ??= []).push(post);
    return [lens(disc, .21, c.flatMap(s => [[s, 3.29, RED], [s, 3, AMBER], [s, 2.71, GREEN]])), lens(stand, .23, m.map(s => [s, 2.55, RED])), lens(go, .23, m.map(s => [s, 2.29, GREEN]))].filter(Boolean); }; hang(cars, men, list);
  const GLOW = { [RED]: 3.4, [AMBER]: 2.6, [GREEN]: 2.6 }, ROOM = lamps.reduce((k, [, l]) => k + l.length, 0) + 900, halo = glare(ROOM); group.add(halo.mesh);
  let shown = ''; const show = () => { const n = night.value, now = list.map(l => l.phase * 8 + l.step * 2 + (walk(l, 1 - l.phase) ? 1 : 0)).join() + (n * 20 | 0); if (now === shown) return; shown = now;
    for (const [m, l, big] of lamps) { l.forEach(([s, , which], i) => { const j = s[3], is = big ? light(j, s[4]) : walk(j, s[4]) ? GREEN : RED, k = is & which ? GLOW[which] * (1 - n * .25) : .035 * (1 - n * .8); for (let e = 0; e < 3; e++) m.instanceColor.array[i * 3 + e] = COL[which][e] * k; }); m.instanceColor.needsUpdate = true; }
    let o = 0; const spot = new THREE.Matrix4(), E = spot.elements; for (const [, l, big] of lamps) l.forEach(([q0, z, which]) => { const [, , h, q, p] = q0; if (o === ROOM || q0.off) return; const is = big ? light(q, p) : walk(q, p) ? GREEN : RED; if (!(is & which)) return; const k = (big ? 1.7 : .7) * (which === RED ? 1.5 : 1), c = COL[which]; where(spot, q0, z, .14); halo.set(o++, E[12], E[13], E[14], big ? .62 : .38, c[0] * k, c[1] * k, c[2] * k, Math.cos(h), -Math.sin(h)); }); halo.show(o); };

  // a post that breaks goes dark: its lamps are taken away, and put back when it is mended. One that only bends keeps them: they follow it
  const nowhere = new THREE.Matrix4().makeScale(0, 0, 0), put2 = new THREE.Matrix4(), at = (x, y, f) => { for (const [m, l] of lamps) l.forEach(([s, z], i) => { if (Math.abs(s[0] - x) > .02 || Math.abs(s[1] - y) > .02) return; f(s); m.setMatrixAt(i, s.off ? nowhere : where(put2, s, z)); m.instanceMatrix.needsUpdate = true; }); shown = ''; };
  const dead = (x, y, off) => at(x, y, s => { s.off = off; if (!off) s.bent = null; }), bend = (x, y, a, dx, dy) => at(x, y, s => { s.bent = a > 1e-4 ? [a, dx, dy] : null; });
  return { group, list, light, walk, dead, bend, standing,
    // green for this phase at the junction here, from now on for a while (a clip of the Tour)
    set(x, y, phase) { each(x, y, 12, l => { l.phase = phase; l.step = 0; l.t = 2; l.ask = null; }); },
    speaker(x, y) {
      let best = 12, post;
      each(x, y, best, l => {
        for (const s of l.speakers || []) if (!s.off) {
          const d = Math.hypot(x - s[0], y - s[1]);
          if (d < best) { best = d; post = s; }
        }
      });
      return post;
    },
    // the lights of a tile of the outer town; the posts come with its other street things. Gives back what remove wants
    add(junctions, cars, men) { const js = junctions.map(plan); list.push(...js); shown = ''; return { js, meshes: hang(cars, men, js) }; }, posts,
    remove({ js, meshes }) { for (const j of js) list.splice(list.indexOf(j), 1); for (const m of meshes) { group.remove(m); m.dispose(); lamps.splice(lamps.findIndex(e => e[0] === m), 1); } shown = ''; },
    tick(dt) { for (const l of list) { l.t += dt; for (const x of l.x) x.busy -= dt; const other = l.ask !== null && l.ask !== l.phase; l.hold = l.ask === l.phase && l.t < l.long[l.phase] + 20; // a tram that comes gets its green early, or keeps it for a while
      if (l.step === 0 && (l.t > l.long[l.phase] && !l.hold || other && l.t > 6 && !walk(l, 1 - l.phase) || other && l.t > 6 + l.walk) || l.step === 1 && l.t > YELLOW || l.step === 2 && l.t > CLEAR || l.step === 3 && l.t > READY) { l.step = (l.step + 1) % 4; l.t = 0; if (l.step === 3) l.phase = 1 - l.phase; } l.ask = null; } show(); },
    // metres from (x, y) to a stop line one must not pass now, or Infinity. nose: from there to the front; v: a driver too close to stop on yellow goes on
    stop(x, y, h, v, nose, wide = 1, far = 40) { let room = Infinity; const c = Math.cos(h), s = Math.sin(h); each(x, y, far, l => { for (const q of l.s) { const dx = q[0] - x, dy = q[1] - y, f = dx * c + dy * s - nose; if (f < -.7 || f > far || Math.cos(q[2] - h) < .75 || Math.abs(dy * Math.cos(q[2]) - dx * Math.sin(q[2])) > q[3] + wide) continue; const is = light(l, q[4]); if (is === GREEN || is === AMBER && f < v * v / 7) continue; room = Math.min(room, f); } }); return room; },
    // people on a crossing: how far a driver may go. Those who turn meet people who also have green
    yield(x, y, h, nose) { let room = Infinity; const c = Math.cos(h), s = Math.sin(h); each(x, y, 16, l => { for (const q of l.x) if (q.busy > 0) { const dx = q[0] - x, dy = q[1] - y, f = dx * c + dy * s - nose - 2; if (f > -1.2 && f < 14 && Math.abs(Math.cos(q[2] - h)) > .7 && Math.abs(dy * c - dx * s) < q[3] / 2 + 1) room = Math.min(room, f); } }); return room; },
    // the crossing with lights that somebody at the kerb is about to use: [junction, crossing, metres from its middle] or null
    crossing(x, y, h, slant = .5) { let best = 9, hit = null; const c = Math.cos(h), s = Math.sin(h); each(x, y, 10, l => { for (const q of l.x) { const C = Math.cos(q[2]), S = Math.sin(q[2]), dx = x - q[0], dy = y - q[1], u = Math.abs(dx * C + dy * S), v = dy * C - dx * S, w = s * C - c * S; if (u < best && Math.abs(v) < q[3] / 2 + 4 && w * v < 0 && Math.abs(w) > slant) { best = u; hit = [l, q, v]; } } }); return hit; },
    // a tram on its way asks for green, and gets the distance to the line if it has none
    tram(x, y, h, v, long) { let room = Infinity; const c = Math.cos(h), s = Math.sin(h); each(x, y, 130, l => { let q = null, f = -1e9; for (const p of l.s) { const e = (p[0] - x) * c + (p[1] - y) * s; if (Math.cos(p[2] - h) > .8 && Math.abs((p[1] - y) * c - (p[0] - x) * s) < 14 && e > -long - 25 && e < 130 && e > f) { q = p; f = e; } } if (!q) return; l.ask = q[4]; const is = light(l, q[4]); if (f > -.5 && is !== GREEN && !(is === AMBER && f < v * v / 4)) room = Math.min(room, f); }); return room; } };
}
