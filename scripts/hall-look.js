// Stand anywhere in one of the rooms of src/halls.js, in the room's own coordinates (u in through its door, w to the left, z up). In the browser console on the dev server:
// const h = await import('/scripts/hall-look.js'); await h.into('raadhus'); h.at(12, 4, 2.2, 18, -44, 6)
// at(u, w, z, to u, to w, to z, field of view) stops the walker and looks from there; window.PAUSE = 0 goes on.
import { HALLS } from '/src/halls.js';
let H; export const into = async id => { H = HALLS.find(h => h.id === id); window.PAUSE = 0; dev.setMode('walk'); dev.nave.go(id); for (let i = 0; i < 300 && dev.nave.where !== id; i++) await new Promise(r => setTimeout(r, 100)); const i = dev.nave.inn; return i ? { took: i.took, triangles: Math.round(i.triangles) } : 'not there'; };
export const at = (u, w, z, tu, tw, tz, fov = 68) => { window.PAUSE = 1; const c = dev.camera, a = H.toTown(u, w), b = H.toTown(tu, tw); c.position.set(a[0], H.base + z, -a[1]); c.lookAt(b[0], H.base + tz, -b[1]); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); dev.post.forget(); return 'ok'; };
