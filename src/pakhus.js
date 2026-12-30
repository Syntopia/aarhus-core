// Pakhus 13 on the harbour, a warehouse for piece goods: brown-red brick on granite, tall red sliding doors in two storeys with half-round copper hatches above, and a hipped roof of green copper with glass along its ridge.
// The outline is OpenStreetMap's, the roof from the aerial photo. Doors, windows and heights are judged from a picture on Wikimedia Commons (Gardar Rurak, CC BY-SA) and eight on Mapillary (beer119, tryl, CC BY-SA). By rule: the southern end, how the small windows are spaced.
import { workshop } from './workshop.js';
import { hex } from './kit.js';
import { LAYER as L } from './textures.js';
import { frame, rect, tools } from './marks/kit.js';
import { rooflight } from './masonry.js';

const WALL = hex('#7a4c3e'), BAND = hex('#6b4236'), GRANITE = hex('#8b8984'), DOOR = hex('#6d2022'), EDGE = hex('#4f1719'), COPPER = '#7fb3a0', WHITE = '#eeece5', H = 8.3, RIDGE = 10.3;
const R = [[358.2, -102.4], [342.5, -143.2], [356.9, -148.8], [372.6, -108]];
export function* build(city, mat, night) {
  const shop = workshop(city, night), { pen } = shop, t = tools(shop, 0), pair = (k, u, y, w = .95, h = 1.75) => { for (const s of [-1, 1]) k.win(u + s * (w / 2 + .12), w, y, y + h, { cols: 2, rows: 4, frame: WHITE, deep: .2, bar: .045, sill: '#7b7872' }); };
  const door = (k, u, y0, y1, w = 2.9) => { k.box(u - w / 2, u + w / 2, y0, y1, 0, .09, DOOR, L.wood); k.box(u - .03, u + .03, y0, y1, .09, .12, EDGE, L.wood); for (const y of [y0 + .1, (y0 + y1) / 2, y1 - .2]) k.box(u - w / 2, u + w / 2, y, y + .13, .09, .13, EDGE, L.wood); k.box(u - w / 2 - .5, u + w / 2 + .5, y1 + .04, y1 + .16, 0, .16, hex('#3f3a38'), L.metal); };
  t.round(R, (k, i) => {
    if (i % 2 === 0) { const at = [6.4, 16.4, k.L - 16.4, k.L - 6.4]; for (const y of [1.75, 5.55]) { for (const u of [2, k.L - 2]) pair(k, u, y); for (const c of [11.4, k.L / 2, k.L - 11.4]) for (const s of [-1.5, -.5, .5, 1.5]) k.win(c + s * .95, .74, y + .75, y + 1.7, { cols: 2, rows: 2, frame: WHITE, deep: .18, bar: .04, sill: '#7b7872' }); }
      k.wall([0, k.L, 0, H], WALL, L.brick); for (const u of at) { door(k, u, 1.05, 3.85); door(k, u, 4.75, 7.45); t.dormer(k, u, H - .1, { w: 1.9, h: .3, o: -.25, deep: 2.2, col: '#6fa391', roof: '#8fc0ad', cols: 2, rows: 1 }); } k.box(3, k.L - 3, .85, 1.05, 0, 1.15, GRANITE, L.granite); k.box(3, k.L - 3, 0, .85, 0, .95, hex('#6f6c67'), L.stone); }
    else { for (const y of [1.6, 5.4]) for (const s of [-1, 1]) pair(k, k.L / 2 + s * 4.1, y, 1.05, 2.05); k.wall([0, k.L, 0, H], WALL, L.brick); if (i === 3) t.text(k, 'PAKHUS 13', 11.6, 7.85, .55, { ink: '#e8e4da', o: .03 }); }
    k.box(0, k.L, 0, 1.05, 0, .1, GRANITE, L.granite); k.box(0, k.L, 4.25, 4.42, 0, .07, BAND, L.brick); k.box(0, k.L, H - .35, H, 0, .2, hex('#6fa391'), L.metal);
  });
  t.pitch(R, H, RIDGE, { col: COPPER, lay: L.metal, hip: 7.2, over: .45, trim: '#6fa391', thick: .2 }); const top = [t.kit(R[0], R[1]), t.kit(R[2], R[3])], sl = (RIDGE - H) / 7.73; for (const k of top) for (let j = 0; j < 3; j++) rooflight(t, k, H, sl, 11 + j * 8.2, 16.2 + j * 8.2, 5.1, 7.5, { n: 6, out: .16 });
  { const f = frame(R[0], Math.atan2(R[1][1] - R[0][1], R[1][0] - R[0][0])), p = f(21.8, -3.2); t.post(p, 0, 15, .1, WHITE, L.smooth, .05); t.ball(p, 15.1, .12, '#c9a44c'); t.stop(...p, .25); }
  yield { ...shop.finish(mat, 64), lamps: [] };
}
