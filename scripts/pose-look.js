// Everyone of the cast in a row, with one loop after another, in the browser on the dev server: to judge the poses. Stops the game's own loop.
//   const p = await import('/scripts/pose-look.js'); p.row('talk', .3)      kind (idle, talk, solo, sit, shout) and where in the loop
export function row(kind, at = 0, { x = -205, y = -585, back = 5.2, turn = 0, high = 1.5 } = {}) {
  const { renderer, scene, walker, world, tick } = dev, cast = dev.alive.cast; if (!cast.every(c => c.cap)) return 'not all here yet'; renderer.setAnimationLoop(null);
  dev.setMode('fly'); const z = world.height(x, y); let c = performance.now() + 5000; for (let i = 0; i < 10; i++) { walker.hover(x + back, y, z + high, Math.PI, -.09); tick(c += 33); }
  cast.forEach((p, i) => { const l = p.clips.find(l => l.kind === kind) || p.clips[0], M = p.mesh, m = M.matrix.clone().makeRotationY(turn).setPosition(x, z, -(y + (i - 3.5) * .85)); M.setMatrixAt(0, m); M.count = 1; M.visible = true; M.instanceMatrix.needsUpdate = true; p.pose.setXYZ(0, l.at, l.n, at); p.next.setXY(0, 0, 0); p.pose.needsUpdate = p.next.needsUpdate = true; p.far.count = 0; });
  dev.post.forget?.(); for (let i = 0; i < 10; i++) dev.post.render(scene, dev.camera); return cast.map(p => (p.clips.find(l => l.kind === kind) || p.clips[0]).id).join(' ');
}
