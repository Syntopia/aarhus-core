// How high each piece of Ceres Plaza stands, by its number in our map. Read by src/ceresplaza.js and by scripts/build-data.mjs.
const of = (n, h) => [54663090800 + n, h];
export const HIGH = Object.fromEntries([of(0, 34.3), of(1, 18.9), of(2, 19), of(3, 22), of(4, 19), of(5, 22), of(6, 19), of(7, 22), of(8, 31.2), of(9, 31.2), of(10, 19), of(11, 30.5), of(12, 30.5), of(13, 8.6), of(14, 30.5), of(15, 30.5)]);
