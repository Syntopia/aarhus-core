// The flythrough: one unbroken shot from ARoS, down the river, under Dokk1 and out over the harbour to Lighthouse, while the sky goes from grey day through rain and night to sunrise.
// The whole flight is worked out once, as a list of positions and directions at even steps of time, so it is the same every time and can be checked point by point (track, below).
import * as THREE from 'three';
import { isUnder, SOFFIT } from './dokk-plan.js';
// [x, y, height, speed in m/s, what to look at (x, y, height; nothing = where it is going), chapter name, sky [time, weather] reached here]
// time: 0 day, 1 evening, 2 night, 3 sunrise. weather: 0 overcast, 1 rain, 2 clear, 3 clear with wet roads. A sky without change is written twice, so that it holds. A number says how far on the way to the next sky it is here
const AROS = [-513, -233, 44], HALL = [-553, -333, 10], TOWN = [-279, -459, 46], CHURCH = [158, 111, 40], STAGE = [220, -11, 16], TALL = [1514, 1068, 95];
export const ROUTE = [
  [-700, -90, 82, 20.8, AROS, 'ARoS', [0, 0]], [-625, -120, 70, 22.1, AROS], [-535, -140, 60, 22.1, AROS, , [0, 0]], [-450, -195, 52, 22.1, AROS], [-425, -290, 40, 22.1, AROS], [-445, -375, 26, 20.8, HALL, 'Musikhuset'], [-420, -440, 32, 22.1, [-545, -345, 8], , [0, 2]],
  [-350, -495, 50, 23.4, TOWN, 'Rådhuset'], [-262, -520, 60, 23.4, TOWN], [-212, -460, 60, 24.7, TOWN, , [0, 2]], [-235, -350, 52, 29.9], [-315, -200, 42, 32.5], [-385, -110, 32, 27.3],
  [-372, -58, 27, 20.2, , 'Åen'], [-335, -32, 22, 20.2, , , [0, 0]], [-262, -5, 17, 20.2], [-212, 13, 8.5, 19, , , [0, 1]], [-150, 43, 8, 15.7, [-54, 126, 12]], [-104, 61, 9, 13.4, [-54, 126, 12], 'Magasin'], [-45, 78, 13, 14.6], [10, 88, 26, 17.9, CHURCH, , [0, 1]],
  [60, 130, 46, 18, CHURCH, 'Domkirken'], [90, 185, 60, 18, CHURCH], [165, 205, 66, 18, CHURCH, , [1, 3]], [240, 160, 60, 19.3, CHURCH], [262, 80, 48, 19.3, STAGE, 'Aarhus Teater'], [225, -30, 40, 21.8], [186, -100, 24, 21.3, , , [1, 3]],
  [194, -138, 13, 24.6, , 'Åens udløb'], [240, -188, 9.5, 28], [280, -243, 8.5, 28], [312, -292, 8, 25.8], [345, -352, 9, 21.3], [381, -392, 10, 16.8, , , [1, 3]],
  [414, -362, 3.4, 14.6, , 'Dokk1'], [410, -312, 3, 15.7], [403.9, -290.6, 3, 16.8], [395.7, -261.8, 3, 17.9], [387.5, -233.1, 3, 20.2], [387.3, -213, 4, 23.5, , , .5], [396, -190, 7.5, 26], [406, -158, 16, 30.2],
  [450, -20, 30, 40.3, , 'Havnen'], [540, 190, 42, 51.5], [650, 400, 24, 56], [790, 470, 14, 56], [950, 530, 18, 51.5], [1120, 600, 9, 42.6, [1308, 720, 20], , [2, 3]],
  [1250, 645, 15, 29.1, [1300, 740, 24], 'Badehusene'], [1345, 690, 26, 25.8, [1316, 735, 34], 'AARhus'], [1385, 800, 34, 24.4, [1316, 800, 34]], [1425, 900, 40, 23.2, [1400, 1000, 24], 'Isbjerget'], [1490, 960, 58, 21.8, [1420, 1010, 26], , [2, 3]],
  [1575, 1010, 92, 20.6, TALL, 'Lighthouse'], [1605, 1090, 130, 20.6, TALL], [1555, 1160, 165, 15.7, TALL], [1480, 1160, 186, 10.1, [900, 620, 0], , [3, 2]], [1440, 1130, 192, 4.5, [700, 480, 0]], [1425, 1118, 193, 1.7, [640, 430, 0], , [3, 2]],
];
const STEP = .05, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), soft = t => t * t * (3 - 2 * t), G = 9.81;
// a curve through the points that never loops or overshoots (centripetal Catmull-Rom)
const curve = (P, i, t) => { const L = P.length, g = k => k < 0 ? P[0].map((v, j) => 2 * v - P[1][j]) : k >= L ? P[L - 1].map((v, j) => 2 * v - P[L - 2][j]) : P[k], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], far = (m, n) => Math.max(.001, Math.hypot(m[0] - n[0], m[1] - n[1], m[2] - n[2]) ** .5), t1 = far(a, b), t2 = t1 + far(b, c), t3 = t2 + far(c, d), u = t1 + (t2 - t1) * t, mix = (p, q, s, e) => p.map((v, k) => (v * (e - u) + q[k] * (u - s)) / (e - s)), A = mix(a, b, 0, t1), B = mix(b, c, t1, t2), C = mix(c, d, t2, t3); return mix(mix(A, B, 0, t2), mix(B, C, t1, t3), t1, t2); };
// a running mean three times over: close to a bell curve, and quick
const smooth = (a, r) => { for (let k = 0; k < 3; k++) { const s = new Float64Array(a.length + 1); for (let i = 0; i < a.length; i++) s[i + 1] = s[i] + a[i]; a = Array.from(a, (_, i) => { const q = Math.min(r, i, a.length - 1 - i); return (s[i + q + 1] - s[i - q]) / (2 * q + 1); }); } return a; };
export function track(R = ROUTE) {
  const P = R.map(r => r.slice(0, 3)), at = R.map(() => 0), X = [], Y = [], Z = [], I = []; let i = 0, t = 0;
  while (i < R.length - 1) { const p = curve(P, i, t), q = curve(P, i, Math.min(1, t + .01)), l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / Math.max(.0001, Math.min(1, t + .01) - t); X.push(p[0]); Y.push(p[1]); Z.push(p[2]); I.push(i + t); t += (R[i][3] + (R[i + 1][3] - R[i][3]) * soft(t)) * STEP / Math.max(l, 1); while (t >= 1 && i < R.length - 1) { t -= 1; i++; at[i] = X.length; if (i === R.length - 1) break; } }
  const n = X.length; at[R.length - 1] = n - 1; const x = smooth(X, 7), y = smooth(Y, 7), z = smooth(Z, 7), dx = [], dy = [], dz = []; const on = (a, k) => a[clamp(k, 0, n - 1)];
  for (let k = 0; k < n; k++) { // look a second ahead, or at the thing, turning from one to the other between two points
    const j = Math.min(Math.floor(I[k]), R.length - 2), w = soft(I[k] - j), e = Math.min(k + 24, n - 1), dirTo = r => { const v = r[4] ? [r[4][0] - x[k], r[4][1] - y[k], r[4][2] - z[k]] : k < n - 30 ? [x[e] - x[k], y[e] - y[k], (z[e] - z[k]) * .75 - 1] : [1, 0, 0], l = Math.hypot(...v) || 1; return v.map(q => q / l); }, a = dirTo(R[j]), b = dirTo(R[j + 1]); dx.push(a[0] + (b[0] - a[0]) * w); dy.push(a[1] + (b[1] - a[1]) * w); dz.push(a[2] + (b[2] - a[2]) * w); }
  let h = dx.map((v, k) => Math.atan2(dy[k], v)); for (let k = 1; k < n; k++) h[k] = h[k - 1] + Math.atan2(Math.sin(h[k] - h[k - 1]), Math.cos(h[k] - h[k - 1])); h = smooth(h, 20); const tilt = smooth(dz.map((v, k) => Math.atan2(v, Math.hypot(dx[k], dy[k]))), 16), v = x.map((_, k) => Math.hypot(on(x, k + 1) - on(x, k - 1), on(y, k + 1) - on(y, k - 1), on(z, k + 1) - on(z, k - 1)) / STEP / 2);
  // it leans into its turns, as much as the turn asks for and never more than 11 degrees; less so when it looks out sideways
  const go = x.map((_, k) => Math.atan2(on(y, k + 1) - on(y, k - 1), on(x, k + 1) - on(x, k - 1))), lean = smooth(go.map((q, k) => { const d = on(go, k + 1) - on(go, k - 1); return clamp(Math.atan(Math.atan2(Math.sin(d), Math.cos(d)) / STEP / 2 * v[k] / G) * .34, -.2, .2) * Math.max(0, Math.cos(q - h[k])); }), 9);
  return { x, y, z, h, tilt, lean, v, n, at, length: (n - 1) * STEP };
}
const CSS = `body.touring #map,body.touring #speed,body.touring #street,body.touring #keys,body.touring #credit,body.touring #fps{opacity:0}#modes{transition:opacity .9s}body.touring:not(.tourhelp) #modes{opacity:0}body.touring:not(.tourhelp) #modes button{pointer-events:none!important}#tour{position:fixed;left:0;right:0;bottom:0;padding:0 40px 32px;z-index:2;pointer-events:none;display:flex;justify-content:space-between;align-items:flex-end;gap:24px;text-shadow:0 1px 10px #000b}#tour b{font-size:clamp(24px,3.2vw,44px);font-weight:700;letter-spacing:-.02em;line-height:1.05;transition:opacity .9s}#tour span{font-size:13px;line-height:1.6;text-align:right;transition:opacity .9s}#tourfade{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:3;transition:opacity .7s}@media(max-width:700px){#tour{padding:0 20px 20px}#tour span{display:none}}`;
const noise = (t, k) => { const i = Math.floor(t), f = t - i, s = f * f * f * (f * (f * 6 - 15) + 10), h = n => { const v = Math.sin((n + k * 57.3) * 127.1) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }; return h(i) + (h(i + 1) - h(i)) * s; };
// sky(a, b, k) shows a mixture of two skies; begin and end(where it was left, or nothing) are for main.js
export function flight({ p, S, sky, begin, end }) {
  let F = null, T = 0, on = false, paused = false, shown = '', shownAt = 0, tick = 0, ending = 0; const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const style = document.createElement('style'); style.textContent = CSS; const box = document.createElement('div'), name = document.createElement('b'), help = document.createElement('span'), dark = document.createElement('div'); box.id = 'tour'; box.hidden = true; dark.id = 'tourfade'; box.append(name, help); document.head.append(style); document.body.append(box, dark); const say = () => { help.innerHTML = `<strong>Space</strong> ${paused ? 'go on' : 'pause'} · <strong>← →</strong> chapters · <strong>W A S D</strong> take over · <strong>Esc</strong> stop`; };
  addEventListener('mousemove', () => { if (on) tick = Math.min(tick, 5); }); // moving the mouse brings the help back
  const names = ROUTE.flatMap((r, i) => r[5] ? [[i, r[5]]] : []), skies = ROUTE.flatMap((r, i) => Array.isArray(r[6]) ? [[i, r[6]]] : []), marks = ROUTE.flatMap((r, i) => typeof r[6] === 'number' ? [[i, r[6]]] : []), time = i => F.at[i] * STEP;
  const put = () => { const k = clamp(T / STEP, 0, F.n - 1.001), i = Math.floor(k), f = k - i, g = a => a[i] + (a[i + 1] - a[i]) * f; Object.assign(p, { x: g(F.x), y: g(F.y), z: g(F.z), h: g(F.h), tilt: g(F.tilt), v: paused ? 0 : g(F.v), rush: true, roll: g(F.lean), air: true, up: undefined, vx: 0, vy: 0, vz: 0 }); };
  const light = () => { let j = 0; while (j < skies.length - 2 && time(skies[j + 1][0]) <= T) j++; const [a, b] = [skies[j], skies[j + 1]]; let u = [time(a[0]), 0]; for (const w of [...marks.filter(m => m[0] > a[0] && m[0] < b[0]).map(m => [time(m[0]), m[1]]), [time(b[0]), 1]]) { if (T <= w[0]) { sky(a[1], b[1], u[1] + (w[1] - u[1]) * clamp((T - u[0]) / (w[0] - u[0]), 0, 1)); return; } u = w; } sky(a[1], b[1], 1); };
  const finish = where => { if (!on) return; on = false; ending = 0; box.hidden = true; document.body.classList.remove('touring', 'tourhelp'); p.roll = 0; p.rush = false; end(where); };
  return {
    get on() { return on; }, get paused() { return paused; }, get track() { return F ??= track(); }, get time() { return T; }, set time(t) { T = t; }, names,
    start() { F ??= track(); T = 0; paused = false; shown = ''; ending = tick = 0; if (on) return; on = true; say(); box.hidden = false; document.body.classList.add('touring'); begin(); put(); light(); },
    pause() { paused = !paused; say(); help.style.opacity = 1; tick = 0; },
    jump(d) { const l = names.map(q => time(q[0])); if (d > 0) T = l.find(t => t > T + .1) ?? T; else T = l.filter(t => t < T - 2.5).at(-1) ?? 0; shown = ''; ending = 0; dark.style.opacity = 0; put(); light(); },
    // stay = hand the drone over where it is; otherwise go back to where one came from
    free(stay) { dark.style.opacity = 0; finish(stay ? p : null); },
    step(dt) {
      tick += dt; if (!paused) T += dt; put(); light(); const now = names.findLast(q => time(q[0]) <= T + .01); if (now && now[1] !== shown) { shown = now[1]; shownAt = T; name.textContent = shown; } name.style.opacity = T - shownAt < 5.5 && T < F.length - 1 ? 1 : 0; const h = paused || tick < 9; help.style.opacity = h ? 1 : 0; document.body.classList.toggle('tourhelp', h);
      if (T > F.length + 1.5 && !ending) { ending = .01; dark.style.opacity = 1; } if (ending && !paused && (ending += dt) > .9) { finish(null); dark.style.opacity = 0; }
    },
    // the lean, and the small unrest of something that hangs in the wind
    hold(camera, t) { const k = calm.matches ? 0 : S.camShake * (paused ? .5 : 1), fast = Math.min(1, p.v / 45); e.set((noise(t * .5, 1) * .004 + noise(t * 5, 2) * .0012 * fast) * k, (noise(t * .43, 3) * .005 + noise(t * 4.3, 4) * .001 * fast) * k, (calm.matches ? 0 : p.roll) + noise(t * .37, 5) * .008 * k); camera.quaternion.multiply(q.setFromEuler(e)); },
    get under() { return on && p.z < SOFFIT && isUnder(p.x, p.y); },
  };
}
