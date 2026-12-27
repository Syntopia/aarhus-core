// Stand anywhere inside the cathedral, in its own coordinates (see src/domkirke.js). In the browser console on the dev server:
// const c = await import('/scripts/church-look.js'); await c.into(); c.at(10, 0, 1.68, 40, 0, 5)
// at(u, w, height, to u, to w, to height, field of view) stops the walker and looks from there; window.PAUSE = 0 goes on
import { toTown } from '/src/church.js';
export const into = async () => { dev.visit(dev.PLACES.find(p => p.inside?.[0] === 'cathedral')); for (let i = 0; i < 200 && dev.nave.where !== 'cathedral'; i++) await new Promise(r => setTimeout(r, 100)); return dev.nave.state('cathedral'); };
export const at = (u, w, z, tu, tw, tz, fov = 58) => { window.PAUSE = 1; const c = dev.camera, a = toTown(u, w), b = toTown(tu, tw); c.position.set(a[0], z, -a[1]); c.lookAt(b[0], tz, -b[1]); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); dev.post.forget(); return 'ok'; };
