// Half-size textures, a quarter of the memory, for phones and the Low preset ("Fine textures" in the graphics panel turns them off).
// Settled once, before anything is painted: main.js sets it for the page, crew.js passes it on to every worker.
export const lean = { on: false, packed: true };
// a finished canvas, drawn again at half size
export function halved(c) { if (!lean.on) return c; const o = document.createElement('canvas'); o.width = Math.ceil(c.width / 2); o.height = Math.ceil(c.height / 2); const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height); c.width = c.height = 1; /* lets the large one go */ return o; }
// layers of n × n pixels, four bytes each: the mean of every four pixels
export function halvedData(d, n) { if (!lean.on) return d; const m = n / 2, row = n * 4, layers = d.length / (n * row), out = new Uint8Array(m * m * 4 * layers); let o = 0; for (let y = 0; y < n * layers; y += 2) for (let x = 0; x < n; x += 2) { const p = y * row + x * 4; for (let c = 0; c < 4; c++) out[o++] = d[p + c] + d[p + 4 + c] + d[p + row + c] + d[p + row + 4 + c] + 2 >> 2; } return out; }
// what createImageBitmap needs to give a picture of w × h at half size
export const smaller = (w, h) => lean.on ? { resizeWidth: Math.ceil(w / 2), resizeHeight: Math.ceil(h / 2), resizeQuality: 'high' } : {};
