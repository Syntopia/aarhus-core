// The graphics panel (key G): every setting of look.js, changed live and remembered in this browser.
import { CURVES, DEFAULTS, PLAIN, PRESETS, VIEWS, picture, quality, regrade, upgradeLow } from './look.js';
import { small } from './touch.js';
import { lean } from './lean.js';
const KEY = 'aarhus-look', CUSTOM = KEY + '-custom', CSS = `#panel{position:fixed;right:24px;top:20px;width:308px;max-height:calc(100vh - 40px);overflow:auto;box-sizing:border-box;background:#15262cf2;border-radius:8px;padding:12px 16px 16px;font-size:13px;line-height:1.3;z-index:4;scrollbar-width:thin;scrollbar-color:#ffffff50 transparent}
#panel header{display:flex;align-items:center;justify-content:space-between}#panel h2{font-size:15px;margin:0}#panel h3{font-size:13px;font-weight:700;margin:16px 0 4px;padding-top:12px;border-top:1px solid #ffffff2b}
#panel .row{display:grid;grid-template-columns:104px 1fr 40px;align-items:center;gap:8px;min-height:28px}#panel .row>select{grid-column:2/4}#panel output{text-align:right;font-variant-numeric:tabular-nums}#panel input[type=range]{width:100%;margin:0;accent-color:#e2563a}#panel input[type=checkbox]{width:16px;height:16px;margin:0;accent-color:#e2563a;justify-self:start}
#panel select,#panel button{font:inherit;color:#fff;background:#2c434b;border:1px solid #58717a;border-radius:5px;padding:4px 8px;min-width:0}#panel button{cursor:pointer}#panel button:hover,#panel select:hover{background:#3a555f}#panel :focus-visible{outline:2px solid #fff;outline-offset:2px}#panel .set{display:flex;gap:6px;margin-top:8px}#panel .set button{flex:1}#panel .presets button{padding:5px 2px}#panel .presets button:disabled{opacity:.55;cursor:default}#panel button[aria-pressed=true]{background:#fff;color:#15262c;border-color:#fff}#panel .stats{margin:8px 0 0;font-variant-numeric:tabular-nums;opacity:.9}
#panel .device{margin:8px 0 12px;padding:9px 11px;background:#0d181c;border-radius:6px;overflow-wrap:anywhere}
#panel .device strong{font-weight:600}#panel .device dl{display:grid;grid-template-columns:1fr auto;gap:3px 8px;margin:6px 0 0;font-size:12px}
#panel .device dt{color:#bbced5}#panel .device dd{margin:0;text-align:right;font-variant-numeric:tabular-nums}
#quality-change{width:min(310px,calc(100vw - 64px));box-sizing:border-box;border:1px solid #58717a;border-radius:10px;padding:18px;background:#15262c;color:white;font-size:14px;font-variant-numeric:tabular-nums;box-shadow:0 10px 48px #0006}
#quality-change::backdrop{background:#07141a83}
#quality-change h2{font-size:16px;margin:0 0 16px}
#quality-change div{display:flex;align-items:center;justify-content:space-between;gap:8px}
#quality-change progress{display:block;width:100%;height:8px;accent-color:#e2563a;margin:9px 0}
#quality-change footer{display:flex;justify-content:space-between;font-size:12px;color:#c3d0d4}
#quality-change strong{color:#ffb19e;white-space:nowrap}
#quality-change button{font:inherit;background:#2c434b;color:white;border:1px solid #58717a;border-radius:5px;padding:4px 10px;margin-top:12px;cursor:pointer}
@media(max-width:700px){#panel{left:12px;right:12px;top:12px;width:auto;max-height:55vh}}`;
export const remembered = () => { try { let o = regrade(upgradeLow(JSON.parse(localStorage.getItem(KEY)) || {})); if (small() && !o.small) o = { ...PRESETS.Low, light: 2 }; /* a phone or tablet starts light, also one that has settings from before tablets counted */ const out = {}; for (const k in DEFAULTS) if (typeof o[k] === typeof DEFAULTS[k] && (typeof o[k] !== 'number' || isFinite(o[k]))) out[k] = o[k]; if (out.fine === undefined && small()) out.fine = false; /* saved before there was a choice */ if (o.light !== 2) for (const k of ['bloomStrength', 'bloomFrom', 'spill', 'exposure']) delete out[k]; /* saved before the night was relit: these no longer mean the same */ if (!(o.presetVersion >= 6)) delete out.characters; /* saved while the old people were the default, so nobody had chosen them */ out.view = 0; out.split = false; if (out.curve !== undefined && !CURVES[out.curve]) out.curve = 0; return out; } catch { return {}; } };

export function panel(s, { apply, switchGraphics, world, hardware, button }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); const el = Object.assign(document.createElement('section'), { id: 'panel', hidden: true }); el.setAttribute('aria-label', 'Graphics'); document.body.append(el);
  const syncs = [], add = (tag, props = {}, to = el) => { const e = Object.assign(document.createElement(tag), props); to.append(e); return e; };
  let custom = quality(s) === 'Custom' ? picture(s) : null;
  try {
    const saved = JSON.parse(localStorage.getItem(CUSTOM));
    if (saved && (!('eye' in saved) || saved.curve === 6)) regrade(saved);
    if (saved && Object.keys(picture(DEFAULTS)).every(k => typeof saved[k] === typeof DEFAULTS[k])) custom ??= picture(saved);
  } catch { /* settings can still be changed for this session */ }
  const save = () => {
    if (quality(s) === 'Custom') custom = picture(s);
    try {
      if (custom) localStorage.setItem(CUSTOM, JSON.stringify(custom));
      localStorage.setItem(KEY, JSON.stringify({ ...s, presetVersion: 6, light: 2, small: small() }));
    } catch { /* private window: settings last until reload */ }
  };
  const changed = k => { apply(k); commit(); };
  const commit = () => {
    save(); sync();
    const url = new URL(location.href);
    if (url.searchParams.get('quality') === 'low') { url.searchParams.delete('quality'); history.replaceState(history.state, '', url); }
  }, sync = () => syncs.forEach(f => f());
  const head = add('header'); add('h2', { textContent: 'Graphics' }, head); add('button', { textContent: 'Close', onclick: () => toggle(false) }, head); const stats = add('p', { className: 'stats' });
  const device = add('div', { className: 'device' });
  const card = hardware.card || 'Graphics card unavailable';
  const name = card.replace(/^ANGLE \([^,]*, (.*), [^,]*\)$/, '$1').replace(/ (?:\(0x[\dA-F]+\) )?Direct3D.*/i, '');
  add('strong', { textContent: name, title: card }, device);
  const fields = add('dl', {}, device);
  const field = (label, title) => {
    add('dt', { textContent: label, title }, fields);
    return add('dd', { title }, fields);
  };
  const gpu = field('GPU memory (est.)', 'Estimated geometry, textures and screen buffers. Excludes driver overhead.');
  const heap = field('CPU · JS heap', 'JavaScript memory reported by the browser. Excludes some workers and native allocations.');
  const shapes = field('CPU · geometry', 'Tracked geometry arrays. May overlap with the JS heap.');
  const mb = bytes => Number.isFinite(bytes) ? Math.round(bytes / 1e6).toLocaleString() + ' MB' : 'Unavailable';
  let snapshot, loading, sampled = -Infinity;
  function refresh(force = false) {
    if (el.hidden || document.hidden) return;
    if (!snapshot) {
      if (!loading) loading = import('./gpu-memory.js').then(m => {
        snapshot = m.memorySnapshot;
        refresh(true);
      }).catch(() => { gpu.textContent = heap.textContent = shapes.textContent = 'Unavailable'; });
      return;
    }
    if (!force && performance.now() - sampled < 2500) return;
    sampled = performance.now();
    const usage = snapshot(hardware);
    gpu.textContent = mb(usage.gpu);
    heap.textContent = mb(usage.heap);
    shapes.textContent = mb(usage.geometry);
  }
  const row = (name, kind, props) => { const r = add('label', { className: 'row' }); add('span', { textContent: name }, r); return [add(kind, props, r), r]; };
  const slide = (name, k, min, max, step, unit = '') => { const [i, r] = row(name, 'input', { type: 'range', min, max, step }), o = add('output', {}, r); i.oninput = () => { s[k] = +i.value; changed(k); }; i.onpointerup = () => i.blur(); syncs.push(() => { i.value = s[k]; o.textContent = +(+s[k]).toFixed(2) + unit; }); };
  const tick = (name, k) => { const [i] = row(name, 'input', { type: 'checkbox' }); i.onchange = () => { s[k] = i.checked; changed(k); i.blur(); }; syncs.push(() => { i.checked = s[k]; }); };
  const pick = (name, list, get, set) => { const [i] = row(name, 'select'); for (const [v, t] of list) add('option', { value: v, textContent: t }, i); i.onchange = () => { set(+i.value); sync(); i.blur(); }; syncs.push(() => { i.value = get(); }); }, choose = (name, k, list) => pick(name, list, () => s[k], v => { s[k] = v; changed(k); }), index = l => l.map((t, i) => [i, t]);

  let busy = false;
  async function preset(name) {
    if (busy || name === quality(s)) return;
    const old = picture(s), next = name === 'Custom' ? custom : picture(PRESETS[name]);
    if (!next) return;
    busy = true;
    const dialog = add('dialog', { id: 'quality-change' }, document.body);
    dialog.setAttribute('aria-labelledby', 'quality-title');
    const title = add('h2', { id: 'quality-title', textContent: 'Switching to ' + name }, dialog);
    const line = add('div', {}, dialog), task = add('span', {}, line), count = add('strong', {}, line);
    line.setAttribute('role', 'status');
    const bar = add('progress', { max: 4, value: 0 }, dialog);
    bar.setAttribute('aria-label', 'Graphics settings progress');
    const footer = add('footer', {}, dialog), phase = add('span', {}, footer), time = add('span', {}, footer);
    const start = performance.now(), clock = () => { time.textContent = ((performance.now() - start) / 1000).toFixed(1) + ' s'; };
    const timer = setInterval(clock, 100);
    dialog.oncancel = e => { if (busy) e.preventDefault(); };
    dialog.onclose = () => dialog.remove();
    dialog.onkeydown = e => e.stopPropagation();
    function step(n, text) {
      phase.textContent = 'Step ' + n + ' of 4'; task.textContent = text;
      count.textContent = ''; bar.value = n - 1; clock();
      // Let the browser paint the new label before any synchronous GPU work.
      return new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
    }
    function programs(n, total) {
      count.textContent = n + '/' + total;
      bar.value = 1 + n / total;
    }
    try {
      dialog.showModal();
      await step(1, 'Applying resolution and shadows');
      Object.assign(s, next);
      await switchGraphics(old, step, programs);
      commit();
      dialog.close();
    } catch (error) {
      console.error(error);
      Object.assign(s, old);
      title.textContent = 'Could not switch to ' + name;
      task.textContent = error.message || 'Please try again.';
      count.textContent = ''; bar.remove(); footer.remove();
      add('button', { textContent: 'Close', onclick: () => dialog.close() }, dialog);
      apply(); sync();
    } finally { clearInterval(timer); busy = false; }
  }
  const q = add('div', { className: 'set presets' });
  for (const n of [...Object.keys(PRESETS), 'Custom']) {
    const b = add('button', { textContent: n, onclick: () => { b.blur(); return preset(n); } }, q);
    syncs.push(() => { b.disabled = n === 'Custom' && !custom; b.setAttribute('aria-pressed', quality(s) === n); });
  }
  add('p', { className: 'stats', textContent: 'Edits are saved as Custom. Choose a preset to reset the picture.' });
  const reload = add('button', { className: 'stats', textContent: 'Reload to apply detail changes', onclick: () => location.reload() });
  syncs.push(() => { reload.hidden = lean.on === !s.fine && lean.packed === s.packed; });
  choose('Characters', 'characters', index(['Original', 'Procedural']));
  tick('Before | after', 'split'); choose('Show', 'view', index(VIEWS));
  add('h3', { textContent: 'Tone' }); choose('Tone mapping', 'curve', index(CURVES)); tick('Eye adapts', 'eye'); slide('Exposure', 'exposure', .3, 2.5, .05); slide('Contrast', 'contrast', .7, 1.4, .02); slide('Saturation', 'saturation', 0, 1.6, .02); slide('Warmth', 'warmth', -1, 1, .05);
  add('h3', { textContent: 'Ambient occlusion' }); tick('On', 'ao'); slide('Strength', 'aoStrength', 0, 3, .05); slide('Radius', 'aoRadius', .2, 5, .1, ' m'); slide('Distance', 'aoFar', 20, 400, 10, ' m'); slide('Directions', 'aoSlices', 1, 6, 1); slide('Steps', 'aoSteps', 2, 10, 1); tick('Full resolution', 'aoFull');
  add('h3', { textContent: 'Bloom' }); tick('On', 'bloom'); slide('Strength', 'bloomStrength', 0, 1, .01); slide('Starts at', 'bloomFrom', .5, 4, .1);
  add('h3', { textContent: 'Depth of field' }); tick('On', 'dof'); slide('Strength', 'dofStrength', .2, 3, .1); slide('Focus (0 = automatic)', 'dofFocus', 0, 100, 1, ' m');
  add('h3', { textContent: 'Tilt-shift' }); tick('On (instead of depth of field)', 'tilt'); slide('Strength', 'tiltStrength', .2, 3, .1); slide('Sharp band, height', 'tiltAt', 0, 100, 1, ' %'); slide('Sharp band, width', 'tiltWidth', 0, 80, 1, ' %');
  add('h3', { textContent: 'Light and surfaces' }); slide('City light', 'city', 0, 1, .05); slide('Shop light', 'spill', 0, 3, .1); if (!lean.on) slide('Relief', 'relief', 0, 2, .1);
  add('h3', { textContent: 'Windows' }); tick('Rooms inside', 'rooms'); slide('Reflections', 'glass', 0, 3, .1);
  add('h3', { textContent: 'Finish' }); slide('Sharpen', 'sharpen', 0, 1, .05); slide('Vignette', 'vignette', 0, 1, .02); slide('Film grain', 'grain', 0, 1, .05);
  add('h3', { textContent: 'Scene' }); pick('Time', index(world.times), world.time, world.setTime); pick('Weather', index(world.skies), world.sky, world.setSky); slide('Haze', 'fog', 0, 4, .1); slide('Lens angle', 'fov', 35, 90, 1, '°');
  add('h3', { textContent: 'Physics' }); tick('Things fall over', 'physics');
  add('h3', { textContent: 'Camera' }); slide('Handheld', 'camShake', 0, 3, .1); slide('Turn swing', 'camSwing', 0, 1.6, .1); slide('Dolly zoom', 'dolly', 0, 2, .1);
  add('h3', { textContent: 'Sound' }); slide('Volume', 'sound', 0, 1, .05);
  add('h3', { textContent: 'Detail' }); tick('Temporal AA', 'taa'); tick('Fine textures', 'fine'); tick('Compressed', 'packed'); tick('Auto resolution', 'autoScale'); slide('Resolution cap', 'scale', .5, 2, .25, '×'); choose('Edge samples', 'samples', [[0, 'Off'], [2, '2'], [4, '4'], [8, '8']]); tick('Shadows', 'shadows'); choose('Shadow detail', 'shadowSize', [[1024, 'Low'], [2048, 'Medium'], [3072, 'High'], [4096, 'Very high']]);
  const f = add('div', { className: 'set' }), act = (textContent, fn) => { const b = add('button', { textContent }, f); b.onclick = () => { fn(b); b.blur(); }; };
  act('Reset', () => { Object.assign(s, DEFAULTS); changed(); }); act('No effects', () => { Object.assign(s, PLAIN); changed(); }); act('Copy', async b => { let t = 'Copied'; try { await navigator.clipboard.writeText(JSON.stringify(s, null, 1)); } catch { t = 'Not allowed'; } b.textContent = t; setTimeout(() => { b.textContent = 'Copy'; }, 1200); });

  function toggle(on = el.hidden) { el.hidden = !on; button?.setAttribute('aria-expanded', on); if (!on && el.contains(document.activeElement)) document.activeElement.blur(); document.body.classList.toggle('panel-open', on); sync(); if (on) refresh(true); }
  // keys used on a control here must not drive the car
  el.addEventListener('keydown', e => { if (e.code === 'Escape') toggle(false); if (e.code !== 'KeyG') e.stopPropagation(); });
  return { toggle, sync, get busy() { return busy; }, keep() { save(); sync(); }, stats: t => { if (!el.hidden) { stats.textContent = t; refresh(); } }, get open() { return !el.hidden; } };
}
