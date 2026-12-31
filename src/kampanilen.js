// Kampanilen on Aarhus Ø. The two squares and the roof height come from the map. The folded copper faces,
// openings row by row, glass dials and green light are judged from the user's photos. The unseen sides repeat.
import * as THREE from 'three';
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { flat } from './shapes.js';
import { MIRROR } from './rooms.js';
import { LAYER as L } from './textures.js';
import { clearRails } from './masonry.js';
import { NAMED } from './named-plan.js';

const FRAME = hex('#302929'), DARK = hex('#211e20'), SEAM = hex('#3b2828'), SOFFIT = hex('#5a5350');
const COPPER = hex('#7a5a56');
const FLOOR = 3.3, R = 4.74;
const octagon = (x, y, r) => Array.from({ length: 8 }, (_, j) => {
  const a = (j + .5) * Math.PI / 4, d = r / Math.cos(Math.PI / 8);
  return [x + Math.cos(a) * d, y + Math.sin(a) * d];
});

// One transparent draw over four reflective panes. Distances are in metres. Filter the light and the hands
// over a pixel so the rim is still continuous when viewed across the harbour.
function clocks(walls, y, night) {
  const pos = [], uv = [], indices = [], size = R + 1.65;
  for (const k of walls) {
    const i = pos.length / 3;
    for (const [u, v] of [[-size, -size], [size, -size], [size, size], [-size, size]]) {
      pos.push(...k.at(k.L / 2 + u, y + v, .12)); uv.push(u, v);
    }
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const geo = new THREE.BufferGeometry(), angles = new THREE.Vector4();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(indices);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), night, hands: { value: angles }, radius: { value: R } },
    vertexShader: `varying vec2 p;
      #include <fog_pars_vertex>
      void main(){
        p=uv;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 p;
      uniform float night,radius;
      uniform vec4 hands;
      #include <fog_pars_fragment>
      float hand(vec2 dir,float len,float w){
        float t=dot(p,dir), x=abs(dot(p,vec2(dir.y,-dir.x)));
        return max(x-w*(1.-.7*t/len),max(t-len,-t-1.12));
      }
      void main(){
        vec2 a=abs(p);
        float d=max(max(a.x,a.y),(a.x+a.y)*.70710678)-radius;
        float px=max(.015,fwidth(d)), rim=abs(d+.06);
        float h=min(length(p)-.19,min(hand(hands.xy,2.95,.108),hand(hands.zw,4.32,.078)));
        float ink=1.-smoothstep(-.5,.5,h/max(.01,fwidth(h)));
        float pipe=1.-smoothstep(.035,.075+px*.58,rim);
        float echo=1.-smoothstep(.012,.036+px*.5,abs(d+.38));
        float light=night*night*(pipe*min(1.,.16/px)*3.4+.22*echo*min(1.,.08/px)+.35*exp(-rim*3.4)+.065*exp(-rim*1.6));
        float glass=step(d,-.07)*(1.-ink)*(.13-.055*night);
        vec3 glow=vec3(.54,1.,.57)*light+glass*mix(vec3(.48,.68,.85),vec3(.06,.18,.10),night);
        float alpha=max(ink,min(1.,light+glass));
        if(alpha<.002) discard;
        gl_FragColor=vec4((glow+ink*vec3(.006,.008,.009))/alpha,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  const dial = new THREE.Mesh(geo, mat); dial.name = 'Kampanilen';
  // Same local time as the town hall. All four faces share the directions.
  let minute = -1;
  function tick() {
    const now = Math.floor(Date.now() / 60000);
    if (now === minute) return;
    minute = now;
    const date = new Date(), m = date.getMinutes() * Math.PI / 30, h = date.getHours() * Math.PI / 6 + m / 12;
    angles.set(Math.sin(h), Math.cos(h), Math.sin(m), Math.cos(m));
  }
  tick();
  return { dial, tick };
}

function dialWindow(k, y) {
  const x = k.L / 2, edge = octagon(x, y, R), h = FLOOR * 1.5;
  // the field round it, plates and all; the rows beside it leave it out
  k.poly([[x - 5.1, y - h], [x + 5.1, y - h], [x + 5.1, y + h], [x - 5.1, y + h]], [edge], 0, COPPER, L.metal); k.sides(edge, -.16, 0, FRAME, L.smooth, 1);
  for (let j = Math.ceil((y - h + .03) / (FLOOR / 6)); j * FLOOR / 6 < y + h - .03; j++) { const v = j * FLOOR / 6, a = Math.abs(v - y), w = a > R ? 0 : Math.min(R, R * Math.SQRT2 - a); for (const [p, q] of w ? [[-5.1, -w], [w, 5.1]] : [[-5.1, 5.1]]) k.rect(x + p, x + q, v - .022, v + .022, .006, SEAM, L.smooth); }
  k.pane(x - R, x + R, y - R, y + R, -.16, 0);
  k.glass.at(-1)[7] = MIRROR;
  k.ring(octagon(x, y, R - .055), octagon(x, y, R + .075), 0, .045, FRAME);
  for (const s of [-1, 1]) {
    const u = x + s * R / 3, z = y + s * R / 3;
    k.rect(u - .035, u + .035, y - R, y + R, -.11, FRAME, L.smooth);
    k.rect(x - R, x + R, z - .04, z + .04, -.10, FRAME, L.smooth);
  }
}

// ---------- a facet: a triangle or a rectangle of the folded skin, worked out one storey at a time ----------
// Everything is a convex piece of the facet, so windows are cut off by a fold and go on round it on the next facet.
const cut = (pts, a, b, c) => pts.flatMap((p, i) => { // keep a*u + b*v <= c
  const q = pts[(i + 1) % pts.length], P = a * p[0] + b * p[1] - c, Q = a * q[0] + b * q[1] - c, t = P / (P - Q), m = () => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  return P <= 1e-6 ? Q > 1e-6 && P < -1e-6 ? [p, m()] : [p] : Q < -1e-6 ? [m()] : [];
});
const span = (pts, u0, u1, v0, v1) => cut(cut(cut(cut(pts, -1, 0, -u0), 1, 0, u1), 0, -1, -v0), 0, 1, v1);
const size = pts => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);

// The triangular facets meet along the eight lines joining each lower corner to the two nearest upper ones.
// Move the whole facade frame, including the window reveals, from its base edge towards the opposite point.
function fold(k, point, base, tip) {
  const at = k.at.bind(k), c = at(k.L / 2, base), dx = (point[0] - c[0]) / (tip - base), dz = (-point[1] - c[2]) / (tip - base);
  k.at = (u, h, o = 0) => {
    const p = at(u, h, o); p[0] += dx * (h - base); p[2] += dz * (h - base); return p;
  };
  const ny = -dx * k.N[0] - dz * k.N[2], f = Math.hypot(ny, 1);
  k.N = [k.N[0] / f, ny / f, k.N[2] / f];
}

const LO = .24, HI = 2.84, DEEP = 1.55; // a window's foot and head above the floor, how far a loggia goes in
// outline: the facet; mitre: how far a loggia's back wall keeps from an open corner, as a share of its depth
function facet(k, outline, rails, mitre) {
  const mid = k.L / 2, shape = outline.map(([u, v]) => [u - mid, v]), P = ([u, v], o = 0) => k.at(u + mid, v, o);
  const side = v => { const l = span(shape, -99, 99, v - .0005, v + .0005).map(p => p[0]); return l.length ? [Math.min(...l), Math.max(...l)] : [0, 0]; };
  const put = (pts, o, col, lay) => { if (pts.length > 2 && size(pts) > .002) k.poly(pts.map(([u, v]) => [u + mid, v]), [], o, col, lay); };
  const quad = (a, b, c, d, col) => { const e = b.map((v, i) => v - a[i]), f = d.map((v, i) => v - a[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1; k.pen.quad(a, b, c, d, n.map(v => v / l), [0, 0, 1, 0, 1, 1, 0, 1], col, L.smooth, 0); };
  // smooth plates with a dark seam above each, six to a storey
  const wall = pts => { if (pts.length < 3) return; put(pts, 0, COPPER, L.metal); const v = pts.map(p => p[1]), h = FLOOR / 6; for (let j = Math.ceil((Math.min(...v) + .03) / h); j * h < Math.max(...v) - .03; j++) put(span(pts, -99, 99, j * h - .022, j * h + .022), .006, SEAM, L.smooth); };
  const frame = (pts, o) => { const c = [0, 1].map(j => pts.reduce((s, p) => s + p[j], 0) / pts.length); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .08) return; let n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; if ((c[0] - p[0]) * n[0] + (c[1] - p[1]) * n[1] < 0) n = n.map(v => -v); put(cut(pts, n[0], n[1], p[0] * n[0] + p[1] * n[1] + .075), o, FRAME, L.smooth); }); };
  const glass = (pts, o) => { const right = pts.length === 4 && Math.abs(pts[0][0] - pts[3][0]) < .01 && Math.abs(pts[1][0] - pts[2][0]) < .01; if (right) { const [a, , c] = pts, dark = a[1] > 50 && a[1] < 61 && Math.abs(a[0]) < 6; k.pane(a[0] + mid, c[0] + mid, a[1], c[1], o, dark ? 0 : 1, true); return; }
    for (let i = 1; i + 1 < pts.length; i += 2) { const d = pts[i + 2] || pts[0], l = [pts[0], pts[i], pts[i + 1], d].map(p => P(p, o)); k.glass.push([...l, k.N, 0, [0, 0], MIRROR]); } };
  // the depth of an opening along one of its edges, facing into it
  const reveal = (p, q, d, col) => quad(P(p), P(q), P(q, -d), P(p, -d), col);

  // one storey: openings [from, to, 'loggia' or not]; 'edge' for as far as the facet goes
  const row = (y, list, lo = y + LO, hi = y + HI) => {
    const dial = list.some(q => q[2] === 'dial'), band = (a, b) => span(shape, -99, 99, a, b), rest = band(lo, hi); for (const b of [band(y, lo), band(hi, y + FLOOR)]) dial ? (wall(cut(b, 1, 0, -5.1)), wall(cut(b, -1, 0, -5.1))) : wall(b);
    const l = list.map(([a, b, open]) => ({ a: a === 'edge' ? -99 : a, b: b === 'edge' ? 99 : b, open })).sort((p, q) => p.a - q.a); let last = -99;
    for (const { a, b, open } of l) {
      if (a > last) wall(cut(cut(rest, -1, 0, -last), 1, 0, a)); last = b; if (open === 'dial') continue;
      const pts = cut(cut(rest, -1, 0, -a), 1, 0, b); if (pts.length < 3 || size(pts) < .15) { wall(pts); continue; }
      const corner = a < -90 || b > 90, d = open ? DEEP : corner ? .03 : .11, [l0, r0] = side(lo), [l1, r1] = side(hi), end = (v, s) => Math.max(a, Math.min(b, s < 0 ? v === lo ? l0 : l1 : v === lo ? r0 : r1));
      const A = end(lo, -1), B = end(lo, 1), C = end(hi, 1), D = end(hi, -1), m = open ? mitre * DEEP : 0, inL = a < -90 ? m : 0, inR = b > 90 ? m : 0;
      // floor and ceiling; the corner of an open one is cut on the slant and meets its neighbour's
      if (B - A > .02) quad(P([A, lo]), P([B, lo]), P([B - inR, lo], -d), P([A + inL, lo], -d), open ? DARK : FRAME);
      if (C - D > .02) quad(P([D + inL, hi], -d), P([C - inR, hi], -d), P([C, hi]), P([D, hi]), open ? SOFFIT : FRAME);
      if (a > -90) reveal([D, hi], [A, lo], d, open ? SOFFIT : FRAME); if (b < 90) reveal([B, lo], [C, hi], d, open ? SOFFIT : FRAME);
      if (open) { const back = [[A + inL, lo], [B - inR, lo], [C - inR, hi], [D + inL, hi]], w = back[1][0] - back[0][0]; put(back, -d, FRAME, L.smooth); const u0 = Math.max(back[0][0], back[3][0]) + .08, u1 = Math.min(back[1][0], back[2][0]) - .08; if (u1 - u0 > .5) { const g = [[u0, lo + .05], [u1, lo + .05], [u1, hi - .1], [u0, hi - .1]]; glass(g, -d + .02); frame(g, -d + .05); if (w > 1.9) put(span(g, (u0 + u1) / 2 - .04, (u0 + u1) / 2 + .04, lo, hi), -d + .05, FRAME, L.smooth); }
        const r = span(pts, -99, 99, lo + .02, lo + 1.05); if (r.length > 2) { rails.push(r.map(p => P(p, -.06))); put(span(pts, -99, 99, lo + 1.05, lo + 1.09), -.05, DARK, L.smooth); } continue; }
      glass(pts, -d); frame(pts, -d + .03);
      // a wide one is divided in a broad and a narrow pane
      const u0 = Math.max(A, D), u1 = Math.min(B, C), wide = u1 - u0; if (wide > 1.5) for (const f of wide > 3 ? [.36, .72] : [.64]) { const u = u0 + wide * f; put(span(pts, u - .04, u + .04, lo, hi), -d + .03, FRAME, L.smooth); }
      if (wide > 1.2 && wide < 2.3 && lo > 3) rails.push(span(pts, u0 + .06, u1 - .06, lo + .05, lo + .95).map(p => P(p, -d + .06)));
    }
    wall(cut(rest, -1, 0, -last));
  };
  return { row, wall, put, mid, half: mid };
}

export function* build(city, mat, night) {
  const shop = workshop(city, night), [base, top] = NAMED.kampanilen.ids.map(shop.B);
  const corners = b => [0, 3, 6, 9].map(j => b.r[0][j]);
  const low = corners(base), high = corners(top), roof = top.H, y = floor => roof - (19 - floor) * FLOOR;
  const dialY = y(15) + FLOOR / 2, walls = [], rails = [], both = l => l.flatMap(([a, b, open]) => [[a, b, open], [b === 'edge' ? 'edge' : -b, -a, open]]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    { // the upper part: rows counted from the top, as in the photos. At each corner open and glazed rooms take turns
      const k = shop.kit(high[i], high[j]), s = facet(k, [[0, y(12)], [k.L, y(12)], [k.L, roof], [0, roof]], rails, 1), x = s.half; walls.push(k);
      for (let n = 1; n < 8; n++) { const l = [], wide = n === 3 || n === 5 ? 3.9 : 2.5; for (const [c, e] of [[i, -1], [j, 1]]) { const add = (a, b, open) => l.push(e < 0 ? [a === 0 ? 'edge' : a - x, b - x, open] : [x - b, a === 0 ? 'edge' : x - a, open]); (n + c) % 2 ? (add(0, 2.9, 1), add(2.9, 3.9)) : add(0, wide); }
        if (n === 1 || n === 7) l.push(...both([[1.1, 3.2]])); if (n === 2 || n === 6) l.push(...both([[1.4, 3.3], [3.3, 5.9, 1]])); if (n > 2 && n < 6) l.push([-5.1, 5.1, 'dial']); s.row(y(19 - n), l); }
      dialWindow(k, dialY); k.box(0, k.L, roof - .16, roof + .04, -.22, .05, FRAME);
      rails.push([[.45, roof + .05], [k.L - .45, roof + .05], [k.L - .45, roof + 1.15], [.45, roof + 1.15]].map(p => k.at(p[0], p[1], -.45))); k.box(.42, k.L - .42, roof + 1.13, roof + 1.17, -.47, -.43, DARK);
    }
    { // its foot, a triangle that comes to a point on a corner of the lower part
      const k = shop.kit(high[i], high[j]); fold(k, low[i], y(12), y(6)); const s = facet(k, [[k.L / 2, y(6)], [k.L, y(12)], [0, y(12)]], rails, .414);
      [[], [[.4, 'edge']], [[.5, 2.1]], [[1.9, 3], [3, 'edge', 1]], [[1.6, 3.5], [5.6, 'edge']], [[1.4, 3.3], [3.3, 5.9, 1], [8.1, 'edge']]].forEach((l, n) => s.row(y(6 + n), both(l)));
    }
    { // the triangle that rises from the lower part to a corner of the upper one
      const k = shop.kit(low[i], low[j]); fold(k, high[j], y(6), y(12)); const s = facet(k, [[0, y(6)], [k.L, y(6)], [k.L / 2, y(12)]], rails, .414), e = i % 2 ? 1 : -1, turn = l => l.map(([a, b, open]) => e > 0 ? [a, b, open] : [-b, -a, open]);
      [turn([[-7.5, -5.8], [-3.6, -1, 1], [1.2, 2.9], [5.4, 7.2]]), [...both([[6.1, 'edge']]), ...turn([[-4.3, -2.6], [-.5, 2], [3.7, 5.2]])], turn([[-4.5, -2.8], [-.9, .8], [2.5, 4.4]]), [...both([[2.1, 'edge', 1]]), [-.9, .9]], both([[.55, 'edge']]), both([[.05, 'edge']])].forEach((l, n) => s.row(y(6 + n), l));
    }
    { // the lower part
      const k = shop.kit(low[i], low[j]), s = facet(k, [[0, 0], [k.L, 0], [k.L, y(6)], [0, y(6)]], rails, 1), x = s.half, w = x - 4.3;
      for (let n = 1; n < 6; n++) { const l = []; for (const [c, e] of [[i, -1], [j, 1]]) { const open = (n + c) % 2 ? 1 : 0, a = open ? 3.6 : 3.3; l.push(e < 0 ? ['edge', a - x, open] : [x - a, 'edge', open]); } for (let q = 0; q < 4; q++) { const open = n % 2 === 1 && q === (n + i) % 4, u = (q - 1.5) / 2 * w + (n % 2 ? .45 : -.45), h = open ? 1.25 : .86; l.push([u - h, u + h, open]); } s.row(y(n), l); }
      s.row(0, Array.from({ length: 5 }, (_, q) => { const u = (q - 2) * k.L / 5; return [u - k.L / 10 + .28, u + k.L / 10 - .28]; }), .12, y(1) - .5); k.box(.02, k.L - .02, y(1) - .46, y(1) - .3, 0, .38, DARK);
    }
    yield;
  }
  // The roof garden and plant room are already furnished in terraces.js.
  flat(shop.pen, high, roof, FRAME, L.smooth);
  const { dial, tick } = clocks(walls, dialY, night);
  shop.group.add(dial, clearRails(rails));
  yield { ...shop.finish(mat), lamps: [], tick };
}
