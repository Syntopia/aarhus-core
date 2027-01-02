// Without the car: walking at eye height, and flying. Both look round with the mouse (click first; drag also works) or the left and right arrows.
// Positions as everywhere: x east, y north, h = heading (0 = east, a quarter turn = north), z = height of the eye.
import { along, large } from './rides.js';
import { both, level } from './levels.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), EYE = 1.68;

// how high the houses reach, so that one can fly over them but not through them. Taken before the landmarks change their heights
export function solids(city) {
  const cells = new Map(), shape = b => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of b.r[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, y0, x1, y1, r: b.r, lo: b.y + (b.g || 0), hi: b.H + (b.g || 0) + (b.roof.flat ? .5 : 3) }; };
  const over = (b, f) => { for (let i = Math.floor(b.x0 / 40); i <= b.x1 / 40; i++) for (let j = Math.floor(b.y0 / 40); j <= b.y1 / 40; j++) { const k = i + ',' + j; f(k); } }, add = list => list.filter(b => b.gone !== 1 && !b.open).map(b => { const s = shape(b); over(s, k => { cells.has(k) || cells.set(k, []); cells.get(k).push(s); }); return s; }); add(city.buildings);
  // the top of what fills this point, or 0 when it is open air
  const holds = (b, x, y) => { let c = false; for (const r of b.r) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  const solid = (x, y, z) => { let top = 0; for (const b of cells.get(Math.floor(x / 40) + ',' + Math.floor(y / 40)) || []) { if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1 || z > b.hi || z < b.lo - .5 || b.hi <= top) continue; if (holds(b, x, y)) top = b.hi; } return top; };
  // how far it is from here to the furthest corner of the house one is in
  solid.reach = (x, y) => { let far = 0; for (const b of cells.get(Math.floor(x / 40) + ',' + Math.floor(y / 40)) || []) if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && holds(b, x, y)) for (const q of b.r[0]) far = Math.max(far, Math.hypot(q[0] - x, q[1] - y)); return far; };
  // houses of the outer town come and go; add gives back what remove wants
  solid.add = add; solid.remove = list => { for (const s of list) over(s, k => { const l = cells.get(k); l.splice(l.indexOf(s), 1); if (!l.length) cells.delete(k); }); }; return solid;
}

export function foot({ world, hits, solid, frame, car, cars, wrecks, step, canvas, active, S }) {
  const p = { x: 0, y: 0, z: 0, h: 0, tilt: 0, v: 0, up: undefined, wide: .5, air: false, gas: 0, side: 0, afoot: true, vx: 0, vy: 0, vz: 0, car }; let stride = 0, strideScale = 1, held = false, dip = 0;
  const things = (x, y, r, each) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const b of hits.get((Math.floor(x / 6) + i) + ',' + (Math.floor(y / 6) + j)) || []) if ((b[3] === undefined || !!b[3] === !!p.up) && !(b[4]?.held && (!(b[4].heavy || b[4].firm) || b[4].loose)) && Math.hypot(b[0] - x, b[1] - y) < b[2] + r) each(b[0], b[1], b[2] + r); };
  const room = (x, y) => { if (world.dist(x, y, p.up) < .45) return false; let ok = true; things(x, y, .3, () => { ok = false; }); return ok; };

  // ---------- looking round ----------
  const locked = () => document.pointerLockElement === canvas, turn = (dx, dy) => { p.h -= dx * .0022; p.tilt = clamp(p.tilt - dy * .0022, -1.5, 1.5); };
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' /* see touch.js */ || !active() || locked() || canvas.classList.contains('guide-drag')) return; try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* not allowed here: dragging still works */ } });
  addEventListener('mousemove', e => { if (active() && (locked() || e.buttons & 1 && e.target === canvas)) turn(e.movementX, e.movementY); });

  // steps for the ground covered at p.v; clips.js, which moves the walker itself, asks for them too
  const tread = dt => {
    if (p.v > .45) {
      const was = stride;
      stride += dt * p.v / ((.71 + .19 * p.v) * strideScale);
      if (!p.leap && Math.floor(stride) !== Math.floor(was)) {
        strideScale = .95 + .1 * Math.random();
        step(p);
      }
    } else {
      // Start the next stride with a short step, even after a long pause.
      stride = -.45;
    }
  };

  return {
    p, room, tread, free() { if (locked()) document.exitPointerLock(); },
    // stand at the nearest open spot
    stand(x, y, h, up) { stride = -.45; p.indoors = null; p.up = up; let at = [x, y]; for (let r = 0, hit = false; r < 220 && !hit; r += r < 12 ? .6 : 2) for (let k = 0, n = Math.max(1, Math.round(r * 2.5)); k < n; k++) { const a = k / n * 2 * Math.PI, q = [x + Math.cos(a) * r, y + Math.sin(a) * r]; p.up = level(q[0], q[1], p.up); if (room(...q)) { at = q; hit = true; break; } } Object.assign(p, { x: at[0], y: at[1], v: 0, vx: 0, vy: 0, vz: 0, tilt: 0, air: false, leap: false }); if (h !== undefined) p.h = h; p.up = level(p.x, p.y, p.up); p.z = world.height(p.x, p.y, p.up) + EYE; },
    hover(x, y, z, h, tilt, rise = 0) { Object.assign(p, { x, y, z, h, tilt, v: 0, vx: 0, vy: 0, vz: rise, air: true, leap: false, up: undefined }); },

    walk(dt, on) {
      const x0 = p.x, y0 = p.y, here = p.indoors || world; // indoors: the walls of the room one is in (church.js)
      p.h += (on('ArrowLeft') - on('ArrowRight')) * 1.9 * dt; const f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), s = on('KeyD') - on('KeyA'), l = Math.max(1, Math.hypot(f, s)) /* a stick pushed halfway walks at half speed */, top = on('ShiftLeft', 'ShiftRight') ? 6 : 2.3, c = Math.cos(p.h), q = Math.sin(p.h), k = 1 - Math.exp(-dt * 10);
      p.vx += ((c * f + q * s) / l * top - p.vx) * k; p.vy += ((q * f - c * s) / l * top - p.vy) * k; p.x += p.vx * dt; p.y += p.vy * dt; p.up = level(p.x, p.y, p.up);
      const out = (bx, by, r) => { const dx = p.x - bx, dy = p.y - by, d = Math.hypot(dx, dy) || .001; if (d < r) { p.x += dx / d * (r - d); p.y += dy / d * (r - d); } };
      for (let i = 0; i < 2; i++) { const d = here.dist(p.x, p.y, p.up); if (d < .35) { const g = here.grad(p.x, p.y, p.up), m = Math.min(.5, .35 - d); p.x += g[0] * m; p.y += g[1] * m; } }
      if (!p.indoors) { things(p.x, p.y, .28, out); if (!!car.up === !!p.up || !both(car.x, car.y) && !both(p.x, p.y)) /* not when one is on the bridge and the other below */ { const R = car.ride, l = R ? R.half - .7 : 1.25, w = R ? R.wide + .32 : 1.15, n = Math.ceil(l / 1.3); for (let i = -n; i <= n; i++) out(car.x + Math.cos(car.h) * l * i / n, car.y + Math.sin(car.h) * l * i / n, w); }
      for (const a of cars.concat(wrecks())) if (a.p && Math.hypot(a.x - p.x, a.y - p.y) < 8 && !!a.up === !!p.up) for (const u of along(a.type)) out(a.x + Math.cos(a.h) * u, a.y + Math.sin(a.h) * u, large(a.type) ? 1.6 : 1.2); }
      // Count only ground actually covered, after walls and traffic push us
      // back. Lengthening strides keep the camera and footfalls together.
      const speed = Math.hypot(p.vx, p.vy);
      p.v = dt > 0 ? Math.min(speed, Math.hypot(p.x - x0, p.y - y0) / dt) : 0;
      tread(dt);
      // a jump: about half a metre up, once for every press of space. Afterwards the knees give a little
      const floor = here.height(p.x, p.y, p.up) + EYE, key = on('Space') > 0; if (key && !held && !p.leap && Math.abs(p.z - floor) < .25) { p.leap = true; p.vz = 3.3; } held = key;
      if (p.leap) { p.vz -= 9.81 * dt; p.z += p.vz * dt; stride = -.45; if (p.vz < 0 && p.z <= floor) { p.z = floor; p.leap = false; dip = Math.min(.14, -p.vz * .032); p.vz = 0; step(p); } } else p.z += (floor - p.z) * (1 - Math.exp(-dt * 12)); dip *= Math.exp(-dt * 9);
    },

    // what lies below someone in the air, and above when that is a bridge or a raised street: whoever is under it stays under it, and no one goes through it
    span() { const hi = world.height(p.x, p.y, true), lo = world.height(p.x, p.y, false); return hi - lo < 3 ? [Math.max(hi, lo), 450] : p.z < hi - .7 ? [lo, hi - 1.5] : [hi, 450]; },
    fly(dt, on) {
      p.h += (on('ArrowLeft') - on('ArrowRight')) * 1.3 * dt; const f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), s = on('KeyD') - on('KeyA'), u = on('Space') - on('KeyQ'), [base] = this.span(), top = (9 + Math.max(0, p.z - base) * .3) * (on('ShiftLeft', 'ShiftRight') ? 3.5 : 1), c = Math.cos(p.h), q = Math.sin(p.h), T = Math.cos(p.tilt), k = 1 - Math.exp(-dt * 3.2);
      p.vx += ((c * T * f + q * s) * top - p.vx) * k; p.vy += ((q * T * f - c * s) * top - p.vy) * k; p.vz += ((Math.sin(p.tilt) * f + u * .7) * top - p.vz) * k; const R = .6;
      const stuck = solid(p.x, p.y, p.z), hit = (x, y, z) => !stuck && solid(x, y, z); // whoever starts inside a house can always get out
      let n = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy, p.vz) * dt / .5)); const roof = () => { const [a, b] = this.span(); if (p.z < a + 1.2 || p.z > b) p.vz = 0; p.z = clamp(p.z, a + 1.2, b); }; const e = dt / n; for (let i = 0; i < n; i++) { const sx = Math.sign(p.vx) * R, sy = Math.sign(p.vy) * R; if (hit(p.x + p.vx * e + sx, p.y, p.z)) p.vx = 0; else p.x += p.vx * e; if (hit(p.x, p.y + p.vy * e + sy, p.z)) p.vy = 0; else p.y += p.vy * e; if (hit(p.x, p.y, p.z + p.vz * e + Math.sign(p.vz) * R)) p.vz = 0; else p.z += p.vz * e; roof(); }
      p.x = clamp(p.x, frame[0] - 150, frame[2] + 150); p.y = clamp(p.y, frame[1] - 150, frame[3] + 150); p.v = Math.hypot(p.vx, p.vy, p.vz);
    },

    // the eye: a step rocks the walker a little, as far as the handheld setting allows
    aim(camera, eye) { const go = p.air ? 0 : Math.min(1, p.v / 2.3) * Math.min(1.5, S.camShake), a = stride * Math.PI; eye.set(p.x + Math.cos(p.h) * Math.cos(p.tilt), 0, -(p.y + Math.sin(p.h) * Math.cos(p.tilt))); camera.position.set(p.x - Math.sin(p.h) * Math.sin(a) * .012 * go, p.z - (p.air ? 0 : dip) + (p.leap ? 0 : Math.abs(Math.sin(a)) * .035 * go), -(p.y + Math.cos(p.h) * Math.sin(a) * .012 * go)); eye.y = camera.position.y + Math.sin(p.tilt); camera.lookAt(eye); },
  };
}
