// Six named houses of the inner town that are built by hand once the town stands: which houses of the map each draws, its middle, and how far it reaches. `tall` is what flying should meet and the map does not know.
const run = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const NAMED = {
  mejlborg: { ids: [636008744], at: [477, 664], r: 50 },
  toldboden: { ids: [...run(1013135423, 1013135441), ...run(1013135443, 1013135448), 1013135450, ...run(1013135454, 1013135469)], at: [348, -48], r: 60 },
  europahuset: { ids: [109331291, 231542854], at: [303, -217], r: 40 },
  ridehuset: { ids: [143718413, 269481854, 269481856, 269481858, 269481860], at: [-354, -330], r: 45 },
  politi: { ids: [107363070], at: [198, -363], r: 60 },
  johannes: { ids: run(1416507083, 1416507104), at: [167, 1461], r: 40 },
};
const ring = (x, y, r) => [Array.from({ length: 8 }, (_, i) => [x + r * Math.cos(i * Math.PI / 4), y + r * Math.sin(i * Math.PI / 4)])];
export const TALL = [[486.6, 693.1, 3, 31], [360.9, -37, 4.5, 21]].map(([x, y, r, H]) => ({ r: ring(x, y, r), H, y: 0, roof: { flat: 1 } })); // the towers of Mejlborg and Toldboden
