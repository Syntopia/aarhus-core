// Driving, walking and flying with the fingers: a steering wheel or a stick on the left, pedals or buttons on the right, and a drag on the picture to look round.
// Everything becomes the same key codes as on a keyboard (`pad`, 0 to 1), so the rest of the game does not know the difference.
// Shown on a phone or tablet, and on other computers from the first touch until a key is pressed.
// On the screen there is only what one drives, walks or flies with, the speed and one button; the rest is in the menu behind it.
export const TOUCH_HELP = {
  drive: [['Swipe', 'left or right, on the wheel or the picture, to steer. The wheel stays where you leave it'], ['Tap twice', 'on the wheel to straighten it'], ['Pedals', 'gas, and brake or reverse'], ['Door', 'get out, once the car stands still'], ['Menu', 'camera, back to the road, map and more']],
  walk: [['Stick', 'walk, all the way to run'], ['Drag', 'on the picture to look around'], ['Door', 'into the car beside you'], ['Menu', 'Drive takes you to your own car']],
  fly: [['Stick', 'fly where you look, all the way for speed'], ['Drag', 'on the picture to look around'], ['Up, down', 'hold']],
};
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, UP = 'M6 15l6-6 6 6', DOWN = 'M6 9l6 6 6-6', EYE = 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6';
// [class, name, what it shows, modes (and `blue`: only with blue lights, `door`: only when it can be used), key held down, or key pressed once]
const BUTTONS = [
  ['small', 'Siren and blue lights', icon('M7 18v-6a5 5 0 0 1 10 0v6M4 18h16M12 2v2M4 5l1.5 1.5M20 5l-1.5 1.5'), 'drive blue', 0, 'KeyQ'],
  ['small', 'Get out', icon('M13 4H5v16h8M10 12h10M16 8l4 4-4 4'), 'drive door', 0, 'KeyE'],
  ['small', 'Get into the car', icon('M11 4h8v16h-8M4 12h10M10 8l4 4-4 4'), 'walk door', 0, 'KeyE'],
  ['pedal brake', 'Brake and reverse', icon(DOWN), 'drive', 'KeyS'], ['pedal', 'Gas', icon(UP), 'drive', 'KeyW'],
  ['pedal brake', 'Jump', icon(UP), 'walk', 'Space'],
  ['pedal brake', 'Down', icon(DOWN), 'fly', 'KeyQ'], ['pedal brake', 'Up', icon(UP), 'fly', 'Space'],
  ['round', 'Previous chapter', icon('M17 6l-8 6 8 6zM7 6v12'), 'tour', 0, 'ArrowLeft'], ['round', 'Pause or go on', icon('M8 6v12M16 6v12'), 'tour', 0, 'Space'], ['round', 'Next chapter', icon('M7 6l8 6-8 6zM17 6v12'), 'tour', 0, 'ArrowRight'], ['round', 'Stop the tour', icon('M7 7l10 10M17 7L7 17'), 'tour', 0, 'Escape'],
];
// the menu: [name, icon (or the button of the ordinary menu that lends its own), what it presses: that button or a key, 1 if the menu stays open, so that one can press again]
const MENU = [
  ['Map', icon('M9 4L3 6.500v13L9 17l6 3 6-2.500v-13L15 7zM9 4v13M15 7v13'), '[data-map]'], ['Tour', icon('M4 6h11v12H4zM15 10l5-3v10l-5-3'), '[data-tour]'], ['Camera', icon(EYE), 'KeyC', 1], ['Back to road', icon('M5 5v5h5M5 10a8 8 0 1 1-1 5'), 'KeyR'],
  ['Drive', icon('M4 16v-4l2-5h12l2 5v4zM4 12h16M6 16v2.500M18 16v2.500'), '[data-mode=drive]'], ['Walk', icon('M13 3.500v.1M12 8l-1 6 3 3 1 4M11 14l-3 7M12 8l-4 2-1 3M12 8l3 3 3 .5'), '[data-mode=walk]'], ['Fly', icon('M3 11l18-7-7 17-3-7z'), '[data-mode=fly]'], ['Sound', '', '[data-do=sound]', 1],
  ['Time', '', '[data-do=time]', 1], ['Weather', '', '[data-do=weather]', 1], ['Help', '', '[data-do=help]'], ['Full screen', '', '[data-do=full]'],
];
// The steering wheel. A finger turns it by moving sideways, as far as it likes and in as many goes as it likes, and it stays where it is left. This many points of the screen from straight ahead to full lock, the turn of the wheel then, and how close to the middle it counts as straight
const TRAVEL = 280, TURN = 150, STRAIGHT = .035;
export const turned = (at, dx) => Math.max(-1, Math.min(1, at + dx / TRAVEL));
// what the car is told: gentle round the middle, where one only keeps to one's lane
export const lock = at => { const a = Math.abs(at); return a < STRAIGHT ? 0 : Math.sign(at) * ((a - STRAIGHT) / (1 - STRAIGHT)) ** 1.3; };
const RIM = '<svg viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="56"/><path d="M12 62c18-6 30-8 40-8h28c10 0 22 2 40 8M66 84v38M52 54c-2 18 4 30 14 30s16-12 14-30"/><path class="top" d="M58 10.600a56 56 0 0 1 16 0"/></svg>';
const CSS = `canvas{touch-action:none}html{touch-action:manipulation}#touch,#more,#sheet,#told{display:none}body.touch :is(#fps,#panel,#graph,#map,#modes,#tools){display:none!important}body.touch{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
body.touch #touch{display:block;position:fixed;left:0;right:0;bottom:0;height:0;z-index:2}body:is(.map-open,.panel-open) :is(#touch,#more,#sheet){display:none!important}
#stick{position:absolute;left:18px;bottom:36px;width:132px;height:132px;border-radius:50%;background:#15262c80;box-shadow:inset 0 0 0 2px #fff6;touch-action:none}#stick i{position:absolute;left:38px;top:38px;width:56px;height:56px;border-radius:50%;background:#ffffffd0;box-shadow:0 2px 8px #0006}body.touring #stick{display:none}#touch #stick svg{display:none;width:100%;height:100%;fill:none;stroke:#fff;opacity:.82;stroke-width:11;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}#stick .top{stroke:#e2543c}#stick.wheel{background:none;box-shadow:none}#stick.wheel i{display:none}#touch #stick.wheel svg{display:block;filter:drop-shadow(0 1px 4px #000a)}
#pads{position:absolute;right:18px;bottom:36px;max-width:calc(100vw - 180px);display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:flex-end;gap:12px}#pads div{display:flex;align-items:flex-end;gap:12px}:is(#touch,#sheet) button{display:grid}:is(#touch,#sheet) button,#more{place-items:center;box-sizing:border-box;padding:0;border:0;color:#fff;font:600 12px/1.15 inherit;font-family:inherit;background:#15262c80;box-shadow:inset 0 0 0 2px #fff6;touch-action:manipulation}#touch button{touch-action:none}:is(#touch,#sheet) button[hidden]{display:none}#touch button.on{background:#ffffffd0;color:#15262c}:is(#touch,#sheet) button:focus-visible,#more:focus-visible{outline:2px solid #fff;outline-offset:2px}:is(#touch,#more,#sheet) svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
#touch .small,#touch .round{width:48px;height:48px;border-radius:50%}#touch .pedal{width:78px;height:104px;border-radius:16px}#touch .brake{height:78px}
body.touring #pads{right:0;left:0;max-width:none;justify-content:center;bottom:30px;transition:opacity .9s}body.touring:not(.tourhelp) #pads{opacity:0;pointer-events:none}body.touch #tour{bottom:84px}body.touch #take{bottom:76px}body.touch #tour span{display:none}
body.touch:not(.touring) button#more{display:grid;position:fixed;right:14px;top:14px;width:48px;height:48px;border-radius:12px;background:#15262cd0;z-index:5}
body.touch:not(.touring) #sheet:not([hidden]){display:grid;position:fixed;right:14px;top:70px;width:min(400px,calc(100vw - 28px));max-height:calc(100vh - 84px);overflow:auto;box-sizing:border-box;padding:10px;gap:8px;grid-template-columns:repeat(4,minmax(0,1fr));background:#15262cf2;border-radius:12px;z-index:5}
#sheet button{min-height:80px;align-content:center;gap:5px;border-radius:8px;background:#2c4049;box-shadow:none;text-align:center;overflow-wrap:anywhere}#sheet button[aria-pressed=true]{background:#fff;color:#15262c}#sheet small{display:block;font-size:11px;font-weight:500;opacity:.8}#sheet .off .on,#sheet :not(.off)>svg>.no{display:none}
body.touch #chart{inset:10px}body.touch #keys{top:70px;right:14px;max-width:calc(100vw - 28px);max-height:calc(100vh - 84px);pointer-events:auto;touch-action:pan-y}body.touch #keys dl+dl{display:none}body.touch #keys dl{grid-template-columns:72px 1fr}body.touch #told{display:block;width:100%;margin-top:12px;padding:12px;border:0;border-radius:8px;background:#2c4049;color:#fff;font:600 13px/1.2 inherit;font-family:inherit}
body.touch #speed{left:18px;right:auto;top:18px;bottom:auto;font-size:32px;text-align:left}body.touch #speed small{display:inline;font-size:13px;margin:0 0 0 5px}body.touch #street{bottom:30px;font-size:14px}body.touch #credit{left:12px;right:12px;text-align:center;font-size:min(9px,(100vw - 28px)/87);bottom:3px}
@media(max-width:700px){body.touch #street{top:auto;bottom:212px}body.touch #take{bottom:256px}body.touch #credit{font-size:9px}}`;

export const onPhone = () => matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900;
// phones and every tablet, also a large iPad or one with a keyboard (it says it is a Mac with a mouse): little memory, so the game keeps to light settings
export const small = () => onPhone() || navigator.maxTouchPoints > 1 && (matchMedia('(pointer:coarse)').matches || /Mac/.test(navigator.platform));

export function touch({ canvas, walker, mode, touring, wake, changed, blue, door }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const box = Object.assign(document.createElement('div'), { id: 'touch' }), stick = Object.assign(document.createElement('div'), { id: 'stick' }), knob = document.createElement('i'), pads = Object.assign(document.createElement('div'), { id: 'pads' }), rows = [document.createElement('div'), document.createElement('div')]; pads.append(...rows); stick.append(knob); box.append(stick, pads); document.body.append(box);
  stick.insertAdjacentHTML('beforeend', RIM); const rim = stick.querySelector('svg'), pad = {}, press = code => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code, bubbles: true })); };
  const show = on => { if (document.body.classList.contains('touch') === on) return; document.body.classList.toggle('touch', on); shut(); if (!on) free(); changed(); };

  // ---------- the wheel ----------
  let at = 0, hand = null, x0 = 0, tap = 0, far = 0; const steer = v => { at = v; const l = lock(at); rim.style.transform = `rotate(${at * TURN}deg)`; pad.KeyA = Math.max(0, -l); pad.KeyD = Math.max(0, l); };
  // one finger at a time, on the wheel or anywhere on the picture
  const grab = e => { if (hand !== null) return; hand = e.pointerId; x0 = e.clientX; far = 0; }, pull = e => { if (e.pointerId !== hand) return; const dx = e.clientX - x0; x0 = e.clientX; far += Math.abs(dx); steer(turned(at, dx)); };
  const leave = e => { if (e.pointerId !== hand) return; hand = null; if (Math.abs(at) < STRAIGHT) steer(0); if (e.type === 'pointerup' && e.currentTarget === stick && far < 8) { if (e.timeStamp - tap < 350) steer(0); tap = e.timeStamp; } };
  const driving = () => mode() === 'drive' && !touring(), hold = (el, id) => { try { el.setPointerCapture(id); } catch { /* the finger is already gone */ } };
  for (const el of [stick, canvas]) { el.addEventListener('pointerdown', e => { if (!driving() || el === canvas && e.pointerType !== 'touch') return; grab(e); if (hand === e.pointerId) hold(el, hand); }); el.addEventListener('pointermove', pull); for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, leave); }

  // ---------- the stick ----------
  let held = null, from = null; const R = 46;
  const tilt = (x, y) => { let dx = x, dy = y; const l = Math.hypot(dx, dy), rim = l > R * 1.12; if (l > R) { dx *= R / l; dy *= R / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; const ease = v => { const a = Math.max(0, Math.abs(v) / R - .14) / .86; return Math.sign(v) * a ** 1.35; }, X = ease(dx), Y = ease(dy); pad.KeyA = Math.max(0, -X); pad.KeyD = Math.max(0, X); pad.KeyW = Math.max(0, -Y); pad.KeyS = Math.max(0, Y); pad.ShiftLeft = rim ? 1 : 0; };
  const move = e => { if (e.pointerId === held) tilt(e.clientX - from[0], e.clientY - from[1]); }, drop = e => { if (e && e.pointerId !== held) return; held = null; tilt(0, 0); pad.ShiftLeft = 0; };
  stick.addEventListener('pointerdown', e => { if (held !== null || driving()) return; held = e.pointerId; const b = stick.getBoundingClientRect(); from = [b.left + b.width / 2, b.top + b.height / 2]; try { stick.setPointerCapture(held); } catch { /* the finger is already gone */ } move(e); });
  stick.addEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(t, drop);

  // ---------- pedals and buttons ----------
  const all = BUTTONS.map(([cls, name, inner, modes, hold, once]) => { const b = document.createElement('button'); b.className = cls; b.innerHTML = inner; b.setAttribute('aria-label', name); b.type = 'button'; rows[/pedal/.test(cls) ? 1 : 0].append(b);
    if (once) b.onclick = () => { b.blur(); press(once); };
    else { const set = on => { b.classList.toggle('on', on); pad[hold] = on ? 1 : 0; }; b.off = () => set(false); b.addEventListener('pointerdown', e => { try { b.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ } set(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, b.off); }
    b.addEventListener('contextmenu', e => e.preventDefault()); return [b, modes.split(' ')]; });
  const free = () => { held = hand = null; tilt(0, 0); steer(0); for (const [b] of all) b.off?.(); for (const k in pad) pad[k] = 0; };

  // ---------- the menu ----------
  const $ = q => document.querySelector(q), more = Object.assign(document.createElement('button'), { id: 'more', type: 'button' }), sheet = Object.assign(document.createElement('div'), { id: 'sheet', hidden: true }), told = Object.assign(document.createElement('button'), { id: 'told', type: 'button', textContent: 'Report a bug' });
  sheet.setAttribute('role', 'group'); sheet.setAttribute('aria-label', 'Menu'); more.setAttribute('aria-controls', 'sheet'); $('#keys').append(told); told.onclick = () => { shut(); $('#tools [data-do=report]').click(); };
  const tiles = MENU.map(([name, pic, does, stay]) => { const b = document.createElement('button'), from = does[0] === '[' && $(`:is(#modes,#tools) ${does}`); b.type = 'button'; b.innerHTML = (pic || from.innerHTML) + `<span>${name}<small></small></span>`; b.onclick = () => { b.blur(); if (!stay) shut(); from ? from.click() : press(does); dress(); }; sheet.append(b); return [b, name, from, does]; });
  // how things stand: the mode one is in, the hour, the weather, whether the sound is on
  const dress = () => { const open = !sheet.hidden || !$('#keys').hidden; more.innerHTML = icon(open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'); more.setAttribute('aria-label', open ? 'Close' : 'Menu'); more.setAttribute('aria-expanded', open); const sky = $('#sky').textContent.split(', '), hour = sky.pop(), big = t => t[0]?.toUpperCase() + t.slice(1);
    for (const [b, name, from, does] of tiles) { if (/data-mode/.test(does)) b.setAttribute('aria-pressed', does.includes(mode())); if (name === 'Camera') b.hidden = mode() !== 'drive'; if (name === 'Full screen') b.hidden = from.hidden; b.classList.toggle('off', !!from && from.classList.contains('off')); b.querySelector('small').textContent = name === 'Time' ? big(hour) : name === 'Weather' ? big(sky.join(', ')) : ''; } };
  const shut = () => { sheet.hidden = true; if (!$('#keys').hidden) $('#tools [data-do=help]').click(); dress(); };
  more.onclick = () => { more.blur(); if (more.getAttribute('aria-expanded') === 'true') return shut(); free(); sheet.hidden = false; dress(); }; document.body.append(more, sheet);
  canvas.addEventListener('pointerdown', () => { if (more.getAttribute('aria-expanded') === 'true') shut(); });

  // ---------- looking round ----------
  let eye = null, last = null;
  canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; if (touring()) { dispatchEvent(new MouseEvent('mousemove')); return; } /* a tap brings the buttons back */ if (eye === null) { eye = e.pointerId; last = [e.clientX, e.clientY]; try { canvas.setPointerCapture(eye); } catch { /* the finger is already gone */ } } });
  canvas.addEventListener('pointermove', e => { if (e.pointerId !== eye) return; const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY]; if (mode() === 'drive' || touring()) return; const p = walker.p; p.h -= dx * .0052; p.tilt = Math.max(-1.5, Math.min(1.5, p.tilt - dy * .0042)); });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { if (e.pointerId === eye) eye = null; });

  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') show(true); }, true);
  addEventListener('pointerup', e => { if (e.pointerType === 'touch') wake(); }); // phones only allow sound once the finger is lifted
  addEventListener('keydown', e => { if (e.isTrusted && !onPhone()) show(false); }); addEventListener('blur', free);
  return { pad, free, straight: () => steer(0), sync() { const m = touring() ? 'tour' : mode(), near = door(); stick.classList.toggle('wheel', m === 'drive'); for (const [b, l] of all) { const no = !l.includes(m) || l.includes('blue') && !blue() || l.includes('door') && !near; if (b.hidden !== no) { b.hidden = no; if (no) b.off?.(); } } if (!sheet.hidden || !$('#keys').hidden) dress(); }, start() { if (onPhone()) show(true); }, get on() { return document.body.classList.contains('touch'); } };
}
