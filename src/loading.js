// Three submits programs synchronously in compileAsync. Take a snapshot after
// submission so work that arrives later cannot move the finish line. isReady()
// caches completed links and checks the rest without waiting on the driver.
export async function showCompilation(renderer, done, progress, previous) {
  if (!renderer.extensions.has('KHR_parallel_shader_compile')) return done;
  const programs = renderer.info.programs.filter(p => !previous?.has(p));
  if (!programs.length) return done;
  let shown = -1;
  function check() {
    let ready = 0;
    for (const program of programs) if (program.isReady()) ready++;
    if (ready !== shown) progress(ready, programs.length);
    shown = ready;
  }
  check();
  const timer = setInterval(check, 150);
  try { await done; check(); } finally { clearInterval(timer); }
}

// Keep the dialog up until the first frame with the new settings has actually
// reached the end of the GPU queue. Never block the browser with gl.finish().
export async function waitForPicture(gl) {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!fence) return;
  try {
    gl.flush();
    while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  } finally { gl.deleteSync(fence); }
}
