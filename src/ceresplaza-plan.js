// How high each piece of Ceres Plaza stands, by its number in our map, and where the office house at the corner really ends. Read by src/ceresplaza.js, src/ceresfront.js and scripts/build-data.mjs.
// The map has the whole block as one outline. The office house (12), the brewery's old front of two storeys (14), the low part beside it (15), the brick wing west of them (11) and the low dark house on the square (13) are put right here, after a fit of three street pictures and the aerial photo.
const ID = 54663090800, of = (n, h) => [ID + n, h], r2 = v => Math.round(v * 100) / 100;
// metres along the street front from its western end, and out towards the street
export const pt = (s, o) => [r2(-887.5 + .9436 * s - .3302 * o), r2(127 + .3302 * s + .9436 * o)];
export const LONG = 44.5, RIB = .7, OLD = 3.3; // the length of the front; how far out its ribs and the old front stand
export const OFFICE = [[-882.7, 114.1], [-838.9, 129.6], pt(44.37, RIB), pt(0, RIB)];
export const BLOCK = [13.6, 34.2], LOW = [34.2, 44.4], GATE = 48.6; // stretches of the old front: two storeys, one storey, and how far the wall with the gate runs on by itself
export const SHAPE = { [ID + 11]: [pt(0, RIB), [-888.88, 127.9], [-897.92, 125.44], [-895.17, 115.23], [-884.24, 118.2]], [ID + 12]: OFFICE, [ID + 13]: [[-868.7, 119.05], [-882.7, 114.05], [-883.2, 112.52], [-879.66, 113.47], [-875.59, 98.35]],
  [ID + 14]: [pt(BLOCK[0], RIB), pt(BLOCK[1], RIB), pt(BLOCK[1], OLD), pt(BLOCK[0], OLD)], [ID + 15]: [pt(LOW[0], RIB), pt(LOW[1], RIB), pt(LOW[1], OLD), pt(LOW[0], OLD)] };
export const SLABS = [pt(-2, .7), pt(52, .7), pt(52, 6), pt(-2, 6)]; // the pavement in front, where the map has a strip of grass
export const HIGH = Object.fromEntries([of(0, 34.3), of(1, 18.9), of(2, 19), of(3, 22), of(4, 19), of(5, 22), of(6, 19), of(7, 22), of(8, 31.2), of(9, 31.2), of(10, 19), of(11, 22), of(12, 30.5), of(13, 4.4), of(14, 10.4), of(15, 5.9)]);
