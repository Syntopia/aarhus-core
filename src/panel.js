// The graphics panel (key G): every setting of look.js, changed live and remembered in this browser.
import { CURVES, DEFAULTS, PLAIN, PRESETS, VIEWS } from './look.js';
import { small } from './touch.js';
import { lean } from './lean.js';
const KEY = 'aarhus-look', CSS = `#panel{position:fixed;right:24px;top:20px;width:308px;max-height:calc(100vh - 40px);overflow:auto;box-sizing:border-box;background:#15262cf2;border-radius:8px;padding:12px 16px 16px;font-size:13px;line-height:1.3;z-index:4;scrollbar-width:thin;scrollbar-color:#ffffff50 transparent}
#panel header{display:flex;align-items:center;justify-content:space-between}#panel h2{font-size:15px;margin:0}#panel h3{font-size:13px;font-weight:700;margin:16px 0 4px;padding-top:12px;border-top:1px solid #ffffff2b}
#panel .row{display:grid;grid-template-columns:104px 1fr 40px;align-items:center;gap:8px;min-height:28px}#panel .row>select{grid-column:2/4}#panel output{text-align:right;font-variant-numeric:tabular-nums}#panel input[type=range]{width:100%;margin:0;accent-color:#e2563a}#panel input[type=checkbox]{width:16px;height:16px;margin:0;accent-color:#e2563a;justify-self:start}
#panel select,#panel button{font:inherit;color:#fff;background:#2c434b;border:1px solid #58717a;border-radius:5px;padding:4px 8px;min-width:0}#panel button{cursor:pointer}#panel button:hover,#panel select:hover{background:#3a555f}#panel :focus-visible{outline:2px solid #fff;outline-offset:2px}#panel .set{display:flex;gap:6px;margin-top:8px}#panel .set button{flex:1}#panel button[aria-pressed=true]{background:#fff;color:#15262c;border-color:#fff}#panel .stats{margin:8px 0 0;font-variant-numeric:tabular-nums;opacity:.9}
@media(max-width:700px){#panel{left:12px;right:12px;top:12px;width:auto;max-height:55vh}}`;
export const remembered = () => { try { let o = JSON.parse(localStorage.getItem(KEY)) || {}; if (small() && !o.small) o = { ...PRESETS.Low, scale: 1.25, shadowSize: 1024, light: 2 }; /* a phone or tablet starts light, also one that has settings from before tablets counted */ const out = {}; for (const k in DEFAULTS) if (typeof o[k] === typeof DEFAULTS[k] && (typeof o[k] !== 'number' || isFinite(o[k]))) out[k] = o[k]; if (out.fine === undefined && small()) out.fine = false; /* saved before there was a choice */ if (o.light !== 2) for (const k of ['bloomStrength', 'bloomFrom', 'spill', 'exposure']) delete out[k]; /* saved before the night was relit: these no longer mean the same */ out.view = 0; out.split = false; if (out.curve !== undefined && !CURVES[out.curve]) out.curve = 0; return out; } catch { return {}; } };

export function panel(s, { apply, world }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); const el = Object.assign(document.createElement('section'), { id: 'panel', hidden: true }); el.setAttribute('aria-label', 'Graphics'); document.body.append(el);
  const syncs = [], add = (tag, props = {}, to = el) => { const e = Object.assign(document.createElement(tag), props); to.append(e); return e; };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...s, light: 2, small: small() })); } catch { /* private window: settings last until reload */ } }, changed = k => { apply(k); save(); sync(); }, sync = () => syncs.forEach(f => f());
  const head = add('header'); add('h2', { textContent: 'Graphics' }, head); add('button', { textContent: 'Close', onclick: () => toggle(false) }, head); const stats = add('p', { className: 'stats' });
  const row = (name, kind, props) => { const r = add('label', { className: 'row' }); add('span', { textContent: name }, r); return [add(kind, props, r), r]; };
  const slide = (name, k, min, max, step, unit = '') => { const [i, r] = row(name, 'input', { type: 'range', min, max, step }), o = add('output', {}, r); i.oninput = () => { s[k] = +i.value; changed(k); }; i.onpointerup = () => i.blur(); syncs.push(() => { i.value = s[k]; o.textContent = +(+s[k]).toFixed(2) + unit; }); };
  const tick = (name, k) => { const [i] = row(name, 'input', { type: 'checkbox' }); i.onchange = () => { s[k] = i.checked; changed(k); i.blur(); }; syncs.push(() => { i.checked = s[k]; }); };
  const pick = (name, list, get, set) => { const [i] = row(name, 'select'); for (const [v, t] of list) add('option', { value: v, textContent: t }, i); i.onchange = () => { set(+i.value); sync(); i.blur(); }; syncs.push(() => { i.value = get(); }); }, choose = (name, k, list) => pick(name, list, () => s[k], v => { s[k] = v; changed(k); }), index = l => l.map((t, i) => [i, t]);

  const q = add('div', { className: 'set' }); for (const n in PRESETS) { const b = add('button', { textContent: n, onclick: () => { Object.assign(s, PRESETS[n]); changed(); b.blur(); } }, q); syncs.push(() => b.setAttribute('aria-pressed', Object.entries(PRESETS[n]).every(([k, v]) => s[k] === v))); }
  tick('Before | after', 'split'); choose('Show', 'view', index(VIEWS));
  add('h3', { textContent: 'Tone' }); choose('Tone mapping', 'curve', index(CURVES)); slide('Exposure', 'exposure', .3, 2.5, .05); slide('Contrast', 'contrast', .7, 1.4, .02); slide('Saturation', 'saturation', 0, 1.6, .02); slide('Warmth', 'warmth', -1, 1, .05);
  add('h3', { textContent: 'Ambient occlusion' }); tick('On', 'ao'); slide('Strength', 'aoStrength', 0, 3, .05); slide('Radius', 'aoRadius', .2, 5, .1, ' m'); slide('Distance', 'aoFar', 20, 400, 10, ' m'); slide('Directions', 'aoSlices', 1, 6, 1); slide('Steps', 'aoSteps', 2, 10, 1); tick('Full resolution', 'aoFull');
  add('h3', { textContent: 'Bloom' }); tick('On', 'bloom'); slide('Strength', 'bloomStrength', 0, 1, .01); slide('Starts at', 'bloomFrom', .5, 4, .1);
  add('h3', { textContent: 'Light and surfaces' }); slide('City light', 'city', 0, 1, .05); slide('Shop light', 'spill', 0, 3, .1); slide('Relief', 'relief', 0, 2, .1);
  add('h3', { textContent: 'Windows' }); tick('Rooms inside', 'rooms'); slide('Reflections', 'glass', 0, 3, .1);
  add('h3', { textContent: 'Finish' }); slide('Sharpen', 'sharpen', 0, 1, .05); slide('Vignette', 'vignette', 0, 1, .02); slide('Film grain', 'grain', 0, 1, .05);
  add('h3', { textContent: 'Scene' }); pick('Time', index(world.times), world.time, world.setTime); pick('Weather', index(world.skies), world.sky, world.setSky); slide('Haze', 'fog', 0, 4, .1); slide('Lens angle', 'fov', 35, 90, 1, '°');
  add('h3', { textContent: 'Physics' }); tick('Things fall over', 'physics');
  add('h3', { textContent: 'Camera' }); slide('Handheld', 'camShake', 0, 3, .1); slide('Turn swing', 'camSwing', 0, 1.6, .1); slide('Dolly zoom', 'dolly', 0, 2, .1);
  add('h3', { textContent: 'Sound' }); slide('Volume', 'sound', 0, 1, .05);
  add('h3', { textContent: 'Detail' }); tick('Temporal AA', 'taa'); tick('Fine textures', 'fine'); tick('Compressed', 'packed'); { const p = add('p', { className: 'stats', textContent: 'Textures change when the page is reloaded.' }); syncs.push(() => { p.hidden = lean.on === !s.fine && lean.packed === s.packed; }); } slide('Resolution', 'scale', .5, 2, .25, '×'); choose('Edge samples', 'samples', [[0, 'Off'], [2, '2'], [4, '4'], [8, '8']]); tick('Shadows', 'shadows'); choose('Shadow detail', 'shadowSize', [[1024, 'Low'], [2048, 'Medium'], [3072, 'High'], [4096, 'Very high']]);
  const f = add('div', { className: 'set' }), act = (textContent, fn) => { const b = add('button', { textContent }, f); b.onclick = () => { fn(b); b.blur(); }; };
  act('Reset', () => { Object.assign(s, DEFAULTS); changed(); }); act('No effects', () => { Object.assign(s, PLAIN); changed(); }); act('Copy', async b => { let t = 'Copied'; try { await navigator.clipboard.writeText(JSON.stringify(s, null, 1)); } catch { t = 'Not allowed'; } b.textContent = t; setTimeout(() => { b.textContent = 'Copy'; }, 1200); });

  function toggle(on = el.hidden) { el.hidden = !on; if (!on && el.contains(document.activeElement)) document.activeElement.blur(); document.body.classList.toggle('panel-open', on); sync(); }
  // keys used on a control here must not drive the car
  el.addEventListener('keydown', e => { if (e.code === 'Escape') toggle(false); if (e.code !== 'KeyG') e.stopPropagation(); });
  return { toggle, sync, keep() { save(); sync(); }, stats: t => { if (!el.hidden) stats.textContent = t; }, get open() { return !el.hidden; } };
}
