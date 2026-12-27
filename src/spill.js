// The light that shops and street lamps spill on the ground at night (red, green, blue) and the shade under the trees (alpha), seen from above.
// Runs in a worker (build.js); light.js shows it.
import { glow } from './rooms.js';
export function drawSpill({ w, h, x0, y1, shops, lamps, nave, trees }) {
  const FINE = 1; // pixels per metre: soft light needs no more
  // light spilling out of shop windows: many overlapping sheets, each a little wider, give a soft edge
  const canvas = () => { const c = new OffscreenCanvas(w * FINE, h * FINE), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.setTransform(FINE, 0, 0, FINE, -x0 * FINE, -y1 * FINE); return g; };
  const g = canvas(); g.globalCompositeOperation = 'lighter';
  const near = (x, y, r) => x > x0 - r && x < x0 + w + r && y > y1 - r && y < y1 + h + r;
  for (const [ax, ay, bx, by, nx, ny, kind, low] of shops) { if (!near((ax + bx) / 2, (ay + by) / 2, 30)) continue; const [r, G, B, k] = glow(kind), l = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / l, dy = (by - ay) / l, far = 6.5, n = 6; for (let i = 0; i < n; i++) { const s = -.12 + .95 * i / (n - 1), a = k * (low ? .3 : .5) / n, m = g.createLinearGradient((ax + bx) / 2, (ay + by) / 2, (ax + bx) / 2 + nx * far, (ay + by) / 2 + ny * far), c = v => `rgb(${r * v * a * 255 | 0},${G * v * a * 255 | 0},${B * v * a * 255 | 0})`; m.addColorStop(0, c(.62)); m.addColorStop(.12, c(.9)); m.addColorStop(.35, c(.5)); m.addColorStop(.7, c(.14)); m.addColorStop(1, '#000'); g.fillStyle = m; g.beginPath(); g.moveTo(ax - nx * .3, ay - ny * .3); g.lineTo(bx - nx * .3, by - ny * .3); g.lineTo(bx + nx * far + dx * far * s, by + ny * far + dy * far * s); g.lineTo(ax + nx * far - dx * far * s, ay + ny * far - dy * far * s); g.fill(); } }
  for (const [x, y] of lamps) { if (!near(x, y, 18)) continue; const m = g.createRadialGradient(x, y, 0, x, y, 17); for (let i = 0; i <= 12; i++) { const q = i / 12, f = (1 + (q * 17 / 5.2) ** 2) ** -1.5 * (1 - q * q); m.addColorStop(q, `rgb(${118 * f | 0},${93 * f | 0},${64 * f | 0})`); } g.fillStyle = m; g.fillRect(x - 17, y - 17, 34, 34); } // a lamp five metres up
  // what the cathedral's walls throw back on the paving
  if (nave.length) {g.lineJoin = 'round'; g.beginPath(); for (const b of nave) if (b.y < 1) { b.r[0].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); } for (const w of [2, 5, 8, 11, 15, 19]) { g.lineWidth = w; g.strokeStyle = 'rgb(9,6,3)'; g.stroke(); } }
  const shade = canvas(); for (const [x, y, H] of trees) { if (!near(x, y, H)) continue; const r = H * .33, m = shade.createRadialGradient(x, y, 0, x, y, r * 1.35); m.addColorStop(0, 'rgba(255,255,255,.85)'); m.addColorStop(.55, 'rgba(255,255,255,.6)'); m.addColorStop(1, 'rgba(255,255,255,0)'); shade.fillStyle = m; shade.fillRect(x - r * 1.35, y - r * 1.35, r * 2.7, r * 2.7); }
  const d = g.getImageData(0, 0, w * FINE, h * FINE), e = shade.getImageData(0, 0, w * FINE, h * FINE).data; for (let i = 3; i < e.length; i += 4) d.data[i] = e[i - 3];
  return new Uint8Array(d.data.buffer);
}
