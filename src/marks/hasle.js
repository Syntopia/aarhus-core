// Hasle Vandtårn: a funnel of grey concrete, 30 m tall, on a slender fluted stem.
// Place, width and height are OpenStreetMap's. The shape is judged from three pictures on Wikimedia Commons (CC BY-SA) and four on Mapillary (CC BY-SA). By rule: the door and the fence round the foot.
import { L, tools, C, rise } from './kit.js';
import { turned } from '../masonry.js';

const CONC = C('#a9a8a2'), DARK = C('#8f8e88'), c = [-3207.1, 1532.4];
export default function* (w) {
  const Z = rise(...c), t = tools(w, Z), N = 18, z = r => r.map(([q, y]) => [q, y + Z]);
  // the stem with its flutes
  t.round(t.circle(c, 2.35, N), k => { k.wall([0, k.L, -2, 18], CONC, L.plaster); k.box(k.L / 2 - .16, k.L / 2 + .16, -2, 18.2, 0, .24, DARK, L.plaster); });
  turned(w.pen, c, z([[2.6, 17.5], [2.8, 18.9], [3.4, 20.3], [4.5, 21.4], [6, 22.3], [8.2, 23.4], [10.5, 24.4], [13, 26.4]]), N * 2, 0, CONC, L.plaster);
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * 2 * Math.PI, p = (r, y) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), y]; for (const [q, s] of [[p(2.65, 17.8), p(3.45, 20.3)], [p(3.45, 20.3), p(6.05, 22.3)], [p(6.05, 22.3), p(10.55, 24.4)], [p(10.55, 24.4), p(13, 26.4)]]) t.rod(q, s, .13, '#8f8e88', 4, L.plaster); }
  const rim = t.circle(c, 13.05, N); t.round(rim, k => { k.wall([0, k.L, 26.3, 29.8], CONC, L.plaster); for (const s of [.12, k.L - .12]) k.box(s - .12, s + .12, 26.3, 29.8, 0, .1, DARK, L.plaster); k.box(0, k.L, 29.5, 29.9, 0, .16, CONC, L.plaster); }); t.under(rim, 26.35, '#a9a8a2', L.plaster);
  t.top(rim, 29.8, { col: '#8b8c89', edge: .15, rim: '#a9a8a2' }); t.slabOf(t.circle(c, 3, N), 29.8, 30.6, '#b4b3ad', L.plaster);
  { const k = t.kit([c[0] - .8, c[1] - 2.75], [c[0] + .8, c[1] - 2.75]); k.box(-.2, 1.8, -1, 2.6, -.7, 0, DARK, L.plaster); k.rect(.3, 1.3, .05, 2.2, .012, C('#4d5a57'), L.metal); }
  yield;
}
