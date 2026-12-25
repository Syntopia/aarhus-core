// The grey house by Åboulevarden that you drive under, and Magasin's glass front beside it. Laid out after a photo.
import * as THREE from 'three';
import { LAYER as L } from './textures.js';
import { hex } from './kit.js';
import { workshop } from './workshop.js';
import * as A from './art.js';
import { reflect } from './cars.js';
const GREY = 1137768855, GLASS = 1180265655, SOFFIT = 4.5, BEAM = 5.7, ST = 3.15, EAVES = BEAM + 4 * ST;

const limit = () => A.canvas(256, 256, g => { g.fillStyle = '#c4161c'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 94, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = '700 74px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('4,0 m', 128, 132, 160); for (const [y, d] of [[52, 1], [204, -1]]) { g.beginPath(); g.moveTo(108, y - 12 * d); g.lineTo(148, y - 12 * d); g.lineTo(128, y + 14 * d); g.fill(); } });
const kitchens = () => A.canvas(2048, 370, (g, W, H) => { // five showroom kitchens, 17 x 3 m
  const w = W / 5, m = H / 3, y = v => H - v * m; for (let i = 0; i < 5; i++) { const x = i * w, box = (a, b, lo, hi, c) => { g.fillStyle = c; g.fillRect(x + a * w, y(hi), (b - a) * w, (hi - lo) * m); }, front = ['#e8e6e0', '#3b4a4f', '#b08a5e', '#5b6b5d', '#d9d4c8'][i], s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#f4e3c2'); s.addColorStop(1, '#a88f70'); g.fillStyle = s; g.fillRect(x, 0, w, H);
    box(0, 1, 0, .25, '#6e5641'); box(.04, .24, .25, 2.35, front); box(.07, .21, 1.1, 1.65, '#17191b'); box(.27, .96, .35, 1.0, front); box(.26, .97, 1.0, 1.06, i % 2 ? '#e9e6df' : '#34373a'); box(.3, .56, 1.65, 2.3, front); box(.76, .95, 1.65, 2.3, front); box(.6, .72, 1.75, 2.45, '#8f979b'); g.fillStyle = '#0003'; for (const u of [.4, .54, .68, .82]) g.fillRect(x + u * w, y(1), 3, .65 * m); box(.6, .64, 1.06, 1.25, '#b5432f'); box(.86, .9, 1.06, 1.35, '#5d8a4a');
    box(.36, .9, .15, .82, '#4d3a2b'); box(.33, .93, .82, .9, '#efece5'); for (const u of [.48, .63, .78]) { g.fillStyle = '#222'; g.fillRect(x + u * w - 1, 0, 2, .75 * m); g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(x + u * w, y(2.2), .1 * m, 0, 7); g.fill(); } }
});
const parking = () => A.canvas(256, 1024, (g, W, H) => { g.fillStyle = '#f2f3f2'; g.fillRect(0, 0, W, H); g.fillStyle = '#4c9fd0'; g.fillRect(0, 0, W, 290); g.fillStyle = '#17181a'; g.fillRect(0, 290, W, 250); g.fillStyle = '#4c9fd0'; g.fillRect(0, 540, W, 150); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '700 250px Georgia'; g.fillText('P', W / 2, 235); g.font = 'italic 64px Baskerville,Georgia'; g.fillText('Magasin', W / 2, 435, 230); g.fillStyle = '#222'; g.font = '600 104px "Avenir Next",Arial'; g.fillText('400', W / 2, 840); g.font = '500 40px "Avenir Next",Arial'; g.fillText('PLADSER', W / 2, 900); });

export function passage(city, mat, night, world) {
  const shop = workshop(city, night), { group, pen, block, solid, B, kit, own, decal, shopfront, put, ivy } = shop, grey = B(GREY), glass = B(GLASS); if (!grey || !glass) return { ...shop.finish(mat) };
  own([GREY, GLASS], (w, b) => b === grey ? w[4] < 1 : w[1] < 80 && w[3] < 80 && w[4] < 1 && w[0] < w[2] && w[1] < w[3]); grey.noRoof = true;
  const wall = hex('#8d969b'), seam = hex('#6d757a'), dark = hex('#3d4449'), timber = hex('#8b6a50'), slat = hex('#6b4e3a'), pine = '#b8763f', concrete = hex('#74726e'), TOP = grey.H;
  // horizontal and vertical seams of the cladding, broken where there are openings
  const seams = (k, u0, u1, v0, v1, holes) => { for (let v = v0 + .63; v < v1 - .1; v += .63) { let u = u0; for (const [a, b] of [...holes.filter(h => v > h[2] - .03 && v < h[3] + .03).sort((p, q) => p[0] - q[0]), [u1, u1]]) { if (a > u + .02) k.rect(u, a, v, v + .022, .008, seam, L.smooth); u = Math.max(u, b); } } for (let u = u0 + 2.4; u < u1 - .5; u += 2.4) if (!holes.some(h => u > h[0] - .05 && u < h[1] + .05)) k.rect(u, u + .02, v0, v1, .008, seam, L.smooth); };
  const windows = (k, list, holes) => { for (const [a, b] of list) for (let f = 0; f < 4; f++) { const y = BEAM + f * ST + 1; k.win((a + b) / 2, b - a, y, y + 1.32, { cols: 2, rows: 1, frame: '#4a5257', deep: .16, bar: .08 }); holes.push([a, b, y, y + 1.32]); } };
  const bay = (k, u, holes) => { // timber strip and a column of tall windows with glass balustrades
    const g0 = u + 1.15, g1 = u + 3.05, lo = BEAM + .35, hi = EAVES - .15; k.box(u, g0, lo, hi, 0, .07, timber, L.wood); for (let v = lo + .2; v < hi; v += .21) k.rect(u, g0, v, v + .03, .075, slat, L.smooth); k.holes.push([[[g0, lo], [g1, lo], [g1, hi], [g0, hi]], .32, '#3d4449']); holes.push([u, g1, lo, hi]);
    for (let f = 0; f < 4; f++) { const y = Math.max(lo, BEAM + f * ST + .3), t = Math.min(hi, BEAM + (f + 1) * ST - .25); k.pane(g0, g1, y, t, -.3); k.box(g0, g1, t, Math.min(hi, t + .55), -.32, -.08, dark); k.box(g0 + .62, g0 + .7, y, t, -.3, -.22, dark); k.box(g0, g1, y + .98, y + 1.03, -.06, -.02, dark); k.box(g0, g1, y + .1, y + .14, -.06, -.02, dark); }
  };

  // ---------- the street side ----------
  const F = kit([-169.07, 50.07], [-136.7, 61.17]), W = F.L, U0 = Math.hypot(-152.32 + 169.07, 55.82 - 50.07), hs = [];
  for (const u of [7.6, 17.35, 27.05]) bay(F, u, hs); windows(F, [[1.5, 3.7], [4.9, 6.9], [11.3, 13.5], [14.6, 16.7], [21.1, 23.2], [24.4, 26.4], [30.7, 32.2], [32.6, 33.9]], hs);
  F.wall([0, W, BEAM, EAVES + 1], wall, L.smooth); seams(F, 0, W, BEAM, EAVES + 1, hs); F.box(0, W, EAVES + .95, EAVES + 1.05, -.25, .05, dark);
  const show = kitchens();
  // kitchen shop: timber frames in two storeys with a black band between them
  for (const [v0, v1] of [[.35, 2.85], [3.65, 5.55]]) { for (let i = 0; i < 5; i++) { const w = (U0 - .3) / 5, u = .1 + w * (i + .5); F.win(u, w - .16, v0, v1, { lit: null, cols: 4, rows: 1, frame: pine, deep: .2, bar: .1 }); if (v0 < 1) decal(F, show, u - w / 2, u + w / 2, .1, 3.1, -.22, { rep: [i / 5, (i + 1) / 5], lamp: .9, day: .3 }); else { F.pane(u - w / 2, u + w / 2, v0 - .1, v1 + .1, -.24); for (let c = 0; c < 4; c++) if ((c + i) % 3) F.rect(u - w / 2 + .2 + c * (w - .3) / 4, u - w / 2 + .2 + (c + .6) * (w - .3) / 4, v0, v1, -.21, hex('#d5d3cc'), L.smooth); } } }
  F.wall([0, U0, 0, BEAM], hex('#2c3135'), L.smooth); F.box(0, U0, 2.95, 3.6, 0, .12, hex('#191b1e')); decal(F, A.text('HanstholmKøkken', '#f4f4f1', '600 118px "Avenir Next",Arial'), U0 - 6.6, U0 - .4, 2.72, 3.86, .13, { lamp: .9, day: .1 }); F.box(U0 - .16, U0, 0, BEAM, 0, .14, dark);
  // set-back top storey with a timber front, and the frame over the terrace
  const back = 2.4, T = kit(F.plan(0, -back), F.plan(W, -back)), fl = EAVES + .35; for (let i = 0; i < 9; i++) T.win(W / 9 * (i + .5), i % 3 === 1 ? 1.2 : 2.5, fl, TOP - .5, { cols: i % 3 === 1 ? 1 : 2, rows: 1, frame: '#4a5257', deep: .14, bar: .08 }); T.wall([0, W, fl, TOP], timber, L.wood); T.box(0, W, TOP - .22, TOP + .08, -.3, .35, dark);
  const flat = (k, o0, o1, y, col, lay, u0 = 0, u1 = k.L) => pen.quad(k.at(u0, y, o1), k.at(u1, y, o1), k.at(u1, y, o0), k.at(u0, y, o0), [0, 1, 0], [u0, o1, u1, o1, u1, o0, u0, o0], col, lay, 0);
  flat(F, -back, 0, fl, hex('#9a8570'), L.wood); flat(F, -15.24, -back, TOP, hex('#4b5054'), L.slate); for (let i = 0; i <= 12; i++) { const u = .15 + (W - .3) * i / 12; F.box(u - .06, u + .06, fl, TOP - .15, -.42, -.3, dark); F.box(u - .05, u + .05, TOP - .3, TOP - .15, -back, -.3, timber, L.wood); } F.box(0, W, TOP - .3, TOP - .12, -.45, -.27, timber, L.wood); for (const u of [.1, W - .1]) F.box(u - .1, u + .1, EAVES, TOP + .08, -back, .02, wall); F.box(W * .55, W * .63, TOP, TOP + 1.7, -9, -5, hex('#8b9296'), L.metal);

  // ---------- the far side ----------
  const N = kit([-141.62, 75.53], [-156.94, 70.28]), hn = []; bay(N, 6.6, hn); windows(N, [[1, 3], [3.9, 5.9], [10.4, 12.4], [13.2, 15.2]], hn); N.wall([0, N.L, BEAM, TOP], wall, L.smooth); seams(N, 0, N.L, BEAM, TOP, hn); N.box(0, N.L, TOP - .1, TOP + .08, -.3, .06, dark);
  const R = kit([-140.87, 73.33], [-141.62, 75.53]); R.wall([0, R.L, 0, TOP], wall, L.smooth);

  // ---------- under the house ----------
  const west = kit([-152.32, 55.82], [-156.94, 70.28]), east = kit([-141.62, 75.53], [-136.7, 61.17]), under = [[-152.32, 55.82], [-136.7, 61.17], [-141.62, 75.53], [-156.94, 70.28]];
  west.wall([0, west.L, 0, SOFFIT + .1], concrete, L.smooth); east.wall([0, east.L, 0, SOFFIT + .1], concrete, L.smooth); for (const k of [west, east]) { for (let u = 2.4; u < k.L; u += 2.4) k.rect(u, u + .025, 0, SOFFIT, .006, hex('#6f6d69'), L.smooth); k.rect(0, k.L, 1.5, 1.525, .006, hex('#6f6d69'), L.smooth); }
  { const p = under.map(([x, y]) => [x, SOFFIT + .06, -y]).reverse(); pen.quad(...p, [0, -1, 0], p.flatMap(q => [q[0], q[2]]), hex('#5c6062'), L.smooth, 0); }
  F.box(U0, W, SOFFIT, BEAM, -.5, .04, dark); N.box(0, N.L, SOFFIT, BEAM, -.5, .04, dark); F.box(U0, W, SOFFIT - .04, SOFFIT + .12, -.55, .16, hex('#2e3438')); F.box(W - .5, W, 0, SOFFIT, -.6, .04, concrete); // edge beams, end of the side wall
  for (let d = 3; d < 4; d += 3) F.box(U0, W, SOFFIT - .32, SOFFIT + .05, -d - .22, -d + .22, hex('#54585a'));
  decal(F, limit(), 21.6, 22.5, 4.62, 5.52, .07, { day: .12, lamp: .5 });
  // polished panels under the house and a rusty gallery on its northern side
  { const g = new THREE.BufferGeometry(), p = under.map(([x, y]) => [x, SOFFIT + .03, -y]); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.flatMap(() => [0, -1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const m = new THREE.Mesh(g, reflect(new THREE.MeshStandardMaterial({ color: 0x5b6063, roughness: .24, metalness: .55, side: THREE.DoubleSide }), .8)); group.add(m); for (let d = 1.3; d < 15.2; d += 1.05) F.box(U0, W, SOFFIT + .005, SOFFIT + .03, -d - .012, -d + .012, hex('#33383b')); for (let u = U0 + 3.9; u < W; u += 3.9) F.box(u - .015, u + .015, SOFFIT, SOFFIT + .03, -15, 0, hex('#33383b')); }
  { const rail = hex('#5b6a78'), rust = hex('#6d5a45'), y = BEAM + .35; for (let u = .6; u < N.L; u += 3.55) { N.slab([[u, y - .55], [u + .16, y - .55], [u + .16, y], [u, y]], 0, 1.5, hex('#23282c')); N.box(u, u + .06, y, y + 1.15, 1.42, 1.5, rail, L.metal); } N.box(0, N.L, y, y + .22, 0, 1.6, hex('#2d3a4c'), L.metal); N.box(0, N.L, y - .06, y, 1.4, 1.62, rust, L.metal); N.box(0, N.L, y + .2, y + .24, 1.5, 1.61, hex('#66703a')); for (const v of [.3, .5, .7, .9, 1.12]) N.box(0, N.L, y + v, y + v + .035, 1.44, 1.48, rail, L.metal); N.box(0, N.L, BEAM - .12, BEAM + .2, 0, .14, rust, L.plaster); for (let u = 3.9; u < N.L; u += 3.9) N.box(u - .02, u + .02, SOFFIT, BEAM - .12, .04, .05, hex('#1f2326')); }
  // leaning piers between the two lanes
  for (const [o0, o1] of [[-4.6, -1.2], [-12.6, -9.2]]) { F.slab([[25.05, 0], [25.95, 0], [26.3, SOFFIT], [24.35, SOFFIT]], o0, o1, hex('#a19f99')); const c = F; c.poly([[25.95, 0], [25.05, 0], [24.35, SOFFIT], [26.3, SOFFIT]].reverse(), [], o0, hex('#a19f99'), L.smooth); { const n = [-F.N[0], 0, -F.N[2]]; pen.quad(F.at(25.95, 0, o0), F.at(25.05, 0, o0), F.at(24.35, SOFFIT, o0), F.at(26.3, SOFFIT, o0), n, [0, 0, .9, 0, 1.6, SOFFIT, -.35, SOFFIT], hex('#a19f99'), L.smooth, 0); } for (let o = o0 + .5; o <= o1 - .3; o += .8) block.push([...F.plan(25.5, o), .55]); }
  F.rect(25.12, 25.9, .9, 2.5, -1.18, hex('#2b6ea3'), L.smooth); F.rect(25.2, 25.82, 1.9, 2.4, -1.17, hex('#e9edf0'), L.smooth);
  // strip lights in the ceiling
  const tube = new THREE.MeshStandardMaterial({ color: 0xf4f1e6, emissive: 0xfff0d2, emissiveIntensity: .5 }), tubes = []; for (const u of [20.9, 30.2]) for (const d of [1.7, 4.5, 7.5, 10.5, 13.3]) tubes.push([...F.plan(u, -d), Math.atan2(F.d[1], F.d[0])]); put(new THREE.BoxGeometry(1.5, .07, .16), tubes, { mat: tube, y: SOFFIT - .05, shadow: false });
  const glow = [20.9, 30.2].map(u => { const l = new THREE.PointLight(0xffe2b4, 0, 17, 1.4), p = F.plan(u, -7.4); l.position.set(p[0], 3.7, -p[1]); group.add(l); return l; });

  // ---------- the glass front ----------
  const M = kit([-136.7, 61.17], [-81.91, 79.37]), G = 4.35, H = glass.H, n = Math.round(M.L / 1.06), w = M.L / n, fin = hex('#e3e1da'), mull = hex('#59646b'), fh = (H - G - .25) / 5, IN = 1.25, sky = [];
  for (let i = 0; i < n; i++) for (let f = 0; f < 5; f++) sky.push([i, f]); for (let i = 0; i <= n; i++) M.box(i * w - .045, i * w + .045, G - .1, H + .12, 0, .24, fin); for (let f = 0; f <= 5; f++) { M.box(0, M.L, G + f * fh - .05, G + f * fh + .05, 0, .06, mull); if (f < 5) M.box(0, M.L, G + f * fh + fh * .7, G + f * fh + fh * .7 + .05, 0, .05, mull); } M.box(0, M.L, H - .28, H + .05, -.2, .1, hex('#8d9498'), L.metal);
  { // blue sun-control glass: sky in the upper floors, the houses opposite in the lower ones
    const P = [], Nn = [], C = [], K = [], X = [], r = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); }; sky.forEach(([i, f], q) => { const o = (r(i, f) - .5) * .05, t = [.3, .5, .85, 1, 1.05][f] * (.85 + .3 * r(i, f + 9)), y0 = G + f * fh, y1 = y0 + fh; P.push(...M.at(i * w, y0), ...M.at((i + 1) * w, y0), ...M.at((i + 1) * w, y1), ...M.at(i * w, y1)); for (let j = 0; j < 4; j++) { Nn.push(M.N[0] + o, o, M.N[2] + o); C.push(t * .8, t * .93, t); K.push(r(f * 7 + (i / 5 | 0), 3) * .75 + r(i, f + 4) * .25); } X.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3); });
    const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', Nn, 3], ['color', C, 3], ['aLit', K, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(X); const m = reflect(new THREE.MeshStandardMaterial({ color: 0x2a62a4, vertexColors: true, roughness: .08, metalness: .25 }), 1); m.onBeforeCompile = s => { s.uniforms.uN = night; s.vertexShader = 'attribute float aLit;varying float vLit;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=aLit;'); s.fragmentShader = 'uniform float uN;varying float vLit;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uN*step(.62,vLit)*vec3(1.,.84,.6)*.45;'); }; const q = new THREE.Mesh(g, m); q.receiveShadow = true; group.add(q);
  }
  // recessed ground floor: a dark block by the passage, then glass doors and shop windows under a black band
  const I = kit(M.plan(0, -IN), M.plan(M.L, -IN)), D0 = 6.4; M.box(0, M.L, G - .55, G - .05, -.2, .02, hex('#1d2023')); { const p = [M.at(0, G - .55, 0), M.at(M.L, G - .55, 0), M.at(M.L, G - .55, -IN), M.at(0, G - .55, -IN)].reverse(); pen.quad(...p, [0, -1, 0], [0, 0, 1, 0, 1, 1, 0, 1], hex('#3a3e41'), L.smooth, 0); }
  M.box(.5, D0, 0, G - .5, -IN, -.05, hex('#4b4e50')); M.rect(2.2, 4.6, .1, 2.7, -.04, hex('#17191b'), L.smooth); for (let u = D0, i = 0; u < M.L - .1; u += 5.15, i++) { const e = Math.min(M.L, u + 5.15); shopfront(I, u, e, 0, G - .5, .01, (i * .125 + .3) % 1); I.box(u - .06, u + .06, 0, G - .5, 0, .1, hex('#2a2e31')); M.box(u - .13, u + .13, 0, G - .5, -.45, -.2, hex('#c9cac6')); }
  decal(M, A.text('Magasin', '#ffffff', 'italic 150px Baskerville,Georgia'), 20.5, 23.7, G - .62, G - .02, .04, { lamp: 1, day: .2 }); decal(M, A.text('Kaiser Sport & Ortopædi', '#ffffff', '600 100px "Avenir Next",Arial'), 13.2, 18.6, G - .7, G + .06, .04, { lamp: .9, day: .15 });
  M.box(.18, 1.62, 5.6, 11.4, .3, .5, hex('#d9dbda')); decal(M, parking(), .2, 1.6, 5.62, 11.38, .51, { lamp: .7, day: .05 });

  // ---------- by the bridge: ivy over the fence along the grass, and a waste container ----------
  { const a = [-171.5, 26.4], b = [-149.9, 36.05], K = kit(a, b), K2 = kit(b, a), h = u => 1.25 + .15 * Math.sin(u * 1.7) + .1 * Math.sin(u * 4.1); for (const k of [K, K2]) ivy(k, 0, k.L, 0, 1.5, (u, v) => v < h(k === K ? u : k.L - u) ? 1 : 0, 26); }
  const bin = [-138.9, 40.5]; if (world.dist(...bin) > .6) { put(new THREE.BoxGeometry(1.35, 1.05, 1).translate(0, .72, 0), [[...bin, .3]], { mat: new THREE.MeshStandardMaterial({ color: 0x8b9093, roughness: .6 }) }); put(new THREE.BoxGeometry(1.42, .1, 1.08).translate(0, 1.29, 0), [[...bin, .3]], { mat: new THREE.MeshStandardMaterial({ color: 0x5d6265, roughness: .6 }) }); block.push([...bin, .7]); }
  const done = shop.finish(mat); let last = -1;
  return { group, block, tick() { done.tick(); if (night.value === last) return; last = night.value; tube.emissiveIntensity = .5 + 1.8 * last; for (const l of glow) l.intensity = 6 + 34 * last; } };
}
