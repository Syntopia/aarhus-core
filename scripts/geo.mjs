// UTM zone 32N <-> the game's local metres (x = east, y = north of 56.156, 10.2075)
export const LAT0 = 56.1560, LON0 = 10.2075, KY = 111320, KX = KY * Math.cos(LAT0 * Math.PI / 180);
export function utm(lat, lon) {
  const { sin, cos, sinh, cosh, sqrt, atan2, atanh, PI } = Math, a = 6378137, f = 1 / 298.257222101, n = f / (2 - f), A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64);
  const al = [n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240], p = lat * PI / 180, l = (lon - 9) * PI / 180, e = 2 * sqrt(n) / (1 + n);
  const t = sinh(atanh(sin(p)) - e * atanh(e * sin(p))), x = atan2(t, cos(l)), y = atanh(sin(l) / sqrt(1 + t * t));
  return [500000 + .9996 * A * al.reduce((s, k, j) => s + k * cos(2 * (j + 1) * x) * sinh(2 * (j + 1) * y), y), .9996 * A * al.reduce((s, k, j) => s + k * sin(2 * (j + 1) * x) * cosh(2 * (j + 1) * y), x)];
}
// over ~1 km the relation is affine to within a few centimetres
const D = .005, o = utm(LAT0, LON0), e = utm(LAT0, LON0 + D), n = utm(LAT0 + D, LON0);
const m = [(e[0] - o[0]) / (D * KX), (n[0] - o[0]) / (D * KY), (e[1] - o[1]) / (D * KX), (n[1] - o[1]) / (D * KY)], det = m[0] * m[3] - m[1] * m[2];
export const toLocal = (x, y) => { x -= o[0]; y -= o[1]; return [(x * m[3] - y * m[1]) / det, (y * m[0] - x * m[2]) / det]; };
