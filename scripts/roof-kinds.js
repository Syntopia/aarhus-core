// Sorts the flat roofs of Aarhus Ø by their colour in the aerial photo: g planted, s solar panels, p plain.
// Browser console on the dev server: (await import('/scripts/roof-kinds.js')).run(dev.city)   Dark felt is taken for panels, so check the s ones by eye before adding ids to src/roofkinds.js.
import { utm } from './compare.js';
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = '/data/orto/' + src; });
const inside = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export async function run(city) {
  const tiles = new Map(), S = 1200, get = async (e, n) => { const k = e + '_' + n; if (!tiles.has(k)) { const m = await img(`orto_${k}.jpg`).catch(() => null); if (m) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(m, 0, 0, S, S); tiles.set(k, g.getImageData(0, 0, S, S).data); } else tiles.set(k, null); } return tiles.get(k); };
  const out = [];
  for (const b of city.buildings) { if (b.c[0] < 560 || b.c[1] < 440 || b.a < 120 || !b.roof.flat) continue;
    const r = b.r[0], xs = r.map(p => p[0]), ys = r.map(p => p[1]), n = Math.max(1, Math.sqrt(b.a / 300)); let all = 0, lit = 0, plant = 0, pv = 0;
    for (let x = Math.min(...xs); x < Math.max(...xs); x += n) for (let y = Math.min(...ys); y < Math.max(...ys); y += n) { if (!inside(x, y, r) || b.r.slice(1).some(h => inside(x, y, h))) continue; const [E, N] = utm(x, y), te = 574400 + Math.floor((E - 574400) / 300) * 300, tn = 6223550 + Math.floor((N - 6223550) / 300) * 300, d = await get(te, tn); if (!d) continue; const k = (Math.min(S - 1, (tn + 300 - N) * 4 | 0) * S + Math.min(S - 1, (E - te) * 4 | 0)) * 4, R = d[k], G = d[k + 1], B = d[k + 2], L = (R + G + B) / 3; all++; if (L > 95) lit++; if (R - B > 10 && L > 55 && L < 190) plant++; if (B - R > 8 && L > 50 && L < 130) pv++; }
    if (all > 15) out.push([b.id, plant / all > .4 ? 'g' : pv / all > .4 && lit / all > .1 ? 's' : 'p', b.c.map(Math.round).join(), Math.round(b.H), Math.round(b.a), +(plant / all).toFixed(2), +(pv / all).toFixed(2), +(lit / all).toFixed(2), b.name || '']); }
  return out;
}
