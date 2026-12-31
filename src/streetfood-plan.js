// The long tables in the yard of Aarhus Street Food, read on the aerial photo: x, y, heading, length. build-data seats people at them, streetfood.js draws them.
const A = -1.1858 + Math.PI / 2, rows = [];
for (let i = 0; i < 5; i++) for (const s of [0, 1, 2]) rows.push([+(84.6 + i * -.2 + s * 4.7 + .4 * i).toFixed(2), +(-498.4 - i * 2.05 + s * 1.9).toFixed(2), A, 4.2]);
export const TABLES = [...rows, [90.5, -513.6, .5, 2.2], [95.6, -511.6, -.6, 2.2], [101.4, -512.4, 1.2, 2.2], [92, -517.6, .2, 2.2], [98.2, -517.4, A, 4.2], [103.8, -515.2, A, 4.2], [105, -518.6, A, 2.2], [95.2, -523, .4, 2.2]];
