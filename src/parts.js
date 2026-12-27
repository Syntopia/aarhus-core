// The Aarhus parts library: windows, doors, gates and shopfronts drawn as flat artwork.
// Each part is drawn twice: once in colour, once as a mask (red = takes the paint colour, green = glass).
import { lean, painted, sheet } from './lean.js';
import * as THREE from 'three';
import { hash } from './textures.js';
export const SIZE = 4096;
const PX = 170; // pixels per metre
export function partsLibrary(renderer, bare) { // bare: only the two canvases, for the graphics card that was lost
  const mk = () => painted(SIZE, SIZE, g => { g.fillStyle = '#000'; g.fillRect(0, 0, SIZE, SIZE); }, lean.on ? lean.k : 1).getContext('2d');
  const C = mk(), K = mk(), parts = {}; let X = 0, Y = 0, row = 0;
  const G = {
    box(x, y, w, h, col, m = 0) { C.fillStyle = col; C.fillRect(x, y, w, h); K.fillStyle = m === 1 ? '#f00' : m === 2 ? '#0f0' : '#000'; K.fillRect(x, y, w, h); },
    paint(x, y, w, h, s = 1) { const v = Math.round(235 * s); G.box(x, y, w, h, `rgb(${v},${v},${v})`, 1); }, // tinted by the building
    bar(x, y, w, h) { G.paint(x, y, w, h, .93); C.fillStyle = '#0005'; if (w > h) C.fillRect(x, y + h, w, .018); else C.fillRect(x + w, y, .014, h); C.fillStyle = '#fff6'; if (w > h) C.fillRect(x, y, w, .008); else C.fillRect(x, y, .008, h); },
    glass(x, y, w, h, seed, room = 0) {
      G.box(x, y, w, h, '#141a1d', 2); const g = C.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#2c383d'); g.addColorStop(1, '#0d1113'); C.fillStyle = g; C.fillRect(x, y, w, h);
    },
    curtain(x, y, w, h, col, a = .9) { C.globalAlpha = a; for (let i = 0, n = Math.ceil(w / .035); i < n; i++) { const s = .72 + .28 * Math.sin(i * 1.9); C.fillStyle = col.map ? `rgb(${col.map(v => v * s | 0)})` : col; C.fillRect(x + i * w / n, y, w / n + .003, h); } C.globalAlpha = 1; },
    inner(x, y, w, h) { const g = C.createLinearGradient(0, y, 0, y + .16); g.addColorStop(0, '#000a'); g.addColorStop(1, '#0000'); C.fillStyle = g; C.fillRect(x, y, w, .16); },
  };
  function part(name, w, h, draw) {
    const W = Math.ceil(w * PX) + 8, H = Math.ceil(h * PX) + 8; if (X + W > SIZE) { X = 0; Y += row; row = 0; } row = Math.max(row, H);
    if (Y + H > SIZE) throw Error('parts library is full');
    for (const c of [C, K]) { c.save(); c.beginPath(); c.rect(X, Y, W, H); c.clip(); c.translate(X + 4, Y + 4); c.scale(PX, PX); }
    G.paint(-.03, -.03, w + .06, h + .06); draw(G, w, h, C); for (const c of [C, K]) c.restore();
    (parts[name] ||= []).push({ w, h, u0: (X + 4) / SIZE, u1: (X + W - 4) / SIZE, v1: 1 - (Y + 4) / SIZE, v0: 1 - (Y + H - 4) / SIZE }); X += W;
  }
  const cloth = [[232, 228, 215], [214, 205, 188], [180, 170, 150], [150, 165, 170], [225, 222, 220]];
  const dress = (g, x, y, w, h, s) => { const r = hash(s, 1); if (r < .3) { const c = cloth[hash(s, 2) * 5 | 0]; g.curtain(x, y, w * .17, h, c); g.curtain(x + w * .83, y, w * .17, h, c); } else if (r < .42) g.curtain(x, y, w, h * (.25 + .5 * hash(s, 3)), [205, 200, 188], .85); else if (r < .62) { const n = 2 + (hash(s, 4) * 3 | 0); for (let i = 0; i < n; i++) { const px = x + w * (.15 + .7 * i / Math.max(1, n - 1)), t = .12 + .16 * hash(s, i, 5); C.fillStyle = ['#7a4632', '#c9c2b4', '#465a50'][i % 3]; C.fillRect(px - .05, y + h - .11, .1, .11); C.fillStyle = ['#355a30', '#4a7138', '#2b4a2e'][i % 3]; for (let k = 0; k < 7; k++) { C.beginPath(); C.ellipse(px + (hash(s, i, k) - .5) * .16, y + h - .11 - t * hash(s, k, i + 9), .035, .07, hash(k, i) * 3, 0, 7); C.fill(); } } } else if (r < .7) { C.fillStyle = '#e8d9a8'; C.beginPath(); C.arc(x + w / 2, y + h * .3, .11, 0, 7); C.fill(); } };
  // casement windows with glazing bars
  const casement = (cols, top, bars) => (g, w, h, s) => {
    const f = .065, t = top ? h * top : 0; g.glass(f, f, w - 2 * f, h - 2 * f); dress(g, f, f, w - 2 * f, h - 2 * f, s); g.inner(f, f, w - 2 * f, h);
    if (t) g.bar(0, t - .04, w, .08); for (let i = 1; i < cols; i++) g.bar(w * i / cols - .04, 0, .08, h);
    for (let c = 0; c < cols; c++) for (let b = 1; b < bars; b++) g.bar(w * c / cols, t + (h - t) * b / bars - .013, w / cols, .026);
    g.bar(0, 0, w, f); g.bar(0, h - f, w, f); g.bar(0, 0, f, h); g.bar(w - f, 0, f, h);
  };
  let seed = 1; const many = (name, w, h, d, n) => { for (let i = 0; i < n; i++) { const s = seed++; part(name, w, h, (g, W, H, c) => d(g, W, H, s, c)); } };
  many('cross', 1.1, 1.65, casement(2, .32, 1), 5);          // dannebrogsvindue
  many('cross', 1.1, 1.65, casement(2, .32, 2), 3);
  many('small', 1.0, 1.25, casement(2, 0, 3), 5);            // six-pane townhouse window
  many('tall', 1.2, 2.0, casement(2, .28, 2), 5);
  many('wide', 1.9, 1.4, casement(3, 0, 1), 4);              // 1930s-50s
  many('plain', 1.5, 1.5, casement(2, 0, 1), 4);
  many('modern', 1.6, 2.2, (g, w, h, s) => { const f = .05, k = w * (hash(s) < .5 ? .36 : .64); g.glass(f, f, w - 2 * f, h - 2 * f); dress(g, f, f, w - 2 * f, h - 2 * f, s); g.bar(k, 0, .05, h); if (hash(s, 7) < .5) g.bar(0, h * .72, w, .05); g.bar(0, 0, w, f); g.bar(0, h - f, w, f); g.bar(0, 0, f, h); g.bar(w - f, 0, f, h); }, 5);
  many('ribbon', 2.4, 1.8, (g, w, h, s) => { const f = .045; g.glass(0, 0, w, h); if (hash(s) < .5) g.curtain(0, 0, w, h * (.2 + .5 * hash(s, 2)), [200, 202, 200], .8); g.bar(w / 2, 0, f, h); g.bar(0, 0, w, f); g.bar(0, h - f, w, f); g.bar(0, 0, f, h); g.bar(w - f, 0, f, h); }, 3);
  // doors
  const panels = (g, x, y, w, h, rows) => { g.paint(x, y, w, h, .86); for (let i = 0; i < rows; i++) { const a = y + .1 + i * (h - .12) / rows, b = (h - .12) / rows - .1; C.fillStyle = '#0006'; C.fillRect(x + .09, a, w - .18, b); g.paint(x + .105, a + .015, w - .2, b - .02, .8); } };
  many('door', 1.15, 2.7, (g, w, h, s) => { g.bar(0, 0, w, h); g.glass(.09, .08, w - .18, .42); if (hash(s) < .5) { g.bar(w / 2 - .015, .08, .03, .42); g.bar(w * .28, .08, .02, .42); g.bar(w * .72, .08, .02, .42); } panels(g, .08, .58, w - .16, h - .6, 3); if (hash(s, 2) < .6) g.glass(.25, .74, w - .5, .7); G.box(w - .24, 1.68, .05, .16, '#b89a55'); G.box(w * .36, 1.75, w * .28, .05, '#a98d50'); }, 4);
  many('double', 1.7, 3.0, (g, w, h, s) => { g.bar(0, 0, w, h); g.glass(.09, .08, w - .18, .5); for (let i = 1; i < 4; i++) g.bar(w * i / 4 - .013, .08, .026, .5); for (const x of [.08, w / 2 + .005]) { panels(g, x, .68, w / 2 - .09, h - .7, 3); g.glass(x + .16, .84, w / 2 - .4, .85); } G.box(w / 2 + .05, 1.85, .04, .2, '#b89a55'); }, 3);
  many('gate', 2.7, 3.1, (g, w, h) => { g.paint(0, 0, w, h, .8); for (let i = 0; i < 14; i++) { C.fillStyle = '#0005'; C.fillRect(i * w / 14, 0, .014, h); } g.bar(0, .55, w, .09); g.bar(w / 2 - .03, 0, .06, h); G.box(w / 2 + .08, 1.8, .05, .16, '#777'); }, 2);
  // shopfronts: frames, bars and doors; rooms.js fills the glass
  for (const door of [0, 1]) for (const v of [1, 2]) part('shop', 3.4, 2.75, (g, w, h) => {
    const d = door ? 1.05 : 0, f = .07, x = f, W = w - 2 * f - d; g.glass(x, f, W, h - f - .42);
    g.paint(0, h - .42, w, .42, .72); g.bar(0, h - .44, w, .05); if (v === 2) g.bar(x + W / 2 - .025, 0, .05, h - .42); if (v === 1) g.bar(0, .5, w, .045);
    if (door) { const a = w - d; g.paint(a, 0, d, h, .9); g.glass(a + .13, .13, d - .26, h - .5); G.box(a + .16, 1.35, .035, .5, '#c9c5bb'); }
    g.bar(0, 0, w, f); g.bar(0, 0, f, h); g.bar(w - f, 0, f, h); if (door) g.bar(w - d - .03, 0, .06, h);
  });
  if (bare) return [C.canvas, K.canvas];
  let pair = null; const again = i => { if (!pair) { pair = partsLibrary(renderer, true); queueMicrotask(() => { pair = null; }); } return pair[i]; }; // drawn together, so once for both
  const tex = (g, srgb) => { const t = sheet(new THREE.CanvasTexture(g.canvas), () => again(srgb ? 0 : 1)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  return { parts, colour: tex(C, true), mask: tex(K, false) };
}
// Shop names go on one sheet of lettering.
// plates: '#70' is a house number, '@Anholtsgade' a street name; both get a thin frame. The colour of the plate comes from the wall that carries it
export function lettering(names, renderer, plates = []) {
  const W = 4096, most = renderer.capabilities.maxTextureSize, c = document.createElement('canvas'), g = c.getContext('2d'), at = new Map(), todo = []; let x = 0, y = 0;
  // first where everything goes, then a sheet of just that height
  const place = (n, s, font, w, h, gap, plate) => { if (x + w > W) { x = 0; y += h + gap; } if (y + h > most) { console.warn('no room on the lettering sheet for', n); return; } todo.push({ n, s, font, w, h, x, y, plate }); x += w + gap; };
  for (const n of [...new Set(plates)].sort()) { const street = n[0] === '@', h = street ? 42 : 30; if (street && todo.at(-1)?.h === 30) { x = 0; y += 34; } const s = n.slice(1), font = street ? '600 26px "DIN Alternate","Helvetica Neue",Arial' : '700 21px "Helvetica Neue",Arial'; g.font = font; place(n, s, font, Math.ceil(g.measureText(s).width) + (street ? 28 : 15), h, 4, 1); }
  if (todo.length) { x = 0; y += 46; } const faces = ['700 38px "Avenir Next",Arial', '600 38px Georgia', '500 36px "Helvetica Neue",Arial', '700 36px Futura,"Avenir Next",Arial', 'italic 600 38px Georgia', '700 38px "Gill Sans",Arial'];
  for (const n of new Set(names)) { const r = hash(n.length, n.charCodeAt(0), n.charCodeAt(1)), s = r < .4 ? n.toUpperCase() : n, font = faces[r * faces.length | 0]; g.font = font; place(n, s, font, Math.ceil(g.measureText(s).width) + 16, 56, 0, 0); }
  const H = Math.min(most, Math.ceil((y + 56) / 256) * 256); for (const { n, w, h, x, y } of todo) at.set(n, { u0: x / W, u1: (x + w) / W, v1: 1 - y / H, v0: 1 - (y + h) / H, r: w / h });
  const make = () => painted(W, H, g => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = g.strokeStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineWidth = 1.5;
  for (const { s, font, w, h, x, y, plate } of todo) { g.font = font; g.fillText(s, x + w / 2, y + h / 2 + (plate ? 1 : 2)); if (plate) g.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5); } }, lean.on ? lean.k > 2 ? 2 : 1.4 : 1 /* iPhones and iPads refuse a canvas of more than 16.7 million pixels */);
  const t = sheet(new THREE.CanvasTexture(make()), make); t.format = THREE.RedFormat; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return { tex: t, at };
}
