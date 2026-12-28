// Development only. Keep the tab visible and let the tour finish.
//   const { measureTour } = await import('/scripts/tour-performance.js'); await measureTour()
// Intervals between rendered pictures, in milliseconds. The first picture after a
// cut ends the transition. A clip that never opens is reported with zero frames.
export async function measureTour(from = 0) {
  const { tour, renderer } = window.dev;
  if (tour.on || window.PAUSE || document.hidden) throw Error('Start from the running game with the tour off');
  if (!Number.isInteger(from) || !tour.clips[from]) throw RangeError('Unknown clip');
  const rows = [];
  let clip, times, started, previous, frame, scale, transition;
  function report() {
    if (clip === undefined) return;
    times.sort((a, b) => a - b);
    const percentile = p => times.length ? Math.round(times[Math.ceil(times.length * p) - 1]) : null;
    rows.push({ clip, name: tour.clips[clip].name, scale, transition, frames: times.length,
      median: percentile(.5), p99: percentile(.99), worst: percentile(1), over200: times.filter(t => t > 200).length });
  }
  let last = performance.now();
  tour.start(from);
  while (tour.on) {
    await new Promise(requestAnimationFrame);
    if (!tour.on) break;
    if (document.hidden || tour.paused) throw Error('Tour interrupted');
    const now = performance.now();
    if (clip !== tour.clip) {
      report();
      clip = tour.clip; started = last; times = []; previous = scale = transition = null;
    }
    last = now;
    if (tour.black || frame === renderer.info.render.frame) continue;
    frame = renderer.info.render.frame;
    if (previous === null) {
      transition = Math.round(now - started);
      scale = renderer.getPixelRatio();
    } else times.push(now - previous);
    previous = now;
  }
  report();
  console.table(rows);
  return rows;
}
