// Turns data/osm.json into data/city.json and, packed, public/data/city.bin + grid.bin (local metres, x = east, y = north).
import { SUNK } from './sunk.mjs';
import fs from 'node:fs';
import zlib from 'node:zlib';
import CL from 'clipper-lib';
import { ShapeUtils, Vector2 } from 'three';
import { model } from './heights.mjs';
import { deck as DECK, high as HIGH, ends as ENDS, piers as PIERS, inside as within, POOLS } from '../src/levels.js';
import { LONG, WIDE, LINE, RIVER, LEFT, RIGHT, EAST, WEST, strip } from '../src/tunnels.js';
import { terrain, LAKES } from './terrain.mjs';
import { rise, setHills } from '../src/levels.js';
import * as DOKK from '../src/dokk-plan.js';
import * as RAIL from '../src/rail-plan.js';
import * as NAVITAS from '../src/navitas-plan.js';
globalThis.self = globalThis.window = globalThis; // the roof library is a browser build
const { default: SKEL } = await import('straight-skeleton');
const { SkeletonBuilder } = SKEL;

const LAT0 = 56.1560, LON0 = 10.2075, KY = 111320, KX = KY * Math.cos(LAT0 * Math.PI / 180);
const P = g => [(g.lon - LON0) * KX, (g.lat - LAT0) * KY];
const [ox0, oy0] = P({ lon: 10.1985, lat: 56.1510 }), [mx1, my1] = P({ lon: 10.2163, lat: 56.1591 }), x0 = -1154, y0 = oy0 - 320 /* two tiles, so the old ones are cut where they were */, x1 = ox0 + 2126, y1 = 1812; // the grid covers the railway station and the southern harbour, the inner city, the harbour front, Aarhus Ø, Øgaderne, the university, Den Gamle By and the Botanical Garden
const els = JSON.parse(fs.readFileSync('data/osm.json')).elements; { const got = new Set(els.map(e => e.type + e.id)); for (const f of ['oe', 'uni', 'west', 'south']) for (const e of JSON.parse(fs.readFileSync(`data/osm-${f}.json`)).elements) if (!got.has(e.type + e.id)) { got.add(e.type + e.id); if (f === 'south') e.south = 1; els.push(e); } }
// what is built in full: the inner city, Kystvejen, Bernhardt Jensens Boulevard and Aarhus Ø
const NORTH = [[330, my1 - 8], [mx1 - .01, my1 - 8], [mx1 + 90, my1 + 5], [900, 470], [1130, 480], [1330, 640], [1565, 850], [1565, 1190], [1420, 1335], [1235, 1335], [1050, 1170], [905, 1040], [770, 900], [640, 800], [560, 745], [470, 690], [425, 560], [330, 520]];
// Øgaderne between Nørre Allé and Nørrebrogade, and the university park up to Ringgaden
const HILLS = [[ox0 + .01, my1 - 8], [330, my1 - 8], [330, 520], [425, 560], [470, 690], [560, 745], [480, 800], [330, 850], [240, 860], [205, 930], [165, 1030], [125, 1120], [84, 1240], [50, 1330], [8, 1450], [-32, 1565], [-62, 1680], [-70, 1802], [-175, 1796], [-262, 1772], [-392, 1730], [-500, 1692], [-592, 1655], [-606, 1560], [-622, 1460], [-642, 1340], [-656, 1190], [-674, 1030], [-692, 900], [-704, 700], [-704, 520], [-640, 440]];
// Den Gamle By, the Botanical Garden and Vesterbrogade, which leads there from Vesterbro Torv
const VEST = [[ox0 + .01, my1 - 8], [ox0 + .01, 165], [-700, 170], [-780, 145], [-880, 145], [-935, 180], [-1010, 235], [-1112, 290], [-1124, 330], [-1108, 400], [-1122, 470], [-1153, 550], [-1153, 640], [-1100, 690], [-1000, 690], [-935, 655], [-840, 594], [-704, 540], [-703.9, 520], [-640, 440]];
// the museum town itself, inside its walls
// what lay between them: southern Trøjborg, Nordre Kirkegård, Østbanetorvet, the edge of Riis Skov, the rest of the marina and the quays by Navitas. It fills the frame, so the grids are no larger
const TROEJBORG = [[-74, 1800], [x1 - 3, 1800], [x1 - 3, 190], [mx1 - .5, 190], [mx1 - .5, my1 - 8], [330, my1 - 8], [330, 850], [240, 860], [205, 930], [165, 1030], [125, 1120], [84, 1240], [50, 1330], [8, 1450], [-32, 1565], [-62, 1680]];
// the south: Aarhus H and Bruuns Galleri, Godsbanen and the town along the river, Jægergårdsgade, the southern harbour
const SYD = [[x0 + 1, -872], [1195, -872], [1195, 195], [-900, 195], [-935, 185], [-1010, 240], [-1112, 295], [-1124, 335], [-1108, 400], [-1122, 470], [x0 + 1, 550]];
const MUSEUM = [[-1093, 446], [-1012, 428], [-1008, 418], [-935, 401], [-921, 386], [-901, 360], [-889, 312], [-876, 300], [-849, 257], [-846, 236], [-857, 229], [-862, 205], [-893, 212], [-954, 242], [-1016, 277], [-1077, 312], [-1086, 326], [-1088, 350], [-1092, 380], [-1096, 420]];
// the university park
const CAMPUS = [[-345, 985], [-150, 905], [-20, 850], [60, 850], [40, 1000], [-60, 1290], [-150, 1560], [-190, 1700], [-600, 1640], [-575, 1330], [-480, 1080]];
const r2 = v => Math.round(v * 100) / 100;
const rnd = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

// ---------- geometry helpers ----------
const S = 100;
const toC = r => r.map(p => ({ X: Math.round(p[0] * S), Y: Math.round(p[1] * S) }));
const fromC = r => r.map(p => [p.X / S, p.Y / S]);
const { ctUnion, ctDifference, ctIntersection } = CL.ClipType;
function clip(a, b, type) {
  const c = new CL.Clipper(), out = new CL.Paths(), nz = CL.PolyFillType.pftNonZero;
  if (a.length) c.AddPaths(a, CL.PolyType.ptSubject, true);
  if (b.length) c.AddPaths(b, CL.PolyType.ptClip, true);
  c.Execute(type, out, nz, nz);
  return CL.Clipper.CleanPolygons(out, 3).filter(p => p.length > 2);
}
const union = a => clip(a, [], ctUnion), minus = (a, b) => clip(a, b, ctDifference), inter = (a, b) => clip(a, b, ctIntersection);
function offset(paths, d, open) {
  const o = new CL.ClipperOffset(2, 8), out = new CL.Paths();
  o.AddPaths(paths, open ? CL.JoinType.jtRound : CL.JoinType.jtMiter, open ? CL.EndType.etOpenRound : CL.EndType.etClosedPolygon);
  o.Execute(out, d * S); return out;
}
function tree(paths) { // -> [{outer, holes}]
  const c = new CL.Clipper(), t = new CL.PolyTree();
  c.AddPaths(paths, CL.PolyType.ptSubject, true);
  c.Execute(ctUnion, t, CL.PolyFillType.pftNonZero, CL.PolyFillType.pftNonZero);
  return CL.JS.PolyTreeToExPolygons(t).filter(e => Math.abs(CL.Clipper.Area(e.outer)) > 0.3 * S * S)
    .map(e => [fromC(e.outer), ...e.holes.map(fromC)]);
}
const onIsles = p => p[1] > 640 && p[0] > 850 + Math.max(0, p[1] - 1050) * .35; // the harbour islands: everything there is from this century
const area = r => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const orient = (r, ccw) => (area(r) > 0) === ccw ? r : r.slice().reverse();
const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const centre = r => { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; };
function chain(lines) { // join ways end to end
  lines = lines.map(l => l.slice()); const out = [];
  while (lines.length) {
    let l = lines.pop(), hit = true;
    while (hit && !same(l[0], l.at(-1))) {
      hit = false;
      for (let i = 0; i < lines.length; i++) {
        const m = lines[i];
        if (same(l.at(-1), m[0])) l = l.concat(m.slice(1)); else if (same(l.at(-1), m.at(-1))) l = l.concat(m.slice().reverse().slice(1));
        else if (same(l[0], m.at(-1))) l = m.concat(l.slice(1)); else if (same(l[0], m[0])) l = m.slice().reverse().concat(l.slice(1)); else continue;
        lines.splice(i, 1); hit = true; break;
      }
    }
    out.push(l);
  }
  return out;
}
function rings(e) { // polygon element -> [outer, ...holes][]
  if (e.type === 'way') { if (!e.geometry) return []; const g = e.geometry.map(P); return g.length > 3 && same(g[0], g.at(-1)) ? [[g.slice(0, -1)]] : []; }
  if (!e.members) return [];
  const get = role => chain(e.members.filter(m => m.type === 'way' && m.geometry && (m.role || 'outer') === role).map(m => m.geometry.filter(Boolean).map(P))).filter(l => l.length > 3 && same(l[0], l.at(-1))).map(l => l.slice(0, -1));
  const inn = get('inner');
  return get('outer').map(o => [o, ...inn.filter(h => inside(h[0], o))]);
}
const polys = f => els.filter(e => e.tags && e.type !== 'node' && f(e.tags)).flatMap(e => rings(e).flatMap(p => p.map((r, i) => toC(orient(r, i === 0)))));

// ---------- ground ----------
const frame = union([toC(orient(SYD, true)), toC([[ox0, oy0], [mx1, oy0], [mx1, my1], [ox0, my1]]), toC(orient(NORTH, true)), toC(orient(HILLS, true)), toC(orient(VEST, true)), toC(orient(TROEJBORG, true))]), AREA = frame.map(fromC), inArea = p => AREA.some(r => inside(p, r)), wide = offset(frame, 20).map(fromC), near = p => wide.some(r => inside(p, r));
const LEVEL = [[[ox0, oy0], [mx1, oy0], [mx1, my1], [ox0, my1]], NORTH], away = (x, y) => Math.min(...LEVEL.map(r => inside([x, y], r) ? 0 : Math.min(...r.map((a, i) => { const b = r[(i + 1) % r.length], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy); }))));
const shore = chain(els.filter(e => e.tags?.natural === 'coastline').map(e => e.geometry.map(P))).filter(c => !same(c[0], c.at(-1))).map(c => { const up = c.at(-1)[1] > c[0][1], ys = up ? [3000, -3000] : [-3000, 3000]; return [...c, [3000, ys[0]], [3000, ys[1]]]; }), atSea = (x, y) => shore.some(r => inside([x, y], r));
const lakes = LAKES.flatMap(([id, v]) => { const e = els.find(e => e.id === id && e.tags?.natural === 'water'); return e ? rings(e).map(p => ({ id, v, r: p[0] })) : []; }), hills = terrain(away, lakes.map(l => ({ ...l, inside: (x, y) => inside([x, y], l.r) })), atSea); if (hills) { setHills(hills); for (const l of lakes) { const s = l.r.map(p => rise(...p)).sort((a, b) => a - b); l.v = r2(s[Math.floor(s.length * .06)] - .06); } } /* the water stands just below the lowest part of its shore */ else console.warn('no wall feet in data/model2006: run node scripts/extract-model.mjs for the hills');
const ways = els.filter(e => e.type === 'way' && e.tags?.highway && e.geometry).map(e => ({ id: e.id, t: e.tags, g: e.geometry.map(P) }));
// Sankt Clemens Bro is a storey above the road and the quays: its deck and stairs are built in src/clemens.js, not painted on the ground
const ABOVE = [504224781, 902497850, 723876712, 723876715, 902497851, 902497852, 902497290, 721710128, 914077950, 1444463036, 902498216];
for (const w of ways) if (w.id === 504224781) w.t = { ...w.t, width: '13' }; // people spread over the whole deck
// the mouth by the river lies further from the corner than the map has it
for (const w of ways) { if (w.id === 51356213) w.g = [...LINE].reverse(); if (w.id === 24245786) w.g = [LINE[0], [-129.7, 41.3], w.g.at(-1)]; }
// the cemetery's lanes are for people on foot, and so are its paths
const GRAVES = els.filter(e => e.id === 8835358 && e.type === 'relation').flatMap(rings).map(p => p[0]), inGraves = p => GRAVES.some(r => inside(p, r));
for (const w of ways) if (w.t.highway === 'service' && inGraves(w.g[w.g.length >> 1])) w.t = { ...w.t, highway: 'footway', width: '3.6' };
// the small ones between the graves are of gravel and narrow, as the aerial photo shows; a few are only mown grass and not drawn
const byGraves = ways.filter(w => /footway|path/.test(w.t.highway) && inGraves(w.g[w.g.length >> 1])).concat([[[424.5, 930.5], [437, 919.5]], [[429, 934.8], [440.5, 925]]].map((g, i) => ({ id: 900 + i, t: { highway: 'path', width: '1.2' }, g })) /* seen on the aerial photo, not in the map */), sealed = w => /asphalt|pav|sett|concrete/.test(w.t.surface || '') || w.t.width === '3.6'; for (const w of byGraves) if (w.t.surface === 'grass' && ways.includes(w)) ways.splice(ways.indexOf(w), 1); else if (!w.t.width) w.t = { ...w.t, width: sealed(w) ? '2.8' : w.t.surface ? '1.9' : '1.5' };
const BELOW = [23847697, 515225118, 515225106, 515225119]; // Værkmestergade runs under Bruuns Galleri and M.P. Bruuns Gade, beside the tracks
for (const w of ways) if (BELOW.includes(w.id)) { const { tunnel, layer, ...t } = w.t; w.t = { ...t, width: '6.4' }; } else if (w.t.bridge && w.t.bridge !== 'no' && w.g.some(p => RAIL.onDeck(...p))) w.over = 1;
const usable = ways.filter(w => w.g.some(near) && !ABOVE.includes(w.id) && !(w.t.tunnel && w.t.tunnel !== 'no') && !(+w.t.layer < 0) && w.t.indoor !== 'yes' && !/corridor|elevator|proposed|construction/.test(w.t.highway) && !(+w.t.level < 0));
// roads that run under a house: drawn and driven like any other, while lamps and signs still see a solid house
const UNDER = [{ part: 1180271820, ways: [522719364, 522719366], h: 4.5 }].map(u => ({ ...u, poly: orient(els.find(e => e.id === u.part && e.type === 'way').geometry.map(P).slice(0, -1), true) }));
UNDER.push({ part: LONG.id, ways: [51356213], h: LONG.h, w: 7.4, poly: orient(LONG.r, true) }, { part: WIDE.id, ways: [522719360, 106622607], h: WIDE.h, w: 3.9, poly: orient(WIDE.r, true) });
// every other passage through a house, by one rule; the town hall and Magasin's side door are modelled by hand
const DONE = [49063041, 515225105, 515225112 /* to the mall's car park */, 476162736 /* the foyer of ARoS */, 504524478, 977523348, 1157738709, 1157738710, ...UNDER.flatMap(u => u.ways)], foot = w => /footway|path|pedestrian|steps/.test(w.t.highway);
const PASS = ways.filter(w => w.t.tunnel === 'building_passage' && !DONE.includes(w.id) && w.t.highway !== 'steps' && w.g.every(inArea)).map(w => { const street = !foot(w) && w.t.highway !== 'service', wide = street ? 7.2 : foot(w) ? 2.6 : 3.8; return { ...w, t: { ...w.t, width: String(wide) }, wide, tall: Math.max(2.6, Math.min(street ? 4.2 : foot(w) ? 2.9 : 3.4, parseFloat(w.t.maxheight) + .15 || 9)) }; });
const TRAFFIC = [522719366, 522719365, 522719373, 51356219]; // under the house to the gates of Magasin's car park
const under = ways.filter(w => UNDER.some(u => u.ways.includes(w.id))).map(w => ({ ...w, t: { ...w.t, width: String(UNDER.find(u => u.ways.includes(w.id)).w || (w.t.highway === 'service' ? 6 : 6.6)) } })).concat(PASS);
const WIDTH = { primary: 11, secondary: 9, tertiary: 8, residential: 6.4, unclassified: 6.4, busway: 6.6, living_street: 5.6, service: 3.8 };
// the Latin Quarter's old streets: a narrow cobbled lane between kerbs, small setts laid in arches beside it
const LATIN = /^(Volden|Badstuegade|Rosensgade|Pustervig|Studsgade)$/, latin = w => LATIN.test(w.t.name || '') && w.t.highway === 'pedestrian' && w.t.area !== 'yes' && /sett|cobble/.test(w.t.surface || ''), LANE = 3.4;
for (const w of ways) if (w.t.name === 'Graven') { w.t = { ...w.t, surface: 'asphalt', width: '4.6' }; } // resurfaced since it was mapped, seen in a 2024 photo
const isRoad = w => w.t.highway in WIDTH && w.t.area !== 'yes';
const wid = w => Math.min(16, parseFloat(w.t.width) || (w.t.lanes > 2 ? w.t.lanes * 3.1 : 0) || WIDTH[w.t.highway] || (w.t.highway === 'pedestrian' ? 6 : w.t.highway === 'cycleway' ? 2.4 : 2));
const buf = l => l.length ? union(l.flatMap(w => offset([toC(w.g)], wid(w) / 2, true))) : [];
const isSett = w => /sett|cobble/.test(w.t.surface || '');
const roadsAll = usable.filter(w => isRoad(w));
// measured on the aerial photo: Park Allé is wider than its lane count says and lies a little further west; Dynkarken has a planted strip between its carriageways
const parkAlle = ways.find(w => w.t.name === 'Park Allé' && w.g.length > 12); if (parkAlle) parkAlle.shift = -1.3;
const aside = (g, d) => g.map((p, i) => { const a = g[Math.max(0, i - 1)], b = g[Math.min(g.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; });
const MEDIAN = [[277, -324.5], [271.4, -331.4], [262, -343.5], [254, -356], [244, -375], [233.5, -397], [219, -430]];
const pedArea = f => polys(t => t.highway && t.area === 'yes' && f(t) || (t['area:highway'] === 'pedestrian' || t.place === 'square') && f(t));

const coast = chain(els.filter(e => e.tags?.natural === 'coastline').map(e => e.geometry.map(P)));
let water = polys(t => t.natural === 'water' && t.water !== 'reflecting_pool' && t.water !== 'basin');
for (const c of coast) if (!same(c[0], c.at(-1))) {
  const up = c.at(-1)[1] > c[0][1], ys = up ? [3000, -3000] : [-3000, 3000];
  water = water.concat([toC(orient([...c, [3000, ys[0]], [3000, ys[1]]], true))]);
  console.log('coast chain', c.length, c[0].map(Math.round), c.at(-1).map(Math.round));
}
const isTram = e => e.type === 'way' && /light_rail|tram/.test(e.tags?.railway || '') && e.geometry && !e.tags.service && (!e.tags.tunnel && !(+e.tags.layer < 0) || e.geometry.map(P).some(p => RAIL.inCut(...p)));
const islands = coast.filter(c => same(c[0], c.at(-1))).map(c => toC(orient(c.slice(0, -1), true))); console.log('islands', islands.length);
water = minus(union(water), islands); const sea = water;
water = inter(water, frame).filter(p => Math.abs(area(fromC(p))) > 100 || !inside(centre(fromC(p)), VEST)); // the garden's tubs and tiny pools would be specks
water = minus(water, offset(POOLS.map(r => toC(orient(r, true))), .3)); // the pools at Musikhuset stand on the square and are built in src/musikhus.js
const JETTY = els.filter(e => [278984141, 278984146, 278984148, 41206003, 1571761526].includes(e.id)).map(e => e.tags); // jetties float on the water: src/boats.js draws them
const crossings = union(els.filter(e => isTram(e) && e.tags.bridge).flatMap(e => offset([toC(e.geometry.map(P))], 2.7, true))).concat(buf(usable.filter(w => w.t.bridge && w.t.bridge !== 'no')).concat(polys(t => (t.man_made === 'bridge' || t.man_made === 'pier') && !/^Sankt Clemens|^Bro \d/.test(t.name || '') && !JETTY.includes(t))));
water = minus(water, union(crossings.concat(offset(buf(roadsAll.filter(w => !w.t.bridge)), .8))));
const blds0 = polys(t => t.building && t.building !== 'roof' && t.building !== 'no');
water = minus(water, union(blds0));

// river terraces by Magasin: OSM has none, so they are placed by hand after a photo, on the north bank east of the bridge
const steps = { depth: 5.15 }, brOutline = polys(t => t.name === 'Frederiks Bro' && t.man_made === 'bridge'); let bridge = null, pit = [];
{
  const bank = [[-32.03, 84.97], [-21.63, 83.52], [-6.96, 76.68], [8.6, 66.85]], u = bank.slice(1).map((b, i) => { const a = bank[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }), go = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];
  const front = [go(bank[0], u[0], 1.6), bank[1], bank[2], go(bank[2], u[2], 1.2)], ns = front.map((_, i) => { const a = u[Math.max(0, i - 1)], b = u[Math.min(2, i)], m = [-(a[1] + b[1]), a[0] + b[0]], k = 2 / (m[0] * m[0] + m[1] * m[1]); return i && i < 3 ? [m[0] * k, m[1] * k] : [-(i ? b : u[0])[1], (i ? b : u[0])[0]]; });
  steps.front = front; steps.back = front.map((p, i) => go(p, ns[i], steps.depth)); pit = [toC(orient([...front.map((p, i) => go(p, ns[i], -.3)), ...[...steps.back].reverse()], true))];
  if (brOutline.length) { const near = (x, y) => water.flatMap(fromC).reduce((b, p) => Math.hypot(p[0] - x, p[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? p : b); bridge = [near(-43.53, 74.02), near(-40.96, 84.86), near(-32.58, 84.96), near(-34.94, 74.98)]; }
}
const CUT = [toC(orient([...RAIL.SOUTH, ...[...RAIL.NORTH].reverse()], true))], OVER = RAIL.DECKS.map(d => toC(orient(d.r, true))); // the railway cutting is drawn by src/station.js; the ground only covers the bridges over it
let used = union(water.concat(pit, minus(CUT, OVER)));
const take = p => { const out = minus(inter(union(p), frame), used); used = union(used.concat(out)); return out; };
const fanroad = take(inter(buf(ways.filter(w => w.t.name === 'Graven')), [toC(Array.from({ length: 24 }, (_, i) => [124.5 + 9 * Math.cos(i * Math.PI / 12), 320.3 + 9 * Math.sin(i * Math.PI / 12)]))])); // cobbled junction by Drudenfuss
const open = minus([toC(orient(DOKK.square, true))], [toC(orient(DOKK.terrace, true))]), minor = w => w.t.highway === 'service'; // on the harbour squares lanes are only a line in the concrete
const pave = take([toC(orient(DOKK.carPark, true))]), median = take(offset([toC(MEDIAN)], 1.7, true));
const road = take(buf(roadsAll.filter(w => !isSett(w) && !minor(w)).concat(under.filter(w => !foot(w) && !(isSett(w) && PASS.includes(w))))).concat(minus(buf(roadsAll.filter(w => !isSett(w) && minor(w))), open), parkAlle ? offset([toC(aside(parkAlle.g, parkAlle.shift))], 5.4, true) : []));
// Aarhus Ø, corrected against the aerial photo: car parks are asphalt up to their edge, and the middle of the boulevard's end is a striped island
// the car parks between the station and the harbour; those by the tracks lie on the edge of the cutting, not in it
const BUSES = [[-260, -645, -130, -585], [50, -500, 165, -430]] /* the station square and the bus station */, HARBOUR_YARDS = [270, -500, 450, -385];
const boxed = (p, b) => p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3], southern = p => (p[1] < -440 && p[1] > -720 && p[0] > -640 && p[0] < 470 || boxed(p, HARBOUR_YARDS)) && !BUSES.some(b => boxed(p, b)) && !RAIL.inCut(...p), GRAVEL = new Set([540285624]);
// the long car park north of the tracks reaches over the edge of the cutting on the map: keep it above
const aboveCut = g => g.flatMap((p, i) => { const q = g[(i + 1) % g.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4)); return Array.from({ length: n }, (_, k) => { const x = p[0] + (q[0] - p[0]) * k / n; let y = p[1] + (q[1] - p[1]) * k / n; while (RAIL.inCut(x, y - 1)) y += .5; return [x, y]; }); });
const R = r => r.map(p => p.map(r2)), ring = l => toC(orient(l, true)), harbour = p => p[0] > 560 && p[1] > 440 && (p[1] < 760 || p[0] > 850) || north(p) || southern(p), north = p => p[1] > 860 && (p[0] < 340 || inside(p, TROEJBORG)) /* the university's car parks */, aisles = ways.filter(w => w.t.service === 'parking_aisle' && w.g.every(harbour) && (w.t.surface !== 'sett' || w.g.every(p => boxed(p, HARBOUR_YARDS)))), PLAZA = 330273056; // that one is a square with trees
const TERMINAL = ring([[700, 560], [735, 635], [775, 655], [830, 705], [870, 660], [960, 580], [960, 500], [830, 470], [760, 510]]), close = p => offset(offset(p, 6), -6); // the yard of the old ferry terminal: asphalt from wall to wall
const lot = take(minus(close(buf(aisles.filter(w => !inside(w.g[0], [[1275, 1195], [1330, 1195], [1330, 1250], [1275, 1250]]))).length ? offset(aisles.filter(w => !inside(w.g[0], [[1275, 1195], [1330, 1195], [1330, 1250], [1275, 1250]])).map(w => toC(w.g)), 7.6, true).concat(els.filter(e => e.type === 'way' && e.id !== PLAZA && !GRAVEL.has(e.id) && e.geometry && e.tags?.amenity === 'parking' && (north(P(e.geometry[0])) || southern(P(e.geometry[0])) ? !(+e.tags.layer < 0) && !/underground|multi|street/.test(e.tags.parking || '') && !/gravel|grass|ground|unpaved/.test(e.tags.surface || '') : !e.tags.capacity && harbour(P(e.geometry[0])))).map(e => ring(e.id === 107368839 ? aboveCut(e.geometry.map(P)) : e.geometry.map(P)))) : []), buf(usable.filter(w => /footway|path|cycleway|pedestrian/.test(w.t.highway)))));
const ISLE = [[[1192.4, 1124], [1236.7, 1169.8], [1241.6, 1167], [1241.9, 1162.3], [1206.5, 1122.4], [1198, 1119.6]], [[1242.3, 1176.8], [1266.9, 1196], [1267.9, 1191.6], [1263.4, 1183], [1252, 1171.2], [1246.5, 1171.9]]];
const settRoad = take(buf(roadsAll.filter(isSett).concat(PASS.filter(w => !foot(w) && isSett(w)))));
const lanes = []; for (const w of usable.filter(latin)) for (let i = 1; i < w.g.length; i++) { const a = w.g[i - 1], b = w.g[i], p = take(offset([toC([a, b])], LANE / 2, true)); if (p.length) lanes.push([Math.atan2(b[1] - a[1], b[0] - a[0]), p]); }
const lane = lanes.flatMap(l => l[1]), carriage = union(road.concat(lot, settRoad, fanroad, lane)), fan = take(union(usable.filter(latin).flatMap(w => offset([toC(w.g)], LANE / 2 + 3.6, true)).concat(offset(buf(ways.filter(w => w.t.name === 'Graven')), 3))));
const BT = DOKK.bispetorv, hoop = offset([toC([...BT.ring, BT.ring[0]])], .85, true), isle = take([toC(orient(BT.isle, true))]), band = take(hoop), stone = take([toC(orient(BT.stone, true))]);
const tar = take(ISLE.map(ring).concat([TERMINAL])), paint = inter(Array.from({ length: 40 }, (_, i) => ring([[1185, 1118 + i * 2.4], [1275, 1118 + i * 2.4], [1275, 1119.1 + i * 2.4], [1185, 1119.1 + i * 2.4]])), inter(offset(ISLE.map(ring), -.35), tar));
const cycle = take(minus(buf(usable.filter(w => w.t.highway === 'cycleway')), open));
// the red brick strip along the canal, between the water and the path at the end of Bernhardt Jensens Boulevard
const brick = take([[[1160, 1057.8], [1250.9, 1145.2]], [[1256.5, 1150.8], [1291, 1183.9]]].map(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], at = (p, d) => [p[0] + n[0] * d, p[1] + n[1] * d]; return ring([at(a, .3), at(b, .3), at(b, 4.4), at(a, 4.4)]); }));
const sett = take(buf(usable.filter(w => w.t.highway === 'pedestrian' && w.t.area !== 'yes' && isSett(w))).concat(pedArea(t => /sett|cobble/.test(t.surface || '')), polys(t => t.place === 'square' && /^(Store Torv|Lille Torv|Fredens Torv|Rådhuspladsen)$/.test(t.name || '')))); // the old squares are set with small warm stones, as the aerial photo shows
// around Lighthouse and on the small quay by the restaurants the photo shows pale concrete with planted beds, not lawn
const PAVED = [[[1385, 1078], [1480, 1078], [1480, 1160], [1440, 1160], [1385, 1110]], [[1160, 772], [1205, 772], [1205, 822], [1160, 822]]].map(ring), BEDS = [[[1421, 1172], [1433, 1164.5], [1424, 1157.5], [1415, 1165]], [[1458.4, 1145.2], [1461.8, 1139.2], [1455.8, 1128], [1453.2, 1128.8]], [[1453.2, 1147.8], [1449, 1140.5], [1446.4, 1144.3]], [[1427.5, 1128.8], [1444.6, 1139.5], [1447.2, 1137.4], [1430, 1126.3]], [[1431.7, 1113.4], [1437.7, 1119.4], [1440, 1116.8], [1435.2, 1109]], [[1420.6, 1106], [1430, 1106], [1425, 1103.4], [1412, 1089.3], [1408.2, 1089.3]], [[1416.3, 1114.2], [1422.3, 1119.4], [1424.9, 1117.7], [1418, 1111.6]], [[1408.5, 1110], [1413.7, 1116.8], [1410.2, 1118.5], [1406, 1110]]].map(ring);
// the university's courtyards: warm yellow-red paving, outlined from the aerial photo and drawn up to the walls
const courtyards = union(JSON.parse(fs.readFileSync('scripts/courts.json')).rows.map(([a, b, y]) => ring([[a - .02, y - .02], [b + .02, y - .02], [b + .02, y + 1.02], [a - .02, y + 1.02]]))), straight = (r, e) => { // Douglas and Peucker: the steps of the 1 m cells become straight edges
  const cut = l => { if (l.length < 3) return l; const a = l[0], b = l.at(-1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let k = 0, m = 0; for (let i = 1; i < l.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (l[i][1] - a[1]) - (b[1] - a[1]) * (l[i][0] - a[0])) / L; if (d > m) { m = d; k = i; } } return m > e ? [...cut(l.slice(0, k + 1)).slice(0, -1), ...cut(l.slice(k))] : [a, b]; };
  let f = 0, far = 0; r.forEach((p, i) => { const d = Math.hypot(p[0] - r[0][0], p[1] - r[0][1]); if (d > far) { far = d; f = i; } }); return [...cut(r.slice(0, f + 1)).slice(0, -1), ...cut([...r.slice(f), r[0]]).slice(0, -1)]; },
  // the large courtyard east of the grass theatre lies half in shade on the photo, so it is drawn by hand: paved from wall to wall round a square of lawn
  SQUARE = [ring([[-291, 1591], [-255, 1604], [-226, 1599], [-222, 1570], [-268, 1549]])], LAWN = [ring([[-263.5, 1581.5], [-246.5, 1588], [-242.5, 1577.5], [-259.5, 1571]])],
  smooth = minus(union(tree(offset(offset(offset(courtyards, 1.5), -2.6), 1.1)).flatMap(p => p.map((r, i) => straight(r, 1.15)).filter(r => r.length > 2).map((r, i) => toC(orient(r, i === 0)))).concat(SQUARE)), LAWN), court = take(smooth.concat(inter(offset(smooth, 2.2), offset(union(blds0), 1.4))));
// Den Gamle By is laid with round cobbles from wall to wall; the paths of the Botanical Garden are gravel or asphalt, not slabs
const west = [toC(orient(VEST, true))], museum = [toC(orient(MUSEUM, true))], walks = usable.filter(w => /footway|path|steps|pedestrian/.test(w.t.highway) && w.t.area !== 'yes'), hard = w => /asphalt|paving|concrete/.test(w.t.surface || '');
const ballast = take(inter(polys(t => t.landuse === 'railway').concat(buf(els.filter(e => e.type === 'way' && /^(rail|light_rail)$/.test(e.tags?.railway || '') && e.geometry && P(e.geometry[0])[0] < -600).map(e => ({ t: {}, g: e.geometry.map(P), wide: 6.5 })))), [ring(SYD)]));
const graveyard = GRAVES.map(r => toC(orient(r, true))), graveTar = take(inter(buf(byGraves.filter(w => w.t.surface !== 'grass' && sealed(w))), graveyard)), graveGravel = take(inter(buf(byGraves.filter(w => w.t.surface !== 'grass' && !sealed(w))), graveyard));
const bed = take(inter(polys(t => t.landuse === 'flowerbed' || t.natural === 'shrubbery'), west)), gravel = take(minus(inter(buf(walks.filter(w => !hard(w))).concat(pedArea(() => true)), west), museum)), tarpath = take(minus(inter(buf(walks.filter(hard)), west), museum)); gravel.push(...graveGravel); tarpath.push(...graveTar);
const green = take(BEDS).concat(take(minus(polys(t => /^(park|garden|playground)$/.test(t.leisure || '') && !(+t.layer > 0) || /^(grass|flowerbed|village_green|cemetery)$/.test(t.landuse || '') || /^(scrub|grassland|wood|shrubbery)$/.test(t.natural || '')), PAVED.concat(buf(usable.filter(w => /footway|path|pedestrian|steps/.test(w.t.highway)))))));
const pebble = take(inter(museum, frame));
const slab = take(buf(usable.filter(w => w.t.highway === 'pedestrian' && w.t.area !== 'yes')).concat(pedArea(() => true), buf(usable.filter(w => /footway|path/.test(w.t.highway)).concat(PASS.filter(foot))), offset(carriage, 3.4)));
// inside the blocks of Øgaderne lie gardens, not paving, as the aerial photo shows; schools, the fire station and car parks keep their yards
const hillside = [ring([[-640, -862], [-290, -862], [-290, -796], [-640, -806]]), ring([[-640, -690], [-545, -690], [-470, -560], [-640, -560]]), toC(orient(HILLS, true)), toC(orient(VEST, true)), ...inter([toC(orient(TROEJBORG, true))], [ring([[-80, 800], [600, 800], [700, 1080], [790, 1260], [900, 1500], [900, 1812], [-80, 1812]])])], paved = polys(t => /^(parking|fire_station|school|college|fuel|marketplace)$/.test(t.amenity || '') || /^(retail|commercial|industrial|construction)$/.test(t.landuse || ''));
const LAND = [toC(orient(TROEJBORG, true))], woods = inter(polys(t => t.landuse === 'forest' || t.natural === 'wood'), LAND), wild = take(minus(woods, buf(usable.filter(w => /footway|path|pedestrian|steps/.test(w.t.highway))))); green.push(...wild);
const sand = take(inter(LAND, [ring([[930, 1500], [1000, 1500], [1250, 1812], [900, 1812]])])); // the narrow beach below Riis Skov
const garden = take(offset(offset(minus(inter(hillside, frame), used.concat(offset(union(blds0), 2.2), paved, LEVEL.map(r => toC(orient(r, true))))), -1.6), 1.6)); green.push(...garden);
const QUAYS = ring([[395, -872], [1195, -872], [1195, 195], [600, 195], [560, -400], [560, -557], [395, -557]]); tar.push(...take(inter(frame, [QUAYS]))); /* the working harbour: asphalt, not paving */ green.push(...median, ...isle); const yard = take(frame).concat(pave);
const ground = { road, lot, tar, paint, brick, settRoad, lane, fanroad, fan, cycle, sett, court, green, slab, yard, stone, band, bed, gravel, ballast, sand, walk: tarpath, pebble, water };
console.log('m2', Object.fromEntries(Object.entries(ground).map(([k, v]) => [k, Math.round(Math.abs(v.reduce((s, p) => s + CL.Clipper.Area(p), 0)) / S / S)])));

// ---------- buildings ----------
await SkeletonBuilder.init();
const lv = t => parseFloat(t['building:levels']), num = v => parseFloat(v);
let B = []; const BEFORE = [NORTH, HILLS, VEST, TROEJBORG, [[ox0, oy0], [mx1, oy0], [mx1, my1], [ox0, my1]]];
for (const e of els) {
  const t = e.tags || {}, part = t['building:part'];
  if (e.type === 'node' || !(t.building || part) || t.building === 'no' || t.name === 'Mindet 6' || part === 'no' || t.location === 'underground' || +t.layer < 0) continue;
  for (const p of rings(e)) {
    const r = p.map((q, i) => orient(q.filter((a, k) => Math.hypot(a[0] - q[(k + 1) % q.length][0], a[1] - q[(k + 1) % q.length][1]) > .05), i === 0)).filter(q => q.length > 2);
    if (!r.length) continue;
    const c = centre(r[0]); if (e.id === 1423502008) r.push(orient(Array.from({ length: 24 }, (_, i) => [c[0] + 6 * Math.cos(i * Math.PI / 12), c[1] + 6 * Math.sin(i * Math.PI / 12)]), false)); /* the round car park is open in the middle */ if (DOKK.isUnder(...c)) continue; // Dokk1 is built in src/dokk1.js
    if (!near(c) || e.south && BEFORE.some(r => inside(c, r))) continue; // the later extract splits some houses at Musikhuset that are built by hand as one
    B.push({ id: e.id, south: e.south, t, part: !t.building, r, c, a: Math.abs(area(r[0])) - r.slice(1).reduce((s, h) => s + Math.abs(area(h)), 0) });
  }
}
// houses new to the map come last: chimneys, roof windows and the like go by a house's number, and the old parts of town must stay as they are
{ const was = [NORTH, HILLS, [[ox0, oy0], [mx1, oy0], [mx1, my1], [ox0, my1]]].map(r => toC(orient(r, true))), vest = toC(orient(VEST, true)); for (const l of [[...was, vest, toC(orient(TROEJBORG, true))], [...was, vest], was]) { const old = offset(union(l), 20).map(fromC); const isOld = b => !b.south && old.some(r => inside(b.c, r)); B = [...B.filter(isOld), ...B.filter(b => !isOld(b))]; } }
// an outline mostly described by its parts is replaced by them
// Den Gamle By: houses mapped as many slivers of roof are taken as one, and the quarter from 1927 and 1974 is ordinary town: look, colour, height
const WHOLE = [87847242, 87845357, 231354289], YOUNG = { 1010369799: ['brick', '#a4543d'], 1010369800: ['brick', '#a4543d'], 1010369801: ['brick', '#a4543d'], 460221531: ['brick', '#97503a'], 460221529: ['brick', '#8f4a36'], 1010369802: ['brick', '#bda581'], 1010369803: ['brick', '#bda581'], 1010369804: ['brick', '#bda581'], 1010369795: ['town', '#ddd5c2'], 546896493: ['plainb', '#a45a42'], 1010369796: ['town', '#c9cdc9'], 460221528: ['modern', '#ecebe6'], 1009752192: ['town', '#8a3f35'], 460221527: ['town', '#d9c9a4'], 1248919185: ['plainb', '#b08a5e'], 1010369793: ['modern', '#eae7dc'], 1010369794: ['plainb', '#a8653f'], 231354286: ['town', '#c6c7c2'], 231354287: ['brick', '#a65a44'], 231354288: ['town', '#e6e2d6'], 1070623013: ['glass', '#3a4044', '8.4'] };
// shops the map does not have as points: name, place, kind
const SIGNS = [['Schous Sæbehus', -912, 324, 'cosmetics'], ['C. Andersen', -966, 379, 'bakery'], ['Bageri', -913.5, 254.5, 'bakery'], ['Rahbek', -906, 246, 'clothes'], ['Pouls Radio', -884, 283, 'electronics'], ['Farve & Tapet', -881, 265, 'gift'], ['Posthus', -914, 306, 'office'], ['Isenkram', -876, 262, 'hardware'], ['Boghandel', -893, 290, 'books']];
const parts = B.filter(b => b.part), outl = B.filter(b => !b.part);
for (const o of outl) if (WHOLE.includes(o.id)) { o.whole1 = 1; for (const p of parts) if (inside(p.c, o.r[0])) p.dead = 1; } else {
  const own = parts.filter(p => inside(p.c, o.r[0]) || inside(p.r[0][0], o.r[0]) && inter([toC(p.r[0])], [toC(o.r[0])]).reduce((s, q) => s + Math.abs(CL.Clipper.Area(q)) / S / S, 0) > p.a * .6);
  const low = own.filter(p => !((parseFloat(p.t.min_height) || 3.2 * parseFloat(p.t['building:min_level']) || 0) > 2.5)); // floating upper storeys do not replace the building
  const cov = inter(union(low.map(p => toC(p.r[0]))), [toC(o.r[0])]).reduce((s, p) => s + CL.Clipper.Area(p), 0) / S / S;
  for (const p of own) { p.of = o; p.t = { ...Object.fromEntries(Object.entries(o.t).filter(([k]) => /name|material|colour|start_date|^building$/.test(k))), ...p.t }; }
  o.dead = cov > o.a * .7;
  if (o.id === 21395181) { o.dead = false; for (const p of own) if (p.id !== 231423673) p.dead = 1; } // Musikhuset is built by hand on its outline
}
B = B.filter(b => !b.dead && !(b.part && b.a < 4 && inside(b.c, MUSEUM)));
// a terrace drawn as one outline steps down its hill house by house: cut across its length, wings too
{ let n = 0; const cut = (b, deep = 0) => { const o = b.r[0], h = o.map(p => rise(...p)), fall = Math.max(...h) - Math.min(...h); if (deep > 6 || fall < 1.1 || b.a < 150 || b.part || b.minH > 0 || /church|school|university|college|hospital|industrial/.test(b.t.building) || lv0(b.t) > 7 || /F0DCB7/i.test(b.t['building:colour'] || '') || inside(b.c, CAMPUS)) return [b];
  let L = 0, u = [1, 0]; for (let i = 0; i < o.length; i++) { const q = o[(i + 1) % o.length], dx = q[0] - o[i][0], dy = q[1] - o[i][1], l = Math.hypot(dx, dy); if (l > L) { L = l; u = [dx / l, dy / l]; } }
  const s = o.map(p => p[0] * u[0] + p[1] * u[1]), v = o.map(p => p[1] * u[0] - p[0] * u[1]), a = Math.min(...s), len = Math.max(...s) - a, lo = Math.min(...v), hi = Math.max(...v), m = Math.max(2, Math.round(len / 14.5)), at = (x, y) => [x * u[0] - y * u[1], x * u[1] + y * u[0]]; if (len < 24) return [b];
  const me = b.r.map((r, i) => toC(orient(r, !i))), out = []; for (let i = 0; i < m; i++) for (const p of tree(inter(me, [toC(orient([at(a + len * i / m, lo - 1), at(a + len * (i + 1) / m, lo - 1), at(a + len * (i + 1) / m, hi + 1), at(a + len * i / m, hi + 1)], true))]))) { const r = p.map((q, j) => orient(q, !j)), A = Math.abs(area(r[0])) - r.slice(1).reduce((s, h) => s + Math.abs(area(h)), 0); if (A > 2) out.push({ ...b, r, c: centre(r[0]), a: A }); }
  if (out.length < 2) return [b]; n++; return out.flatMap(q => cut(q, deep + 1)); }, lv0 = t => parseFloat(t['building:levels']); B = B.flatMap(b => { const l = cut(b); return l.length < 2 ? l : l.map((q, i) => ({ ...q, id: b.id * 100 + i })); }); console.log('terraces cut', n); }
// by ARoS the map has the forecourt as a building and the Dome too small: cars stop at the white ramp and at the foot of the mound (src/aros.js)
for (const b of B) { const r = { 1349218424: [[-483, -261.75], [-466.7, -279], [-452.5, -270.3], [-475.4, -257.2]], 1149516164: Array.from({ length: 48 }, (_, i) => [-417.5 + 25.8 * Math.cos(i / 48 * 2 * Math.PI), -328.7 + 25.8 * Math.sin(i / 48 * 2 * Math.PI)]) }[+b.id]; if (r) { b.r = [r]; b.c = centre(r); b.a = r.length > 4 ? 2085 : 300; } }
const measure = model(x0, y0, x1, y1), tally = { measured: 0, tagged: 0, levels: 0, guessed: 0, rebuilt: 0 };
if (!measure) console.warn('no city model in data/model2006: run npm run heights for measured heights');
// facades identified by eye in open street photos (Panoramax), keyed by OSM id
const facades = JSON.parse(fs.readFileSync('scripts/facades.json')); let nf = 0;
for (const b of B) {
  const f = facades[b.id]; if (!f) continue; nf++;
  b.t = { ...b.t, 'building:material': f.material, 'building:colour': f.colour, ...(f.levels && { 'building:levels': f.levels, height: f.height, 'roof:shape': 'flat' }) };
  b.look = f.look;
}
const ROOFS = JSON.parse(fs.readFileSync('scripts/roofs.json')).roofs;
// the university park: everything built in its yellow brick
for (const b of B) if (inside(b.c, MUSEUM)) { const m = YOUNG[b.id]; b.look = m ? m[0] : 'museum'; if (m) { b.t = { ...b.t, 'building:colour': m[1], 'building:material': undefined }; if (m[2]) b.t.height = m[2]; } } else if (!b.look && (/^#F0DCB7$/i.test(b.t['building:colour'] || '') || (inside(b.c, CAMPUS) || b.c[1] > 860 && b.a > 200 && ROOFS[b.id] === 'y') && b.a > 60 && !/^(apartments|house|garage|shed|roof)$/.test(b.t.building || ''))) b.look = 'campus';
const known = B.filter(b => lv(b.t) > 0 && b.a > 60);
// on the hills each house stands at its own height: g. Long ones across a slope stand level at the upper side, with a taller foot below
for (const b of B) { const h = b.r[0].flatMap((p, i) => { const q = b.r[0][(i + 1) % b.r[0].length]; return [rise(...p), rise((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)]; }).sort((p, q) => p - q); b.fall = h.at(-1) - h[0]; b.stiff = b.fall > 1.7 ? 1 : 0; b.g = h.at(-1) < .05 ? 0 : b.stiff ? h[Math.floor(h.length * .8)] : h.reduce((s, v) => s + v, 0) / h.length; b.foot = b.g - h[Math.floor(h.length * .15)]; }
for (const b of B) {
  const t = b.t; let n = lv(t), H = b.id === 476161833 ? 6.6 : num(t.height), RH = num(t['roof:height']); // the covered walk beside Musikhuset, measured in the 2006 model
  // measured heights win over storey counts and guesses, not over surveyed height tags or anything newer than the model
  let M = measure && !(H > 0) && !num(t.min_height) && !num(t['building:min_level']) && t.building !== 'roof' && !(num(t.start_date) > 2005) ? measure(b.r) : null;
  if (M && !(M.H > 0)) M = null; if (M && b.stiff && M.H - b.foot > 2.4) { M = { ...M, H: M.H - b.foot, top: M.top - b.foot }; if (n > 1 && M.H < n * 3.3 * .8) n = Math.max(1, Math.round(M.H / 3.4)); }
  if (M && (M.H < 2 || n > 0 && (M.H / (n * 3.3) < .6 || M.H / (n * 3.3) > 1.75))) { if (n > 0) tally.rebuilt++; M = null; }
  b.src = H > 0 ? 'tagged' : M ? 'measured' : n > 0 ? 'levels' : 'guessed'; tally[b.src]++;
  b.guess = b.src === 'guessed';
  if (M) { const f = (M.H - .4) / n; if (!(n > 0) || f < 2.5 || f > 4.6) n = Math.max(1, Math.round((M.H - .6) / (M.H > 9 ? 3.45 : 3.1))); }
  if (!(n > 0)) {
    if (H > 0) n = Math.max(1, Math.round(H / 3.4));
    else if (b.a < 45 || /shed|garage|hut|service|kiosk/.test(t.building)) n = 1;
    else {
      const near = known.map(k => [Math.hypot(k.c[0] - b.c[0], k.c[1] - b.c[1]), lv(k.t)]).sort((p, q) => p[0] - q[0]).slice(0, 4);
      n = Math.max(1, Math.round(near.reduce((s, k) => s + k[1], 0) / near.length + (rnd(b.id % 9973) - .5) * 1.6));
      if (b.a < 110) n = Math.min(n, 2 + (rnd(b.id % 997, 3) > .5));
    }
  }
  let shape = t['roof:shape'] || (t.building === 'roof' || b.a > 1500 || n > 6 || b.a < 25 || (b.guess && b.a > 700 && rnd(b.id % 991, 2) < .4) || onIsles(b.c) ? 'flat' : 'gabled');
  if (/church|cathedral/.test(t.building)) shape = t['roof:shape'] || 'gabled';
  if (M && !t['roof:shape'] && !/church|cathedral/.test(t.building)) shape = M.flat ? 'flat' : 'gabled';
  if (t.name === 'Terrassehusene' || [540068340, 540068342, 1145138433].includes(b.id)) shape = 'flat'; // so on the aerial photo
  if (b.id === 51337776) t['roof:material'] = 'slate'; // Sankt Nikolaj Kirke
  b.n = n; b.shape = shape;
  b.minH = b.id === 107347242 ? 4.2 : num(t.min_height) || (num(t['building:min_level']) || 0) * 3.2; // that one spans Fiskergade
  b.H = H > 0 ? H - (shape === 'flat' ? 0 : RH > 0 ? RH : Math.min(5, H * .3)) : n === 1 ? 3.4 : 4 + 3.15 * (n - 1) + .3;
  if (/church|cathedral/.test(t.building) && !(H > 0)) b.H = 13;
  if (M) { b.H = shape === 'flat' && !M.flat ? M.top : M.H; if (shape !== 'flat' && !M.flat) RH = Math.min(11, M.top - M.H); }
  if (b.H <= b.minH) b.H = b.minH + .5;
  b.RH = RH;
}

// a part drawn on top of an outline that is kept: only what rises above the outline counts,
// otherwise two facades share one plane and flicker
B = B.filter(b => { const o = b.of; if (!o || o.dead) return true; if (b.H <= o.H + .6) return false; b.minH = Math.max(b.minH, o.H); return true; });
// the same for whole buildings mapped inside a larger one
B = B.filter((b, i) => b.a < 4 || !B.some((o, j) => i !== j && !b.part && !o.part && o.a > b.a * 1.02 && o.H >= b.H - .6 && inside(b.c, o.r[0]) && inter([toC(b.r[0])], [toC(o.r[0])]).reduce((q, p) => q + Math.abs(CL.Clipper.Area(p)) / S / S, 0) > b.a * .9 && !o.r.slice(1).some(h => inside(b.c, h))));

// houses with sunken terraces are cut into pieces (scripts/sunk.mjs)
const plots = [];
for (const [id, k] of Object.entries(SUNK)) {
  const i = B.findIndex(b => b.id === +id); if (i < 0) { console.warn('sunken terraces: no house', id); continue; }
  const b = B[i], cells = k.cells.reduce((l, c) => [...l, minus([ring(c.r)], l.flat())], []), out = [], piece = (p, H, cover) => { const r = [p[0], ...p.slice(1).filter(h => Math.abs(area(h)) > 1)].map((q, j) => orient(q, j === 0)), a = Math.abs(area(r[0])) - r.slice(1).reduce((s, h) => s + Math.abs(area(h)), 0); if (a < 1) return; out.push({ ...b, id: out.length ? b.id * 100 + out.length : b.id, r, c: centre(r[0]), a, H, n: Math.max(1, Math.round(b.n * H / b.H)), part: true, shape: 'flat', cover, whole: b.id }); };
  const shell = k.open ? [ring(b.r[0])] : minus([ring(b.r[0])], b.r.slice(1).map(ring)), yard = k.open ? [ring(k.open)] : [];
  for (const p of tree(minus(shell, yard.concat(cells.flat())))) piece(p, b.H, k.cover.find(c => inside(c, p[0]))?.[2]);
  k.cells.forEach((c, j) => { const H = b.H - (c.drop ?? k.drop); for (const p of tree(inter(shell, cells[j]))) { if (Math.abs(area(p[0])) < 3) continue; piece(p, H, 'terrace'); if (c.k !== 'none') plots.push({ h: r2(H), r: R(orient(p[0], true)), k: c.k }); } });
  B.splice(i, 1, ...out);
}

// Navitas (src/navitas.js): parts of different heights, two of them raised on columns with room to walk below
{ const i = B.findIndex(b => b.id === 6334126), b = B[i]; if (!b) console.warn('Navitas is missing'); else B.splice(i, 1, ...NAVITAS.parts.map((p, j) => ({ ...b, id: j ? b.id * 100 + j : b.id, r: p.r.map((q, k) => orient(q, k === 0)), c: centre(p.r[0]), a: Math.abs(area(p.r[0])), minH: p.y, H: p.H, n: Math.max(1, Math.round((p.H - p.y) / NAVITAS.STOREY)), part: true, shape: 'flat', whole: b.id })));
  for (const b of B) if (NAVITAS.HUTS.includes(b.id)) b.H = 4.4; else if (b.id === NAVITAS.SLOPE) b.H = 3.4; }

// ---------- raster: who owns each half metre ----------
const top = (o, b) => o.H + o.g - b.g; // the roof edge of o as seen from the floor of b
const C = .5, W = Math.ceil((x1 - x0) / C), Hh = Math.ceil((y1 - y0) / C);
const own = new Int16Array(W * Hh).fill(-1), kind = new Uint8Array(W * Hh).fill(1);
function fill(ringset, f) {
  const all = ringset.flat(); if (!all.length) return;
  let lo = 1e9, hi = -1e9; for (const p of all) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
  for (let j = Math.max(0, Math.floor((lo - y0) / C)); j <= Math.min(Hh - 1, (hi - y0) / C); j++) {
    const y = y0 + (j + .5) * C, xs = [];
    for (const r of ringset) for (let i = 0, k = r.length - 1; i < r.length; k = i++) if ((r[i][1] > y) !== (r[k][1] > y)) xs.push((r[k][0] - r[i][0]) * (y - r[i][1]) / (r[k][1] - r[i][1]) + r[i][0]);
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil((xs[q] - x0) / C - .5)); i < Math.min(W, (xs[q + 1] - x0) / C - .5); i++) f(j * W + i);
  }
}
const KIND = { road: 0, lot: 0, tar: 1, paint: 1, brick: 1, settRoad: 0, lane: 0, fanroad: 0, fan: 5, cycle: 4, sett: 5, court: 1, green: 6, bed: 6, gravel: 1, ballast: 1, sand: 6, walk: 1, pebble: 5, slab: 1, stone: 1, band: 1, yard: 7, water: 2 };
for (const [k, v] of Object.entries(ground)) for (const p of tree(v)) fill(p, i => kind[i] = KIND[k]);
{ const drawn = new Uint8Array(W * Hh); fill(AREA, i => drawn[i] = 1); for (let i = 0; i < kind.length; i++) if (!drawn[i]) kind[i] = 2; } // the edge of the map stops a car
for (const p of tree(pit)) fill(p, i => kind[i] = 2); // the terraces stop a car like water does
for (const r of POOLS) fill([r], i => kind[i] = 2);
const aloft = new Uint8Array(W * Hh); fill([DECK], i => aloft[i] = 1);
for (let x = RAIL.WEST + .25; x < RAIL.EAST; x += C) { const e = RAIL.edges(x); for (let y = e.s; y < e.n; y += C) { const c = Math.floor((y - y0) / C) * W + Math.floor((x - x0) / C); if (RAIL.onDeck(x, y)) continue; aloft[c] = 1; kind[c] = y < e.sf || y > e.nf ? 6 : y < e.g ? 0 : 1; } } for (const r of [DOKK.terrace, ...DOKK.stairs.map(s => [s.a, s.A, s.B, s.b])]) fill([r], i => aloft[i] = 1);
B.forEach((b, i) => { if (b.t.building !== 'roof' && b.minH < 2.5) fill(b.r, q => { if (own[q] < 0 || top(B[own[q]], b) < b.H) own[q] = i; }); });
const walk0 = (g, step, f) => { for (let i = 1; i < g.length; i++) { const a = g[i - 1], b = g[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let u = 0; u < l; u += step) f(a[0] + (b[0] - a[0]) * u / l, a[1] + (b[1] - a[1]) * u / l); } };
const cell = (x, y) => { const i = Math.floor((x - x0) / C), j = Math.floor((y - y0) / C); return i < 0 || j < 0 || i >= W || j >= Hh ? -1 : j * W + i; };

// ---------- walls ----------
const bins = new Map(), key = (x, y) => Math.floor(x / 10) + ',' + Math.floor(y / 10);
B.forEach((b, i) => b.r.flat().forEach(p => { const k = key(...p); bins.has(k) || bins.set(k, []); bins.get(k).push([i, p]); }));
for (const [bi, b] of B.entries()) {
  b.walls = [];
  for (const r of b.r) for (let i = 0; i < r.length; i++) {
    const a = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < .05) continue;
    const d = [(q[0] - a[0]) / L, (q[1] - a[1]) / L], n = [d[1], -d[0]], cuts = new Set([0, L]);
    for (let gx = Math.floor((Math.min(a[0], q[0]) - 1) / 10); gx <= Math.floor((Math.max(a[0], q[0]) + 1) / 10); gx++) for (let gy = Math.floor((Math.min(a[1], q[1]) - 1) / 10); gy <= Math.floor((Math.max(a[1], q[1]) + 1) / 10); gy++)
      for (const [o, p] of bins.get(gx + ',' + gy) || []) if (o !== bi) { const u = (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1], v = Math.abs((p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]); if (v < .25 && u > .3 && u < L - .3) cuts.add(u); }
    const cs = [...cuts].sort((x, y) => x - y);
    for (let k = 0; k + 1 < cs.length; k++) {
      const u0 = cs[k], u1 = cs[k + 1]; if (u1 - u0 < .05) continue;
      // walls buried in, or sharing a plane with, a taller overlapping shape
      if ([.25, .5, .75].every(f => { const u = u0 + (u1 - u0) * f, c = cell(a[0] + d[0] * u - n[0] * .5, a[1] + d[1] * u - n[1] * .5), o = c < 0 ? -1 : own[c]; return o >= 0 && o !== bi && B[o].minH <= b.minH + .1 && u1 - u0 > 1 && !((onIsles(b.c) || b.minH > 2.5) && B[o].H < b.H - .6); })) continue;
      let base = b.minH, cover = 0, kin = 0;
      for (const f of [.25, .5, .75]) { const u = u0 + (u1 - u0) * f, c = cell(a[0] + d[0] * u + n[0] * .55, a[1] + d[1] * u + n[1] * .55), o = c < 0 ? -1 : own[c]; if (o >= 0 && o !== bi) kin = b.of && b.of === B[o].of || b.t.name && b.t.name === B[o].t.name; if (o >= 0 && o !== bi) cover = f === .25 ? top(B[o], b) : Math.min(cover, top(B[o], b)); else cover = 0, void 0; if (!cover) break; }
      if (cover >= b.H - .3) continue;
      if (cover) base = Math.max(base, cover - .3);
      // a tower standing on a lower house begins at that roof
      if (b.minH > 2.5) { const c = cell(a[0] + d[0] * (u0 + u1) / 2 - n[0] * .5, a[1] + d[1] * (u0 + u1) / 2 - n[1] * .5), o = c < 0 ? -1 : own[c]; if (o >= 0 && o !== bi && !cover && B[o].H < b.H - .6) { const e = cell(a[0] + d[0] * (u0 + u1) / 2 + n[0] * .55, a[1] + d[1] * (u0 + u1) / 2 + n[1] * .55); if (e >= 0 && own[e] === o) base = Math.max(base, B[o].H - .3); } }
      let street = 0;
      if (!cover) for (const s of [-.5, 0, .5]) {
        const u = (u0 + u1) / 2, dx = n[0] + d[0] * s, dy = n[1] + d[1] * s, m = Math.hypot(dx, dy);
        for (let z = .8; z < 24; z += .7) { const c = cell(a[0] + d[0] * u + dx / m * z, a[1] + d[1] * u + dy / m * z); if (c < 0 || own[c] >= 0 && own[c] !== bi) break; if (aloft[c] || [0, 4, 5, 2].includes(kind[c]) || kind[c] === 1 && z > 2) { street = 1; break; } }
        if (street) break;
      }
      b.walls.push({ a: [a[0] + d[0] * u0, a[1] + d[1] * u0], b: [a[0] + d[0] * u1, a[1] + d[1] * u1], n, L: u1 - u0, base, street, party: cover && !(kin && (onIsles(b.c) || b.minH > 2.5)) ? 1 : 0, shops: [] });
    }
  }
}

// ---------- roofs ----------
function roof(b) {
  const flat = () => ({ flat: 1 });
  if (/flat|dome|round|onion/.test(b.shape)) return flat();
  if (b.shape === 'skillion') return flat();
  const ring = b.r.map((r, i) => { const s = r.filter((p, k) => { const u = r[(k + r.length - 1) % r.length], v = r[(k + 1) % r.length]; return Math.abs((p[0] - u[0]) * (v[1] - p[1]) - (p[1] - u[1]) * (v[0] - p[0])) > .02 * Math.hypot(v[0] - u[0], v[1] - u[1]); }); return [...s, s[0]]; });
  // roof:orientation=across: the ridge crosses the longer side, as in the row along Møllestien. The skeleton puts it along the longer side, so stretch the
  // plan until the other side is the longer one, and undo that afterwards.
  let undo = p => p; if (b.t['roof:orientation'] === 'across' && b.a < 400 && !onIsles(b.c)) {
    let L = 0, u = [1, 0]; const o = ring[0]; for (let i = 1; i < o.length; i++) { const dx = o[i][0] - o[i - 1][0], dy = o[i][1] - o[i - 1][1], l = Math.hypot(dx, dy); if (l > L) { L = l; u = [dx / l, dy / l]; } }
    const ext = (a, c) => { const q = o.map(p => p[0] * a + p[1] * c); return Math.max(...q) - Math.min(...q); }, m = 1.7 * ext(u[0], u[1]) / ext(-u[1], u[0]), pull = k => p => { const e = ((p[0] - b.c[0]) * -u[1] + (p[1] - b.c[1]) * u[0]) * (k - 1); return [p[0] - u[1] * e, p[1] + u[0] * e, ...p.slice(2)]; };
    if (m > 1) { undo = pull(1 / m); for (const r of ring) r.forEach((p, i) => { r[i] = pull(m)(p); }); }
  }
  if (ring.some(r => r.length < 4)) return flat();
  let sk; try { sk = SkeletonBuilder.buildFromPolygon(ring); } catch { return flat(); }
  if (!sk) return flat();
  const V = sk.vertices.map(v => [v[0], v[1], v[2]]), F = sk.polygons, top = Math.max(...V.map(v => v[2]));
  if (!(top > .3)) return flat();
  if (b.shape !== 'hipped' && b.shape !== 'pyramidal') {
    const tri = F.filter(f => f.length === 3 && f.filter(i => V[i][2] < .01).length === 2), uses = new Map();
    for (const f of tri) { const k = f.find(i => V[i][2] >= .01); uses.set(k, (uses.get(k) || 0) + 1); }
    for (const f of tri) {
      const k = f.find(i => V[i][2] >= .01), [p, q] = f.filter(i => i !== k).map(i => V[i]);
      if (uses.get(k) > 1 || Math.hypot(undo(p)[0] - undo(q)[0], undo(p)[1] - undo(q)[1]) > 17) continue;
      const nb = new Set(); for (const g of F) { const i = g.indexOf(k); if (i >= 0) for (const m of [g[(i + 1) % g.length], g[(i + g.length - 1) % g.length]]) if (V[m][2] >= .01) nb.add(m); }
      let t = .5;
      if (nb.size === 1) { const m = V[[...nb][0]], K = V[k], dx = K[0] - m[0], dy = K[1] - m[1], ex = q[0] - p[0], ey = q[1] - p[1], det = dx * ey - dy * ex; if (Math.abs(det) > 1e-6) { const s = ((p[1] - K[1]) * dx - (p[0] - K[0]) * dy) / -det; if (s > .15 && s < .85) t = s; } }
      V[k][0] = p[0] + (q[0] - p[0]) * t; V[k][1] = p[1] + (q[1] - p[1]) * t; f.gable = 1;
    }
  }
  const want = b.RH > 0 ? (b.src === 'measured' ? Math.min(b.RH, top * 1.7) : b.RH) : Math.min(top * (b.a < 300 ? 1.05 : .95), /church|cathedral/.test(b.t.building) ? 13 : 7.5), k = want / top;
  return { v: V.map(undo).map(v => [r2(v[0]), r2(v[1]), r2(v[2] * k)]), f: F.map(f => f.slice()), g: F.map(f => f.gable ? 1 : 0), h: r2(want) };
}
let nr = 0; for (const b of B) { b.roof = roof(b); nr += !b.roof.flat; }

// ---------- walls and gables on one plane ----------  the lower of two that face the same way steps back, or they flicker
{
  const CS = S; { const S = [], bin = new Map(); let hidden = 0, moved = 0;
  // a low part inside a taller house has no roof or walls to show
  for (const b of B) { const o = B.find(o => o !== b && !o.gone && !(b.whole && b.whole === o.whole) && o.minH < 2.5 && b.minH < 2.5 && (o.H > b.H + .6 || o.H > b.H - .6 && B.indexOf(o) < B.indexOf(b)) && o.a > b.a * .97 && Math.hypot(o.c[0] - b.c[0], o.c[1] - b.c[1]) < 60 && inter([toC(b.r[0])], [toC(o.r[0])]).reduce((q, p) => q + Math.abs(CL.Clipper.Area(p)) / CS / CS, 0) > b.a * .97); if (o && b.a > 4) { b.gone = 1; b.walls = []; hidden++; } }
  for (const b of B) { if (b.gone) continue; for (const w of b.walls) if (w.L > .3) S.push({ b, w, a: w.a, d: [-w.n[1], w.n[0]], n: w.n, L: w.L, lo: w.base + b.g, hi: b.H + b.g });
    if (b.roof.v) b.roof.f.forEach((f, i) => { if (!b.roof.g[i]) return; let [p, q] = f.map(k => b.roof.v[k]).sort((s, t) => s[2] - t[2]); const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .3) return; let n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; if (n[0] * ((p[0] + q[0]) / 2 - b.c[0]) + n[1] * ((p[1] + q[1]) / 2 - b.c[1]) < 0) { [p, q] = [q, p]; n = n.map(v => -v); } S.push({ b, i, a: p, d: [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n, L, lo: b.H + b.g, hi: b.H + b.g + b.roof.h }); }); }
  S.forEach((s, k) => { const m = new Set(); for (let u = 0; ; u += 3) { const t = Math.min(u, s.L); m.add(Math.floor((s.a[0] + s.d[0] * t) / 5) + ',' + Math.floor((s.a[1] + s.d[1] * t) / 5)); if (u >= s.L) break; } for (const c of m) { bin.has(c) || bin.set(c, []); bin.get(c).push(k); } });
  const done = new Set(); for (const l of bin.values()) for (const x of l) for (const y of l) { if (x >= y) continue; const key = x * 1e6 + y; if (done.has(key)) continue; done.add(key); const p = S[x], q = S[y]; if (p.b === q.b || p.n[0] * q.n[0] + p.n[1] * q.n[1] < .9995) continue;
    const f = P => [(P[0] - p.a[0]) * p.d[0] + (P[1] - p.a[1]) * p.d[1], (P[0] - p.a[0]) * p.n[0] + (P[1] - p.a[1]) * p.n[1]], a = f(q.a), b = f([q.a[0] + q.d[0] * q.L, q.a[1] + q.d[1] * q.L]); if (Math.max(Math.abs(a[1]), Math.abs(b[1])) > .06 || Math.min(p.L, b[0]) - Math.max(0, a[0]) < .1 || Math.min(p.hi, q.hi) - Math.max(p.lo, q.lo) < .1) continue;
    const s = p.w && !q.w ? q : q.w && !p.w ? p : p.b.H + p.b.g > q.b.H + q.b.g ? q : p; s.back = 1; }
  for (const s of S) if (s.back) { moved++; if (s.w) { const o = .04 + .05 * (B.indexOf(s.b) % 5); s.w.a = [s.a[0] - s.n[0] * o, s.a[1] - s.n[1] * o]; s.w.b = [s.w.b[0] - s.n[0] * o, s.w.b[1] - s.n[1] * o]; } else s.b.roof.g[s.i] = 2; }
  console.log('one plane: hidden', hidden, 'stepped back', moved); }
}

// ---------- walls over a street ----------  only what stands above the opening stays; the bank by the river becomes a wall of its own
for (const b of B) { const next = []; for (const w of b.walls) {
  const d = [(w.b[0] - w.a[0]) / w.L, (w.b[1] - w.a[1]) / w.L], at = u => [w.a[0] + d[0] * u, w.a[1] + d[1] * u], cuts = new Set([0, w.L]);
  if (b.id === 1013278537) { const u = (RIVER[2][0] - w.a[0]) * d[0] + (RIVER[2][1] - w.a[1]) * d[1], m = at(u); if (u > 1 && u < w.L - 1 && Math.hypot(m[0] - RIVER[2][0], m[1] - RIVER[2][1]) < .6) cuts.add(u); }
  for (const t of [LONG, WIDE]) t.r.forEach((p, i) => { const q = t.r[(i + 1) % t.r.length], e = [q[0] - p[0], q[1] - p[1]], c = d[0] * e[1] - d[1] * e[0]; if (Math.abs(c) < 1e-6) return; const u = ((p[0] - w.a[0]) * e[1] - (p[1] - w.a[1]) * e[0]) / c, v = ((p[0] - w.a[0]) * d[1] - (p[1] - w.a[1]) * d[0]) / c; if (u > .05 && u < w.L - .05 && v > -.03 && v < 1.03) cuts.add(u); });
  const l = [...cuts].sort((p, q) => p - q).filter((u, i, m) => !i || u === w.L || u - m[i - 1] > .3 && w.L - u > .3), parts = l.slice(1).map((u, i) => { const m = at((l[i] + u) / 2), p = [m[0] - w.n[0] * .15, m[1] - w.n[1] * .15], over = [LONG, WIDE].find(t => inside(m, t.r) || inside(p, t.r)); return { u0: l[i], u1: u, base: over ? Math.max(w.base, over.h) : w.base }; });
  if (parts.length < 2 && parts[0].base === w.base) { next.push(w); continue; } for (const p of parts) if (p.u1 - p.u0 > .05 && p.base < b.H - .1) next.push({ ...w, a: at(p.u0), b: at(p.u1), L: p.u1 - p.u0, base: p.base, shops: [] }); } b.walls = next; }

// ---------- shops onto walls ----------
let ns = 0;
for (const e of els.concat(SIGNS.map(([name, x, y, shop]) => ({ type: 'node', lon: LON0 + x / KX, lat: LAT0 + y / KY, tags: { name, shop } })))) {
  const t = e.tags || {}, k = t.shop || (/^(cafe|restaurant|bar|pub|fast_food|bank|pharmacy|ice_cream|cinema|theatre|nightclub)$/.test(t.amenity || '') ? t.amenity : t.tourism === 'hotel' ? 'hotel' : '');
  if (e.type !== 'node' || !k || !t.name || t.level && !/^0|(^|;)0/.test(t.level) || k === 'vacant') continue;
  const p = P(e); let best = null;
  for (const b of B) { if (Math.hypot(b.c[0] - p[0], b.c[1] - p[1]) > 90 || b.minH > 2) continue; for (const w of b.walls) { if (!w.street || w.base > 1 || w.L < 2.5) continue; const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], u = Math.max(0, Math.min(1, ((p[0] - w.a[0]) * dx + (p[1] - w.a[1]) * dy) / w.L ** 2)), d = Math.hypot(p[0] - w.a[0] - u * dx, p[1] - w.a[1] - u * dy) + (inside(p, b.r[0]) ? 0 : 4); if (d < 16 && (!best || d < best.d)) best = { d, w, u }; } }
  if (best) { best.w.shops.push([r2(best.u * best.w.L), t.name.slice(0, 26), k]); ns++; }
}

// ---------- props ----------
const free = (x, y, m = .4, kinds) => { for (const [a, b] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) { const c = cell(x + a, y + b); if (c < 0 || own[c] >= 0 || aloft[c] || kind[c] === 2 || kinds && !kinds.includes(kind[c])) return false; } return true; };
const props = { trees: [], lamps: [], wires: [], benches: [], bikes: [], bins: [], bollards: [], signals: [], tables: [], cars: [] };
const nodes = f => els.filter(e => e.type === 'node' && e.tags && f(e.tags));
for (const e of nodes(t => t.natural === 'tree')) { const p = P(e); if (free(...p, .2)) props.trees.push([r2(p[0]), r2(p[1]), r2(Math.min(20, num(e.tags.height) || (p[1] > 950 && p[0] < 60 ? 9.5 : 7) /* the oaks in the university park are tall */ + 6 * rnd(e.id % 7919)))]); }
for (const e of els.filter(e => e.type === 'way' && e.tags?.natural === 'tree_row')) { const g = e.geometry.map(P); walk(g, 8, (x, y) => { if (free(x, y, .2) && !props.trees.some(t => Math.hypot(t[0] - x, t[1] - y) < 5)) props.trees.push([r2(x), r2(y), 9]); }); }
// where the aerial photo shows crowns over grass and nobody has mapped a tree
const CROWNS = JSON.parse(fs.readFileSync('scripts/crowns.json')); { let n = 0; for (const [x, y] of CROWNS.crowns.concat(CROWNS.south, CROWNS.shore, CROWNS.west.filter(p => inside(p, VEST)))) { if (!free(x, y, 1.3) || props.trees.some(t => Math.abs(t[0] - x) < 5.5 && Math.hypot(t[0] - x, t[1] - y) < 5.5)) continue; const k = rnd(Math.round(x * 3), Math.round(y * 3)); props.trees.push([r2(x + 1.5 * (rnd(x, y) - .5)), r2(y + 1.5 * (k - .5)), r2(y > 900 ? 9 + 6 * k : 5.5 + 4.5 * k)]); n++; } console.log('trees from the photo', n); }
// Riis Skov is close beech forest, and Nordre Kirkegård is planted with trees between the graves: both by rule, since nobody has mapped them one by one
{ const m0 = props.trees.length, plant = (list, step, share, tall) => { for (const p of tree(list)) { const X = p[0].map(q => q[0]), Y = p[0].map(q => q[1]); for (let i = Math.floor(Math.min(...X) / step); i <= Math.max(...X) / step; i++) for (let j = Math.floor(Math.min(...Y) / step); j <= Math.max(...Y) / step; j++) { const x = (i + .1 + .8 * rnd(i + 17, j)) * step, y = (j + .1 + .8 * rnd(i, j + 23)) * step; if (rnd(i, j + 5) > share || !inside([x, y], p[0]) || p.slice(1).some(r => inside([x, y], r)) || !free(x, y, 1.2) || props.trees.some(t => Math.abs(t[0] - x) < 4 && Math.abs(t[1] - y) < 4)) continue; props.trees.push([r2(x), r2(y), r2(tall + 6 * rnd(j, i))]); } } };
  plant(woods, 7.5, .92, 13); plant(inter(GRAVES.map(r => toC(orient(r, true))), LAND), 13, .5, 7); console.log('forest and cemetery trees', props.trees.length - m0); }
// the graves: plots in rows along both sides of the gravel paths, back to back with the next path's row, as on the aerial photo's southern corner. By rule: nobody has mapped them.
// graves: [x, y, heading towards the path, width in dm, 1 between hedges + 2 a hedge on the left too]. rim: the hedge round the cemetery, a piece every 1.2 m
props.graves = []; props.rim = []; { const DEEP = 2.3, G = .2, used = new Set(), at = (x, y) => Math.round(x / G) + ',' + Math.round(y / G), lawn = (x, y) => { const c = cell(x, y); return c >= 0 && kind[c] === 6 && own[c] < 0; }, trees = new Map(); for (const [x, y] of props.trees) if (inGraves([x, y])) { const k = Math.floor(x / 4) + ',' + Math.floor(y / 4); trees.has(k) || trees.set(k, []); trees.get(k).push([x, y]); }
  const shaded = (x, y, d) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (trees.get((Math.floor(x / 4) + i) + ',' + (Math.floor(y / 4) + j))?.some(t => Math.hypot(t[0] - x, t[1] - y) < d)) return true; return false; };
  for (const q of GRAVES) { const g = orient(q, true); walk([...g, g[0]], 1.2, (x, y, dx, dy) => { const X = x - dy * .9, Y = y + dx * .9; for (const [a, b] of [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, .5]]) if (!lawn(X + dx * a - dy * b, Y + dy * a + dx * b)) return; if (shaded(X, Y, .5)) return; props.rim.push([r2(X), r2(Y), r2(Math.atan2(dy, dx))]); for (let a = -3; a < 4; a++) for (let b = -3; b < 4; b++) used.add(at(X + a * G, Y + b * G)); }); }
  for (const w of [...byGraves].sort((a, b) => sealed(a) - sealed(b))) { if (w.t.surface === 'grass') continue; const lane = sealed(w) /* along the asphalt only a stone here and there */, L = [0]; w.g.forEach((p, i) => i && L.push(L[i - 1] + Math.hypot(p[0] - w.g[i - 1][0], p[1] - w.g[i - 1][1]))); const on = u => { let i = 1; while (i < L.length - 1 && L[i] < u) i++; const a = w.g[i - 1], b = w.g[i], l = L[i] - L[i - 1] || 1, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return [a[0] + dx * (u - L[i - 1]), a[1] + dy * (u - L[i - 1]), dx, dy]; };
    for (const side of [1, -1]) { let last = null, n = 0; const end = () => { if (last && side > 0) last[4] |= 2; last = null; };
      for (let u = .4; ; n++) { const k = rnd(n + side * 3, w.id % 9973), W = k < .5 ? 1.35 : k < .85 ? 2.2 : 3; if (u + W > L.at(-1) - .3) break; const [x, y, dx, dy] = on(u + W / 2), o = side * (wid(w) / 2 + .15 + DEEP / 2), X = x - dy * o, Y = y + dx * o, open = lane || rnd(Math.floor(X / 48), Math.floor(Y / 48) + 7) < .3 /* parts laid out as lawn, with stones here and there */, cells = []; let ok = rnd(n + 50, w.id % 7919 + side) < (lane ? .26 : open ? .5 : .97) && !shaded(X, Y, 1.35);
        for (let a = -W / 2 + .16; ok && a < W / 2 - .14; a += .19) for (let b = -DEEP / 2 + .1; b < DEEP / 2; b += .19) { const p = X + dx * a - dy * b, q = Y + dy * a + dx * b, c = at(p, q); if (!lawn(p, q) || used.has(c)) { ok = false; break; } cells.push(c); }
        if (ok) { const f = [r2(X), r2(Y), r2(Math.atan2(-side * dx, side * dy)), Math.round(W * 10), open ? 0 : side < 0 && !last ? 3 : 1]; props.graves.push(f); cells.forEach(c => used.add(c)); last = open ? null : f; } else end(); u += ok ? W : W * .5; }
      end(); } }
  // dark spruces and cedars stand between them
  props.firs = []; for (const q of GRAVES) { const X = q.map(p => p[0]), Y = q.map(p => p[1]); for (let i = Math.floor(Math.min(...X) / 15); i <= Math.max(...X) / 15; i++) for (let j = Math.floor(Math.min(...Y) / 15); j <= Math.max(...Y) / 15; j++) { const x = (i + .1 + .8 * rnd(i + 71, j)) * 15, y = (j + .1 + .8 * rnd(i, j + 67)) * 15; if (rnd(i + 5, j + 9) > .42 || !inside([x, y], q) || !lawn(x, y) || !free(x, y, 1.5, [6]) || shaded(x, y, 3.4) || [0, 1, 2, 3, 4, 5, 6, 7].some(k => used.has(at(x + .8 * Math.cos(k * .785), y + .8 * Math.sin(k * .785)))) || used.has(at(x, y))) continue; props.firs.push([r2(x), r2(y), r2(6 + 9 * rnd(j + 3, i))]); } }
  console.log('graves', props.graves.length, 'firs', props.firs.length, 'hedge round them', props.rim.length); }
{ let n = 0; const beds = tree(garden.concat(inter(green, [ring([[-322, 948], [-300, 964], [-172, 892], [-204, 860]])]))); /* the last one: gardens mapped as plain grass */ for (const p of beds) { const X = p[0].map(q => q[0]), Y = p[0].map(q => q[1]); for (let i = Math.floor(Math.min(...X) / 8); i <= Math.max(...X) / 8; i++) for (let j = Math.floor(Math.min(...Y) / 8); j <= Math.max(...Y) / 8; j++) { const h = rnd(i, j), x = (i + .15 + .7 * rnd(i, j + 91)) * 8, y = (j + .15 + .7 * rnd(i + 53, j)) * 8; if (h > .5 || !inside([x, y], p[0]) || p.slice(1).some(r => inside([x, y], r)) || !free(x, y, 1.6) || props.trees.some(t => Math.abs(t[0] - x) < 5 && Math.abs(t[1] - y) < 5)) continue; props.trees.push([r2(x), r2(y), r2(3.6 + 13 * h * h * 2)]); n++; } } console.log('garden trees', n); }
function walk(g, step, f, first = step / 2) { let need = first; for (let i = 0; i + 1 < g.length; i++) { const [a, b] = [g[i], g[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; let u = need; for (; u < L; u += step) f(a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L, (b[0] - a[0]) / L, (b[1] - a[1]) / L); need = u - L; } }
const segDist = (x, y, a, q) => { const dx = q[0] - a[0], dy = q[1] - a[1], l = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)); return Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy); }, lots = tree(lot), inside2 = (_, x, y) => lots.some(p => inside([x, y], p[0]) && !p.slice(1).some(h => inside([x, y], h)));
const nearRoad = (x, y) => { let b = [1e9, 0]; for (const w of usable) if (!/steps/.test(w.t.highway)) for (let i = 0; i + 1 < w.g.length; i++) { const a = w.g[i], q = w.g[i + 1], dx = q[0] - a[0], dy = q[1] - a[1], l = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)), d = Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy); if (d < b[0]) b = [d, Math.atan2(dy, dx)]; } return b; };
// garden sheds, by rule: behind the houses, well away from the street, square to the nearest house. Shrubs stand where the photo shows rough growth
props.sheds = []; props.shrubs = [];
{ const beds = tree(garden.concat(inter(green, [ring([[-322, 948], [-300, 964], [-172, 892], [-204, 860]])]))), homes = B.filter(b => b.look !== 'campus' && b.a > 55 && b.c[1] > 440 && (b.c[0] < 360 || inside(b.c, TROEJBORG) && b.c[0] < 860));
  for (const p of beds) { const X = p[0].map(q => q[0]), Y = p[0].map(q => q[1]); for (let i = Math.floor(Math.min(...X) / 10); i <= Math.max(...X) / 10; i++) for (let j = Math.floor(Math.min(...Y) / 10); j <= Math.max(...Y) / 10; j++) { const h = rnd(i + 7, j + 31), x = (i + .2 + .6 * rnd(i + 3, j)) * 10, y = (j + .2 + .6 * rnd(i, j + 5)) * 10; if (h > .5 || !inside([x, y], p[0]) || p.slice(1).some(r => inside([x, y], r)) || !free(x, y, 2.3) || nearRoad(x, y)[0] < 9 || props.trees.some(t => Math.hypot(t[0] - x, t[1] - y) < 2.4)) continue;
      let best = [18, 0]; for (const b of homes) { if (Math.hypot(b.c[0] - x, b.c[1] - y) > 45) continue; const r = b.r[0]; for (let k = 0; k < r.length; k++) { const a = r[k], q = r[(k + 1) % r.length]; if (Math.hypot(q[0] - a[0], q[1] - a[1]) < 4) continue; const d = segDist(x, y, a, q); if (d < best[0]) best = [d, Math.atan2(q[1] - a[1], q[0] - a[0])]; } } if (best[0] > 17 || best[0] < 4) continue;
      props.sheds.push([r2(x), r2(y), r2(best[1] + (rnd(j, i) < .5 ? Math.PI : 0)), Math.floor(rnd(i * 3, j * 5) * 4)]); } }
  // the flowerbeds of the botanical garden: low growth all over the beds, by rule, and higher shrubs where the photo is rough
  for (const p of tree(ground.bed)) { const r = p[0].map(q => q.map(v => v / 1)); const X = r.map(q => q[0]), Y = r.map(q => q[1]); for (let x = Math.min(...X); x < Math.max(...X); x += 1.9) for (let y = Math.min(...Y); y < Math.max(...Y); y += 1.9) { const k = rnd(Math.round(x * 5), Math.round(y * 7)), q = [x + k, y + rnd(Math.round(y * 5), Math.round(x * 3))]; if (inside(q, VEST) && !inside(q, MUSEUM) && inside(q, r) && k < .8) props.shrubs.push([r2(q[0]), r2(q[1]), r2(.32 + .3 * k), k > .5 ? 1 : 0]); } }
  // the plant quarters between the greenhouses and the street: rough growth all over on the photo
  { const plot = [[-841, 512], [-846, 470], [-822, 425], [-800, 415], [-755, 418], [-742, 432], [-738, 458], [-776, 443], [-792, 452], [-808, 490], [-815, 545]]; for (let x = -850; x < -735; x += 2.3) for (let y = 412; y < 546; y += 2.3) { const k = rnd(Math.round(x * 5), Math.round(y * 7)), q = [x + 2 * k, y + 2 * rnd(Math.round(y * 5), Math.round(x * 3))], thick = Math.sin(q[0] * .21 + 1) * Math.sin(q[1] * .17) + .35; if (inside(q, plot) && k < .55 * thick + .12 && free(...q, .5)) props.shrubs.push([r2(q[0]), r2(q[1]), r2(.3 + .55 * rnd(q[1], q[0])), k > .22 ? 1 : 0]); } }
  for (const q of CROWNS.westshrubs) if (inside(q, VEST) && free(...q, .9)) props.shrubs.push([...q, r2(.8 + .8 * rnd(...q)), rnd(q[1], q[0]) > .5 ? 1 : 0]);
  for (const [x, y, s, g] of JSON.parse(fs.readFileSync('scripts/shrubs.json')).shrubs) { if (!beds.some(p => inside([x, y], p[0]) && !p.slice(1).some(r => inside([x, y], r))) || !free(x, y, .9) || props.sheds.some(q => Math.hypot(q[0] - x, q[1] - y) < 2.3) || props.trees.some(q => Math.hypot(q[0] - x, q[1] - y) < 1)) continue; props.shrubs.push([r2(x), r2(y), r2(.7 + .09 * s + .7 * rnd(Math.round(x * 5), Math.round(y * 5))), g]); }
  console.log('sheds', props.sheds.length, 'shrubs', props.shrubs.length); }
// A mapped lamp that lies on the roadway hangs from a wire: between two facades, or from a mast at the kerb where there is no house. With no house on either side it gets a post at the kerb.
const strung = (x, y) => { let b = [1e9]; for (const w of usable) if (isRoad(w) && w.t.highway !== 'service' || w.t.highway === 'pedestrian' && !w.area) for (let i = 1; i < w.g.length; i++) { const d = segDist(x, y, w.g[i - 1], w.g[i]); if (d < b[0]) b = [d, w, w.g[i - 1], w.g[i]]; } if (b[0] > wid(b[1]) / 2 - .2) return false; const [, w, a, q] = b, l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, n = [-(q[1] - a[1]) / l, (q[0] - a[0]) / l];
  const end = s => { let mast = null; for (let z = 1; z < 21; z += .25) { const X = x + n[0] * s * z, Y = y + n[1] * s * z, c = cell(X, Y); if (c < 0) break; if (own[c] >= 0) { if (B[own[c]].H > 7.5) return [X, Y, 0]; break; } if (!mast && free(X, Y, .4, [1, 5, 6, 7])) mast = [X, Y, 1]; } return mast; }, l0 = end(1), r0 = end(-1);
  if (l0 && r0 && !(l0[2] && r0[2])) props.wires.push([l0[0], l0[1], r0[0], r0[1], l0[2] + 2 * r0[2]].map(r2)); else { const p = l0 && r0 ? Math.hypot(l0[0] - x, l0[1] - y) < Math.hypot(r0[0] - x, r0[1] - y) ? l0 : r0 : l0 || r0; if (p) props.lamps.push([r2(p[0]), r2(p[1])]); } return true; };
let hung = 0; for (const e of nodes(t => t.highway === 'street_lamp')) { const p = P(e); if (strung(...p)) hung++; else if (free(...p)) props.lamps.push(p.map(r2)); } console.log('mapped lamps over the roadway', hung);
const farLamp = (x, y, d) => !props.lamps.some(l => Math.hypot(l[0] - x, l[1] - y) < d) && !props.wires.some(l => Math.hypot((l[0] + l[2]) / 2 - x, (l[1] + l[3]) / 2 - y) < d);
for (const w of usable.filter(w => isRoad(w) && w.t.highway !== 'service' || w.t.highway === 'pedestrian')) walk(w.g, 26, (x, y, dx, dy) => {
  if (!farLamp(x, y, 21)) return;
  const hit = s => { for (let z = 1; z < 15; z += .25) { const c = cell(x - dy * s * z, y + dx * s * z); if (c < 0) return 0; if (own[c] >= 0) return B[own[c]].H > 7.5 ? z : 0; } return 0; }, l = hit(1), r = hit(-1);
  if (l && r) props.wires.push([x - dy * l, y + dx * l, x + dy * r, y - dx * r].map(r2)); // lamp hung between facades, as in most of the old town
  else for (const s of [1, -1]) { const o = wid(w) / 2 + .7, X = x - dy * s * o, Y = y + dx * s * o; if (free(X, Y, .4, [1, 5, 6, 7])) { props.lamps.push([r2(X), r2(Y)]); break; } }
});
// Møllestien is too low for lamps on wires and too narrow for posts: lanterns on the house corners, on alternate sides. [x, y, way out from the wall, how much lower than 2.7 m to stay clear of the eaves]
props.lanterns = []; for (const w of usable.filter(w => w.t.name === 'Møllestien')) { let side = 1; walk(w.g, 12, (x, y, dx, dy) => {
  let best = null; for (const b of B) { if (b.minH > 1 || Math.hypot(b.c[0] - x, b.c[1] - y) > 30) continue; for (const k of b.walls) { if (!k.street || k.party || k.base > 1 || k.L < 2.5) continue; for (const u of [.3, k.L - .3]) { const px = k.a[0] + (k.b[0] - k.a[0]) * u / k.L, py = k.a[1] + (k.b[1] - k.a[1]) * u / k.L, d = Math.hypot(px - x, py - y) + 6 * Math.max(0, 3.4 - b.H), s = (px - x) * -dy + (py - y) * dx; if (s * side > 0 && d < 11 && k.n[0] * (x - px) + k.n[1] * (y - py) > 0 && (!best || d < best[0])) best = [d, px, py, Math.atan2(k.n[1], k.n[0]), Math.max(0, Math.ceil((3.6 - b.H) * 10) / 10)]; } } }
  if (best && farLamp(best[1], best[2], 7) && !props.lanterns.some(l => Math.hypot(l[0] - best[1], l[1] - best[2]) < 9)) props.lanterns.push(best.slice(1).map(r2)); side = -side; }, 5); }
// Den Gamle By has no street lamps of today: old lanterns on the houses instead, one for every 13 metres or so
{ const old = l => l.filter(p => !inside(p, MUSEUM)); props.lamps = old(props.lamps); props.wires = old(props.wires); const n0 = props.lanterns.length;
  for (const b of B) if (b.look === 'museum' && b.a > 40) for (const k of b.walls) if (k.street && !k.party && k.base < 1 && k.L > 3 && b.H > 2.4) { const u = Math.min(k.L - .4, k.L * .5 + 1.1), p = [k.a[0] + (k.b[0] - k.a[0]) * u / k.L, k.a[1] + (k.b[1] - k.a[1]) * u / k.L]; if (free(p[0] + k.n[0] * 1.2, p[1] + k.n[1] * 1.2, .5) && !props.lanterns.slice(n0).some(l => Math.hypot(l[0] - p[0], l[1] - p[1]) < 13)) props.lanterns.push([...p, Math.atan2(k.n[1], k.n[0]), Math.max(0, Math.ceil((3.4 - b.H) * 10) / 10)].map(r2)); } }
// floodlights on the ground round the cathedral, turned to its walls (after a night photo)
props.floods = []; for (const b of B.filter(b => /Aarhus Domkirke/.test(b.t.name || '') && b.minH < 1)) for (const k of b.walls) if (k.street && k.base < 1 && k.L > 3.5) for (let i = 0, m = Math.max(1, Math.round(k.L / 8)); i < m; i++) { const u = (i + .5) / m, p = [k.a[0] + (k.b[0] - k.a[0]) * u + k.n[0] * 3, k.a[1] + (k.b[1] - k.a[1]) * u + k.n[1] * 3]; if (free(...p, .5, [1, 3, 5, 6, 7]) && !props.floods.some(f => Math.hypot(f[0] - p[0], f[1] - p[1]) < 4)) props.floods.push([...p, Math.atan2(-k.n[1], -k.n[0])].map(r2)); }
for (const e of nodes(t => t.amenity === 'bench')) { const p = P(e); if (free(...p)) { const d = num(e.tags.direction); props.benches.push([...p.map(r2), r2(d >= 0 ? Math.PI / 2 - d * Math.PI / 180 : nearRoad(...p)[1] + Math.PI / 2)]); } }
for (const e of els.filter(e => e.tags?.amenity === 'bicycle_parking' && (e.type === 'node' || e.geometry))) { const p = e.type === 'node' ? P(e) : centre(e.geometry.map(P)); props.bikes.push([...p.map(r2), r2(nearRoad(...p)[1]), Math.min(24, num(e.tags.capacity) || 8)]); }
// around ARoS, after photos: two trees before the floating block, a grove by the Dome, and bikes at the foot of the ramp
for (const [x, y, h] of [[-466.5, -256.2, 7.5], [-457, -250.6, 7], [-431, -286.5, 8], [-425, -291, 7.5], [-434.5, -278.5, 8.5], [-427, -281, 7], [-419, -286, 8], [-420.5, -278, 7.5], [-437, -271.5, 7], [-472.5, -312, 7.5], [-478, -304, 8]]) if (!props.trees.some(t => Math.hypot(t[0] - x, t[1] - y) < 3.5)) props.trees.push([x, y, h]);
props.bikes.push([-452.6, -275.2, -1.15, 9], [-450.4, -280.2, -1.15, 7]);
for (const e of nodes(t => t.amenity === 'waste_basket')) { const p = P(e); if (free(...p, .2)) props.bins.push(p.map(r2)); }
for (const e of nodes(t => t.barrier === 'bollard')) { const p = P(e); if (free(...p, .1)) props.bollards.push(p.map(r2)); }
for (const w of roadsAll.filter(w => w.t.highway === 'residential')) walk(w.g, 6.2, (x, y, dx, dy) => { const k = rnd(Math.round(x * 3), Math.round(y * 3)); if (k > (y > my1 && x < 330 ? .72 : .3)) return; const o = wid(w) / 2 - 1; const X = x + dy * o, Y = y - dx * o; if ([[2.4, 0], [-2.4, 0], [0, 0]].every(([u]) => free(X + dx * u, Y + dy * u, .5))) props.cars.push([r2(X), r2(Y), r2(Math.atan2(dy, dx)), Math.floor(k * 1e4) % 7]); });
for (const b of B) for (const w of b.walls) for (const [u, , k] of w.shops) if (/cafe|restaurant|bar|pub/.test(k)) {
  const d = [(w.b[0] - w.a[0]) / w.L, (w.b[1] - w.a[1]) / w.L];
  for (const row of [1.7, 7.6, 9.8]) for (const s of [-2.6, 0, 2.6]) { const X = w.a[0] + d[0] * (u + s) + w.n[0] * row, Y = w.a[1] + d[1] * (u + s) + w.n[1] * row; if (row > 2 && rnd(X, Y) < .35) continue; if (free(X, Y, .9, [1, 5]) && !props.tables.some(t => Math.hypot(t[0] - X, t[1] - Y) < 2.2) && nearRoad(X, Y)[0] > (row > 2 ? 2.5 : .8)) props.tables.push([r2(X), r2(Y), r2(Math.atan2(d[1], d[0])), row > 2 ? 1 : 0]); }
}

// marked bays at right angles on both sides of the lanes in the car parks by the harbour, a little under half of them taken
props.bays = []; for (const w of aisles) walk(w.g, 2.55, (x, y, dx, dy) => { for (const s of [1, -1]) { const at = o => [x + dy * o * s, y - dx * o * s], [X, Y] = at(4.9); if (!inside2(lot, X, Y) || !free(X, Y, 1.1, [0]) || !free(...at(6.4), .3, [0])) continue; if (usable.some(v => v !== w && isRoad(v) && v.g.some((q, i) => i && segDist(X, Y, v.g[i - 1], q) < wid(v) / 2 + 2.1))) continue; const a = Math.atan2(-dx * s, dy * s); props.bays.push([r2(X), r2(Y), r2(a)]); const k = rnd(Math.round(X * 7), Math.round(Y * 7)); if (k < .42) props.cars.push([r2(X), r2(Y), r2(a + (k < .17 ? Math.PI : 0)), Math.floor(k * 1e4) % 7]); } });
props.crossings = [];
for (const w of roadsAll.filter(w => w.t.highway !== 'service')) for (const e of nodes(t => t.highway === 'crossing' && t.crossing !== 'unmarked')) {
  const p = P(e), i = w.g.findIndex(q => same(q, p)); if (i < 0) continue; const a = w.g[Math.max(0, i - 1)], b = w.g[Math.min(w.g.length - 1, i + 1)];
  if (!props.crossings.some(c => Math.hypot(c[0] - p[0], c[1] - p[1]) < 3)) props.crossings.push([r2(p[0]), r2(p[1]), r2(Math.atan2(b[1] - a[1], b[0] - a[0])), r2(wid(w))]);
}

// Europaplads: one broad crossing instead of three narrow ones, laid askew, as seen from above
props.crossings = props.crossings.filter(c => Math.hypot(c[0] - 312, c[1] + 276) > 9); props.crossings.push([314.6, -275.6, .86, 15, 7.5]);
for (const [x, y] of [[-296.4, -405.8], [-296, -408.6], [-295.9, -413.2], [-296.4, -415.9], [-297.1, -418.6], [-298.6, -423.4]]) props.cars.push([x, y, -.12, Math.floor(rnd(x, y) * 7)]); // car park behind the Rådhus
// lanes, stop lines and arrows
function split(w) { // lanes in and against the direction of the way, with their turn arrows
  const t = w.t, n = +t.lanes || (t.oneway === 'yes' ? 1 : 2), f = t['turn:lanes:forward'], k = t['turn:lanes:backward'], arr = (s, m) => s ? s.split('|') : Array(m).fill('');
  if (t.oneway === 'yes') return [arr(t['turn:lanes'], n), []]; const nk = k ? k.split('|').length : f ? n - f.split('|').length : Math.floor(n / 2); return [arr(f, Math.max(1, n - nk)), arr(k, Math.max(1, nk))];
}
function dividers(w) { if (!/tertiary|secondary|primary|unclassified/.test(w.t.highway) || wid(w) < 6) return; const [f, k] = split(w), n = f.length + k.length; if (n < 2) return; return Array.from({ length: n - 1 }, (_, i) => r2(wid(w) / 2 - wid(w) / n * (i + 1))); } // metres left of the centre line
{ const deg = new Map(), key = p => Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4), sig = nodes(t => t.highway === 'traffic_signals' || t.crossing === 'traffic_signals').map(P); props.stoplines = [];
  for (const w of roadsAll.filter(w => !minor(w))) w.g.forEach((p, i) => deg.set(key(p), (deg.get(key(p)) || 0) + (i && i < w.g.length - 1 ? 2 : 1)));
  const where = (w, x, y) => w.g.findIndex(p => Math.hypot(p[0] - x, p[1] - y) < 1.6), roadsHere = (x, y) => roadsAll.filter(w => !minor(w) && where(w, x, y) >= 0);
  for (const [x, y, , , long = 2.6] of props.crossings) { if (!sig.some(s => Math.hypot(s[0] - x, s[1] - y) < 28)) continue;
    // arms leading away from the crossing: how far to the next junction, and the lanes that come in along them
    const arms = roadsHere(x, y).flatMap(w => [1, -1].flatMap(s => { const g = w.g, i = where(w, x, y); if (!g[i + s]) return []; let l = 0, far = 1e3; for (let j = i; g[j + s]; j += s) { l += Math.hypot(g[j + s][0] - g[j][0], g[j + s][1] - g[j][1]); if (deg.get(key(g[j + s])) > 2) { far = l; break; } } return [{ w, far, q: g.slice(0).filter((_, k) => (k - i) * s > 0).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y)).find(p => Math.hypot(p[0] - x, p[1] - y) > 4) || g[i + s], len: l, L: split(w)[s > 0 ? 1 : 0] }]; }));
    const near = Math.min(...arms.map(a => a.far)); for (const { w, q, L, far, len } of arms) { if (!L.length || near < 40 && far <= near) continue; const l = Math.hypot(x - q[0], y - q[1]); if (l < 3) continue; const [f, k] = split(w), lw = wid(w) / (f.length + k.length), d = [(x - q[0]) / l, (y - q[1]) / l]; props.stoplines.push([r2(x - d[0] * (long / 2 + 1.1)), r2(y - d[1] * (long / 2 + 1.1)), r2(Math.atan2(d[1], d[0])), r2(lw), r2(wid(w) / 2), r2(Math.min(26, Math.min(len, far) - 3)), L]); } }
}

// street objects that open street photos show on nearly every street
props.stops = []; props.signs = []; props.planters = []; props.boards = []; props.covers = [];
const clearOf = (x, y, d, ...lists) => !lists.some(k => props[k].some(q => Math.hypot(q[0] - x, q[1] - y) < d)), WALK = [1, 3, 5, 6, 7];
for (const e of nodes(t => t.highway === 'bus_stop')) { // shelter beside the road, open side towards it
  const p = P(e); let b = [1e9]; for (const w of roadsAll) for (let i = 0; i + 1 < w.g.length; i++) { const a = w.g[i], q = w.g[i + 1], dx = q[0] - a[0], dy = q[1] - a[1], l = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)), c = [a[0] + u * dx, a[1] + u * dy], d = Math.hypot(p[0] - c[0], p[1] - c[1]); if (d < b[0]) b = [d, c, dx / Math.sqrt(l), dy / Math.sqrt(l), wid(w)]; }
  if (b[0] > 14) continue; const [, c, dx, dy, w] = b, s = (p[0] - c[0]) * -dy + (p[1] - c[1]) * dx > 0 ? 1 : -1, n = [-dy * s, dx * s], pole = [c[0] + n[0] * (w / 2 + .6), c[1] + n[1] * (w / 2 + .6)]; if (!free(...pole, .25, WALK) || !clearOf(...pole, 9, 'stops')) continue;
  let sh = 0; for (const o of [2.6, 3.2, 2.1]) { const X = c[0] + n[0] * (w / 2 + o) + dx * 3.2, Y = c[1] + n[1] * (w / 2 + o) + dy * 3.2; if ([-1.8, 0, 1.8].every(u => free(X + dx * u, Y + dy * u, .75, WALK)) && clearOf(X, Y, 2.4, 'trees', 'lamps', 'tables', 'bikes', 'benches')) { sh = [r2(X), r2(Y)]; break; } }
  props.stops.push([r2(pole[0]), r2(pole[1]), r2(Math.atan2(-n[1], -n[0])), sh]);
}
// ---------- traffic lights ----------
// OpenStreetMap has one signal node for nearly every approach, with the direction it is meant for. Those within 32 m of each other are one junction.
const junctions = []; { props.men = [];
  const isSig = e => e.tags.highway === 'traffic_signals', all = nodes(t => t.highway === 'traffic_signals' || t.crossing === 'traffic_signals').map(e => ({ e, p: P(e) })).filter(q => near(q.p) && !inside(q.p, MUSEUM)), heaps = []; for (const q of all) { const hit = heaps.filter(h => h.some(o => Math.hypot(o.p[0] - q.p[0], o.p[1] - q.p[1]) < 32)); for (const h of hit) heaps.splice(heaps.indexOf(h), 1); heaps.push([q, ...hit.flat()]); }
  const apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), main = roadsAll.filter(w => !minor(w)), missing = [];
  for (const heap of heaps) { const s = [], x = [];
    for (const { e, p } of heap) if (isSig(e)) { const here = main.flatMap(w => { const i = w.g.findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .3); return i < 0 ? [] : [[w, i]]; }), deg = here.reduce((n, [w, i]) => n + (i > 0) + (i < w.g.length - 1), 0), way = e.tags['traffic_signals:direction'] || e.tags.direction;
      for (const [w, i] of here) for (const k of [1, -1]) { if (w.t.oneway === 'yes' ? k < 0 : way === 'forward' && k < 0 || way === 'backward' && k > 0) continue; let n = i - k; while (w.g[n - k] && w.g[n] && Math.hypot(w.g[n][0] - p[0], w.g[n][1] - p[1]) < 4) n -= k; const q = w.g[n]; if (!q) continue; const l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (l < .5) continue; const d = [(p[0] - q[0]) / l, (p[1] - q[1]) / l], h = Math.atan2(d[1], d[0]), knot = deg > 2;
        // the line on the street, where the crossing has one; otherwise a new one
        const line = props.stoplines.map(o => { const dx = o[0] - p[0], dy = o[1] - p[1]; return [o, dx * d[0] + dy * d[1], Math.abs(dy * d[0] - dx * d[1])]; }).filter(([o, u, v]) => apart(o[2], h) < .6 && v < 5 && (knot ? u > -26 && u < 2 : Math.abs(u) < 14)).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]))[0]; let at; if (line) at = line[0].slice(0, 3); else { const o = knot ? 8 : 0; at = [r2(p[0] - d[0] * o), r2(p[1] - d[1] * o), r2(h)]; const lanes = split(w)[k > 0 ? 0 : 1], [f, b] = split(w); if (lanes.length) props.stoplines.push([...at, r2(wid(w) / (f.length + b.length)), r2(wid(w) / 2), 4, lanes.map(() => '')]); }
        if (!s.some(o => Math.hypot(o[0] - at[0], o[1] - at[1]) < 3 && apart(o[2], at[2]) < .6)) s.push([...at, r2(wid(w) / 2)]); } }
    for (const c of props.crossings) if (heap.some(q => Math.hypot(q.p[0] - c[0], q.p[1] - c[1]) < (isSig(q.e) ? 12 : 6))) x.push([c[0], c[1], c[2], c[3], c[4] || 2.6]);
    if (!s.length) { missing.push(heap[0].p.map(Math.round)); continue; } const real = x.length; for (const o of s) if (!x.some(c => Math.hypot(c[0] - o[0], c[1] - o[1]) < 10)) x.push([o[0], o[1], o[2], r2(o[3] * 2), 0]); // no zebra there, but people cross all the same
    // two phases: split the headings (as axes, either way round) into the two groups that hold together best
    const ax = s.map(o => o[2] * 2), dev = (l, m) => l.reduce((n, v) => n + apart(v, m) ** 2, 0); let best = [1e9]; for (const m of ax) for (const n of ax.concat(m + Math.PI)) { const g = ax.map(v => apart(v, m) <= apart(v, n) ? 0 : 1), e = ax.reduce((t, v, i) => t + apart(v, g[i] ? n : m) ** 2, 0) + (apart(m, n) < .9 ? 50 : 0); if (e < best[0]) best = [e, m, n]; }
    const lanes = [0, 0], of = h => apart(h * 2, best[1]) <= apart(h * 2, best[2]) ? 0 : 1; for (const o of s) lanes[of(o[2])] += o[3]; const flip = lanes[1] > lanes[0] ? 1 : 0; for (const o of s) o.push(of(o[2]) ^ flip); const id = junctions.length;
    const post = (list, x, y, a, p) => { if (!free(x, y, .2, WALK) || !clearOf(x, y, .9, 'trees', 'lamps', 'bikes', 'signals', 'men')) return false; props[list].push([r2(x), r2(y), r2(a), id, p]); return true; };
    for (const [X, Y, h, half, p] of s) { const C = Math.cos(h), S = Math.sin(h), at = (u, v) => [X + C * u - S * v, Y + S * u + C * v], back = h + Math.PI; // beside the line on the right, and one more across the junction
      near1: for (let v = half + .5; v < half + 5; v += .4) for (const u of [.8, .2, 1.6, 2.6]) if (post('signals', ...at(u, -v), back, p)) break near1;
      far1: for (let u = 16; u < 34; u += 1.5) for (let v = half + .5; v < half + 4; v += .7) for (const k of [1, -1]) if (post('signals', ...at(u, v * k), back, p)) break far1; }
    x.forEach((c, i) => { const [X, Y, a, w, long] = c, p = of(a) ^ flip; c.length = 4; c.push(p); if (i >= real) return; const C = Math.cos(a), S = Math.sin(a); for (const k of [1, -1]) post1: for (const u of [long / 2 + .5, -long / 2 - .5, long / 2 + 1.2, -long / 2 - 1.2]) for (const o of [.6, 1, 1.6, 2.4]) { const v = k * (w / 2 + o); if (post('men', X + C * u - S * v, Y + S * u + C * v, a - k * Math.PI / 2, p)) break post1; } });
    const c = [0, 1].map(i => r2([...s, ...x].reduce((n, q) => n + q[i], 0) / (s.length + x.length))); junctions.push({ c, s, x }); }
  console.log('junctions with lights', junctions.length, 'approaches', junctions.reduce((n, j) => n + j.s.length, 0), 'posts', props.signals.length, 'for people', props.men.length, 'phases', junctions.map(j => j.s.map(o => o[4]).join('')).join(' '), 'left out', JSON.stringify(missing));
}
const sign = (x, y, a, k) => { if (free(x, y, .2, WALK) && clearOf(x, y, 1.2, 'signs', 'trees', 'lamps', 'signals', 'men')) props.signs.push([r2(x), r2(y), r2(a), k]); };
for (const w of roadsAll.filter(w => w.t.oneway === 'yes' && w.t.highway !== 'service' && w.g.length > 1)) { const b = w.g.at(-1), a = w.g.at(-2), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], next = roadsAll.some(v => v !== w && v.t.oneway === 'yes' && v.t.name === w.t.name && same(v.g[0], b)); if (!next && l > 5) for (const s of [1, -1]) sign(b[0] - d[0] * 5 - d[1] * s * (wid(w) / 2 + .5), b[1] - d[1] * 5 + d[0] * s * (wid(w) / 2 + .5), Math.atan2(d[1], d[0]), 0); }
for (const e of nodes(t => t.highway === 'give_way')) { const p = P(e), w = roadsAll.find(w => w.g.some(q => same(q, p))); if (!w) continue; const i = w.g.findIndex(q => same(q, p)), a = w.g[Math.max(0, i - 1)], b = w.g[Math.min(w.g.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = e.tags.direction === 'backward' ? -1 : 1, d = [(b[0] - a[0]) / l * f, (b[1] - a[1]) / l * f]; sign(p[0] + d[1] * (wid(w) / 2 + .5), p[1] - d[0] * (wid(w) / 2 + .5), Math.atan2(-d[1], -d[0]), 1); }
// "Ensrettet" where a one-way street begins, on one corner, read from the crossing street
const edge = w => latin(w) ? LANE : wid(w), oneway = usable.filter(w => w.t.oneway === 'yes' && (isRoad(w) && w.t.highway !== 'service' || latin(w)) && w.g.length > 1);
for (const w of oneway) { const a = w.g[0]; if (oneway.some(v => v !== w && same(v.g.at(-1), a) && v.t.name === w.t.name)) continue; const b = w.g.find(q => Math.hypot(q[0] - a[0], q[1] - a[1]) > 3) || w.g.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n0 = props.signs.length;
  for (const k of [4.5, 6.5, 9]) for (const s of [1, -1]) if (props.signs.length === n0) { const o = s * (edge(w) / 2 + .7); sign(a[0] + d[0] * k - d[1] * o, a[1] + d[1] * k + d[0] * o, Math.atan2(d[0], -d[1]), 3); } }
// no motor vehicles into the pedestrian streets, no stopping along Graven
for (const w of usable.filter(latin)) for (const [a, b] of [[w.g[0], w.g[1]], [w.g.at(-1), w.g.at(-2)]]) { if (!roadsAll.some(r => r.g.some(q => same(q, a)))) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (const s of [1, -1]) sign(a[0] + d[0] * 5.5 - d[1] * s * 2.5, a[1] + d[1] * 5.5 + d[0] * s * 2.5, Math.atan2(-d[1], -d[0]), 4); }
for (const w of ways.filter(w => w.t.name === 'Graven')) walk(w.g, 42, (x, y, dx, dy) => sign(x + dy * 2.9, y - dx * 2.9, Math.atan2(-dy, -dx), 5));
for (const [x, y, a, w] of props.crossings) for (const s of [1, -1]) sign(x + Math.cos(a) * 1.8 * s - Math.sin(a) * s * -(w / 2 + .5), y + Math.sin(a) * 1.8 * s + Math.cos(a) * s * -(w / 2 + .5), a + (s > 0 ? Math.PI : 0), 2);
for (const e of nodes(t => t.man_made === 'planter' || t.barrier === 'planter')) { const p = P(e); if (free(...p, .5) && nearRoad(...p)[0] > 1.6) props.planters.push([...p.map(r2), 1]); }
for (const b of B) for (const w of b.walls) for (const [u, name, k] of w.shops) { const d = [(w.b[0] - w.a[0]) / w.L, (w.b[1] - w.a[1]) / w.L], h = rnd(Math.round(w.a[0] * 7 + u), Math.round(w.a[1] * 5)), at = (s, o) => [w.a[0] + d[0] * (u + s) + w.n[0] * o, w.a[1] + d[1] * (u + s) + w.n[1] * o];
  if (h < .42) { const p = at(h * 4 - .8, 1.5); if (free(...p, .35, WALK) && clearOf(...p, 1.3, 'tables', 'bikes', 'boards', 'lamps', 'trees', 'benches')) props.boards.push([...p.map(r2), r2(Math.atan2(d[1], d[0]) + (h - .2)), Math.floor(h * 997) % 6]); }
  if (h > .3 && h < .62 && !/bank/.test(k)) for (const s of [-1.35, 1.35]) { const p = at(s, .55); if (free(...p, .3, WALK) && clearOf(...p, 1, 'tables', 'bikes', 'boards', 'planters')) props.planters.push([...p.map(r2), 0]); } }
for (const w of roadsAll.filter(w => w.t.highway !== 'service').concat(usable.filter(w => w.t.highway === 'pedestrian' && w.t.area !== 'yes'))) walk(w.g, 34, (x, y, dx, dy) => { const o = (rnd(Math.round(x), Math.round(y)) - .5) * wid(w) * .5, X = x - dy * o, Y = y + dx * o; if (free(X, Y, .5) && clearOf(X, Y, 12, 'covers')) { const c = cell(X, Y); props.covers.push([r2(X), r2(Y), kind[c] === 0 || kind[c] === 4 ? 0 : 1]); } });

// bunting from house to house, and shop signs on brackets
const bunting = [], blades = [];
for (const w of usable.filter(w => latin(w) && w.t.name !== 'Studsgade' || w.t.name === 'Graven')) walk(w.g, 14, (x, y, dx, dy) => {
  const hit = s => { for (let z = 1; z < 11; z += .1) { const X = x - dy * s * z, Y = y + dx * s * z, c = cell(X, Y); if (c < 0) return; if (own[c] >= 0) return [r2(X), r2(Y), r2(Math.min(5.4, B[own[c]].H - .25))]; } }, l = hit(1), r = hit(-1); if (l && r && l[2] > 2.8 && r[2] > 2.8 && !bunting.some(q => Math.hypot((q[0] + q[3]) / 2 - x, (q[1] + q[4]) / 2 - y) < 9)) bunting.push([...l, ...r]); });
for (const b of B) for (const w of b.walls) for (const [u, name] of w.shops) { const d = [(w.b[0] - w.a[0]) / w.L, (w.b[1] - w.a[1]) / w.L], at = Math.min(w.L - .4, u + 1.6), p = [w.a[0] + d[0] * at, w.a[1] + d[1] * at]; if (p[0] > -20 && p[0] < 300 && p[1] > 178 && b.H > 5 && !blades.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.4)) blades.push([...p.map(r2), r2(Math.atan2(w.n[1], w.n[0])), name]); }

// ---------- light rail: both tracks end to end, platforms measured along the nearest one ----------
const trk = els.filter(isTram).map(e => e.geometry.map(P)), turn = (a, b, c) => { const p = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(c[1] - b[1], c[0] - b[0]); return Math.abs(Math.atan2(Math.sin(p), Math.cos(p))); };
const runs = trk.map(t => { const left = new Set(trk); left.delete(t); let l = t.slice(); for (;;) { const next = [...left].filter(m => same(m[0], l.at(-1)) && turn(l.at(-2), l.at(-1), m[1]) < 1).sort((p, q) => turn(l.at(-2), l.at(-1), p[1]) - turn(l.at(-2), l.at(-1), q[1]))[0]; if (!next) break; left.delete(next); l = l.concat(next.slice(1)); } return l; }), lenOf = g => g.reduce((s, p, i) => i ? s + Math.hypot(p[0] - g[i - 1][0], p[1] - g[i - 1][1]) : 0, 0), far = f => runs.filter(f).sort((a, b) => lenOf(b) - lenOf(a))[0];
// the line through Nørrebrogade to the university, and of the one to Østbanetorvet only what leaves it
const paths = [far(l => l[0][1] > 1900), far(l => l.at(-1)[1] > 1900)]; for (const f of [far(l => l[0][1] > 700 && l[0][0] > 480), far(l => l.at(-1)[1] > 700 && l.at(-1)[0] > 480)]) { const alone = p => paths.slice(0, 2).every(g => g.every((q, i) => !i || segDist(...p, g[i - 1], q) > .25)), k = f.map(alone), a = k.indexOf(true), b = k.lastIndexOf(true); if (a >= 0) paths.push(f.slice(Math.max(0, a - 1), b + 2)); }
const along = (g, p) => { let b = [1e9], run = 0; for (let i = 1; i < g.length; i++) { const a = g[i - 1], q = g[i], dx = q[0] - a[0], dy = q[1] - a[1], l = Math.hypot(dx, dy) || 1, u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l / l)), ex = p[0] - a[0] - dx * u, ey = p[1] - a[1] - dy * u, d = Math.hypot(ex, ey); if (d < b[0]) b = [d, run + u * l, (dx * ey - dy * ex) / l]; run += l; } return b; };
const platforms = els.filter(e => e.type === 'way' && e.tags?.railway === 'platform' && e.geometry && centre(e.geometry.map(P))[1] > -400).map(e => { const g = e.geometry.map(P), k = paths.map((q, i) => [along(q, centre(g))[0], i]).sort((a, b) => a[0] - b[0])[0][1], m = g.map(p => along(paths[k], p)), s = m.map(q => q[1]), o = m.map(q => q[2]); return [k, Math.min(...s), Math.max(...s), Math.min(...o), Math.max(...o), e.tags.name].map(v => typeof v === 'number' ? r2(v) : v); });
// the stop at Aarhus H lies between the two tracks behind the station building; how long it is follows the roofs over it
for (const k of [0, 1]) { const [a, b, m] = [[-244, -668], [-203, -656.5], [-223, -662]].map(p => along(paths[k], p)); platforms.push([k, Math.min(a[1], b[1]), Math.max(a[1], b[1]), Math.sign(m[2]) * 1.5, Math.sign(m[2]) * 4.95, 'Aarhus H'].map(v => typeof v === 'number' ? r2(v) : v)); }
{ const on = (x, y, d) => paths.some(g => along(g, [x, y])[0] < d) || platforms.some(([k, a, b, o0, o1]) => { const q = along(paths[k], [x, y]); return q[1] > a - .5 && q[1] < b + .5 && q[2] > o0 - .4 && q[2] < o1 + .4; }); const cut = {}; for (const [k, l] of Object.entries(props)) if (!/wires|crossings|covers|bays/.test(k)) { const n = l.length; props[k] = l.filter(p => !on(p[0], p[1], k === 'trees' ? 1.7 : 2)); if (n > props[k].length) cut[k] = n - props[k].length; } console.log('tram', paths.map(g => Math.round(lenOf(g))), platforms, 'moved off the track', cut, 'bunting', bunting.length, 'blades', blades.length, 'lanes', lanes.length); }

// ---------- passages: the opening is the strip along the way, as far as the houses reach ----------
const HOLES = []; for (const w of PASS) {
  const s = [toC(orient(strip(w.g, w.wide, 1.5), true))], hit = B.filter(b => !b.gone && b.minH < 2.5 && Math.hypot(b.c[0] - w.g[0][0], b.c[1] - w.g[0][1]) < 250 && inter([toC(orient(b.r[0], true))], s).reduce((q, p) => q + Math.abs(CL.Clipper.Area(p)) / S / S, 0) > 1.5); if (!hit.length) continue;
  const h = Math.min(w.tall, Math.min(...hit.map(b => b.H)) - .35), solid = minus(offset(union(hit.map(b => toC(orient(b.r[0], true)))), .04), hit.flatMap(b => b.r.slice(1).map(r => toC(orient(r, true)))));
  for (const p of inter(solid, s)) { const r = orient(fromC(p), true); if (Math.abs(area(r)) > 2) HOLES.push({ id: 0, h: r2(h), r: r.map(q => q.map(r2)), c: w.g.map(q => q.map(r2)), w: w.wide }); }
  // nothing may stand in front of the mouths
  const clear = orient(strip(w.g, w.wide + .6, 4.5), true); for (const [k, l] of Object.entries(props)) if (!/wires|crossings|covers|bays/.test(k)) props[k] = l.filter(p => typeof p[0] !== 'number' || !inside(p, clear));
}
console.log('passages', PASS.length, 'openings', HOLES.length);

// ---------- collision field: distance to walls and water, in 1/16 m ----------
for (const u of UNDER) fill([u.poly], i => own[i] = -1); // open under the house
for (const w of PASS) if (HOLES.some(h => h.c[0][0] === r2(w.g[0][0]) && h.c[0][1] === r2(w.g[0][1]))) fill([strip(w.g, w.wide, 1.2)], i => own[i] = -1);
{ const past = (a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1] * w, d[0] * w]; return [[a[0] - n[0], a[1] - n[1]], [b[0] + d[0] * 1.5 - n[0], b[1] + d[1] * 1.5 - n[1]], [b[0] + d[0] * 1.5 + n[0], b[1] + d[1] * 1.5 + n[1]], [a[0] + n[0], a[1] + n[1]]]; }; for (const [a, b] of [[LINE[1], LINE[0]], [LINE[4], LINE[5]]]) fill([past(a, b, 4)], i => own[i] = -1); const s = [(EAST[0][0] + WEST[0][0]) / 2, (EAST[0][1] + WEST[0][1]) / 2], e = [(EAST[1][0] + WEST[1][0]) / 2, (EAST[1][1] + WEST[1][1]) / 2]; for (const [a, b] of [[s, e], [e, s]]) fill([past(a, b, 6.2)], i => own[i] = -1); } // and through the wall line at either end
const D = new Float32Array(W * Hh);
const prop = new Uint8Array(W * Hh);
// down in the cutting: nothing of the houses above, but its own walls, the fence beside the road, and the abutments
for (let j = 0; j < Hh; j++) { const y = y0 + (j + .5) * C; if (y < -801 || y > -585) continue; for (let i = 0; i < W; i++) { const x = x0 + (i + .5) * C; if (!RAIL.inCut(x, y)) continue; const q = j * W + i, e = RAIL.edges(x); own[q] = -1; if (e.n - y < .9 && RAIL.track(x) < -.4 || y - e.s < .9 && (x < RAIL.ROADEND ? RAIL.road(x) : RAIL.track(x)) < -.4 || x < RAIL.ROADEND + 1 && Math.abs(y - e.g) < .5 && RAIL.track(x) < -.3 || Math.abs(x - RAIL.ROADEND) < .6 && y > -660.5 && y < -655) prop[q] = 1; } }
// the raised tracks: their banks stop everybody, their bridges do not
const raised = els.filter(e => e.type === 'way' && /^(rail|light_rail)$/.test(e.tags?.railway || '') && e.geometry).map(e => e.geometry.map(P)).filter(g => g.some(p => p[0] > RAIL.EAST && p[0] < 350 && p[1] < -425 && p[1] > -600) && !g.some(p => p[0] > 200 && p[1] < -600)); for (const g of raised) walk0(g, .5, (x, y) => { const h = RAIL.railAt(x, y) || 0; if (h < .45 || x > RAIL.SPAN[0] && x < RAIL.SPAN[1]) return; const m = 1.9 + h * .5; for (let a = -m; a <= m; a += .4) for (let b = -m; b <= m; b += .4) if (a * a + b * b < m * m) { const c = cell(x + a, y + b); if (c >= 0) prop[c] = 1; } });
walk0(RAIL.SPUR.slice(RAIL.SPUREND - 1), .5, (x, y) => { for (let a = -5; a <= 5; a += .4) for (let b = -5; b <= 5; b += .4) if (a * a + b * b < 25) { const c = cell(x + a, y + b); if (c >= 0) prop[c] = 1; } });
void 0; // // below the deck: its end walls and posts
for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) if (aloft[j * W + i]) { const x = x0 + (i + .5) * C, y = y0 + (j + .5) * C; if (PIERS.some(p => Math.hypot(p[0] - x, p[1] - y) < .4) || ENDS.some(e => e.some((b, k) => { if (!k) return false; const a = e[k - 1], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u) < .7; }))) prop[j * W + i] = 1; }
for (const [l, m] of [[LEFT, .5], [RIGHT, -.5]]) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], q = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / q * m, (b[0] - a[0]) / q * m]; fill([[a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]], k => prop[k] = 1); } // side walls of the covered street
for (const r of [...DOKK.rooms, ...DOKK.stairs.map(s => [s.a, s.A, s.B, s.b])]) fill([r], i => prop[i] = 1);
for (const [x, y] of DOKK.pillars) for (const u of [-.25, .25]) for (const v of [-.25, .25]) { const c = cell(x + u, y + v); if (c >= 0) prop[c] = 1; }
const solid = i => own[i] >= 0 || kind[i] === 2 || prop[i] > 0;
for (let pass = 0; pass < 2; pass++) { // outside then inside, two-sweep chamfer
  const d = new Float32Array(W * Hh); for (let i = 0; i < d.length; i++) d[i] = solid(i) !== !!pass ? 0 : 1e3;
  const rel = (i, j, o, c) => { if (d[j] + c < d[i]) d[i] = d[j] + c; };
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (x) rel(i, i - 1, 0, 1); if (y) { rel(i, i - W, 0, 1); if (x) rel(i, i - W - 1, 0, 1.4); if (x < W - 1) rel(i, i - W + 1, 0, 1.4); } }
  for (let y = Hh - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (x < W - 1) rel(i, i + 1, 0, 1); if (y < Hh - 1) { rel(i, i + W, 0, 1); if (x < W - 1) rel(i, i + W + 1, 0, 1.4); if (x) rel(i, i + W - 1, 0, 1.4); } }
  for (let i = 0; i < d.length; i++) if (d[i] > 0) D[i] = (d[i] - .5) * C * (pass ? -1 : 1);
}
const grid = Buffer.alloc(W * Hh * 2); for (let i = 0; i < W * Hh; i++) { grid[i] = Math.max(0, Math.min(255, 128 + D[i] * 16)); grid[W * Hh + i] = kind[i]; }

// ---------- write ----------
// one paved area can reach through half the city, now that streets run on through the houses: cut into tiles, long thin triangles stay few
const TILE = 160, cutUp = (v, x, y, w, h) => { const p = inter(v, [toC([[x, y], [x + w, y], [x + w, y + h], [x, y + h]])]); if (!p.length) return []; if (w <= TILE && h <= TILE) return [p]; const a = Math.ceil(w / TILE / 2) * TILE, b = Math.ceil(h / TILE / 2) * TILE; return w >= h ? [...cutUp(p, x, y, a, h), ...cutUp(p, x + a, y, w - a, h)] : [...cutUp(p, x, y, w, b), ...cutUp(p, x, y + b, w, h - b)]; };
// some outlines with holes come out wrong when the game cuts them into triangles, and then lie over their neighbours: halve those until they are right
const amiss = p => { const all = p.flat(), t = ShapeUtils.triangulateShape(...(([o, ...h]) => [o, h])(p.map(r => r.map(q => new Vector2(...q))))), tri = t.reduce((s, f) => s + Math.abs(area(f.map(i => all[i]))), 0); return Math.abs(tri - Math.abs(area(p[0])) + p.slice(1).reduce((s, h) => s + Math.abs(area(h)), 0)); };
const sound = (p, deep = 0) => { const q = p.map(R); if (deep > 7 || amiss(q) < .03) return [q]; const X = p[0].map(v => v[0]), Y = p[0].map(v => v[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), wide = b - a > d - c, m = r2(wide ? (a + b) / 2 : (c + d) / 2), me = p.map((r, i) => toC(orient(r, !i))), box = (x0, y0, x1, y1) => tree(inter(me, [toC([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])])).flatMap(s => sound(s, deep + 1)); return wide ? [...box(a - 1, c - 1, m, d + 1), ...box(m, c - 1, b + 1, d + 1)] : [...box(a - 1, c - 1, b + 1, m), ...box(a - 1, m, b + 1, d + 1)]; };
const tiled = v => v.length ? cutUp(v, x0, y0, Math.ceil((x1 - x0) / TILE) * TILE, Math.ceil((y1 - y0) / TILE) * TILE).flatMap(tree).flatMap(p => sound(p)) : [];
// houses drawn over each other with equally high flat roofs: the later one a little higher
{ let n = 0; const shape = new Map(), at = b => { if (!shape.has(b)) shape.set(b, [ring(b.r[0])]); return shape.get(b); }; B.forEach((b, i) => { if (b.gone) return; for (let j = 0; j < i; j++) { const o = B[j]; if (o.gone || Math.abs(o.H - b.H) > .012 || Math.hypot(o.c[0] - b.c[0], o.c[1] - b.c[1]) > 90) continue; if (inter(at(b), at(o)).reduce((s, r) => s + Math.abs(area(fromC(r))), 0) > .5) { b.H += .02; j = -1; n++; } } }); console.log('roofs set apart', n); }
// parts of one house that share an edge each brought the same wall: the tallest one is enough
{ let n = 0; const same = new Map(); for (const b of B) if (!b.gone) for (const w of b.walls) { const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], k = [Math.round(m[0]), Math.round(m[1])].join(); same.has(k) || same.set(k, []); same.get(k).push([b, w]); } const drop = new Set(), close = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .03; for (const l of same.values()) for (const [b, w] of l) for (const [c, v] of l) if (b !== c && !drop.has(v) && w.a !== v.a && close(w.a, v.a) && close(w.b, v.b) && v.base <= w.base && (c.H > b.H || c.H === b.H && B.indexOf(c) < B.indexOf(b))) { drop.add(w); n++; break; } for (const b of B) if (b.walls) b.walls = b.walls.filter(w => !drop.has(w)); console.log('double walls removed', n); }
// the town beyond, only as plain shapes: ground outline and height
const back = []; for (const e of els) { const t = e.tags || {}; if (e.type === 'node' || !t.building || /roof|no|construction/.test(t.building) && e.id !== 15999257) continue; for (const p of rings(e)) { const r = orient(p[0], true), c = centre(r), a = area(r); if (a < 40 || near(c)) continue; const n = lv(t) || (a > 900 ? 4 : a < 90 ? 1 : 3 + (rnd(e.id % 997) > .5)); back.push([r2(num(t.height) || n * 3.2 + 1), e.id % 7, CL.Clipper.CleanPolygon(toC(r), 60).map(q => [Math.round(q.X / 10) / 10, Math.round(q.Y / 10) / 10])]); } }
console.log('beyond', back.length);
// Den Gamle By and the botanical garden: hedges, garden walls and glass or board fences. [kind: 0 hedge, 1 wall, 2 fence; height; points]
for (const k of ['bikes', 'crossings', 'stoplines']) if (props[k]) props[k] = props[k].filter(inArea); // what stands on the open land outside
for (const k of ['bikes', 'stops', 'signs', 'boards', 'planters', 'covers', 'bins', 'signals', 'men']) props[k] = props[k].filter(p => !inside(p, MUSEUM));
const hedges = []; for (const e of els) { const t = e.tags || {}; if (e.type !== 'way' || !/^(hedge|wall|fence)$/.test(t.barrier || '') || !e.geometry) continue; const g = e.geometry.map(P); if (!inside(g[0], VEST) && !inside(g.at(-1), VEST) || hedges.some(h => h[3] === e.id)) continue;
  const tall = num(t.height) || 0, maze = t.barrier === 'fence' && tall === 3, m = inside(g[0], MUSEUM); if (maze) { g.push(g[0]); } hedges.push([t.barrier === 'hedge' || maze ? 0 : t.barrier === 'wall' ? 1 : 2, maze ? 2.2 : t.barrier === 'hedge' ? (g.length > 12 && Math.hypot(g[0][0] + 852, g[0][1] - 286) < 25 ? 1.5 : 1.15) : t.barrier === 'wall' ? tall || (m ? 2 : 1.1) : m ? 1.1 : 1, R(g), e.id]); }
for (const h of hedges) h.length = 3;
const silo = b => { if (b.c[0] < 380 || b.c[1] > -300) return false; if (/silo|storage_tank/.test(b.t.man_made || '')) return true; const r = b.r[0]; let u = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; u += Math.hypot(q[0] - p[0], q[1] - p[1]); }); return b.c[0] > 700 && r.length >= 10 && 4 * Math.PI * b.a / u / u > .93; }; // round, or said to be one: src/docks.js draws them without windows
const atStation = b => inside(b.c, RAIL.BLOCK); // the station, the shops on the bridge, Bruuns Galleri with EY-Huset: src/station.js and src/bruun.js
const handmade = id => { const b = B.find(b => b.id === id); return b && (atStation(b) || silo(b)) || byHand(id); }, byHand = id => [264932820, 264932821, 300962242, 1010069534, 1010069553, 1010069551, 231354289, 589576641, 1117087316, 8784535701, 8784535702].includes(id) || id >= 1010069536 && id <= 1010069552; // built in src/west.js and src/moentmester.js

// ---------- plates: house numbers and street names on the walls ----------
// w.plates: [metres along the wall, text, 1 for a street name]. The numbers are the real addresses, most of them; buildings.js finds the door and a free spot.
// props.names: low signs on two legs where no house stands near the corner: [x, y, heading, name]
props.names = []; {
  const named = usable.filter(w => w.t.name && !/steps|service|platform/.test(w.t.highway) && w.t.area !== 'yes'), segs = new Map(), walls = new Map(), box = (m, p, d, f) => { for (let i = Math.floor((p[0] - d) / 20); i <= (p[0] + d) / 20; i++) for (let j = Math.floor((p[1] - d) / 20); j <= (p[1] + d) / 20; j++) for (const q of m.get(i + ',' + j) || []) f(q); }, into = (m, p, q) => { const k = Math.floor(p[0] / 20) + ',' + Math.floor(p[1] / 20); m.has(k) || m.set(k, new Set()); m.get(k).add(q); };
  const spread = (m, a, b, q) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 8) || 1; for (let i = 0; i <= n; i++) into(m, [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], q); };
  for (const w of usable.filter(w => w.t.name)) for (let i = 1; i < w.g.length; i++) spread(segs, w.g[i - 1], w.g[i], { n: w.t.name, a: w.g[i - 1], b: w.g[i], w });
  for (const b of B) if (!b.gone && b.minH < 1 && b.look !== 'museum' && !handmade(b.id) && !inside(b.c, MUSEUM)) for (const w of b.walls) if (w.street && !w.party && w.base < 1 && w.L > 1.8 && b.H > 3) spread(walls, w.a, w.b, { b, w });
  const drop = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)), q = [a[0] + dx * u, a[1] + dy * u]; return [Math.hypot(p[0] - q[0], p[1] - q[1]), u, q]; };
  // does the wall look out on this street? how far off it is, or nothing
  const faces = (w, at, name) => { let d = 1e9; box(segs, at, 32, s => { if (s.n !== name) return; const [e, , q] = drop(at, s.a, s.b); if (e < d && (q[0] - at[0]) * w.n[0] + (q[1] - at[1]) * w.n[1] > e * .75) d = e; }); return d < 32 ? d : null; };
  const addrSeen = new Set(); let nr = 0, lost = 0, st = 0; for (const e of ['osm-addr', 'osm-addr-south'].flatMap(f => JSON.parse(fs.readFileSync(`data/${f}.json`)).elements).filter((e, i, l) => !addrSeen.has(e.type + e.id) && addrSeen.add(e.type + e.id))) { const t = e.tags, p = P(e.center || e), text = t['addr:housenumber']; if (!near(p) || !text || text.length > 5) continue; let best = null; box(walls, p, 16, o => { const [d, u, q] = drop(p, o.w.a, o.w.b); if (d > 16) return; const s = faces(o.w, q, t['addr:street']); if (s === null) return; if (!best || d + s * .2 < best[0]) best = [d + s * .2, o, u]; });
    if (!best) { lost++; continue; } const { b, w } = best[1]; if (rnd(b.id % 9973, 77) < .16) continue; /* some have none, or none one can see */ const at = Math.max(.6, Math.min(w.L - .6, best[2] * w.L)); w.plates ??= []; if (w.plates.some(q => Math.abs(q[0] - at) < 3 || q[1] === text)) continue; w.plates.push([r2(at), text]); nr++; }
  // room for a low sign: pavement under all of it, nothing in the way, and well clear of the tram
  const legs = (x, y, d, n) => { if (![-1, 0, 1].every(m => free(x + d[0] * m, y + d[1] * m, .25, WALK)) || !clearOf(x, y, 1.8, 'signs', 'trees', 'lamps', 'signals', 'men', 'bikes', 'stops', 'names') || inside([x, y], MUSEUM) || paths.some(l => l.some((q, i) => i && drop([x, y], l[i - 1], q)[0] < 3))) return false; props.names.push([r2(x), r2(y), r2(Math.atan2(d[1], d[0])), n]); return true; };
  // corners: points shared by streets with different names
  const knots = new Map(); for (const w of named) for (const q of w.g) { const k = q.map(v => v.toFixed(1)).join(); knots.has(k) || knots.set(k, { p: q, ways: [] }); knots.get(k).ways.push(w); }
  const have = []; for (const { p, ways } of knots.values()) { const names = [...new Set(ways.map(w => w.t.name))]; if (names.length < 2 || !near(p) || inside(p, MUSEUM)) continue;
    for (const n of names) { if (have.some(h => h[0] === n && Math.hypot(h[1] - p[0], h[2] - p[1]) < 30)) continue; const all = []; box(walls, p, 30, o => { const [d] = drop(p, o.w.a, o.w.b); if (d > 28 || o.w.L < 2.4) return; const near0 = Math.hypot(o.w.a[0] - p[0], o.w.a[1] - p[1]) < Math.hypot(o.w.b[0] - p[0], o.w.b[1] - p[1]), u = near0 ? Math.min(1.2, o.w.L / 2) : Math.max(o.w.L - 1.2, o.w.L / 2), at = [0, 1].map(i => o.w.a[i] + (o.w.b[i] - o.w.a[i]) * u / o.w.L), s = faces(o.w, at, n); if (s === null || names.some(m => m !== n && (faces(o.w, at, m) ?? 99) < s)) return; const e = Math.hypot(at[0] - p[0], at[1] - p[1]); if (e < 28) all.push([e, o, u, at]); });
      all.sort((a, b) => a[0] - b[0]); const first = all[0], over = first && all.find(q => q[1].b !== first[1].b && q[1].w.n[0] * first[1].w.n[0] + q[1].w.n[1] * first[1].w.n[1] < 0 && q[0] < 24); for (const q of [first, over]) if (q) { const w = q[1].w; w.plates ??= []; if (w.plates.some(h => h[2] && (h[1] === n || Math.abs(h[0] - q[2]) < 2.2))) continue; w.plates.push([r2(q[2]), n, 1]); st++; }
      if (first) { have.push([n, ...p]); continue; }
      // no house: a low sign on the pavement along the street
      let done = false; for (const w of ways.filter(w => w.t.name === n && isRoad(w))) { const i = w.g.findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .2); for (const s of [1, -1]) { const q = w.g[i + s]; if (!q || done) continue; const l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; if (l < 5) continue; for (const k of [7, 9.5, 12, 15]) for (const o of [1, -1]) { if (done || k > l + 4) continue; const z = o * (wid(w) / 2 + 1.1), x = p[0] + d[0] * k - d[1] * z, y = p[1] + d[1] * k + d[0] * z; if (legs(x, y, d, n)) { have.push([n, ...p]); done = true; } } } } } }
  // a street that has none yet, because its corner is not mapped or has no room: one sign somewhere along it
  const none = []; for (const n of new Set(named.filter(w => isRoad(w) || w.t.highway === 'pedestrian').map(w => w.t.name))) { if (have.some(h => h[0] === n) || /^\d|\//.test(n)) continue; let done = false; for (const w of named.filter(w => w.t.name === n)) if (!done) walk(w.g, 5, (x, y, dx, dy) => { if (done || !near([x, y])) return; for (const o of [1, -1]) for (const e of [1.1, 2]) if (!done) { const z = o * (wid(w) / 2 + e); done = legs(x - dy * z, y + dx * z, [dx, dy], n); } }); if (!done) none.push(n); }
  console.log('no sign:', none.join(', '));
  console.log('house numbers', nr, 'without a wall', lost, 'street names on walls', st, 'on legs', props.names.length);
}
const railway = e => e.type === 'way' && e.geometry && /^(rail|light_rail)$/.test(e.tags?.railway || '') && (e.tags.railway === 'rail' || e.tags.service) && e.geometry.map(P).some(p => RAIL.inCut(...p) || p[0] > 25 && p[0] < 165 && p[1] < -545 && p[1] > -600) && !e.geometry.map(P).some(p => p[0] > 200 && p[1] < -600), cutToFrame = g => { const runs = []; let l = null; g.forEach((p, i) => { if (inArea(p)) { if (!l) { l = i ? [g[i - 1]] : []; runs.push(l); } l.push(p); } else { if (l) l.push(p); l = null; } }); return runs.filter(r => r.length > 1); };
// round tanks that are not mapped as houses: [x, y, radius, height]
const tanks = els.filter(e => e.type === 'way' && /storage_tank|gasometer|silo/.test(e.tags?.man_made || '') && !e.tags.building && e.geometry).map(e => { const g = e.geometry.map(P).slice(0, -1), c = centre(g), m = measure?.([g]); return [...c, Math.hypot(g[0][0] - c[0], g[0][1] - c[1]), m?.ridge > 0 ? m.ridge : 9].map(r2); }).filter(t => inArea(t));
const roadList = usable.filter(w => w.t.name && !/steps/.test(w.t.highway) || isRoad(w)).concat(under, ways.filter(w => w.id === 504224781)).map(w => ({ id: w.id, u: w.id === 504224781 || w.over ? 1 : undefined, n: w.t.name || '', w: r2(wid(w)), k: w.t.highway, o: w.t.oneway === 'yes' ? 1 : 0, d: dividers(w), s: w.shift, c: TRAFFIC.includes(w.id) ? 1 : undefined, g: R(w.g) })).flatMap(r => { const runs = []; let l = null; r.g.forEach((p, i) => { if (near(p)) { if (!l) { l = i ? [r.g[i - 1]] : []; runs.push(l); } l.push(p); } else { if (l) l.push(p); l = null; } }); return runs.filter(g => g.length > 1).map(g => ({ ...r, g, whole: g.length === r.g.length })); });
// ---------- bus lines: the official routes as OpenStreetMap has them, each as a row of roads (index + 1, negative = against the road's own direction) ----------
// a hole in the middle of a route is closed with the shortest way a bus may drive, if that is hardly longer than the hole
const mend = chains => { const end = k => { const g = roadList[Math.abs(k) - 1].g; return k > 0 ? g.at(-1) : g[0]; }, start = k => end(-k), id = p => p.map(v => v.toFixed(1)).join(), from = new Map();
  roadList.forEach((r, i) => { if (!/tertiary|secondary|primary|residential|unclassified|living_street/.test(r.k)) return; for (const k of r.o ? [i + 1] : [i + 1, -i - 1]) { const q = id(start(k)); from.has(q) ? from.get(q).push(k) : from.set(q, [k]); } });
  const long = k => { const g = roadList[Math.abs(k) - 1].g; let s = 0; for (let i = 1; i < g.length; i++) s += Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); return s; };
  for (let i = 0; i + 1 < chains.length;) { const a = chains[i].r.at(-1), b = chains[i + 1].r[0], p = end(a), q = start(b), gap = Math.hypot(p[0] - q[0], p[1] - q[1]), most = Math.min(320, gap * 2 + 60), best = new Map([[id(p), 0]]), open = [[0, id(p), []]]; let way = null;
    if (gap < 200) while (open.length) { open.sort((u, v) => u[0] - v[0]); const [d, n, l] = open.shift(); if (n === id(q)) { way = l; break; } for (const k of from.get(n) || []) { if (k === -(l.at(-1) ?? a)) continue; const m = id(end(k)), D = d + long(k); if (D < most && D < (best.get(m) ?? 1e9)) { best.set(m, D); open.push([D, m, [...l, k]]); } } }
    if (way) { chains[i].r.push(...way, ...chains[i + 1].r); chains.splice(i + 1, 1); } else i++; } };
const lines = (() => { const of = new Map(), way = new Map(els.filter(e => e.type === 'way' && e.tags?.highway).map(e => [e.id, e])), out = [], seen = new Set(); roadList.forEach((r, i) => of.has(r.id) ? of.get(r.id).push(i) : of.set(r.id, [i]));
  for (const e of JSON.parse(fs.readFileSync('data/osm-bus.json')).elements) { const t = e.tags; if (!/Midttrafik/.test(t.network || '') || !t.ref) continue; // coaches to other countries are left out
    const ends = t.name.replace(/^[^:]*:\s*/, '').split(/\s*(?:<=>|=>| - )\s*/), two = /<=>/.test(t.name), short = n => n.replace(/ indg\. H| ?\/.*| via .*/g, '').trim(), to = short(ends.at(-1)), from = short(ends[0]);
    const l = e.members.filter(m => m.type === 'way' && !/platform|stop/.test(m.role)).map(m => way.get(m.ref)), at = w => w.geometry.map(p => p.lat + ',' + p.lon), chains = []; let run = null;
    l.forEach((w, i) => { const r = w && of.get(w.id); if (!r) { run = null; return; } const g = at(w), prev = l[i - 1], next = l[i + 1], last = run && run.end, share = (v, q) => v && at(v).includes(q); let d = 0; if (last) d = g[0] === last ? 1 : g.at(-1) === last ? -1 : 0; if (!d) { run = null; d = next && share(next, g.at(-1)) ? 1 : next && share(next, g[0]) ? -1 : 0; }
      const against = d < 0 && w.tags.oneway === 'yes' && w.tags['oneway:bus'] !== 'no' && w.tags['oneway:psv'] !== 'no'; if (!d || against) { run = null; return; } if (!run) chains.push(run = { r: [] }); const part = d > 0 ? r : [...r].reverse(); part.forEach((k, n) => { if (n) chains.push(run = { r: [] }); run.r.push(d * (k + 1)); }); run.end = d > 0 ? g.at(-1) : g[0]; });
    mend(chains);
    // an old entry has one relation for both ways: driven back as well where no street is one-way
    const back = two ? chains.filter(c => c.r.every(k => !roadList[Math.abs(k) - 1].o)).map(c => ({ r: c.r.map(k => -k).reverse(), back: 1 })) : [];
    for (const c of chains.concat(back)) { const L = c.r.reduce((s, k) => { const g = roadList[Math.abs(k) - 1].g; for (let i = 1; i < g.length; i++) s += Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); return s; }, 0), dest = c.back ? from : to, id = t.ref + dest + c.r; if (L < 250 || seen.has(id)) continue; seen.add(id); for (const k of c.r) roadList[Math.abs(k) - 1].b = 1; out.push({ l: t.ref, to: dest, c: parseInt(t.ref) >= 100 ? 1 : 0, r: c.r }); } }
  console.log(`bus lines: ${out.length} ways of ${new Set(out.map(o => o.l)).size} lines`); return out; })();
const out = {
  junctions,
  frame: [x0, y0, x1, y1].map(r2), area: AREA.map(R), grid: [W, Hh, C], back, sea: tree(minus(inter(sea, [toC([[-2500, -2500], [3200, -2500], [3200, 3200], [-2500, 3200]])]), frame)).map(p => p.map(R)),
  ground: Object.fromEntries(Object.entries(ground).map(([k, v]) => [k, [...tiled(minus(v, HIGH.map(r => toC(orient(r, true))))), ...tiled(inter(v, HIGH.map(r => toC(orient(r, true)))))].map(p => p.map(R))])), // cut where the two levels meet
  concrete: tree(inter(union(ground.yard.concat(ground.slab, ground.sett)), [toC(DOKK.square), toC(DOKK.hallSquare), toC(DOKK.carPark)])).map(p => p.map(R)),
  wood: tree(minus(union(polys(t => /wood/.test(t.surface || '') && (t.man_made === 'pier' || t.man_made === 'bridge') || t.name === 'Havnebadet').concat(offset(els.filter(e => e.type === 'way' && e.geometry && e.tags?.bridge && e.tags.surface === 'wood' && /footway|path/.test(e.tags.highway)).map(e => toC(e.geometry.map(P))), 1.7, true))), union(water.concat(carriage)))).filter(p => p[0].every(near) && onIsles(p[0][0])).map(p => p.map(R)),
  plots,
  // Nicolinehus climbs in steps, drawn as one outline per height: what no higher one covers is a terrace. The three tops carry solar panels
  terraces: (() => { const l = B.filter(b => b.t.name === 'Nicolinehus').sort((p, q) => q.H - p.H), top = [1220511172, 1220511186, 1220511188], out = []; let above = []; for (const b of l) { const own = [ring(b.r[0])]; if (!top.includes(b.id)) for (const p of tree(minus(own, above))) if (Math.abs(area(p[0])) > 14) out.push({ h: r2(b.H), r: R(p[0]) }); above = union(above.concat(own)); } return out; })(),
  hills, streams: els.filter(e => e.type === 'way' && e.tags?.waterway === 'stream' && !e.tags.tunnel).map(e => R(e.geometry.map(P))).filter(l => l.every(p => near(p) && p[1] > my1 && p[0] < 200 && !inside(p, MUSEUM))), lakes: lakes.map(l => ({ quay: l.id === 311378332 ? 1 : undefined, h: l.v, r: R(orient(l.r, true)) })), kerbs: carriage.map(fromC).map(R), river: tree(minus(union(water.concat(pit)), offset(lakes.map(l => ring(l.r)), .5))).flat().map(R), steps: { depth: steps.depth, front: R(steps.front), back: R(steps.back) }, bridge: bridge && R(bridge),
  lanes: lanes.map(([a, p]) => [r2(a), tree(p).map(q => q.map(R))]), bunting, blades, tram: { paths: paths.map(R), platforms },
  // tracks in the cutting and on the bank are drawn by src/station.js, all others lie flush with the ground
  rails: els.filter(e => e.type === 'way' && e.tags?.railway === 'rail' && e.geometry && !e.tags.tunnel && !(+e.tags.layer < 0) && !railway(e) && !e.geometry.map(P).some(p => RAIL.SPUR.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 3))).flatMap(e => cutToFrame(e.geometry.map(P))).map(R),
  tracks: els.filter(e => railway(e)).flatMap(e => cutToFrame(e.geometry.map(P))).map(R), cut: { tracks: tree(minus(CUT, OVER)).map(p => p.map(R)) }, tanks,
  under: UNDER.map(u => ({ id: u.part, h: u.h, r: R(u.poly) })).concat(HOLES),
  roads: roadList.map(({ id, whole, ...r }) => r), lines,
  buildings: B.map(b => ({ id: b.id, n: b.n, H: { 231431318: 58, 231434903: 15.6, 231434891: 29 }[b.id] ?? r2(b.H), y: r2(b.minH), g: r2(b.g) || undefined, stiff: b.stiff || undefined, fall: b.g ? r2(b.fall) : undefined, a: Math.round(b.a), c: b.c.map(r2), r: b.r.map(R), roof: b.roof, open: b.t.building === 'roof' ? 1 : 0, name: b.t.name, type: b.t.building || 'part', mat: b.t['building:material'], look: b.look, col: b.t['building:colour'], rcol: b.t['roof:colour'], rmat: b.t['roof:material'], rt: ROOFS[b.id], date: b.t.start_date, part: b.part ? 1 : 0, gone: b.gone || b.minH < 2 && !atStation(b) && RAIL.inCut(...b.c) && !RAIL.onDeck(...b.c) ? 1 /* huts by the tracks: src/station.js has its own */ : handmade(b.id) ? 2 : undefined, cover: b.cover, whole: b.whole,
    w: b.walls.map(w => [...w.a.map(r2), ...w.b.map(r2), r2(w.base), w.street, w.party, w.shops.length ? w.shops : 0, ...w.plates ? [w.plates] : []]) })),
  props, hedges,
};
fs.mkdirSync('public/data', { recursive: true });
fs.writeFileSync('data/city.json', JSON.stringify(out)); const pack = (f, d) => { const z = zlib.gzipSync(d, { level: 9 }); fs.writeFileSync('public/data/' + f, z); return (z.length / 1e6).toFixed(2) + ' MB'; }, packed = [pack('city.bin', JSON.stringify(out)), pack('grid.bin', grid)];
console.log('heights', tally, 'facades from photos', nf);
console.log('buildings', B.length, 'pitched', nr, 'guessed height', B.filter(b => b.guess).length, 'walls', B.reduce((s, b) => s + b.walls.length, 0), 'street', B.reduce((s, b) => s + b.walls.filter(w => w.street).length, 0), 'shops', ns);
console.log('props', Object.fromEntries(Object.entries(props).map(([k, v]) => [k, v.length])), 'packed: city', packed[0], 'grid', packed[1]);

// ---------- map preview for checking ----------
const col = { lane: '#6d6a70', fanroad: '#6d6a70', fan: '#c3a58c', road: '#777', settRoad: '#8a7f78', cycle: '#5b8fc7', sett: '#c9b79a', green: '#8fbf77', bed: '#a5794f', gravel: '#d8c9a8', sand: '#e6d8ae', walk: '#a5a5a5', pebble: '#b7aa9a', lot: '#888', brick: '#b0604a', tar: '#999', paint: '#fff', slab: '#ddd', stone: '#e3d9c4', band: '#888', yard: '#eee8dc', water: '#5fa8d3' };
const pth = p => p.map(r => 'M' + r.map(q => q[0].toFixed(1) + ' ' + (-q[1]).toFixed(1)).join('L') + 'Z').join('');
fs.writeFileSync('data/preview.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${-y1} ${x1 - x0} ${y1 - y0}" width="1600">` + Object.entries(ground).map(([k, v]) => `<path fill="${col[k]}" fill-rule="evenodd" d="${tree(v).map(pth).join('')}"/>`).join('') +
  B.map(b => `<path fill="${b.guess ? '#d98b7a' : '#b5543f'}" fill-rule="evenodd" d="${pth(b.r)}"/>`).join('') + B.filter(b => b.roof.v).map(b => `<path fill="none" stroke="#fff" stroke-width=".3" d="${b.roof.f.map(f => 'M' + f.map(i => b.roof.v[i][0] + ' ' + -b.roof.v[i][1]).join('L') + 'Z').join('')}"/>`).join('') +
  props.trees.map(t => `<circle cx="${t[0]}" cy="${-t[1]}" r="1.6" fill="#2f7a34"/>`).join('') + props.wires.map(w => `<path stroke="#000" stroke-width=".4" d="M${w[0]} ${-w[1]}L${w[2]} ${-w[3]}"/>`).join('') + '</svg>');
