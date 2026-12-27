// A sheet for a room's own pictures and lettering, drawn in the worker. at: name to [x, y, width, height] on a sheet of 2048; px: how large the sheet really is.
export function sheet(at, px, draw) {
  const c = new OffscreenCanvas(px, px), g = c.getContext('2d'); g.scale(px / 2048, px / 2048); g.lineCap = g.lineJoin = 'round';
  const on = (name, f) => { const [x, y, w, h] = at[name]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
  draw({ on, g }); return c;
}
