// Walks through ARoS by itself, to see that every door, stair and floor still works. In the browser console on the dev server, in a freshly loaded page (it runs the game's clock ahead); takes one to two minutes:
// const r = await import('/scripts/aros-walk.js'); console.table(await r.all())
import { toTown, toHall, STAIR, TOWER, west, east, DOME, PASSAGE, IN, LOW, ROOF, RINGZ, RING, HOLE } from '/src/aros-plan.js';
const p = () => dev.walker.p, nap = ms => new Promise(r => setTimeout(r, ms)), key = d => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyW', key: 'w', bubbles: true })), here = () => dev.nave.where || dev.nave.ledge || 'town';
let clock = 0; const step = (n = 1) => { clock = Math.max(clock, performance.now()) + 33; for (let i = 0; i < n; i++) dev.tick(clock += 33); };
// along the points (in the house's coordinates) until `goal` says where one should end up
async function walk(name, points, goal, height) {
  key(true); let slow = 0, last = false; for (const q of points) { const [x, y] = toTown(...q); let n = 0; while (n++ < 420) { const dx = x - p().x, dy = y - p().y; if (Math.hypot(dx, dy) < .4 || goal && here() === goal) break; p().h = Math.atan2(dy, dx); step(); for (let i = 0; i < 150 && dev.nave.busy(); i++) { await nap(20); step(); } } last = n > 419; if (last) slow++; }
  key(false); step(3); const [s, t] = toHall(p().x, p().y), z = p().z - 1.68; return { name, ok: !last && (!goal || here() === goal) && (height === undefined || Math.abs(z - height) < .3), where: here(), s: +s.toFixed(1), t: +t.toFixed(1), z: +z.toFixed(2), stuck: slow }; }
const round = (q, r, a, b) => Array.from({ length: Math.ceil(Math.abs(b - a) / .35) + 1 }, (_, i, l) => { const k = a + (b - a) * Math.min(1, i * .35 / Math.abs(b - a)); return [q.c[0] + r * Math.cos(k), q.c[1] + r * Math.sin(k)]; }), PI = Math.PI;
export async function all() {
  dev.renderer.setAnimationLoop(null); window.PAUSE = 0; dev.setMode('walk'); const r = [], add = async (...a) => r.push(await walk(...a)); const from = async (x, y, h) => { dev.nave.out(); dev.walker.stand(x, y, h); for (let i = 0; i < 200 && dev.nave.state('aros') !== 'ready'; i++) { step(); await nap(40); } step(40); };
  await from(-455.5, -277.5, 2.2); await add('up the south ramp and in', [[-459.6, -274.65], [-470, -266.5], [-479, -259.9]].map(q => toHall(...q)).concat([[20.7, 6]]), 'aros', IN);
  await add('down to the lower hall', [[20, 14], [16, 17], [7.6, 21], [7.4, 24.5], ...round(STAIR, 3.1, PI, -3 * PI), [8.3, 24.5]], null, LOW);
  await add('through the corridor to the Dome', [[8, 33], [22, 30], [22, 6.2], ...PASSAGE.filter((_, i) => i % 4 === 0), [DOME.c[0], DOME.c[1] + 12], [DOME.c[0] + 4, DOME.c[1]]]);
  await add('and back again: the tunnel is the only way', [[DOME.c[0], DOME.c[1] + 12], ...PASSAGE.filter((_, i) => i % 4 === 0).reverse(), [22, 9]], null, LOW);
  await from(-496.4, -156, -1.57); await add('up the north ramp and in', [[-496.35, -160], [-497, -206]].map(q => toHall(...q)).concat([[31.2, 46]]), 'aros', IN);
  await add('up the stair to the top', [[24, 40], [16, 33], [7.4, 28], [7.4, 24.5], ...round(STAIR, 3.1, -PI, -PI + 6 * PI), [8.3, 24.5]], null, 22);
  await add('across the bridge to the stairhead', [[8.4, 33], ...[36, 40, 44].map(t => [west(t) - 1.6, t]), [west(45.7) - 1.2, 45.7], [east(45.7) + 1.4, 45.7]], null, 22);
  dev.nave.go('aros', 'stairhead'); step(3); await add('out on the roof', [[TOWER.c[0], TOWER.c[1] + 5]], 'roof', ROOF); await add('across the roof and in again', [[TOWER.c[0] + 1, TOWER.c[1] + 9], [TOWER.c[0], TOWER.c[1] + 5], [TOWER.c[0], TOWER.c[1] + 1.8]], 'aros', ROOF);
  await add('up into the ring', [...round(TOWER, 1.6, PI / 2, PI * 2.5), [TOWER.c[0], TOWER.c[1] + 5]], 'ring', RINGZ);
  await add('all the way round and down', Array.from({ length: 60 }, (_, i) => { const a = HOLE + .15 + i / 59 * (2 * PI - .15 - .11); return toHall(RING[0] + 24.7 * Math.cos(a), RING[1] + 24.7 * Math.sin(a)); }).concat([.11, .2, .13, .07].map((a, i) => toHall(RING[0] + (i ? 23.7 : 25.2) * Math.cos(HOLE + a * (i ? 1 : -1)), RING[1] + (i ? 23.7 : 25.2) * Math.sin(HOLE + a * (i ? 1 : -1))))), 'aros');
  await from(-455.5, -277.5, 2.2); dev.nave.go('aros'); step(3); await add('out of the south door', [[20.7, -6]], 'south'); dev.nave.out();
  return r;
}
