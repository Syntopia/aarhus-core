// Pictures from chosen places, side by side, in the browser on the dev server:
//   const l = await import('/scripts/look.js'); await l.look([[x, y, height, to x, to y, to height, 'name'], …]); l.hide()
// Heights are over the ground at that point. Stops the game's own loop; reload to play again.
import { rise } from '/src/levels.js';
import { settle } from './settle.js';
let clock = 0;
export const step = n => { for (let i = 0; i < n; i++) { clock = Math.max(clock + 33, performance.now() + 50); dev.tick(clock); } };
export const hide = () => document.querySelector('#sheet')?.remove();
export async function look(list, cols = list.length < 2 ? 1 : 2, W = 1000) {
  dev.renderer.setAnimationLoop(null); hide(); clock ||= performance.now() + 3000; const cam = dev.camera, out = [], taa = dev.S.taa; dev.S.taa = false; dev.setMode('fly');
  for (const [x, y, h, a, b, c, name] of list) {
    const at = () => { cam.position.set(x, rise(x, y) + h, -y); cam.lookAt(a, rise(a, b) + c, -b); cam.updateMatrixWorld(); }, dz = rise(a, b) + c - rise(x, y) - h; await settle(x, y, h); window.PAUSE = 0; dev.walker.hover(x, y, h, Math.atan2(b - y, a - x), Math.atan2(dz, Math.hypot(a - x, b - y))); step(16); window.PAUSE = 1; at(); step(1); at(); dev.post.render(dev.scene, cam);
    const s = dev.renderer.domElement, k = document.createElement('canvas'); k.width = W; k.height = W * s.height / s.width; const g = k.getContext('2d'); g.drawImage(s, 0, 0, k.width, k.height); g.fillStyle = '#ff0'; g.font = '16px Arial'; g.fillText(name || [x, y].join(), 8, 18); k.style.width = `calc(${100 / cols}% - 4px)`; out.push(k);
  }
  window.PAUSE = 0; dev.S.taa = taa; const s = document.createElement('div'); s.id = 'sheet'; s.style.cssText = 'position:fixed;inset:0;z-index:99;background:#222;display:flex;flex-wrap:wrap;gap:4px;align-content:flex-start'; s.append(...out); document.body.append(s); return dev.renderer.info.render.triangles;
}
