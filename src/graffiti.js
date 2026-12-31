// One sheet for the goods yard, railway cutting and Ringgadebroen. Original drawings.
// 24 long pieces, a gable, 32 small drawings and 24 signatures in the right margin.
import * as THREE from 'three';
import { canvas } from './art.js';

// Indices 0–7 are on the ramps, 8–9 by the skate park, 10–11 on the bridge, 12–23 along the tracks.
// The gaps are a shoal of fish and two freehand signatures.
const words = ['SPOR', null, 'LYS', 'RO', 'EKKO', 'PULS', 'SOL', 'SUS',
  'RUL', 'KLIK', 'FRI', 'ILTE', 'FROST', 'LOOP', 'SKY', null, 'PIFT', 'KURS', 'STIL', 'SOLO', 'FOKUS', null, 'KRAFT', 'KORT'];
const glyph = {
  S: 'M44 5L33 17Q18 11 18 18C18 22 49 15 42 36Q39 50 9 46L0 33Q26 38 25 31C-16 31 1 -8 44 5Z',
  P: 'M0 5Q48 -8 43 15Q42 35 21 33L26 44L3 48L6 21L-3 23ZM20 14V25Q36 14 20 14Z',
  O: 'M18 1C60 -8 45 53 16 46Q-2 44 2 22Q4 6 18 1ZM24 14C19 12 12 35 21 32Q32 24 24 14Z',
  R: 'M-2 6Q43 -10 42 10Q41 23 30 25L47 39L28 48L18 31L21 45L1 47L5 18L-4 20ZM18 12V21Q34 10 18 12Z',
  F: 'M1 3L45 0L40 15L20 14V20L34 17L32 32L19 30L23 45L2 48L6 18L0 20Z',
  L: 'M0 5L26 0L20 30L44 24L39 46L0 47L5 16Z',
  Y: 'M-2 5L16 0L20 16L29 0L46 6L27 29L30 44L8 48L12 29Z',
  I: 'M4 3L43 0L40 14L30 15L26 33L43 30L44 44L1 47L0 34L10 34L12 16L1 19Z',
  E: 'M2 5L44 0L39 15L20 14L18 19L34 18L31 28H18V33L45 29L39 47L1 45L6 16L-2 19Z',
  K: 'M-1 5L19 1L17 17L30 -1L46 5L28 24L46 39L29 48L16 31L19 46L0 44L4 14Z',
  U: 'M2 3L22 1Q10 35 21 32Q27 30 26 5L45 0Q46 48 19 47Q-4 49 2 3Z',
  A: 'M-3 42L14 3L36 0L44 46L28 48L26 38L16 39L13 47ZM19 27L26 26L24 13Z',
  T: 'M0 2L46 0L43 19L28 16L31 45L9 48L13 17L-2 21Z'
};
const colours = ['a692cf 675586 f5c64c d95c4a', '5ac4b2 246578 ff9459 d44435', 'd8d6ca 82899a ede3cc 6680af',
  'fb978e 9a4555 f4dc80 439f97', '8bc6ed 445fa4 ef8878 916cb0', 'b2cf68 32766a f7baaf c47372', 'f6ad47 ba4538 9bc3e1 4c6a9c'];
function tile(i) {
  if (i < 24) return [i % 4 * 224, (i >> 2) * 64, 224, 64];
  if (i === 24) return [0, 384, 256, 128];
  if (i < 41) return [256 + (i - 25) % 12 * 64, i < 37 ? 384 : 448, 64, 64];
  if (i < 49) return [512 + (i - 41) * 32, 448, 32, 64];
  if (i < 57) return [768 + (i - 49) % 4 * 64, i < 53 ? 448 : 480, 64, 32];
  return [896 + (i - 57) % 2 * 64, ((i - 57) >> 1) * 32, 64, 32];
}

// Different hands, from a single marker stroke to a silver outline.
const hands = [
  'M6 17L20 6L10 21L23 14L21 23L32 7L28 21L44 6L37 21L57 11M11 26L49 22',
  'M8 11Q16 3 21 9L7 22Q27 7 19 24L33 8Q18 25 33 20L40 7L38 20L55 7L47 20M52 22L57 19',
  'M9 22Q4 6 14 8T15 20L19 9Q29 4 25 20L29 10Q33 6 36 18L41 6Q50 3 47 17Q58 7 56 18',
  'M6 21L14 7L17 23L29 6L24 24L39 7L36 20L47 10L45 22L57 5M7 15L54 13',
  'M8 9Q24 3 10 18Q6 24 20 20L31 5L21 23L39 8L35 21L43 7Q56 5 48 16L57 14M13 26L50 20',
  'M7 21C9 4 26 6 13 19S31 17 26 9Q25 23 37 17T48 7L40 21L55 10M32 25L54 20',
  'M6 17L14 7L11 21L27 8L21 20L36 6L32 23L46 9L41 21L57 9L52 22M8 25L28 22',
  'M8 12Q18 1 17 12T8 22L27 9Q36 4 25 22L36 11L41 20L46 8L55 20M17 26Q36 20 53 24'
];

function draw(g) {
  const ink = '#221f30', cream = '#fff3d4';
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const path = (d, c, s, w) => {
    const p = new Path2D(d);
    if (s) { g.lineWidth = w; g.strokeStyle = s; g.stroke(p); }
    if (c) { g.fillStyle = c; g.fill(p, 'evenodd'); }
    return p;
  };
  const at = (x, y, a, fn) => { g.save(); g.translate(x, y); g.rotate(a); fn(); g.restore(); };
  g.lineJoin = g.lineCap = 'round';
  for (let i = 0; i < 81; i++) {
    let n = 401 + i * 19831;
    const r = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
    const [x, y, width, h] = tile(i), w = i < 24 ? 256 : width;
    const [base, low, gold, pop] = colours[(i * 3 + Math.floor(i / 7)) % colours.length].split(' ').map(c => '#' + c);
    g.save(); g.translate(x, y); g.scale(width / w, 1); g.beginPath(); g.rect(3, 3, w - 6, h - 6); g.clip();
    const tag = (x, y, c, scale) => at(x, y, -.4 + r() * .5, () => {
      g.scale(scale, scale);
      let d = r() < .5 ? 'M0 8Q5 -3 13 0L0 23' : 'M11 20Q-5 5 6 3T2 27';
      for (let j = 0; j < 5; j++) d += 'Q' + (j * 8 + 22) + ' ' + (-15 + r() * 30) + ' ' + (j * 8 + 8) + ' ' + (14 + r() * 10);
      path(d + (r() < .5 ? 'L52 0M3 32Q24 23 53 25L30 32' : 'L53 5L49 25M8 29L45 28M6 34L22 32'), null, c, 2 + r() * 2);
    });
    const eye = (x, y, size) => { dot(x, y, size, ink); dot(x, y, size * .82, cream); dot(x - size * .23, y, size * .46, ink); dot(x, y - size * .24, size * .16, cream); };
    if (i < 24) {
      // Older coats stick out between the letters. Bake the layers once, including the uneven skyline.
      const seed = n;
      for (let j = 0; j < 11; j++) {
        const u = j * 24, v = 2 + r() * 12;
        g.fillStyle = [low, pop, '#605966', base, '#565358'][Math.floor(r() * 5)];
        g.fillRect(u, v + 10, 26, 54);
        dot(u + 12, v + 13, 13 + r() * 7, g.fillStyle);
      }
      for (let j = 0; j < 9; j++) tag(j * 29 - 11, 5 + r() * 38, j % 3 ? ink : cream, .9 + r() * .8);
      n = seed;
    }
    if (i >= 57) {
      const j = i - 57, c = j < 8 ? ink : j < 16 ? cream : j % 2 ? base : gold;
      const d = hands[j % hands.length].replace(/\d+/g, v => Math.round(+v + 4 * r() - 2));
      if (j >= 16) path(d, null, ink, 5);
      path(d, null, c, 2.2 + r() * 1.4);
      if (j % 3 === 1) path('M7 7L6 4L11 6L16 4L15 7', null, c, 1.6);
      if (j % 3 === 2) path('M19 26L47 23L42 27', null, c, 1.7);
    } else if (i === 15 || i === 21) {
      // Quick silver outlines over older signatures.
      for (let j = 0; j < 5; j++) tag(10 + 44 * j, 20 + r() * 12, j % 2 ? ink : low, .89);
      at(34, 17, -.034, () => {
        g.scale(3.55, 1.16);
        const d = i === 15 ? 'M1 22Q-2 0 7 0T3 13L15 0L11 29Q24 -21 19 24L30 3L26 24L36 0L40 23L46 0L43 26L54 8M0 35L47 28' :
          'M0 15L14 0L4 25L17 14L18 26L25 1L20 28L36 2L30 24L48 2L36 29L54 13M6 31L40 30';
        path(d, null, ink, 6); path(d, null, i === 15 ? cream : base, 3.3);
      });
    } else if (i === 1) {
      // A shoal of fish with staggered tails.
      for (let j = 0; j < 5; j++) at(24 + j * 50, 20 + r() * 24, .45 * r() - .22, () => {
        path('M-17 0Q-5 -22 14 -4L27 -13V13L14 4Q-4 22 -17 0Z', j % 2 ? base : gold, ink, 4);
        eye(-5, -1, 5);
      });
    } else if (i === 24) {
      // A flock against the sun. The gable is cut to its roofline by the mesh.
      g.scale(1, h / 64); g.fillStyle = low; g.fillRect(0, 0, 256, 64);
      dot(128, 33, 24, gold); dot(128, 33, 17, pop);
      [cream, base, low, ink].forEach((c, j) => at(0, 4 * j, 0, () => path('M0 32 Q45 14 94 35T192 37L256 26V67H0Z', c)));
      for (let j = 0; j < 7; j++) at(20 + j * 36, 46 - 6 * (3 - Math.abs(3 - j)) + 11 * r(), r() * .6 - .3, () => {
        g.scale(.65 + r() * .65, .7);
        path('M-20 1Q-7 -7 0 1Q8 -6 21 0Q6 0 0 10Q-5 2 -20 1', ink, cream, 2);
      });
    } else if (i < 24) {
      const word = words[i], step = (i ? 195 : 169) / word.length, tilt = r() * .52 - .3, round = i % 3 !== 2;
      if (round) for (let j = 0; j < 29; j++) dot(22 + r() * 210, 21 + r() * 21, 4 + r() * 16, j % 4 ? low : pop);
      else path('M12 52L52 20L19 9L200 17L246 6L215 34L252 48L85 42Z', pop, ink, 4);
      tag(5, 28, i % 2 ? ink : cream, .62);
      const letters = Array.from(word, (letter, j) => {
        const a = r() * .24 - .12, sy = .81 + r() * .12, bounce = r() * 3 - 1.5;
        return fn => at(24 + (j + .5) * step, 30 + bounce, a, () => { g.transform(step / 39, 0, tilt, sy, -step * .53 - tilt * 22, -sy * 23); fn(glyph[letter], j); });
      });
      for (const [offset, width, c] of [[2, 10, cream], [3, 7, ink]]) for (const letter of letters) letter(d => { g.translate(offset, offset); path(d, c, c, width); });
      for (const letter of letters) letter((d, j) => {
        const fill = (i + j) % 3 === 1 ? gold : base;
        g.save(); g.clip(path(d, fill, ink, 5), 'evenodd');
        path(i % 2 ? 'M0 13L50 37V55H0Z' : 'M0 25Q15 34 25 25T50 25V55H0Z', fill === gold ? '#62243555' : low);
        for (let k = 0; k < 9; k++) dot(r() * 44, r() * 48, .6 + r() * 3, k % 2 ? '#22183144' : '#fffbe356');
        path('M6 17L8 8L28 6', null, cream, 1.8); g.restore();
      });
      if (!i) { // the railway pigeon
        at(218, 29, -.09, () => {
          path('M-8 26V16M7 16L9 26', null, ink, 3);
          path('M-12 -4Q-8 -25 9 -9L15 7L32 2Q25 23 -4 20Q-15 17 -12 -4Z', base, ink, 5);
          path('M-11 -7L-26 1L-10 3Z', gold, ink, 3); eye(-4, -4, 6);
          path('M-10 -12Q-6 -26 9 -18L14 -10L-21 -12Z', pop, ink, 3);
          path('M0 11Q10 5 26 9Q12 21 0 11Z', low, ink, 2);
        });
      } else tag(214, 24, i % 2 ? cream : ink, .68);
    } else if (i >= 49) {
      g.scale(1, .58); tag(6, 14, i % 2 ? ink : cream, .94);
    } else if (i >= 41) {
      // Pale block letters high up on the piers.
      g.scale(.5, 1);
      const d = glyph['FOKUSLYR'[i - 41]];
      at(10, 5, 0, () => { at(3, 4, 0, () => path(d, ink, ink, 4)); path(d, cream, ink, 3); });
      if (i % 2) { g.scale(1, .52); tag(3, 83, pop, 1); }
    } else if (i === 26 || i === 31 || i === 38) {
      const d = i === 26 ? 'M33 5L10 34L28 32L19 59L54 22L37 24L47 5Z' :
        i === 31 ? 'M6 14L22 27L32 6L41 28L57 11L51 48L11 53Z' : 'M4 23L24 25L35 4L39 23L60 23L41 34L46 57L29 41L9 55L18 35Z';
      path(d, gold, ink, 5); eye(32, 31, 8);
    } else if (i % 3 === 0) {
      tag(5, 20, ink, 1); tag(6, 18, i % 2 ? cream : gold, .96);
    } else {
      const ears = i % 2 ? 'M9 34L6 5L24 17L43 15L56 4L54 37' : 'M7 32Q8 -14 54 19L57 34';
      path(ears + 'Q55 59 32 56Q9 55 9 34Z', base, ink, 5);
      if (i % 4 === 1) eye(32, 27, 14);
      else { eye(21, 26, 8 + r() * 4); eye(42, 27, 7 + r() * 4); }
      path('M16 40Q30 ' + (i % 2 ? 55 : 36) + ' 47 39L34 49Z', gold, ink, 3);
    }
    if (i < 24) {
      // A newer hand writes across part of the old piece.
      tag(10 + r() * 186, 36 + r() * 11, i % 2 ? ink : cream, .73 + r() * .45);
      g.fillStyle = '#36253127'; g.fillRect(0, 0, w, h);
    }
    // Flecks of missing paint and runs of ink, also on the low-resolution sheet.
    g.globalCompositeOperation = 'destination-out';
    if (i === 24) {
      // Mortar courses interrupt the paint, like the brickwork on the loading shed.
      g.fillStyle = '#0005';
      for (let j = 0; j < 64; j += 2) g.fillRect(0, j, 256, .45);
    }
    for (let j = 0; j < w * .55; j++) dot(r() * w, r() * h, r() * .97, '#000b');
    for (let j = 0; j < 7; j++) { g.fillStyle = '#0008'; g.fillRect(r() * w, r() * h, .75, 4 + r() * 11); }
    g.restore();
  }
}

let material;
export function graffiti(group, place) {
  const positions = [], normals = [], uv = [], indices = [];
  function panel(k, i, start, end, bottom, top, depth = .012, peak = top, left = 0, span = 1) {
    const [x, y, w, h] = tile(i), first = positions.length / 3;
    const point = (u, v) => {
      positions.push(...k.at(u, v, depth)); normals.push(...k.N);
      uv.push((x + w * (left + span * (u - start) / (end - start))) / 1024, 1 - (y + h * (peak - v) / (peak - bottom)) / 512);
    };
    point(start, bottom); point(end, bottom); point(end, top); point(start, top);
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    if (peak > top) { point((start + end) / 2, peak); indices.push(first + 3, first + 2, first + 4); }
  }
  // Walk the sheet in steps coprime to 24. Ink, chalk and colour alternate.
  let next = place.length;
  function tag(k, mid, bottom, width, height, depth = .024) {
    const i = next++ * 11 % 24;
    panel(k, 57 + i, mid - width / 2, mid + width / 2, bottom, bottom + height, depth);
  }
  // Remnants of previous pieces. Vary which part survives on each patch of wall.
  let coat = place.length * 3;
  function cover(k, start, end, bottom, top, depth = .007) {
    const j = coat++, span = Math.min(.86, (end - start) / (top - bottom) * .22);
    const left = .055 + (.89 - span) * ((j * .618) % 1);
    panel(k, j * 7 % 24, start, end, bottom, top, depth, top, left, span);
  }
  function finish() {
    if (!indices.length) return;
    if (!material) {
      material = new THREE.MeshStandardMaterial({ map: canvas(1024, 512, draw), alphaTest: .42, roughness: .96, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      material.userData.shared = true; // the bridge unloads while the station still uses this sheet
    }
    const geo = new THREE.BufferGeometry();
    for (const [name, a, size] of [['position', positions, 3], ['normal', normals, 3], ['uv', uv, 2]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(a, size));
    geo.setIndex(indices); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = 'Graffiti ' + place; mesh.receiveShadow = true; mesh.userData.near = 140;
    group.add(mesh);
  }
  return { panel, tag, cover, finish };
}
