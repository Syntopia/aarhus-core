// The map: small in the corner, and large when it is clicked or P is pressed. The large one zooms and pans, and a click on any
// street goes there. The special places (places.js) are markers on it. The town itself is drawn by chart.js.
// Positions as everywhere: x east, y north. s is the scale in pixels per metre.
import { drawing } from './chart.js';
const CSS = `#hud #map{pointer-events:auto;cursor:pointer}#hud #map:hover{outline:3px solid #fff}body.touring #hud #map{pointer-events:none}body.map-open :is(#map,#speed,#street,#keys,#credit,#fps){visibility:hidden}
#chart{position:fixed;inset:66px 24px 24px;box-sizing:border-box;border:2px solid #fff;border-radius:10px;overflow:hidden;background:#e6e1d4;z-index:4;outline:0;color:#15262c;font-size:13px;line-height:1.25;touch-action:none;user-select:none;-webkit-user-select:none;transform-origin:0 100%;animation:chart .2s ease-out}@keyframes chart{from{transform:scale(.3);opacity:.3}}
#chart canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}#chart.aim canvas{cursor:pointer}#chart.drag canvas{cursor:grabbing}#chart button{font:inherit;color:inherit;cursor:pointer}#chart :focus-visible{outline:3px solid #15262c;outline-offset:2px}
#chart .pin{position:absolute;left:0;top:0;padding:0;border:0;background:none;width:28px;height:28px;margin:-14px 0 0 -14px;display:grid;place-items:center}#chart .pin i{box-sizing:border-box;width:26px;height:26px;border-radius:50%;background:var(--c);border:2px solid #fff;box-shadow:0 1px 4px #0006;display:grid;place-items:center}#chart .pin svg{width:16px;height:16px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#chart .pin.dot:not(.many) i{width:14px;height:14px}#chart .pin.dot:not(.many) svg{display:none}
#chart .pin b{position:absolute;right:-5px;top:-5px;min-width:16px;height:16px;box-sizing:border-box;padding:0 4px;border-radius:8px;background:#fff;color:#15262c;font-size:11px;line-height:16px;font-weight:700;box-shadow:0 1px 3px #0006}#chart .pin b:empty{display:none}
#chart .pin span{position:absolute;left:29px;top:50%;transform:translateY(-50%);white-space:nowrap;font-weight:650;border-radius:4px;padding:2px 3px;text-shadow:0 0 2px #fff,0 0 2px #fff,0 0 3px #fff,0 0 4px #fff,0 0 6px #fff;visibility:hidden}#chart .pin.left span{left:auto;right:29px}#chart .pin.told span{visibility:visible}#chart .pin:is(:hover,:focus-visible){z-index:3}#chart .pin:is(:hover,:focus-visible) span{visibility:visible;background:#15262c;color:#fff;text-shadow:none;padding:2px 7px}#chart .pin:is(:hover,:focus-visible) span[data-key]::after{content:'key ' attr(data-key);margin-left:7px;opacity:.7;font-size:11px}#chart .pin:is(:hover,:focus-visible) i{background:#a51f1d}
#chart .me,#chart .goal{position:absolute;left:0;top:0;pointer-events:none}#chart .me svg{display:block;width:34px;height:34px;margin:-17px;filter:drop-shadow(0 1px 3px #0008)}#chart .goal{z-index:2}#chart .goal i{position:absolute;box-sizing:border-box;width:18px;height:18px;margin:-9px;border-radius:50%;border:4px solid #a51f1d;background:#fff;box-shadow:0 1px 5px #0007}#chart .goal span{position:absolute;left:16px;top:-32px;white-space:nowrap;font-weight:600;background:#a51f1d;color:#fff;border-radius:4px;padding:3px 8px}#chart .goal.left span{left:auto;right:16px}
#chart nav{position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:6px;z-index:4}#chart nav button{width:40px;height:40px;border:0;border-radius:8px;background:#15262c;color:#fff;display:grid;place-items:center;padding:0}#chart nav button:hover{background:#3a555f}#chart nav svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#chart p{position:absolute;margin:0;pointer-events:none;z-index:4}#chart .how{left:12px;top:12px;background:#15262ce6;color:#fff;border-radius:8px;padding:8px 12px;max-width:calc(100% - 84px);box-sizing:border-box}#chart .by{right:8px;bottom:6px;font-size:11px;background:#fffb;border-radius:3px;padding:1px 5px}
@media(max-width:700px){#chart{inset:98px 8px 8px}#chart .how{font-size:12px}}@media(prefers-reduced-motion:reduce){#chart{animation:none}}`;
const ICON = { close: 'M5 5L19 19M19 5L5 19', in: 'M12 5V19M5 12H19', out: 'M5 12H19', me: 'M12 3V7M12 17V21M3 12H7M17 12H21M12 9A3 3 0 1 0 12 15A3 3 0 1 0 12 9' };
// the places' icons, 24 units wide, and the colour of their markers
const ICONS = {
  street: ['M12 3V21M12 5H18L20.5 7.5L18 10H12M12 12H6L3.5 14.5L6 17H12', '#4a5a61'], church: ['M12 2V8M9.5 4.5H14.5M7 21V12L12 8L17 12V21ZM12 21V17', '#8b4a36'], museum: ['M3 9L12 4L21 9ZM5 20H19M7 12V17M12 12V17M17 12V17', '#8b4a36'], theatre: ['M5 5H19V12A7 7 0 0 1 5 12ZM9 9V10M15 9V10M9 14A4 4 0 0 0 15 14', '#8b4a36'], music: ['M9 18V6L19 4V16M9 18A2.5 2.5 0 1 1 4 18A2.5 2.5 0 1 1 9 18M19 16A2.5 2.5 0 1 1 14 16A2.5 2.5 0 1 1 19 16', '#8b4a36'],
  house: ['M4 11L12 4L20 11M6 10V20H18V10M12 20V15', '#8b4a36'], mill: ['M9 21L10.5 11H13.5L15 21ZM12 10L5 3M12 10L19 3M12 10L5 16M12 10L19 16', '#8b4a36'], tower: ['M7 21V4H17V21M4 21H20M11 8H13M11 12H13M11 16H13', '#3c566b'], book: ['M12 7C9 4.5 6 4.5 3 5.5V18.5C6 17.5 9 17.5 12 20C15 17.5 18 17.5 21 18.5V5.5C18 4.5 15 4.5 12 7ZM12 7V20', '#3c566b'], bag: ['M5 8H19L20 21H4ZM8.5 11V7A3.5 3.5 0 0 1 15.5 7V11', '#7a4a78'], train: ['M7 3H17V16H7ZM7 10H17M10 13H10.1M14 13H14.1M8.5 17L6 21M15.5 17L18 21', '#15262c'],
  tree: ['M12 21V13M12 16A6 6 0 1 1 12 4A6 6 0 1 1 12 16', '#4a773c'], dome: ['M3 19A9 9 0 0 1 21 19ZM12 10V19M7.5 19C7.5 14 9 11 12 10C15 11 16.5 14 16.5 19', '#4a773c'], boat: ['M4 16H20L17 20H7ZM12 13V3L18 13ZM9 13H6L9 7Z', '#2c6b91'], wave: ['M3 9C6 6 9 6 12 9C15 12 18 12 21 9M3 16C6 13 9 13 12 16C15 19 18 19 21 16', '#2c6b91'], anchor: ['M12 8V21M8 12H16M4 14A8 8 0 0 0 20 14M12 8A2.5 2.5 0 1 1 12 3A2.5 2.5 0 1 1 12 8', '#2c6b91'],
};
// the parts of town, in large faint letters: name, x, y. 1: written on water, and the smallest scale that has room for it
const PARTS = [['Midtbyen', -110, -75], ['Latinerkvarteret', 110, 330, 0, .5], ['Øgaderne', -400, 760], ['Trøjborg', 400, 1560], ['Aarhus Ø', 1700, 850, 1], ['Frederiksbjerg', -420, -800], ['Sydhavnen', 960, -560], ['Aarhus Bugt', 1600, 420, 1]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// goal(x, y): where a click would put one, [x, y, heading, up, street], or nothing. go: a goal was clicked. visit: a marker was
export function atlas({ city, deck, library, places, canvas, who, mode, goal, go, visit }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const [fx0, fy0, fx1, fy1] = city.frame, { LAND, around, plan } = drawing({ city, deck, library, places });
  // big: the town, F: open land, sea and plain houses far around it, coarser
  const M = 1.5, big = document.createElement('canvas'); big.width = (fx1 - fx0) * M; big.height = (fy1 - fy0) * M; plan(big.getContext('2d'), fx0, fy1, M, big.width, big.height);
  const F = .2, FAR = 4200, bx = (fx0 + fx1) / 2 - FAR, by = (fy0 + fy1) / 2 + FAR, wide = document.createElement('canvas'); wide.width = wide.height = FAR * 2 * F; { const c = wide.getContext('2d'); c.fillStyle = LAND; c.fillRect(0, 0, wide.width, wide.height); around(c, bx, by, F); }

  // ---------- in the corner ----------
  const mg = canvas.getContext('2d'); canvas.title = 'Open the map (P)'; canvas.onclick = () => toggle(true);
  function corner(me) {
    mg.save(); mg.fillStyle = LAND; mg.fillRect(0, 0, 400, 400); mg.translate(200, 200); mg.scale(.9, .9); mg.drawImage(wide, (bx - me.x) * M, (me.y - by) * M, FAR * 2 * M, FAR * 2 * M); mg.drawImage(big, -(me.x - fx0) * M, -(fy1 - me.y) * M); mg.lineWidth = 3; mg.strokeStyle = '#fff'; mg.fillStyle = '#15262c';
    for (const p of places) { const x = (p.x - me.x) * M, y = (me.y - p.y) * M; if (Math.abs(x) < 230 && Math.abs(y) < 230) { mg.beginPath(); mg.arc(x, y, p.icon === 'street' ? 7 : 10, 0, 7); mg.fillStyle = ICONS[p.icon][1]; mg.fill(); mg.stroke(); } }
    mg.rotate(-me.h); mg.fillStyle = '#a51f1d'; mg.beginPath(); mg.moveTo(17, 0); mg.lineTo(-11, 10); mg.lineTo(-6, 0); mg.lineTo(-11, -10); mg.closePath(); mg.fill(); mg.stroke(); mg.restore();
    if (!el.hidden) here(me);
  }

  // ---------- the large one ----------
  const el = Object.assign(document.createElement('section'), { id: 'chart', hidden: true, tabIndex: -1 }); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Map'); document.body.append(el);
  const add = (tag, props, to = el) => { const e = Object.assign(document.createElement(tag), props); to.append(e); return e; }, cv = add('canvas', {}), g = cv.getContext('2d'), pins = places.map((p, i) => { const b = add('button', { className: 'pin', onclick: () => press(q) }), q = { p, b, i, w: 0, more: [] }; b.style.setProperty('--c', ICONS[p.icon][1]); b.classList.toggle('dot', p.icon === 'street'); add('i', { innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[p.icon][0]}"/></svg>` }, b); q.count = add('b', {}, b); add('span', { textContent: p.name }, b); if (i < 9) b.lastChild.dataset.key = i + 1; return q; }), order = [...pins].sort((a, b) => a.p.rank - b.p.rank || a.i - b.i);
  const mark = add('div', { className: 'me', innerHTML: '<svg viewBox="-17 -17 34 34"><path d="M15 0L-10 10L-5 0L-10 -10Z" fill="#a51f1d" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>' }), aim = add('div', { className: 'goal', hidden: true }); add('i', {}, aim); const aimed = add('span', {}, aim);
  const nav = add('nav', {}), tool = (k, name, fn) => { const b = add('button', { innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`, title: name, onclick: fn }, nav); b.setAttribute('aria-label', name); }, how = add('p', { className: 'how' }); add('p', { className: 'by', textContent: '© OpenStreetMap contributors' });
  tool('close', 'Close the map', () => toggle(false)); tool('in', 'Zoom in', () => zoom(1.6)); tool('out', 'Zoom out', () => zoom(1 / 1.6)); tool('me', 'Show where I am', () => { const m = who(); view.x = m.x; view.y = m.y; view.s = Math.max(view.s, 1.4); moved(); });

  // the view: its middle in metres and its scale. The sharp picture is drawn when the map has come to rest; until then the last one is stretched
  let W = 1, H = 1, R = 1, view = null, least = .1, rest = 0, frame = 0, target = null; const sharp = document.createElement('canvas'); let at = null; const MOST = 9;
  const px = (x, y) => [(x - view.x) * view.s + W / 2, (view.y - y) * view.s + H / 2], metres = (X, Y) => [view.x + (X - W / 2) / view.s, view.y - (Y - H / 2) / view.s];
  function size() { W = el.clientWidth; H = el.clientHeight; R = Math.min(2, devicePixelRatio || 1); cv.width = sharp.width = W * R; cv.height = sharp.height = H * R; at = null; least = Math.min(W / (fx1 - fx0), H / (fy1 - fy0)) * .94; if (view) moved(); }
  function moved() { view.s = clamp(view.s, least, MOST); const w = W / 2 / view.s, h = H / 2 / view.s, keep = (v, a, b, r) => b - a < 2 * r ? (a + b) / 2 : clamp(v, a + r * .6, b - r * .6); view.x = keep(view.x, fx0, fx1, w); view.y = keep(view.y, fy0, fy1, h); frame ||= requestAnimationFrame(paint); clearTimeout(rest); rest = setTimeout(sharpen, 130); }
  function paint() {
    frame = 0; if (el.hidden) return; const k = view.s * R, [x, y] = px(fx0, fy1); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = LAND; g.fillRect(0, 0, cv.width, cv.height);
    if (!at || at.x !== view.x || at.y !== view.y || at.s !== view.s) { const [u, v] = px(bx, by); g.drawImage(wide, u * R, v * R, FAR * 2 * k, FAR * 2 * k); g.drawImage(big, x * R, y * R, big.width * k / M, big.height * k / M); }
    if (at) { const q = view.s / at.s, [X, Y] = px(at.x - W / 2 / at.s, at.y + H / 2 / at.s); g.drawImage(sharp, X * R, Y * R, W * R * q, H * R * q); }
    label(); here(who()); if (target) show(target);
  }
  function sharpen() { if (el.hidden) return; const c = sharp.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = LAND; c.fillRect(0, 0, sharp.width, sharp.height); const X = view.x - W / 2 / view.s, Y = view.y + H / 2 / view.s; around(c, X, Y, view.s * R); plan(c, X, Y, view.s * R, sharp.width, sharp.height); parts(c); names(c); at = { ...view }; frame ||= requestAnimationFrame(paint); }

  // the parts of town; they fade out as one comes nearer
  function parts(c) {
    const a = clamp((1.5 - view.s) / .5, 0, 1); if (!a) return; const f = clamp(10 + view.s * 30, 13, 30); c.save(); c.setTransform(R, 0, 0, R, 0, 0); c.font = `700 ${f}px "Avenir Next",Avenir,"Segoe UI",sans-serif`; c.letterSpacing = f * .2 + 'px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 5;
    for (const [n, x, y, sea, from] of PARTS) { if (view.s < from) continue; const p = px(x, y), t = n.toUpperCase(), h = c.measureText(t).width / 2; if (p[0] - h < 6 || p[0] + h > W - 6) continue; if (!sea) { c.globalAlpha = a * .4; c.strokeStyle = '#fff'; c.strokeText(t, ...p); } c.globalAlpha = a * (sea ? .7 : .42); c.fillStyle = sea ? '#3d7597' : '#33444c'; c.fillText(t, ...p); } c.restore();
  }
  // names along the streets, the longest streets first, none on top of another
  let streets = null; const width = {};
  function names(c) {
    if (view.s < .75) return; streets ||= city.roads.filter(r => r.n).flatMap(r => { const L = [0]; r.g.forEach((q, i) => i && L.push(L[i - 1] + Math.hypot(q[0] - r.g[i - 1][0], q[1] - r.g[i - 1][1]))); return { n: r.n, g: r.g, L, l: L.at(-1) }; }).sort((a, b) => b.l - a.l);
    c.setTransform(R, 0, 0, R, 0, 0); const f = clamp(9 + view.s * 1.2, 10, 15); c.font = `600 ${f}px "Avenir Next",Avenir,"Segoe UI",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = '#fffd'; c.fillStyle = '#4b5a60'; const taken = [], told = [];
    for (const { n, g: r, L, l } of streets) { const w = (width[n] ??= c.measureText(n).width / f) * f; if (l * view.s < w * .8) continue;
      for (let t = l / 2, k = 0; k < 7; k++, t = l * [.5, .3, .7, .15, .85, .42, .6][k]) { let i = 1; while (i < r.length - 1 && L[i] < t) i++; const [ax, ay] = r[i - 1], [bx, by] = r[i], d = L[i] - L[i - 1] || 1, u = (t - L[i - 1]) / d, [x, y] = px(ax + (bx - ax) * u, ay + (by - ay) * u); if (d * view.s < w * .45 || x < 20 || y < 12 || x > W - 20 || y > H - 12) continue;
        let a = -Math.atan2(by - ay, bx - ax); if (Math.cos(a) < 0) a += Math.PI; const o = Math.ceil(w / f / 2), box = []; for (let j = -o; j <= o; j++) box.push([x + Math.cos(a) * j * f * .9, y + Math.sin(a) * j * f * .9]); if (box.some(p => taken.some(q => Math.abs(p[0] - q[0]) < f * 1.3 && Math.abs(p[1] - q[1]) < f * 1.3)) || told.some(q => q[0] === n && Math.hypot(q[1] - x, q[2] - y) < 320)) continue;
        taken.push(...box); told.push([n, x, y]); c.save(); c.translate(x, y); c.rotate(a); c.strokeText(n, 0, 0); c.fillText(n, 0, 0); c.restore(); break; } }
  }
  // markers that would cover each other become one, with a number, under the most important of them. It depends on the scale only, so nothing changes while one drags
  let grouped = 0; function group() {
    if (grouped === view.s) return; grouped = view.s; const heads = [];
    for (const q of order) { const h = heads.find(h => Math.hypot(h.p.x - q.p.x, h.p.y - q.p.y) * view.s < 27); q.head = !h; q.more = []; if (h) h.more.push(q); else heads.push(q); }
    for (const q of pins) { const n = q.more.length; q.b.classList.toggle('many', n > 0); q.count.textContent = n ? n + 1 : ''; const t = n ? q.p.name.split(':')[0] : q.p.name; if (q.b.lastChild.textContent !== t) { q.b.lastChild.textContent = t; q.w = 0; } q.b.setAttribute('aria-label', n ? `${q.p.name} and ${n} more. Zoom in` : q.p.name); }
  }
  // a click on such a group comes near enough to tell them apart
  function press(q) { if (!q.more.length) return leave(() => visit(q.p)); const all = [q, ...q.more], x = all.map(a => a.p.x), y = all.map(a => a.p.y), mid = v => (Math.min(...v) + Math.max(...v)) / 2; let least = 1e9; for (const a of all) for (const b of all) if (a !== b) least = Math.min(least, Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y)); view.x = mid(x); view.y = mid(y); view.s = clamp(Math.min(30 / least, W * .6 / (Math.max(...x) - Math.min(...x) + 1), H * .6 / (Math.max(...y) - Math.min(...y) + 1)), view.s * 1.5, MOST); show(null); moved(); }
  // the markers, and the names of those that have room for one: the well-known ones first, the rest as one comes nearer
  function label() {
    group(); const dots = pins.map(q => px(q.p.x, q.p.y)), taken = pins.flatMap((q, i) => { const [x, y] = dots[i], r = q.p.icon === 'street' && !q.more.length ? 8 : 13; return q.head ? [[x - r, y - r, x + r, y + r]] : []; }), free = b => b[0] > 4 && b[2] < W - 4 && !taken.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]); taken.push([W - 60, 0, W, 200], [0, 0, how.offsetLeft + how.offsetWidth, how.offsetTop + how.offsetHeight]);
    for (const q of order) { const [x, y] = dots[q.i], off = !q.head || x < -20 || y < -20 || x > W + 20 || y > H + 20; q.b.style.transform = `translate(${x}px,${y}px)`; q.b.style.visibility = off ? 'hidden' : ''; if (off) { q.b.classList.remove('told'); continue; } q.w ||= q.b.lastChild.offsetWidth; const r = [x + 13, y - 9, x + 17 + q.w, y + 9], l = [x - 17 - q.w, y - 9, x - 13, y + 9], now = view.s >= [0, 0, .55, .95][q.p.rank], right = now && free(r), left = now && !right && free(l); q.b.classList.toggle('told', right || left); q.b.classList.toggle('left', left || !right && x > W - q.w - 34); if (right || left) taken.push(right ? r : l); }
  }
  function here(m) { const [x, y] = px(m.x, m.y); mark.style.transform = `translate(${x}px,${y}px) rotate(${-m.h}rad)`; }
  const VERB = { drive: 'drive', walk: 'walk', fly: 'fly' }, tell = () => { const f = matchMedia('(pointer:coarse)').matches || document.body.classList.contains('touch'); how.textContent = `${f ? 'Tap' : 'Click'} a street or a marker to ${VERB[mode()]} there. ${f ? 'Pinch' : 'Scroll'} to zoom, drag to move.`; };
  function show(t) { target = t; aim.hidden = !t; el.classList.toggle('aim', !!t); if (!t) return; const [x, y] = px(t[0], t[1]); aim.style.transform = `translate(${x}px,${y}px)`; aimed.textContent = t[4] || 'Unnamed road'; aim.classList.toggle('left', x > W - 240); }
  // the street under the pointer, if one is near enough to be meant
  const find = (X, Y) => { const [x, y] = metres(X, Y), t = goal(x, y); return t && Math.hypot(t[0] - x, t[1] - y) * view.s < Math.max(28, 14 * view.s) ? t : null; };
  function zoom(k, X = W / 2, Y = H / 2) { const [x, y] = metres(X, Y); view.s = clamp(view.s * k, least, MOST); view.x = x - (X - W / 2) / view.s; view.y = y + (Y - H / 2) / view.s; show(null); moved(); }

  // ---------- mouse, touch and keys ----------
  const down = new Map(); let far = 0; const spot = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener('pointerdown', e => { if (e.button) return; if (!down.size) far = 0; down.set(e.pointerId, spot(e)); if (down.size > 1) far = 99; try { cv.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } });
  cv.addEventListener('pointermove', e => { const p = spot(e), was = down.get(e.pointerId); if (!was) { if (e.pointerType !== 'touch') show(find(...p)); return; }
    const other = [...down].find(([id]) => id !== e.pointerId)?.[1], dx = p[0] - was[0], dy = p[1] - was[1]; far += Math.hypot(dx, dy); if (far < 6) { return; } down.set(e.pointerId, p); el.classList.add('drag'); show(null);
    if (other) { const a = Math.hypot(was[0] - other[0], was[1] - other[1]) || 1, b = Math.hypot(p[0] - other[0], p[1] - other[1]) || 1; view.x -= dx / 2 / view.s; view.y += dy / 2 / view.s; zoom(b / a, (p[0] + other[0]) / 2, (p[1] + other[1]) / 2); } else { view.x -= dx / view.s; view.y += dy / view.s; moved(); } });
  const up = e => { if (!down.delete(e.pointerId)) return; if (!down.size) el.classList.remove('drag'); if (e.type !== 'pointerup' || far >= 6 || down.size) return; const t = find(...spot(e)); if (t) leave(() => go(t)); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { if (!down.size) show(null); });
  el.addEventListener('wheel', e => { e.preventDefault(); const b = el.getBoundingClientRect(), d = e.deltaY * [1, 16, 400][e.deltaMode]; zoom(Math.exp(-clamp(d, -160, 160) * (e.ctrlKey ? .01 : .0022)), e.clientX - b.left, e.clientY - b.top); }, { passive: false });
  // while the map is open the driving keys move it instead; the others do what they always do
  addEventListener('keydown', e => { if (el.hidden || document.querySelector('#report[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code, step = 90 / view.s, by = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] }[c]; if (by) { view.x += by[0] * step; view.y += by[1] * step; show(null); moved(); e.preventDefault(); } else if (/^(Equal|NumpadAdd|Minus|NumpadSubtract)$/.test(c) || /^[+-]$/.test(e.key)) zoom(e.key === '-' || c === 'NumpadSubtract' ? 1 / 1.35 : 1.35); else if (c === 'Escape') toggle(false); else if (!/^(Space|KeyQ|KeyR|KeyC|KeyH)$/.test(c)) { if (/^Digit[1-9]$/.test(c)) toggle(false); return; } e.stopPropagation(); }, true);
  addEventListener('resize', () => { if (!el.hidden) size(); });

  function leave(then) { toggle(false); then(); }
  function toggle(on = el.hidden) {
    if (on === !el.hidden) return; el.hidden = !on; document.body.classList.toggle('map-open', on); if (!on) { if (el.contains(document.activeElement)) document.activeElement.blur(); down.clear(); el.classList.remove('drag'); show(null); clearTimeout(rest); return; }
    size(); const m = who(); if (!view || Math.abs(m.x - view.x) * view.s > W * .45 || Math.abs(m.y - view.y) * view.s > H * .45) view = { x: (fx0 + fx1) / 2, y: (fy0 + fy1) / 2, s: least }; tell(); moved(); clearTimeout(rest); sharpen(); el.focus({ preventScroll: true });
  }
  return { toggle, corner, tell, get open() { return !el.hidden; } };
}
