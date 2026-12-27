// Magasin at Immervad: curtain wall of dark glass behind aluminium fins, with the clock, signs, poster and flags.
// Measured from a photo: fins every 0.9 m, ground floor 3.65 m, four storeys of 4.05 m, dark parapet.
import { flag } from './wind.js';
import { lean, painted, sheet } from './lean.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { reflect } from './cars.js';
import { ROOM, MIRROR, paneMesh } from './rooms.js';
export const MAGASIN = 107339882;
const G = 3.65, ST = 4.05, PITCH = .9, BACK = 1.1;
const rnd = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
class Quads { // coloured quads with their own normals
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  add(a, b, c, d, n, col = [1, 1, 1], uv = [0, 0, 1, 0, 1, 1, 0, 1]) { const k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); for (let q = 0; q < 4; q++) { this.n.push(...n); this.c.push(...col); } this.u.push(...uv); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  mesh(m, cast = true) { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = true; return q; }
}
const canvas = (w, h, draw) => { const make = () => painted(w, h, draw, lean.on && w >= 1024 ? lean.k : 1), t = sheet(new THREE.CanvasTexture(make()), make); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const SERIF = '"Baskerville","Libre Baskerville",Georgia,serif';
function logo(g, x, y, s, col) { // wordmark: upright M, italic rest, a star above the first a
  g.fillStyle = col; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = `600 ${s * 1.22}px ${SERIF}`; const m = g.measureText('M').width * .94; g.font = `italic 600 ${s}px ${SERIF}`; const w = m + g.measureText('agasin').width; let u = x - w / 2; g.font = `600 ${s * 1.22}px ${SERIF}`; g.fillText('M', u, y); g.font = `italic 600 ${s}px ${SERIF}`; g.fillText('agasin', u + m, y);
  const cx = u + m + s * .3, cy = y - s * .72; g.beginPath(); for (let i = 0; i < 10; i++) { const r = s * (i % 2 ? .05 : .13), a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } g.fill();
}
function poster(g, W, H) { // an original illustration, 7 : 12
  const bg = g.createLinearGradient(0, 0, W * .3, H); bg.addColorStop(0, '#f0692b'); bg.addColorStop(1, '#e2561f'); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.save(); g.scale(W / 700, H / 1200);
  const el = (x, y, a, b, r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); }, path = (d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); }, line = (d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
  const flower = (x, y, r, c, m, n = 7, t = 0) => { for (let i = 0; i < n; i++) { const a = t + i / n * 6.283; el(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, r * .52, r * .34, a, c); } for (let i = 0; i < n; i++) { const a = t + (i + .5) / n * 6.283; el(x + Math.cos(a) * r * .3, y + Math.sin(a) * r * .3, r * .28, r * .16, a, 'rgba(120,30,20,.16)'); } el(x, y, r * .24, r * .24, 0, m); }, leaf = (x, y, l, a, c) => { g.save(); g.translate(x, y); g.rotate(a); path(`M0 0C${l * .3} ${-l * .28} ${l * .8} ${-l * .2} ${l} 0C${l * .8} ${l * .2} ${l * .3} ${l * .28} 0 0Z`, c); line(`M0 0L${l * .9} 0`, 'rgba(255,255,255,.25)', 2); g.restore(); };
  el(400, 560, 330, 330, 0, 'rgba(255,190,120,.28)');
  // figure in profile among flowers
  path('M210 1200C215 1010 290 905 400 880C530 890 640 990 660 1200Z', '#f4f1ea'); path('M300 1200C305 1060 340 980 372 930L470 925C520 990 545 1080 550 1200Z', '#2e2a4a'); line('M362 900C395 948 455 948 492 898', '#a3202c', 13); line('M356 912C395 966 462 964 500 908', '#1f2748', 7);
  path('M368 760L486 750C480 810 484 860 494 900C455 938 400 938 364 902C378 860 376 810 368 760Z', '#d99a78'); path('M330 560C318 610 322 650 306 676C300 688 312 694 322 696C318 712 322 722 330 726C324 738 330 748 338 752C336 790 360 812 400 806C470 796 520 730 520 640C520 540 470 478 410 480C366 482 338 516 330 560Z', '#eab391');
  path('M322 580C330 500 380 452 440 456C530 462 572 540 562 640C556 706 530 760 494 790C500 730 494 690 470 652C450 620 440 590 446 556C410 580 360 588 322 580Z', '#5b2c23'); el(520, 480, 62, 56, .3, '#5b2c23'); line('M348 632C358 640 372 640 382 632', '#4a241d', 5); line('M342 606C356 598 372 598 386 606', '#4a241d', 5); line('M329 722C338 732 352 733 366 718', '#b23a3a', 8); el(400, 706, 26, 18, 0, 'rgba(225,90,80,.3)'); el(470, 668, 14, 22, .2, '#e2a583');
  for (const [x, y, l, a] of [[520, 430, 90, -.9], [420, 440, 80, -2.2], [590, 520, 90, .2], [180, 1010, 150, -2.0], [240, 1080, 140, -2.7], [600, 1030, 130, -.8], [560, 1120, 150, -.2], [130, 1130, 130, -1.3]]) leaf(x, y, l, a, x % 3 ? '#2f6b4f' : '#4a8a5c');
  flower(470, 430, 74, '#fff3df', '#f0b429', 8); flower(570, 470, 58, '#f6a9b8', '#b8323f', 7, .3); flower(396, 462, 44, '#ffd15c', '#c8541f', 6, .5); flower(170, 1060, 108, '#f6a9b8', '#b8323f', 8, .2); flower(300, 1130, 92, '#fff3df', '#f0b429', 9); flower(60, 1160, 90, '#ffd15c', '#c8541f', 7); flower(620, 1090, 100, '#fff3df', '#f0b429', 8, .4); flower(500, 1160, 84, '#d6384a', '#ffd15c', 8); flower(690, 1190, 70, '#f6a9b8', '#b8323f', 7);
  g.fillStyle = '#fff6e8'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `92px ${SERIF}`; g.fillText('In full', 44, 118); g.fillText('bloom', 104, 202); logo(g, 548, 112, 58, '#fffaf0'); g.restore();
}
export function magasin(city, night) {
  const b = city.buildings.find(q => q.id === MAGASIN), group = new THREE.Group(); if (!b) return { group };
  const top = b.H, R = b.r[0].map(([x, y]) => new THREE.Vector2(x, y)), panes = [], pale = new Quads(), black = new Quads(), metal = [], day = [];
  // the street faces, corner to corner; dk = metres of plain dark glass at the start and end
  const faces = [{ a: 0, b: 1, dk: [0, .9] }, { a: 1, b: 2, dk: [99, 0] }, { a: 2, b: 5, dk: [0, 4.5], id: 'clock' }, { a: 5, b: 7, dk: [7.2, 3.6], id: 'poster' }, { a: 7, b: 9, dk: [99, 0] }, { a: 9, b: 10, dk: [99, 0] }, { a: 10, b: 11, dk: [.9, .9] }].map(f => { const A = R[f.a], B = R[f.b], L = A.distanceTo(B), d = B.clone().sub(A).divideScalar(L); return { ...f, A, L, d, n: new THREE.Vector2(d.y, -d.x), at: (u, h, o = 0) => [A.x + d.x * u + d.y * o, h, -(A.y + d.y * u - d.x * o)] }; });
  const turn = (p, q) => p && q ? Math.tan(Math.atan2(p.d.x * q.d.y - p.d.y * q.d.x, p.d.dot(q.d)) / 2) : 0;
  const bar = (f, u, h, o, w, hh, dp) => { const g = new THREE.BoxGeometry(w, hh, dp), p = f.at(u, h + hh / 2, o + dp / 2); g.rotateY(Math.atan2(f.d.y, f.d.x)); metal.push(g.translate(...p)); };
  faces.forEach((f, fi) => {
    const { L, at } = f, N = [f.n.x, 0, -f.n.y], n = Math.max(1, Math.round(L / PITCH)), w = L / n;
    const pane = (set, u0, u1, h0, h1, col, o = 0, wob = 0) => { const s = fi * 1000 + u0 * 13, a = (rnd(s, h0) - .5) * wob, c = (rnd(s, h0 + 9) - .5) * wob; set.add(at(u0, h0, o), at(u1, h0, o), at(u1, h1, o), at(u0, h1, o), [N[0] + f.d.x * a, c, N[2] - f.d.y * a], col); };
    const dark = (u0, u1, h0, h1) => { const v = .75 + .5 * rnd(u0 * 7 + fi, h0); panes.push([at(u0, h0), at(u1, h0), at(u1, h1), at(u0, h1), N, v - .75, [0, 0], MIRROR]); };
    for (let i = 0; i < n; i++) {
      const u0 = i * w, u1 = u0 + w, mid = (u0 + u1) / 2, plain = mid < f.dk[0] || mid > L - f.dk[1];
      for (let s = 0; s < 4; s++) { const h = G + s * ST; if (plain) { dark(u0, u1, h, h + ST / 2); dark(u0, u1, h + ST / 2, h + ST); continue; }
        const g = .62 + .2 * rnd(i * 3 + fi, s); dark(u0, u0 + w * .74, h, h + 1.98); pane(pale, u0 + w * .74, u1, h, h + 1.98, [.36, .38, .39]); const p = .8 + .25 * rnd(i + fi * 50, s + 5); pane(pale, u0, u1, h + 1.98, h + 3.32, [.66 * p, .68 * p, .66 * p]); pane(pale, u0, u1, h + 3.32, h + ST, [g * .42, g * .44, g * .45]); }
      dark(u0, u1, G + 4 * ST, top);
    }
    for (let i = 0; i <= n; i++) bar(f, i * w, G - .1, 0, .055, top - G + .32, .2); // fins stand a little above the roof edge
    for (let s = 0; s <= 8; s++) { const h = G + s * ST / 2; for (const [u0, u1] of [[0, Math.min(L, f.dk[0])], [Math.max(0, L - f.dk[1]), L]]) if (u1 - u0 > .3) bar(f, (u0 + u1) / 2, h - .02, 0, u1 - u0, .04, .05); }
    const u0 = Math.min(L, f.dk[0]), u1 = L - f.dk[1]; if (u1 > u0 + 1) for (let s = 0; s < 4; s++) { const h = G + s * ST; bar(f, (u0 + u1) / 2, h - .02, 0, u1 - u0, .05, .06); bar(f, (u0 + u1) / 2, h + 1.96, 0, u1 - u0, .04, .05); for (const q of [3.38, 3.58, 3.78]) bar(f, (u0 + u1) / 2, h + q, .2, u1 - u0, .055, .055); }
    bar(f, L / 2, G - .16, -.02, L, .16, .16); bar(f, L / 2, top - .02, -.12, L, .1, .24);
    // recessed ground floor under a dark soffit, with slim columns
    const s0 = fi ? BACK * turn(faces[fi - 1], f) : 0, s1 = fi < faces.length - 1 ? BACK * turn(f, faces[fi + 1]) : 0, a0 = s0, a1 = L - s1; const bays = Math.max(1, Math.round((a1 - a0) / 3.6)), bw = (a1 - a0) / bays, wares = [ROOM.clothes, ROOM.gold, ROOM.clothes, ROOM.shoes, ROOM.beauty, ROOM.clothes, ROOM.furniture, ROOM.gifts];
    for (let i = 0; i < bays; i++) { // display windows between black posts; every fourth is a row of glass doors
      const u0 = a0 + i * bw + .1, u1 = u0 + bw - .2, mid = (u0 + u1) / 2, food = f.id === 'poster' && [[24, ROOM.cafe], [38, ROOM.wine], [52, ROOM.bakery]].find(([u]) => Math.abs(mid - u) < 5), box = (x0, x1, h0, h1) => black.add(at(x0, h0, .06 - BACK), at(x1, h0, .06 - BACK), at(x1, h1, .06 - BACK), at(x0, h1, .06 - BACK), N, [.03, .03, .034]);
      panes.push([at(u0, .2, -BACK), at(u1, .2, -BACK), at(u1, 3.05, -BACK), at(u0, 3.05, -BACK), N, .6 + .39 * rnd(i + fi * 17, 3), [0, 0], food ? food[1] : wares[(i + fi * 3) % 8]]); box(u0 - .12, u0, 0, 3.05); box(u1, u1 + .12, 0, 3.05); if (i % 4 === 2) { for (let k = 1; k < 4; k++) box(u0 + (u1 - u0) * k / 4 - .035, u0 + (u1 - u0) * k / 4 + .035, .2, 2.4); box(u0, u1, 2.38, 2.48); }
    }
    black.add(at(a0, 0, .05 - BACK), at(a1, 0, .05 - BACK), at(a1, .2, .05 - BACK), at(a0, .2, .05 - BACK), N, [.03, .03, .034]); black.add(at(a0, 3.05, .05 - BACK), at(a1, 3.05, .05 - BACK), at(a1, G, .05 - BACK), at(a0, G, .05 - BACK), N, [.03, .03, .034]);
    black.add(at(0, G - .12, 0), at(L, G - .12, 0), at(a1, G - .12, -BACK), at(a0, G - .12, -BACK), [0, -1, 0], [.05, .05, .055]); black.add(at(0, G - .55, -.02), at(L, G - .55, -.02), at(L, G - .1, -.02), at(0, G - .1, -.02), N, [.022, .025, .028]);
    for (let u = .35; u < L; u += 7.2) { const g = new THREE.CylinderGeometry(.13, .13, G - .1, 12).translate(...at(u, (G - .1) / 2, -.3)); metal.push(g.index ? g : g); }
    if (!fi || fi === faces.length - 1) { const u = fi ? L : 0; black.add(at(u, 0, 0), at(u, 0, -BACK), at(u, G, -BACK), at(u, G, 0), [f.d.x * (fi ? -1 : 1), 0, -f.d.y * (fi ? -1 : 1)], [.05, .05, .055]); }
  });
  // materials: the glass mirrors the street like the car paint does
  const add = (q, m, c) => { const k = q.mesh(m, c); group.add(k); return k; }, lamp = (m, dayI, nightI) => { day.push([m, dayI, nightI]); return m; };
  group.add(paneMesh(panes));
  const pm = reflect(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4 }), .5); pm.onBeforeCompile = s => { s.uniforms.uN = night; s.fragmentShader = 'uniform float uN;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vec3(.2, .195, .18) * (1. - uN); totalEmissiveRadiance += uN * smoothstep(.45, .62, vColor.r) * vec3(1., .8, .55) * (vColor.r - .4) * 1.1;'); }; add(pale, pm);
  add(black, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }));
  const alu = reflect(new THREE.MeshStandardMaterial({ color: 0xcfd0cd, roughness: .42, metalness: .2 }), .8); { const m = new THREE.Mesh(mergeGeometries(metal), alu); m.castShadow = m.receiveShadow = true; group.add(m); }
  // things fixed to a face, facing outwards
  const on = (f, obj, u, h, o) => { obj.position.set(...f.at(u, h, o)); obj.rotation.y = Math.atan2(f.n.x, -f.n.y); group.add(obj); return obj; }, C = faces.find(f => f.id === 'clock'), D = faces.find(f => f.id === 'poster');
  const sign = (f, u, h, o, w, draw = (g, W, H) => logo(g, W / 2, H * .72, H * .62, '#fff')) => { const t = canvas(1024, 320, (g, W, H) => draw(g, W, H)), q = new THREE.Group(), geo = new THREE.PlaneGeometry(w, w * 320 / 1024); for (let i = 0; i < 5; i++) { const last = i === 4, m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .45, color: last ? 0xf4f3ee : 0x777b7d, roughness: .5, emissive: last ? 0xfff4de : 0, emissiveMap: t }); if (last) lamp(m, .12, 1.3); const p = new THREE.Mesh(geo, m); p.position.z = .005 + i * .03; p.castShadow = !i; q.add(p); } return on(f, q, u, h, o); };
  const cu = C.L - 2.25; sign(C, cu, 4.75, .26, 4.1); sign(D, 3.7, 20.25, .26, 5.2); for (const [f, u] of [[C, 3], [D, 9.4], [faces[0], 14]]) sign(f, u, 3.32, .02, 1.5);
  const label = s => (g, W, H) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 120px "Avenir Next",Arial,sans-serif'; g.fillText(s, W / 2, H / 2, W * .96); }; for (const [s, u] of [['Joe & The Juice', 24], ['Mad & Vin', 38], ['Lagkagehuset', 52]]) sign(D, u, 3.32, .02, 2.2, label(s));
  // clock: twelve bars and two hands straight on the glass; shows the real time
  const clock = new THREE.Group(), cm = lamp(new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: .4, emissive: 0xfff6e6 }), .1, 1), stick = (len, w, r0, z) => new THREE.Mesh(new THREE.BoxGeometry(w, len, .09).translate(0, r0 + len / 2, z), cm);
  for (let i = 0; i < 12; i++) { const s = stick(i % 3 ? .5 : .56, .11, 1.42, 0); s.rotation.z = -i * Math.PI / 6; s.castShadow = true; clock.add(s); } const hour = stick(1.3, .15, -.28, .12), minute = stick(1.85, .11, -.32, .2); hour.castShadow = minute.castShadow = true; clock.add(hour, minute); clock.scale.set(1.13, 1.13, 1); on(C, clock, cu, 8, .3);
  const setClock = () => { const t = new Date(), m = t.getMinutes() + t.getSeconds() / 60, h = t.getHours() % 12 + m / 60; minute.rotation.z = -m * Math.PI / 30; hour.rotation.z = -h * Math.PI / 6; };
  // poster banner on its frame, with lamps along the top at night
  { const pw = 7, ph = 12.85, t = canvas(1024, 1880, poster), m = lamp(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, roughness: .75 }), .04, .55), q = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, .07), [alu, alu, alu, alu, m, alu]); q.castShadow = true; on(D, q, .15 + pw / 2, 5.95 + ph / 2, .31); }
  // two turquoise flags in front of the river side
  const cloth = new THREE.MeshStandardMaterial({ color: 0x25b9b4, roughness: .8, side: THREE.DoubleSide }), white = new THREE.MeshStandardMaterial({ color: 0xe9ebea, roughness: .4 });
  for (const u of [4.4, 6.6]) { const [x, , z] = C.at(u, 0, 4.2), pole = new THREE.Mesh(new THREE.CylinderGeometry(.035, .06, 8, 10).translate(0, 4, 0), white), f = flag([x, 8, z], 1.05, 2.9, cloth, group); pole.position.set(x, .1, z); pole.castShadow = true; group.add(pole); }
  let clockT = 0, last = -1, T = 0; return { group, tick(dt) {
    T += dt; if ((clockT -= dt) <= 0) { clockT = 1; setClock(); } if (night.value !== last) { last = night.value; for (const [m, a, b] of day) m.emissiveIntensity = a + (b - a) * last; }
  } };
}
