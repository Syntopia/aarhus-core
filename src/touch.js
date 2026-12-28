// Driving, walking and flying with the fingers: a stick on the left, pedals or buttons on the right, and a drag on the picture to look round.
// Everything becomes the same key codes as on a keyboard (`pad`, 0 to 1), so the rest of the game does not know the difference.
// Shown on a phone or tablet, and on other computers from the first touch until a key is pressed.
export const TOUCH_HELP = {
  drive: [['Stick', 'steer'], ['Pedals', 'gas, and brake or reverse'], ['P', 'handbrake, hold'], ['Eye', 'camera'], ['Arrow', 'back to the road, car mended'], ['Door', 'get out']],
  walk: [['Stick', 'walk, all the way to run'], ['Drag', 'on the picture to look around'], ['Door', 'into the car beside you, or your own'], ['Arrow', 'back to the street']],
  fly: [['Stick', 'fly where you look, all the way for speed'], ['Drag', 'on the picture to look around'], ['Up, down', 'hold']],
};
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, UP = 'M6 15l6-6 6 6', DOWN = 'M6 9l6 6 6-6';
// [class, name, what it shows, modes, key held down, or key pressed once]
const BUTTONS = [
  ['small', 'Camera', icon('M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6'), 'drive', 0, 'KeyC'],
  ['small', 'Back to the road', icon('M5 5v5h5M5 10a8 8 0 1 1-1 5'), 'drive walk', 0, 'KeyR'],
  ['small', 'Handbrake', 'P', 'drive', 'Space'],
  ['small', 'Siren and blue lights', icon('M7 18v-6a5 5 0 0 1 10 0v6M4 18h16M12 2v2M4 5l1.5 1.5M20 5l-1.5 1.5'), 'drive blue', 0, 'KeyQ'],
  ['small', 'Get out', icon('M13 4H5v16h8M10 12h10M16 8l4 4-4 4'), 'drive', 0, 'KeyE'],
  ['small', 'Get into the car beside you, or your own', icon('M11 4h8v16h-8M4 12h10M10 8l4 4-4 4'), 'walk', 0, 'KeyE'],
  ['pedal brake', 'Brake and reverse', icon(DOWN), 'drive', 'KeyS'], ['pedal', 'Gas', icon(UP), 'drive', 'KeyW'],
  ['pedal', 'Jump', icon(UP), 'walk', 'Space'],
  ['pedal brake', 'Down', icon(DOWN), 'fly', 'KeyQ'], ['pedal brake', 'Up', icon(UP), 'fly', 'Space'],
  ['round', 'Previous chapter', icon('M17 6l-8 6 8 6zM7 6v12'), 'tour', 0, 'ArrowLeft'], ['round', 'Pause or go on', icon('M8 6v12M16 6v12'), 'tour', 0, 'Space'], ['round', 'Next chapter', icon('M7 6l8 6-8 6zM17 6v12'), 'tour', 0, 'ArrowRight'], ['round', 'Stop the tour', icon('M7 7l10 10M17 7L7 17'), 'tour', 0, 'Escape'],
];
const CSS = `canvas{touch-action:none}html{touch-action:manipulation}#touch,#tools :is([data-do=time],[data-do=weather]){display:none}body.touch :is(#fps,#panel,#graph,[data-do=fps],[data-do=graphics]){display:none!important}body.touch{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
body.touch #touch{display:block;position:fixed;left:0;right:0;bottom:0;height:0;z-index:2}body:is(.map-open,.panel-open) #touch{display:none!important}
#stick{position:absolute;left:18px;bottom:36px;width:132px;height:132px;border-radius:50%;background:#15262c80;box-shadow:inset 0 0 0 2px #fff6;touch-action:none}#stick i{position:absolute;left:38px;top:38px;width:56px;height:56px;border-radius:50%;background:#ffffffd0;box-shadow:0 2px 8px #0006}body.touring #stick{display:none}
#pads{position:absolute;right:18px;bottom:36px;width:176px;display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:flex-end;gap:12px}#touch button{display:grid;place-items:center;box-sizing:border-box;padding:0;border:0;color:#fff;font:700 19px/1 inherit;font-family:inherit;background:#15262c80;box-shadow:inset 0 0 0 2px #fff6;touch-action:none}#touch button[hidden]{display:none}#touch button.on{background:#ffffffd0;color:#15262c}#touch button:focus-visible{outline:2px solid #fff;outline-offset:2px}#touch svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
#touch .small,#touch .round{width:48px;height:48px;border-radius:50%}#touch .pedal{width:78px;height:104px;border-radius:16px}#touch .brake{width:78px;height:78px}
body.touring #pads{right:0;left:0;width:auto;justify-content:center;bottom:30px;transition:opacity .9s}body.touring:not(.tourhelp) #pads{opacity:0;pointer-events:none}body.touch #tour{bottom:84px}body.touch #take{bottom:300px}body.touch #tour span{display:none}
#hud #tools button:is([data-do=time],[data-do=weather]){display:none}body.touch #hud #tools button{width:42px;height:40px}body.touch #hud #tools button:is([data-do=time],[data-do=weather]){display:grid}body.touch #hud #modes button{padding:12px}
body.touch #tools{top:8px;right:8px}body.touch #modes{top:8px}body.touch #keys{top:62px;right:8px;max-width:calc(100vw - 16px);max-height:calc(100vh - 74px)}body.touch #keys dl+dl{display:none}body.touch #keys dl{grid-template-columns:72px 1fr}
body.touch #map{left:10px;top:10px;bottom:auto;width:96px;height:96px}body.touch #speed{right:16px;top:62px;bottom:auto;font-size:40px}body.touch #speed small{font-size:12px;margin-top:4px}body.touch #street{bottom:30px;font-size:14px}body.touch #credit{left:176px;right:216px;text-align:center;font-size:8px;bottom:3px}
@media(max-width:700px){body.touch #modes{top:60px}body.touch #map{top:114px}body.touch #street{left:118px;top:114px;bottom:auto;transform:none}body.touch #speed{top:152px}body.touch #keys{top:114px;max-height:calc(100vh - 126px)}body.touch #credit{left:12px;right:12px}}`;

export const onPhone = () => matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900;
// phones and every tablet, also a large iPad or one with a keyboard (it says it is a Mac with a mouse): little memory, so the game keeps to light settings
export const small = () => onPhone() || navigator.maxTouchPoints > 1 && (matchMedia('(pointer:coarse)').matches || /Mac/.test(navigator.platform));

export function touch({ canvas, walker, mode, touring, wake, changed, blue }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const box = Object.assign(document.createElement('div'), { id: 'touch' }), stick = Object.assign(document.createElement('div'), { id: 'stick' }), knob = document.createElement('i'), pads = Object.assign(document.createElement('div'), { id: 'pads' }); stick.append(knob); box.append(stick, pads); document.body.append(box);
  const pad = {}, press = code => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code, bubbles: true })); };
  const show = on => { if (document.body.classList.contains('touch') === on) return; document.body.classList.toggle('touch', on); if (!on) free(); changed(); };

  // ---------- the stick ----------
  let held = null, from = null; const R = 46;
  const tilt = (x, y) => { let dx = x, dy = y; const l = Math.hypot(dx, dy), rim = l > R * 1.12; if (l > R) { dx *= R / l; dy *= R / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; const ease = v => { const a = Math.max(0, Math.abs(v) / R - .14) / .86; return Math.sign(v) * a ** 1.35; }, X = ease(dx), Y = ease(dy), drive = mode() === 'drive'; pad.KeyA = Math.max(0, -X); pad.KeyD = Math.max(0, X); if (drive) return; pad.KeyW = Math.max(0, -Y); pad.KeyS = Math.max(0, Y); pad.ShiftLeft = rim ? 1 : 0; };
  const move = e => { if (e.pointerId === held) tilt(e.clientX - from[0], e.clientY - from[1]); }, drop = e => { if (e && e.pointerId !== held) return; held = null; tilt(0, 0); pad.ShiftLeft = 0; };
  stick.addEventListener('pointerdown', e => { if (held !== null) return; held = e.pointerId; const b = stick.getBoundingClientRect(); from = [b.left + b.width / 2, b.top + b.height / 2]; try { stick.setPointerCapture(held); } catch { /* the finger is already gone */ } move(e); });
  stick.addEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(t, drop);

  // ---------- pedals and buttons ----------
  const all = BUTTONS.map(([cls, name, inner, modes, hold, once]) => { const b = document.createElement('button'); b.className = cls; b.innerHTML = inner; b.setAttribute('aria-label', name); b.type = 'button'; pads.append(b);
    if (once) b.onclick = () => { b.blur(); press(once); };
    else { const set = on => { b.classList.toggle('on', on); pad[hold] = on ? 1 : 0; }; b.off = () => set(false); b.addEventListener('pointerdown', e => { try { b.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ } set(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, b.off); }
    b.addEventListener('contextmenu', e => e.preventDefault()); return [b, modes.split(' ')]; });
  const free = () => { held = null; tilt(0, 0); for (const [b] of all) b.off?.(); for (const k in pad) pad[k] = 0; };

  // ---------- looking round ----------
  let eye = null, last = null;
  canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; if (touring()) { dispatchEvent(new MouseEvent('mousemove')); return; } /* a tap brings the buttons back */ if (eye === null) { eye = e.pointerId; last = [e.clientX, e.clientY]; try { canvas.setPointerCapture(eye); } catch { /* the finger is already gone */ } } });
  canvas.addEventListener('pointermove', e => { if (e.pointerId !== eye) return; const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY]; if (mode() === 'drive' || touring()) return; const p = walker.p; p.h -= dx * .0052; p.tilt = Math.max(-1.5, Math.min(1.5, p.tilt - dy * .0042)); });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { if (e.pointerId === eye) eye = null; });

  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') show(true); }, true);
  addEventListener('pointerup', e => { if (e.pointerType === 'touch') wake(); }); // phones only allow sound once the finger is lifted
  addEventListener('keydown', e => { if (e.isTrusted && !onPhone()) show(false); }); addEventListener('blur', free);
  return { pad, free, sync() { const m = touring() ? 'tour' : mode(); for (const [b, l] of all) b.hidden = !l.includes(m) || l.includes('blue') && !blue(); }, start() { if (onPhone()) show(true); }, get on() { return document.body.classList.contains('touch'); } };
}
