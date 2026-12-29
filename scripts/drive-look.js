// The player's car at speed, or any car of the traffic from close by, in the browser on the dev server. Stops the game's own loop; reload to play again.
//   const d = await import('/scripts/drive-look.js'); await d.drive(x, y, heading, 90)      gas for 90 steps of 33 ms, seen from behind
//   d.beside('poli', 5, .8, 1.6)      a car of that type: metres away, angle from its nose, height; 'bike' is somebody riding by
import { settle } from './settle.js';
let c = 0; const tick = n => { dev.renderer.setAnimationLoop(null); c = Math.max(c, performance.now() + 4000); for (let i = 0; i < n; i++) dev.tick(c += 33); }, key = t => dispatchEvent(new KeyboardEvent(t, { code: 'KeyW', bubbles: true }));
export async function drive(x, y, h, n = 90) { await settle(x, y); dev.setMode('drive'); dev.go(x, y, h); key('keydown'); tick(n); key('keyup'); return dev.me.v; }
export function beside(type, d = 5, turn = .8, high = 1.6, call = true) {
  const at = () => type === 'bike' ? dev.alive.agents.bikes.find(a => a.p && a.v > 2 && !a.gone) : dev.alive.agents.cars.find(a => a.type === type && a.p); for (let i = 0; i < 40 && !at(); i++) tick(10); const a = at(); if (!a) return 'none about'; if (type === 'ambu' || type === 'poli') a.call = call; tick(8);
  dev.setMode('fly'); const put = () => { const q = a.h + turn, x = a.x + Math.cos(q) * d, y = a.y + Math.sin(q) * d; dev.walker.hover(x, y, dev.world.height(a.x, a.y, a.up) + high, q + Math.PI, -Math.atan2(high - .8, d)); }; for (let i = 0; i < 14; i++) { put(); tick(1); } return [a.x, a.y, a.v];
}
