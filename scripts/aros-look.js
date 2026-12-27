// Stand anywhere inside ARoS or the Dome, in the house's own coordinates (src/aros-plan.js). In the browser console on the dev server:
// const a = await import('/scripts/aros-look.js'); await a.into(); a.at(19, 9, 6.5, 14, 26, 14)
// at(s, t, height, to s, to t, to height, field of view) stops the walker and looks from there; window.PAUSE = 0 goes on. a.tone(i) holds the Dome's colour number i
import { toTown, DOME } from '/src/aros-plan.js';
export { DOME };
export const into = async (place = 'ARoS from inside') => { dev.visit(dev.PLACES.find(p => p.name === place)); for (let i = 0; i < 200 && dev.nave.where !== 'aros'; i++) await new Promise(r => setTimeout(r, 100)); return dev.nave.state('aros'); };
export const at = (s, t, z, ts, tt, tz, fov = 62) => { window.PAUSE = 1; const c = dev.camera, a = toTown(s, t), b = toTown(ts, tt); c.position.set(a[0], z, -a[1]); c.lookAt(b[0], tz, -b[1]); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); dev.post.forget(); return 'ok'; };
export const tone = i => { dev.nave.all.find(q => q.house.id === 'aros').house.tone(i); dev.post.forget(); };
