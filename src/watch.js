// Keeps an eye on the game: how long every picture took over the last minute, what happened meanwhile, and what went wrong.
// The graph (F cycles the counter, graph and off) and the bug report (report.js) both read from here.
// Imported first of all, so that errors during the start are caught too.
const N = 8192, at = new Float64Array(N), took = new Float32Array(N), script = new Float32Array(N), card = new Float32Array(N); let n = 0, before = 0;
export const events = [], errors = [];
// kinds, each a row of dots under the graph: name, colour (checked against the dark background, also for colour-blind eyes)
const KINDS = { you: ['You', '#338ced'], load: ['Loading', '#e76624'], card: ['Graphics card', '#00a888'], shader: ['Shaders', '#ce9aff'], scene: ['Town', '#d28e05'] };

// something happened. The same thing again within half a second counts as one
export function note(kind, text, count = 1) { const t = performance.now(), l = events.at(-1); if (l && l.kind === kind && l.text === text && t - l.end < 500) { l.n += count; l.end = t; return; } events.push({ t, end: t, kind, text, n: count }); if (events.length > 600) events.splice(0, 200); }
const wrong = (kind, a) => { const text = a.map(v => v instanceof Error ? v.stack || v.message : typeof v === 'string' ? v : (() => { try { return JSON.stringify(v); } catch { return String(v); } })()).join(' ').slice(0, 1500), l = errors.at(-1); if (l?.text === text) { l.n++; return; } errors.push({ t: performance.now(), kind, text, n: 1 }); if (errors.length > 100) errors.shift(); };
for (const k of ['error', 'warn']) { const say = console[k]; console[k] = (...a) => { wrong(k, a); say.apply(console, a); }; }
addEventListener('error', e => wrong('error', [e.error || e.message])); addEventListener('unhandledrejection', e => wrong('error', [e.reason]));
document.addEventListener('visibilitychange', () => { before = 0; note('you', document.hidden ? 'Left the window' : 'Came back to the window'); });

// Record submissions on this game's WebGL context, including warm-up and raw
// WebGL passes. A cached program makes no request. No driver status queries.
export function watchShaders(gl) {
  const compile = gl.compileShader;
  gl.compileShader = function (shader) {
    note('shader', 'Shader compilation requested');
    return compile.call(this, shader);
  };
}

// one picture is done: when it was due, and how long our own work for it took. info is renderer.info
let shapes = 0, pictures = 0;
export function frame(now, work, info) {
  const i = n % N; at[i] = performance.now(); took[i] = before && now - before < 2000 ? now - before : NaN; script[i] = work; card[i] = NaN; before = now; n++;
  const g = info.memory.geometries, t = info.memory.textures; if (g > shapes) note('card', 'New shape sent', g - shapes); if (t > pictures) note('card', 'New texture sent', t - pictures); shapes = g; pictures = t;
}
// A fast screen (120 times a second) asks for a picture more often than one can be made. Drawn whenever there is room, pictures then come after 8, 17 or 25 ms, in any order.
// So draw at every second (third, …) refresh instead, when that still gives about 60 a second. What cannot reach that runs free, and now and then a short try shows whether a faster beat would do
export const beat = { k: 1, refresh: 16.7 };
export function steady(draw) {
  let seen = 0, last = 0, wait = 5000, next = 0, trying = true, probe = 11; const gaps = [], took = [], ask = () => { probe = 11; gaps.length = 0; };
  let calm = 0; addEventListener('resize', () => { clearTimeout(calm); calm = setTimeout(ask, 200); }); /* while a window is being dragged this comes for every picture, and nothing would be drawn */ document.addEventListener('visibilitychange', ask);
  return t => {
    const gap = t - seen; seen = t;
    // the screen's own rhythm only shows while nothing is drawn: under load the browser calls less often. So leave out ten, a tenth of a second
    if (probe) { if (--probe < 10) gaps.push(gap); if (probe) return; beat.refresh = Math.max(4, Math.min(17, gaps.sort((a, b) => a - b)[4])); beat.k = 1; trying = true; wait = 5000; took.length = 0; last = t; draw(t); return; }
    if (gap > 250 || gap <= 0) { last = t; took.length = 0; draw(t); return; }
    if (t - last < (beat.k - .5) * beat.refresh) return; took.push(t - last); last = t; draw(t);
    if (took.length < (trying ? 24 : 60)) return; const mean = took.reduce((a, b) => a + b, 0) / took.length, k = Math.max(1, Math.round(mean / beat.refresh + .3)); took.length = 0;
    if (beat.k > 1) { if (mean > beat.k * beat.refresh * 1.15 || t > next) { beat.k = 1; trying = true; } }
    else { trying = false; if (k > 1 && k * beat.refresh < 18) { beat.k = k; next = t + wait; wait = Math.min(80000, wait * 2); } else if (k === 1) wait = 5000; } }; }
// how long the graphics card worked, where the browser tells. The answer comes a few pictures later. Only asked for while the graph is open
let ext, asked = null; const waiting = [];
export const timer = gl => { ext ??= gl.getExtension('EXT_disjoint_timer_query_webgl2') || false; const off = { begin() {}, end() {} }; if (!ext) return off; return {
  begin() { if (!open()) return; while (waiting.length && gl.getQueryParameter(waiting[0][0], gl.QUERY_RESULT_AVAILABLE)) { const [q, k] = waiting.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT) && n - k < N) card[k % N] = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); } if (waiting.length < 12) { asked = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, asked); } },
  end() { if (!asked) return; gl.endQuery(ext.TIME_ELAPSED_EXT); waiting.push([asked, n]); asked = null; } }; };

// the last so many seconds as [when, ms, script ms, card ms], oldest first
export function lately(seconds, end = performance.now()) { const out = []; for (let k = n - 1; k >= Math.max(0, n - N); k--) { const i = k % N; if (at[i] > end) continue; if (at[i] < end - seconds * 1000) break; out.push([at[i], took[i], script[i], card[i]]); } return out.reverse(); }
const middle = l => l.length ? l.sort((a, b) => a - b)[l.length >> 1] : NaN;
export function sums(list) { const f = list.map(q => q[1]).filter(v => v > 0).sort((a, b) => a - b); if (f.length < 5) return null; const mean = f.reduce((a, b) => a + b, 0) / f.length, usual = f[f.length >> 1], worst = f.slice(-Math.max(1, Math.round(f.length / 100))), slow = worst.reduce((a, b) => a + b, 0) / worst.length;
  return { pictures: f.length, fps: 1000 / mean, slowest1: 1000 / slow, usual, spread: Math.sqrt(f.reduce((s, v) => s + (v - mean) ** 2, 0) / f.length), steady: f.filter(v => v < usual * 1.5).length / f.length, longest: f.at(-1), script: middle(list.map(q => q[2]).filter(v => v >= 0)), card: middle(list.map(q => q[3]).filter(v => v >= 0)) }; }

// ---------- the graph ----------
const TOPS = [25, 40, 60, 100, 200, 400, 1000, 2000], HIGH = 142, ROW = 17, LEFT = 86;
const rows = Object.entries(KINDS), foot = HIGH + 14 + rows.length * ROW;
const CSS = `#graph{position:fixed;right:24px;top:106px;width:440px;box-sizing:border-box;background:#15262cf2;border-radius:8px;padding:12px 14px;font-size:13px;line-height:1.35;z-index:3;font-variant-numeric:tabular-nums;max-height:calc(100vh - 118px);overflow:auto}
#graph header{display:flex;align-items:center;gap:4px}#graph h2{font-size:15px;margin:0 auto 0 0}#graph button{font:inherit;color:#fff;background:#2c434b;border:1px solid #58717a;border-radius:5px;padding:3px 8px;cursor:pointer}#graph button:hover{background:#3a555f}#graph button[aria-pressed=true]{background:#fff;color:#15262c;border-color:#fff}#graph :focus-visible{outline:2px solid #fff;outline-offset:2px}#graph header button:last-child{margin-left:8px}
#graph dl{display:flex;justify-content:space-between;gap:8px;margin:10px 0 8px}#graph dt{opacity:.75;font-size:12px}#graph dd{margin:0;font-weight:700;font-size:16px}#graph canvas{width:100%;height:${foot + 8}px;cursor:crosshair;touch-action:none}#graph p{margin:6px 0 0;min-height:52px;font-size:12px}
body.panel-open #graph{right:356px;max-width:calc(100vw - 368px)}@media(max-width:1100px) and (min-width:701px){body.panel-open #graph{top:152px;max-height:calc(100vh - 164px)}}body.map-open #graph,body.touring:not(.tourhelp) #graph{visibility:hidden}@media(max-width:700px){#graph{left:12px;right:12px;top:auto;bottom:12px;width:auto}body.panel-open #graph{display:none}}
@media(max-width:780px){#graph header{flex-wrap:wrap}#graph dl{flex-wrap:wrap}#graph dd{font-size:14px}#graph header button{padding:3px 5px}}`;
let el = null, view = null; const open = () => !!el && !el.hidden;
export function fpsControl(button, line) {
  let mode = 0, latest = 'Measuring FPS…';
  function show(next) {
    mode = next;
    line.hidden = !mode;
    if (mode) line.textContent = latest;
    line.title = mode === 2 ? 'Hide the graph' : 'Show the graph';
    line.setAttribute('aria-expanded', mode === 2);
    const action = ['Show FPS', 'Show FPS graph', 'Hide FPS'][mode];
    button.title = action + ' (F)';
    button.setAttribute('aria-label', action);
    button.setAttribute('aria-pressed', mode !== 0);
    if (mode === 2 && !el) build(() => show(1));
    if (!el) return;
    el.hidden = mode !== 2;
    held = null;
    if (open()) draw(true);
    else if (el.contains(document.activeElement)) document.activeElement.blur();
  }
  line.onclick = () => { show(mode === 2 ? 1 : 2); line.blur(); };
  return {
    cycle() { show((mode + 1) % 3); },
    stats(text) { latest = text; if (mode) line.textContent = text; },
  };
}
let span = 30, held = null, drawn = 0;
function build(close) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); el = Object.assign(document.createElement('section'), { id: 'graph' }); el.setAttribute('aria-label', 'Frame rate over time'); document.body.append(el);
  const add = (tag, props = {}, to = el) => { const e = Object.assign(document.createElement(tag), props); to.append(e); return e; }, head = add('header'); add('h2', { textContent: 'Frame rate' }, head);
  const spans = [10, 30, 60].map(s => add('button', { textContent: s + ' s', onclick: e => { span = s; mark(); draw(true); if (e.detail) e.currentTarget.blur(); } }, head)), mark = () => spans.forEach((b, i) => b.setAttribute('aria-pressed', [10, 30, 60][i] === span)); mark(); add('button', { textContent: 'Close', onclick: close }, head);
  const dl = add('dl'), figure = (name, title) => { const d = add('div', { title }, dl); add('dt', { textContent: name }, d); return add('dd', {}, d); };
  view = { avg: figure('Average', 'Pictures per second'), low: figure('Slowest 1%', 'Pictures per second during the slowest hundredth of the pictures'), steady: figure('Steady', 'Share of the pictures that came about as fast as usual (less than one and a half times the usual time)'), script: figure('Game', 'Time the game itself spends on a picture'), card: figure('Graphics card', 'Time the graphics card spends on a picture') };
  view.canvas = add('canvas'); view.canvas.setAttribute('role', 'img'); view.canvas.setAttribute('aria-label', 'Frame times with event rows for ' + rows.map(([, [name]]) => name).join(', ')); view.said = add('p');
  // while the pointer is on the graph it stands still
  const hold = e => { const b = view.canvas.getBoundingClientRect(); held = { end: held?.end ?? performance.now(), x: e.clientX - b.left, y: e.clientY - b.top }; draw(true); }; view.canvas.addEventListener('pointermove', hold); view.canvas.addEventListener('pointerdown', hold); view.canvas.addEventListener('pointerleave', () => { held = null; draw(true); });
  el.addEventListener('keydown', e => { if (e.code === 'Escape') close(); if (/^(Space|Enter|Tab)$/.test(e.code)) e.stopPropagation(); });
}
export function draw(now) {
  if (!open()) return; const t0 = performance.now(); if (!now && t0 - drawn < 100) return; drawn = t0; const end = held?.end ?? t0, list = lately(span, end), s = sums(list), c = view.canvas, W = c.clientWidth, H = c.clientHeight, R = Math.min(2, devicePixelRatio || 1); if (!W) return; if (c.width !== Math.round(W * R)) { c.width = Math.round(W * R); c.height = Math.round(H * R); }
  view.avg.textContent = s ? Math.round(s.fps) + ' fps' : '–'; view.low.textContent = s ? Math.round(s.slowest1) + ' fps' : '–'; view.steady.textContent = s ? Math.floor(s.steady * 100) + '%' : '–'; view.script.textContent = s ? s.script.toFixed(1) + ' ms' : '–'; view.card.textContent = s && s.card >= 0 ? s.card.toFixed(1) + ' ms' : '–';
  const g = c.getContext('2d'); g.setTransform(R, 0, 0, R, 0, 0); g.clearRect(0, 0, W, H); g.font = '11px "Avenir Next",Avenir,"Segoe UI",sans-serif'; g.textBaseline = 'middle'; const X = t => W - 8 - (end - t) / (span * 1000) * (W - 8 - LEFT), /* one long wait must not flatten the rest: the scale follows the usual pictures, and what goes higher is told in numbers */ top = TOPS.find(v => v >= (s?.usual || 16) * 2.4) || 2000, Y = v => HIGH - Math.min(v, top) / top * (HIGH - 18);
  // lines for 60 and 30 pictures a second, and slower ones where they are in view
  g.textAlign = 'right'; let last = 1e9; for (const f of [120, 60, 30, 10, 5, 2]) { const y = Y(1000 / f); if (1000 / f > top || last - y < 14 || HIGH - y < 9) continue; last = y; g.fillStyle = '#ffffff26'; g.fillRect(LEFT, Math.round(y), W - 8 - LEFT, 1); g.fillStyle = '#ffffffb8'; g.fillText(`${f} fps · ${Math.round(1000 / f)} ms`, LEFT - 7, y); } g.fillStyle = '#ffffff50'; g.fillRect(LEFT, HIGH, W - 8 - LEFT, 1);
  // a picture is as wide as the time it took, so slow ones show; where several share a pixel the line runs through them all
  g.save(); g.beginPath(); g.rect(LEFT, 0, W - 7 - LEFT, HIGH + 1); g.clip(); g.beginPath(); let pen = false; for (const [t, ms] of list) { if (!(ms > 0)) { pen = false; continue; } const x = X(t), y = Y(ms), from = X(t - ms); pen ? g.lineTo(from, y) : g.moveTo(from, y); g.lineTo(x, y); pen = true; } g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.lineJoin = 'round'; g.stroke(); g.restore();
  { let told = []; g.textAlign = 'center'; for (const [t, ms] of list.filter(q => q[1] > top).sort((a, b) => b[1] - a[1])) { const x = X(t - ms / 2), text = ms >= 1000 ? (ms / 1000).toFixed(1) + ' s' : Math.round(ms) + ' ms', w = g.measureText(text).width / 2 + 5, m = Math.max(LEFT + w, Math.min(W - 8 - w, x)); if (told.some(q => Math.abs(q[0] - m) < q[1] + w)) continue; told.push([m, w]); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(m - w, 1, w * 2, 15, 4); g.fill(); g.fillStyle = '#15262c'; g.fillText(text, m, 9); } g.textAlign = 'right'; }
  rows.forEach(([k, [name, colour]], i) => { const y = HIGH + 14 + i * ROW; g.fillStyle = '#ffffffb8'; g.fillText(name, LEFT - 7, y); g.fillStyle = '#ffffff16'; g.fillRect(LEFT, y, W - 8 - LEFT, 1); for (const e of events) { if (e.kind !== k || e.end < end - span * 1000 || e.t > end) continue; const a = Math.max(LEFT + 4, X(e.t)), b = Math.max(a, X(Math.min(end, e.end))); g.beginPath(); g.roundRect(a - 4, y - 4, b - a + 8, 8, 4); g.fillStyle = colour; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#15262c'; g.stroke(); } });
  g.fillStyle = '#ffffffb8'; g.textAlign = 'left'; g.fillText(span + ' s ago', LEFT, foot); g.textAlign = 'right'; g.fillText(held ? 'held' : 'now', W - 8, foot);
  if (!held) { view.said.textContent = 'Point at the graph to hold it and see what happened there. Lower is faster.'; return; }
  const x = Math.max(LEFT, Math.min(W - 8, held.x)), t = end - (W - 8 - x) / (W - 8 - LEFT) * span * 1000, reach = 6 / (W - 8 - LEFT) * span * 1000; g.fillStyle = '#ffffffa0'; g.fillRect(x, 0, 1, foot - 8); const close = list.filter(q => q[1] > 0 && t > q[0] - q[1] - reach / 2 && t < q[0] + reach / 2).sort((a, b) => b[1] - a[1])[0], what = events.filter(e => e.t - reach < t && e.end + reach > t && e.t <= end);
  const row = rows[Math.round((held.y - HIGH - 14) / ROW)]?.[0];
  if (row) what.sort((a, b) => Number(b.kind === row) - Number(a.kind === row));
  if (close) { g.beginPath(); g.arc(Math.max(LEFT, X(close[0] - close[1] / 2)), Y(close[1]), 4, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#15262c'; g.lineWidth = 2; g.stroke(); }
  view.said.textContent = (close ? `${((end - close[0]) / 1000).toFixed(1)} s ago: ${close[1].toFixed(1)} ms (${Math.round(1000 / close[1])} fps), of which the game ${close[2].toFixed(1)} ms${close[3] >= 0 ? `, graphics card ${close[3].toFixed(1)} ms` : ''}. ` : 'No picture here. ') + (what.length ? what.slice(0, 5).map(e => e.text + (e.n > 1 ? ' ×' + e.n : '')).join('; ') + '.' : 'Nothing noted.');
}
