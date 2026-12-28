// The landmarks of the outer town built by hand (src/marks): each is a module of its own, fetched and built when somebody comes near, and thrown away with everything it holds when they leave.
// Until then the plain houses of distant.js stand there. A landmark comes only when all tiles it stands on are here, and goes when one of them does.
import { MARKS } from './marks/plan.js';
import { workshop } from './workshop.js';
const MODULES = import.meta.glob(['./marks/*.js', '!./marks/kit.js', '!./marks/plan.js', '!./marks/deer.js', '!./marks/shore.js']);
export function marks({ scene, mat, night, outer, world, hits, plain, store, arrive, dress, warm, ledges, reach = 1, things }) {
  const all = MARKS.map(m => ({ ...m, state: 0, undo: [], meshes: [] })); let wait = 0, busy = false;
  const off = (m, x, y) => Math.max(0, Math.hypot(m.at[0] - x, m.at[1] - y) - m.r), tilesOf = m => { const s = new Set(); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const t = outer.at(m.at[0] + a * m.r, m.at[1] + b * m.r); if (t) s.add(t); } return [...s]; };
  // the plain houses that stand for hand-made ones are hidden where those are here
  const settle = () => plain.veil((x, z) => all.some(m => m.state === 2 && Math.abs(m.at[0] - x) < m.r + 90 && Math.abs(m.at[1] + z) < m.r + 90));
  const drop = m => { m.state = 0; for (const f of m.undo.splice(0).reverse()) f(); if (m.made) { scene.remove(m.made.group); m.made.group.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); o.dispose?.(); for (const k of [].concat(o.material)) if (k !== mat && k.userData.own !== false && !k.userData.shared) { k.map?.dispose(); k.dispose(); } }); } m.made = null; settle(); };
  const build = async m => { m.state = 1; busy = true; const turn = m.turn = (m.turn || 0) + 1, gone = () => m.state !== 1 || m.turn !== turn; try {
    const { default: make } = await MODULES[`./marks/${m.id}.js`](); if (gone()) return; const houses = tilesOf(m).flatMap(t => t.buildings || []), w = workshop({ buildings: houses }, night), extra = { mat, night, moving: [], ledges: [], lamps: [], mark: m }, work = make(w, extra);
    await new Promise((ok, no) => { const step = () => { if (gone()) return ok(); try { if (work.next().done) return ok(); } catch (e) { return no(e); } arrive(step); }; arrive(step); }); if (gone()) return;
    const made = w.finish(mat, extra.tile || 128); made.group.name = 'mark ' + m.id; dress(made.group); made.group.updateMatrixWorld(true); await warm(made.group); if (gone()) return;
    arrive(() => { if (gone()) return; m.made = made; m.moving = extra.moving; scene.add(made.group); made.group.traverse(o => { if (o.isMesh && !o.userData.moves) { o.matrixAutoUpdate = false; } }); world.block.push(...made.block); hits.add(made.block); things.lights.push(...extra.lamps); for (const l of extra.ledges) ledges.add(l);
      m.undo.push(() => { hits.remove(made.block); const out = new Set(made.block); let n = 0; for (const b of world.block) if (!out.has(b)) world.block[n++] = b; world.block.length = n; const dark = new Set(extra.lamps); n = 0; for (const l of things.lights) if (!dark.has(l)) things.lights[n++] = l; things.lights.length = n; for (const l of extra.ledges) ledges.remove(l); }); m.state = 2; settle(); });
  } catch (e) { console.warn('The landmark could not be built:', m.id, e); if (!gone()) { m.state = 3; m.late = performance.now(); } } finally { busy = false; } };
  return { all, get here() { return all.filter(m => m.state === 2); },
    tick(p, dt, now, to) { for (const m of all) if (m.state === 2) { m.made.tick(); if (m.moving.length && off(m, p.x, p.y) < 500) for (const f of m.moving) f(dt, now, p); } if (wait-- > 0) return; wait = 10; let next = null, best = 1e9; for (const m of all) { const d = Math.min(off(m, p.x, p.y), to ? off(m, to.x, to.y) : 1e9), far = m.far * reach, ready = m.state !== 0 && m.state !== 3 || d < far ? tilesOf(m).every(t => t.state === 2) : false; if (m.state === 0 || m.state === 3 && performance.now() - m.late > 20000) { if (ready && d < far && d < best) { best = d; next = m; } } else if (m.state !== 3 && (!ready || d > far + 140)) drop(m); } if (next && !busy) build(next); },
    ready: (x, y) => !all.some(m => m.state < 2 && off(m, x, y) < 60) };
}
