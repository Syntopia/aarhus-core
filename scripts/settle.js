// Development only: only what lies near exists (AGENTS.md, "How the game loads"). This goes to a place and waits until the houses, the ground, the maps and the shapes there are in.
//   const { settle } = await import('/scripts/settle.js'); await settle(x, y)      height 40 m, or settle(x, y, 90)
// Stops the game's own loop; reload to play again. The other scripts here call it themselves.
let clock = 0;
export async function settle(x, y, z = 40, most = 20000) {
  dev.renderer.setAnimationLoop(null); const until = performance.now() + most, was = window.PAUSE; let calm = 0; window.PAUSE = 0; dev.setMode('fly');
  while (calm < 12 && performance.now() < until) { dev.walker.hover(x, y, z, 0, 0); clock = Math.max(clock + 33, performance.now() + 50); dev.tick(clock); calm = !dev.outer.ready(x, y, 260) || dev.homes.waiting || dev.maps.busy || dev.store.lacks(dev.camera.position, 400) ? 0 : calm + 1; await new Promise(ok => setTimeout(ok, 4)); }
  window.PAUSE = was; return calm >= 12;
}
