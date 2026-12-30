// The car park behind Prismet with its painted floor, as numbers. Shared by scripts/build-data.mjs, src/ground.js and src/prispark.js. Measured on the aerial photo: ovals, rows of bays, walls; the letters in them are judged from pictures on Mapillary of 2016 (tryl, CC BY-SA) and strewn by rule.
export const LOTS = [[[-973.7, 201.7], [-987.6, 197.5], [-985.5, 150], [-985.6, 137.5], [-977, 136], [-972.3, 141.1], [-931.7, 152.2], [-934.8, 164.4], [-932.6, 186.3], [-944, 193.3], [-945.6, 199.1], [-957.9, 205.9], [-964.3, 204]]], BARE = [[-1037.4, 183.9], [-1038.2, 131.5], [-990, 146.3], [-984.5, 146.3], [-987.6, 197.5]]; // BARE: the ground towards Herningvej, where a filling station stood
export const LAWN = [[-1037.5, 131], [-1035.4, 122.2], [-987.6, 136.8], [-986.3, 138.2], [-986.3, 143], [-990, 145.6]];
export const HATCH = 1010369843;
export const WALLS = [[[-978.9, 163], [-983.3, 179.3]], [[-971.8, 164.9], [-977.6, 186.4]], [[-934.8, 164.4], [-931.7, 152.2], [-972.3, 141.1], [-973.7, 146.2]]]; // brick, about 1.1 m
// the paint: ovals of turquoise [x, y], and blocks of bays filled with small white letters: a corner, the way along it, length, depth, bays
export const OVALS = [[-980.2, 196.1], [-966.9, 199], [-956.8, 200.5], [-952, 198.1], [-957.9, 192], [-968.6, 185.7], [-947.7, 189.1], [-951.5, 180.6], [-962.1, 177.2], [-965.4, 168.2], [-941.2, 173.4], [-952.1, 171.5], [-945, 160.6], [-957.4, 158.5], [-964.4, 150.2]];
const row = (a, b, d, n) => ({ a, h: Math.atan2(b[1] - a[1], b[0] - a[0]), l: Math.hypot(b[0] - a[0], b[1] - a[1]), d, n });
export const ROWS = [row([-954.4, 159.9], [-959.2, 191.2], 4.6, 12), row([-954.4, 159.9], [-959.2, 191.2], -4.6, 12), row([-970.2, 167], [-975, 185], 4.6, 7), row([-969.6, 142.6], [-936.2, 151.7], -4.6, 13)];
const R = (i, j) => { const x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return x - Math.floor(x); };
// where cars stand: [x, y, heading, colour]
export const CARS = ROWS.flatMap((r, i) => Array.from({ length: r.n }, (_, k) => { const g = r.l / r.n * (k + .5), e = -r.d / 2, C = Math.cos(r.h), S = Math.sin(r.h); return R(i + 3, k) < .42 && [+(r.a[0] + C * g - S * e).toFixed(2), +(r.a[1] + S * g + C * e).toFixed(2), +(r.h + Math.PI / 2 * (R(k, i) < .7 ? 1 : -1)).toFixed(2), Math.floor(R(k + 9, i) * 7)]; }).filter(Boolean));
// a P of straight pieces: stem and bowl, 1 m tall, as two convex pieces
const P = [[[-.36, -.5], [-.1, -.5], [-.1, .5], [-.36, .5]], [[-.1, -.1], [.18, -.1], [.36, .08], [.36, .32], [.18, .5], [-.1, .5]]];
export function parkPaint(pen, mine, hex, lay) {
  const mean = p => [0, 1].map(k => p.reduce((s, q) => s + q[k], 0) / p.length), poly = (r, z, col) => { for (let i = 1; i + 1 < r.length; i += 2) { const q = [r[0], r[i], r[i + 1], r[i + 2] || r[0]]; pen.quad(...q.map(p => [p[0], z, -p[1]]), [0, 1, 0], q.flat(), col, lay, 0); } };
  const letter = (x, y, a, k, z, col) => { const C = Math.cos(a) * k, S = Math.sin(a) * k; for (const r of P) poly(r.map(([u, v]) => [x + C * u - S * v, y + S * u + C * v]), z, col); }, BLUE = hex('#7cc3cc'), WHITE = hex('#dcdbd6'), TAR = hex('#5d5f61');
  ROWS.forEach((r, i) => { const C = Math.cos(r.h), S = Math.sin(r.h), p = (g, e) => [r.a[0] + C * g + S * e, r.a[1] + S * g - C * e], w = r.l / r.n, D = Math.abs(r.d), q = Math.sign(r.d); for (let k = 0; k < r.n; k++) { const m = p(w * (k + .5), r.d / 2); if (!mine(...m)) continue; // each bay: a border of small letters and larger ones strewn inside
    for (let j = 0; j < 9; j++) { const z = .0105, e = q * (.25 + (D - .5) * j / 8); letter(...p(w * k + .2, e), R(j, k) * 6.3, .42, z, WHITE); } for (let j = 0; j < 5; j++) letter(...p(w * (k + (j + .5) / 5), q * (D - .25)), R(j + 20, k) * 6.3, .42, .0105, WHITE);
    for (let j = 0; j < 8; j++) letter(...p(w * k + .75 + (j % 2) * (w - 1.3) + (R(j, k + i * 40) - .5) * .3, q * (.55 + (j >> 1) * 1.05 + (R(j + 5, k) - .5) * .3)), R(k, j + i) * 6.3, .55 + .25 * R(j, i + k), .0105, WHITE); } });
  OVALS.forEach(([x, y], i) => { if (!mine(x, y)) return; const h = 1.7 * R(i, 1), a = 3.9, b = 2.5, on = (t, k = 1) => { const u = Math.cos(t) * a * k, v = Math.sin(t) * b * k; return [x + Math.cos(h) * u - Math.sin(h) * v, y + Math.sin(h) * u + Math.cos(h) * v]; }; const ring = Array.from({ length: 28 }, (_, j) => on(j / 28 * 2 * Math.PI)); for (let j = 0; j < 28; j++) poly([[x, y], ring[j], ring[(j + 1) % 28]], .0125 + (i % 3) * .0006, BLUE);
    for (let j = 0; j < 13; j++) letter(...on(j * 2.4, Math.sqrt((j + .4) / 13) * .84), R(j, i) * 6.3, .55 + .2 * R(i, j), .0155, TAR); });
}
