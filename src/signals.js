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
  const list = city.junctions.map((j, i) => { const wide = Math.max(8, ...j.x.map(x => x[3])), walk = Math.min(16, wide / 1.25), g = Math.max(14, 7 + walk); const l = { ...j, i, walk, long: [g + 3, g], phase: hash(i, 3) < .5 ? 0 : 1, step: 0, t: hash(i, 7) * g, ask: null, x: j.x.map(x => Object.assign([...x], { busy: 0 })) }; l.R = Math.max(...[...l.s, ...l.x].map(p => Math.hypot(p[0] - l.c[0], p[1] - l.c[1]))); return l; });
  const light = (l, p) => p !== l.phase || l.step === 2 ? RED : [GREEN, AMBER, RED, RED | AMBER][l.step];
  const walk = (l, p) => p !== l.phase && l.step === 0 && (l.hold || l.t < l.long[l.phase] - l.walk); // people cross a road while its own cars have red
  const each = (x, y, far, f) => { for (const l of list) if (near(l.c[0], x, l.R + far) && near(l.c[1], y, l.R + far)) f(l); };

  // posts stand like other street things; the lamps are three draws for the whole town
  put(merge([cyl(.06, .05, 3.5, 0, 0, 0, '#2f3536'), box(.2, .92, .3, .02, 3.0, 0, '#121517'), ...[3.29, 3, 2.71].map(h => box(.14, .015, .22, .18, h + .125, 0, '#121517'))]), solid, cars.map(s => s.slice(0, 3)));
  put(merge([cyl(.05, .045, 2.75, 0, 0, 0, '#2f3536'), box(.18, .6, .27, .02, 2.42, 0, '#121517'), box(.07, .16, .1, .06, 1.05, 0, '#d9b233')]), solid, men.map(s => s.slice(0, 3)));
  const pic = f => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; f(g); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  const disc = pic(g => { g.beginPath(); g.arc(32, 32, 29, 0, 7); g.fill(); }), stand = pic(g => { g.beginPath(); g.arc(32, 12, 6, 0, 7); g.fill(); g.lineWidth = 9; g.stroke(new Path2D('M32 25V38')); g.lineWidth = 5; g.stroke(new Path2D('M25 24L22 40M39 24L42 40M29 38V57M35 38V57')); }), go = pic(g => { g.beginPath(); g.arc(34, 11, 6, 0, 7); g.fill(); g.lineWidth = 8; g.stroke(new Path2D('M33 23L31 37')); g.lineWidth = 5; g.stroke(new Path2D('M34 23L45 33M31 23L21 34M32 37L42 46L45 57M31 37L26 47L17 56')); });
  const lamps = [], lens = (tex, size, l) => { if (!l.length) return; const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex }), l.length), a = new THREE.Matrix4(); l.forEach(([[x, y, h], z], i) => { m.setMatrixAt(i, a.makeRotationY(h).setPosition(x + Math.cos(h) * .126, z + KERB + lift(x, y), -(y + Math.sin(h) * .126))); m.setColorAt(i, new THREE.Color(0, 0, 0)); }); m.frustumCulled = false; group.add(m); lamps.push([m, l]); };
  const COL = { [RED]: [1, .022, .012], [AMBER]: [1, .4, .015], [GREEN]: [.02, .85, .32] };
  lens(disc, .21, cars.flatMap(s => [[s, 3.29, RED], [s, 3, AMBER], [s, 2.71, GREEN]])); lens(stand, .23, men.map(s => [s, 2.55, RED])); lens(go, .23, men.map(s => [s, 2.29, GREEN]));
  const GLOW = { [RED]: 3.4, [AMBER]: 2.6, [GREEN]: 2.6 }, halo = glare(lamps.reduce((k, [, l]) => k + l.length, 0)); group.add(halo.mesh);
  let shown = ''; const show = () => { const n = night.value, now = list.map(l => l.phase * 8 + l.step * 2 + (walk(l, 1 - l.phase) ? 1 : 0)).join() + (n * 20 | 0); if (now === shown) return; shown = now;
    for (const [m, l] of lamps) { l.forEach(([s, , which], i) => { const j = list[s[3]], is = m === lamps[0][0] ? light(j, s[4]) : walk(j, s[4]) ? GREEN : RED, k = is & which ? GLOW[which] * (1 - n * .25) : .035 * (1 - n * .8); for (let e = 0; e < 3; e++) m.instanceColor.array[i * 3 + e] = COL[which][e] * k; }); m.instanceColor.needsUpdate = true; }
    let o = 0; for (const [m, l] of lamps) l.forEach(([[x, y, h, j, p], z, which]) => { const big = m === lamps[0][0], q = list[j], is = big ? light(q, p) : walk(q, p) ? GREEN : RED; if (!(is & which)) return; const k = (big ? 1.7 : .7) * (which === RED ? 1.5 : 1), c = COL[which]; halo.set(o++, x + Math.cos(h) * .14, z + KERB + lift(x, y), -(y + Math.sin(h) * .14), big ? .62 : .38, c[0] * k, c[1] * k, c[2] * k, Math.cos(h), -Math.sin(h)); }); halo.show(o); };

  return { group, list, light, walk,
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
