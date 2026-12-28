// Half-size textures, a quarter of the memory, for phones and the Low preset ("Fine textures" in the graphics panel turns them off).
// Settled once, before anything is painted: main.js sets it for the page, crew.js passes it on to every worker.
// k: how many times smaller, 2 or 4. level: see lighter()
export const lean = { on: false, packed: true, k: 1, level: 0 };
// Set only while the Tour is filmed (scripts/film.mjs): then nothing has to be quick, and everything may be seen from `far` times as far away.
export const film = globalThis.FILM || null, far = film?.far || 1;
// A phone or tablet where the game was stopped without a reason, as when memory runs out, gets less of everything next time, in two steps (LEVELS in main.js). `least` is where it starts. After two weeks it starts there again.
export function lighter(last, least = 0) { const KEY = 'aarhus-light'; let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); if (Date.now() - o?.when > 14 * 864e5) o = null; } catch { /* nothing kept */ }
  let n = Math.max(least, o?.n || 0); if (last && !last.end && last.phase !== 'failed' && !(last.errors || []).some(e => !/graphics card|worker stopped/.test(e[1]))) { n = Math.min(2, n + 1); try { localStorage.setItem(KEY, JSON.stringify({ n, when: Date.now() })); } catch { /* private window */ } } return n; }
// Numbers nobody needs any more. The browser would clear them away in its own time, and hundreds of MB pile up at the start, more than a phone has: this gives them back at once.
// Only what fills its whole buffer: others may lie in the same one
export const free = (...l) => { for (const b of new Set(l.filter(a => a?.buffer).map(a => a.buffer))) if (b.transfer && l.reduce((s, a) => a?.buffer === b ? s + a.byteLength : s, 0) >= b.byteLength - 8) try { b.transfer(0); } catch { /* already gone */ } };
// a picture (ImageBitmap) that is closed once the graphics card has it; back(p) gives the texture a new one if the card is lost
export function once(t) { t.onUpdate = () => { const { width, height } = t.image; t.image.close?.(); t.image = { width, height }; t.source.dataReady = false; }; t.back = p => { t.image = p; t.source.dataReady = true; t.needsUpdate = true; }; return t; }
// Pictures drawn once on a canvas. Once the graphics card has one, its canvas lets go of the memory (343 MB in all before this); it is drawn again if the card is lost.
const drawn = [];
export function sheet(t, make) { drawn.push({ t, make, gone: false }); return t; }
export function letGo(renderer) { for (const e of drawn) { if (e.gone || renderer.properties.get(e.t).__version !== e.t.version) continue; const c = e.t.image, { width, height } = c; e.t.image = { width, height }; c.width = c.height = 0; e.gone = true; } }
export function redraw() { for (const e of drawn) if (e.gone) { e.t.image = e.make(); e.t.needsUpdate = true; e.gone = false; } }
// a new canvas of w × h, painted by draw(g, w, h); k: how much smaller it really is, while draw still counts in the full size
export function painted(w, h, draw, k = 1) { const c = document.createElement('canvas'); c.width = Math.ceil(w / k); c.height = Math.ceil(h / k); const g = c.getContext('2d'); g.scale(1 / k, 1 / k); draw(g, w, h); return c; }
// layers of n × n pixels, four bytes each: the mean of every four pixels
const half = (d, n) => {  const m = n / 2, row = n * 4, layers = d.length / (n * row), out = new Uint8Array(m * m * 4 * layers); let o = 0; for (let y = 0; y < n * layers; y += 2) for (let x = 0; x < n; x += 2) { const p = y * row + x * 4; for (let c = 0; c < 4; c++) out[o++] = d[p + c] + d[p + 4 + c] + d[p + row + c] + d[p + row + 4 + c] + 2 >> 2; } return out; }
export function halvedData(d, n) { for (let k = lean.on ? lean.k : 1; k > 1; k /= 2) { d = half(d, n); n /= 2; } return d; }
// what createImageBitmap needs to give a picture of w × h at half size
export const smaller = (w, h) => lean.on ? { resizeWidth: Math.ceil(w / lean.k), resizeHeight: Math.ceil(h / lean.k), resizeQuality: 'high' } : {};
