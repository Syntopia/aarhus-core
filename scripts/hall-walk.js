// Walks through every door of the rooms in src/halls.js, in and out again, and up and down Salling's lift. In the browser console on the dev server:
// const t = await import('/scripts/hall-walk.js'); await t.all()      or await t.door('dokk', 0)
import { HALLS } from '/src/halls.js';
import { SALLING, toTown, GATE, LIFT, TURN, DECK } from '/src/rooftop-plan.js';
import { stairs } from '/src/dokk-plan.js';
import { back } from '/src/inside.js';
const wait = ms => new Promise(r => setTimeout(r, ms)), key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true })); let clock = 0;
const run = async (n, stop) => { for (let i = 0; i < n; i++) { dev.tick(clock += 33); if (i % 3 === 0) await wait(12); if (stop?.()) return true; } return false; };
const ahead = async (h, until, n = 260) => { dev.walker.p.h = h; key('keydown', 'KeyW'); const ok = await run(n, until); key('keyup', 'KeyW'); await wait(400); await run(4); return ok; };
const begin = () => { dev.renderer.setAnimationLoop(null); clock = Math.max(clock, performance.now() + 4000); window.PAUSE = 0; dev.setMode('walk'); dev.nave.out(); };
export async function door(id, n = 0) {
  begin(); const H = HALLS.find(h => h.id === id), d = H.doors[n], q = dev.nave.all.find(q => q.house.id === id), p = dev.walker.p, [x, y] = back(d, (d.leave ?? -1.2) - 2.5, 0), say = { id, door: n };
  dev.walker.stand(x, y, d.turn, true); if (id === 'dokk') { // up the northern steps first
    const s = stairs[3], m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = m(s.A, s.B), t = m(s.a, s.b), h = Math.atan2(t[1] - f[1], t[0] - f[0]); dev.walker.stand(f[0] - 4 * Math.cos(h), f[1] - 4 * Math.sin(h), h, true); await run(5); await ahead(h, () => p.z - 1.68 > 6.55, 600); say.climbed = +(p.z - 1.68).toFixed(2); await ahead(Math.atan2(y - p.y, x - p.x), () => Math.hypot(p.x - x, p.y - y) < .5, 600); } say.moved = +Math.hypot(p.x - x, p.y - y).toFixed(1); for (let i = 0; i < 400 && q.state !== 'ready'; i++) { await run(1); await wait(20); } say.ready = q.state === 'ready'; await run(60); say.step = +(p.z - 1.68 - d.sill).toFixed(2); const [a, b] = back(d, 0, 0);
  await ahead(Math.atan2(b - p.y, a - p.x), () => dev.nave.where === id); say.in = dev.nave.where === id; if (!say.in) { say.at = H.toRoom(p.x, p.y).map(v => +v.toFixed(2)); return say; }
  await run(20); await ahead(d.turn + Math.PI, () => !dev.nave.where); say.out = !dev.nave.where; say.at = H.toRoom(p.x, p.y).map(v => +v.toFixed(2)); say.high = +(p.z - 1.68 - d.sill).toFixed(2); return say;
}
export async function lift() { begin(); const p = dev.walker.p, [x, y] = toTown(GATE, -4), say = { id: 'salling' }; dev.walker.stand(x, y, TURN + Math.PI / 2, true); await run(10); await ahead(TURN + Math.PI / 2, () => dev.nave.ledge === 'salling'); say.up = dev.nave.ledge === 'salling' && Math.abs(p.z - 1.68 - DECK) < .1; const [a, b] = toTown(LIFT.door, LIFT.t0); await ahead(Math.atan2(b - p.y, a - p.x), () => !dev.nave.ledge); await run(10); say.down = !dev.nave.ledge && p.z < 3; return say; }
export async function all() { const out = []; for (const h of HALLS) for (let i = 0; i < h.doors.length; i++) out.push(await door(h.id, i)); out.push(await lift()); return out; }
