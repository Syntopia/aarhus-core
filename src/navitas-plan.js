// Navitas, the triangles by the harbour. Used by the map builder and by the game. Metres, x = east, y = north, every outline anticlockwise.
// Outlines from OpenStreetMap, the lines between the parts and the northern yard from the aerial photo. Heights are judged from photos, counted in storeys.
export const LOW = 7.4, STOREY = 3.75; // the underside of the raised arms: two tall storeys up
const W = [457.87, 310.12], S = [508.38, 266.79], NE = [519.49, 313.82], TIP = [464.53, 380.34], WEST = [426.37, 262.78], E1 = [546.18, 268.66], E2 = [563.37, 295.08], SE = [549.2, 231.01], Q = [486.76, 353.43], U1 = [533.7, 244.6], U2 = [547.9, 247.2];
export const P = { W, S, NE, TIP, WEST, E1, E2, SE, Q, U1, U2 };
export const yards = { west: [[492.31, 281.08], [454.08, 279.08], [468.45, 301.15]], mid: [[510.9, 300.93], [540.31, 287.45], [531.27, 273.23], [522.75, 273.01], [507.49, 286.72]], north: [[473.5, 344], [494.5, 319.3], [471.5, 317.6]] }; // clockwise
export const TOP = { west: 23.15, mid: 26.9, north: 28.5, south: 15.65 };
export const roofs = { west: [WEST, S, yards.west[0], yards.west[1], yards.west[2], W], mid: [S, E1, E2, NE, W], north: [W, NE, TIP], south: [S, SE, E1] };
// what the map builder makes of the house: outline, holes, foot, top
export const parts = [
  { r: [roofs.mid, yards.mid], y: 0, H: TOP.mid }, { r: [roofs.west], y: 0, H: TOP.west }, { r: [[W, NE, Q]], y: 0, H: TOP.north }, { r: [[W, Q, TIP]], y: LOW, H: TOP.north },
  { r: [[S, U1, U2, E1]], y: 0, H: TOP.south }, { r: [[U1, SE, U2]], y: LOW, H: TOP.south }, { r: [[U1, SE, U2]], y: 0, H: 2.1 },
];
export const HUTS = [1035915503, 1036211500, 1036211501, 1036211502, 1036211503], SLOPE = 1035062878; // lifts and stairs of the car park below, and the white roof over the way down
const between = (a, b, u, o) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] + d[0] * u - d[1] * o, a[1] + d[1] * u + d[0] * o]; };
export const pillars = [...[9, 18.5, 28, 37.5, 47, 56.5, 66].map(u => between(TIP, W, u, 1.7)), ...[14, 23.5].map(u => between(NE, TIP, 86.3 - u, 1.7)), ...[30, 40, 50].map(u => between(TIP, W, u, 9))];
export const posts = [...[23.5, 29.5, 35.5, 41.5, 47.5].filter(u => u > 34).map(u => between(S, SE, u, 1)), ...[3, 9, 15].map(u => between(SE, E1, u, 1))]; // on the concrete under the southern arm
