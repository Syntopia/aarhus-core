// What the map shows, as a drawing: land, water, parks, streets by importance, tracks, trees, and houses with the shadow their height gives. map.js has the window round it and the markers
// Positions as everywhere: x east, y north. s is the scale in pixels per metre
const LAND = '#e6e1d4', TOWN = '#f3efe5', SEA = '#8dbdd6', SHORE = '#b4d6e6', GROUND = [['green', '#bfd8a2'], ['bed', '#cfc39a'], ['slab', '#f8f5ee'], ['court', '#f2ecdf'], ['gravel', '#f1e8d2'], ['ballast', '#d9d4c8'], ['sand', '#f2e3b5'], ['walk', '#f3ead6'], ['pebble', '#eadcc4'], ['sett', '#eee0ca'], ['fan', '#eadcc4']], ROADS = ['lot', 'road', 'settRoad', 'lane', 'fanroad'];
const MAIN = /^(secondary|tertiary)/, SMALL = /^(residential|unclassified|living_street)/, PATHS = /^(footway|path|cycleway|pedestrian)/;
const HOUSE = ['#dfc6b4', '#bd9c88'], OLD = ['#e0b98c', '#b48a5c'], FAMOUS = ['#c8694c', '#8b3c27'], TILE = 340, TALL = 24;
const NAMES = /^(Aarhus Domkirke|ARoS Kunstmuseum|The Dome|Aarhus Rådhus|Aarhus Teater|Vor Frue Kirke|Musikhuset Aarhus|Ridehuset|Lighthouse|AARhus|Kampanilen|Irmahus|Z-huset|Grundfos Kollegiet|Nicolinehus|Navitas|Bogtårnet|Aulaen|Tropehuset|Væksthusene|Aarhus H|Bruuns Galleri|EY-Huset|Europahuset|Toldboden|Shipping Huset|Sankt Johannes Kirke|Sankt Markus Kirke|Salling|Aarhus City Tower|Aarhusgaarden|Nordre Kapel)$/;
const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };

export function drawing({ city, deck, library, places }) {
  const [fx0, fy0, fx1, fy1] = city.frame, ring = (o, r) => { r.forEach((q, i) => i ? o.lineTo(q[0], q[1]) : o.moveTo(q[0], q[1])); o.closePath(); }, path = ps => { const o = new Path2D(); for (const p of ps) for (const r of p) ring(o, r); return o; }, lines = ls => { const o = new Path2D(); for (const l of ls) l.forEach((q, i) => i ? o.lineTo(q[0], q[1]) : o.moveTo(q[0], q[1])); return o; };
  // the sea goes on beyond the last point of the data
  const wide = v => v <= -2499 ? -2e4 : v >= 3199 ? 2e4 : v, sea = path(city.sea.map(p => p.map(r => r.map(q => [wide(q[0]), wide(q[1])])))), back = path(city.back.map(b => [b[2]])), town = path([city.area]);
  // a shore is where water ends, not where the map does
  const limits = city.area.flatMap(r => r.map((a, i) => [a, r[(i + 1) % r.length]])), off = (p, [a, b]) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); };
  const rim = (a, b) => limits.some(l => off(a, l) < 4 && off(b, l) < 4) || [[0, fx0], [0, fx1], [1, fy0], [1, fy1], [0, 3200], [0, -2500], [1, 3200], [1, -2500]].some(([k, v]) => Math.abs(a[k] - v) < 1.5 && Math.abs(b[k] - v) < 1.5), shore = lines([...city.river, ...city.lakes.map(l => l.r), ...city.sea.flat()].flatMap(r => { const out = []; let run = null; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (rim(a, b)) { run = null; continue; } if (!run) out.push(run = [a]); run.push(b); } return out; }));
  const water = path(city.ground.water), ground = GROUND.map(([k, c]) => [path(city.ground[k] || []), c]), streets = path(ROADS.flatMap(k => city.ground[k] || [])), kerbs = path(city.kerbs.map(r => [r])), cycle = path(city.ground.cycle);
  const by = ok => { const w = new Map(); for (const r of city.roads) if (ok.test(r.k)) w.has(r.w) ? w.get(r.w).push(r.g) : w.set(r.w, [r.g]); return [...w].map(([v, l]) => [v, lines(l)]); }, main = by(MAIN), small = by(SMALL), paths = lines(city.roads.filter(r => PATHS.test(r.k) && !r.b).map(r => r.g));
  const rails = lines([...city.tracks, ...city.rails]), tram = lines(city.tram.paths), under = path(city.under.map(u => [u.r]));
  // the edge of the map, except where it runs through water: there the town fades into open land
  const probe = document.createElement('canvas').getContext('2d'), wet = (x, y) => probe.isPointInPath(sea, x, y, 'evenodd') || probe.isPointInPath(water, x, y, 'evenodd'), edge = lines(city.area.filter(r => Math.abs(area(r)) > 2000).flatMap(r => { const out = []; let run = null; r.forEach((a, i) => { const b = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12)); for (let k = 0; k < n; k++) { const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], m = at((k + .5) / n); if ([[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22]].some(([x, y]) => wet(m[0] + x, m[1] + y))) { run = null; continue; } if (!run) out.push(run = [at(k / n)]); run.push(at((k + 1) / n)); } }); return out; }));

  // houses and trees in tiles, so that a close view draws only what is near
  const named = new Set(places.filter(p => p.solid).flatMap(p => { probe.beginPath(); return city.buildings.filter(b => Math.hypot(b.c[0] - p.tx, b.c[1] - p.ty) < 90 && (p.solid > 1 ? Math.hypot(b.c[0] - p.tx, b.c[1] - p.ty) < p.solid : probe.isPointInPath(path([b.r]), p.tx, p.ty, 'evenodd'))).map(b => b.id); }));
  const tiles = new Map(), tile = (x, y) => { const i = Math.floor(x / TILE), j = Math.floor(y / TILE), k = i + ',' + j; if (!tiles.has(k)) tiles.set(k, { x: i * TILE, y: j * TILE, low: new Path2D(), high: new Path2D(), dark: new Path2D(), crowns: new Path2D(), houses: [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()] }); return tiles.get(k); };
  const quad = (o, a, b, dx, dy) => { const p = [a, b, [b[0] + dx, b[1] + dy], [a[0] + dx, a[1] + dy]]; ring(o, area(p) < 0 ? p.reverse() : p); };
  for (const b of city.buildings) { if (b.open || b.gone === 1) continue; const t = tile(...b.c), r = b.r[0], tall = b.H > TALL, l = Math.min(34, b.H * .5), dx = l * .78, dy = -l * .62, o = tall ? t.high : t.low; r.forEach((p, i) => quad(o, p, r[(i + 1) % r.length], dx, dy)); const f = r.map(p => [p[0] + dx, p[1] + dy]); ring(o, area(f) < 0 ? f.reverse() : f);
    const kind = NAMES.test(b.name || '') || named.has(b.id) || named.has(b.whole) ? 2 : b.look === 'museum' ? 1 : 0; for (const q of b.r) ring(t.houses[kind + (tall ? 3 : 0)], q); }
  for (const [x, y, h] of city.props.trees) { const t = tile(x, y), r = Math.max(1.7, Math.min(5.2, h * .27)); t.dark.moveTo(x + r + 1.1, y - 1); t.dark.arc(x + 1.1, y - 1, r, 0, 7); t.crowns.moveTo(x + r, y); t.crowns.arc(x, y, r, 0, 7); }

  // open land, the sea and the plain houses beyond the map
  const water2 = (g, s, p) => { g.fillStyle = SEA; g.fill(p, 'evenodd'); g.save(); g.clip(p, 'evenodd'); g.lineJoin = 'round'; g.strokeStyle = SHORE; for (const [w, a] of [[26, .35], [13, .5], [5, .6]]) { g.globalAlpha = a; g.lineWidth = Math.max(w, w * .22 / s); g.stroke(shore); } g.restore(); };
  function around(g, x, y, s) { g.setTransform(s, 0, 0, -s, -x * s, y * s); g.fillStyle = '#dbd4c6'; g.fill(back); water2(g, s, sea); }
  // the town with the point x, y in the upper left corner; w and h are the size in pixels
  function plan(g, x, y, s, w, h) {
    g.setTransform(s, 0, 0, -s, -x * s, y * s); const X = x + w / s, Y = y - h / s, near = [...tiles.values()].filter(t => t.x < X + 40 && t.x + TILE > x - 60 && t.y < y + 60 && t.y + TILE > Y - 40), line = (c, m, px, p) => { g.strokeStyle = c; g.lineWidth = Math.max(m, px / s); g.stroke(p); };
    g.save(); g.beginPath(); g.rect(fx0, fy0, fx1 - fx0, fy1 - fy0); g.clip(); g.lineJoin = g.lineCap = 'round'; g.fillStyle = TOWN; g.fill(town); for (const [p, c] of ground) { g.fillStyle = c; g.fill(p, 'evenodd'); }
    if (s > .5) { g.setLineDash([3, 2.4]); line('#cdb98f', 1, .8, paths); g.setLineDash([]); } water2(g, s, water); if (s > .55) line('#6d9fb9', .5, .7, shore);
    if (s > .45) line('#cfc6b4', .9, .7, kerbs); g.fillStyle = '#fff'; g.fill(streets, 'evenodd'); g.fillStyle = '#d5e4ec'; g.fill(cycle, 'evenodd');
    for (const [v, p] of small) line('#fff', v * .8, 1.3, p); for (const [v, p] of main) line('#dfb55c', v * .92 + 1.6, 3.1, p); for (const [v, p] of main) line('#fbe3a0', v * .92, 2, p);
    line('#8c8983', 1.5, .9, rails); if (s > .9) { g.setLineDash([.5, 1.9]); g.lineCap = 'butt'; line('#8c8983', 3.2, 1, rails); g.setLineDash([]); } line('#4d7f95', 2, 1.5, tram); if (s > .6) { g.lineCap = 'butt'; g.setLineDash([5, 5]); line('#fff', .9, .6, tram); g.setLineDash([]); }
    g.fillStyle = 'rgba(58,82,40,.22)'; for (const t of near) g.fill(t.dark); g.fillStyle = '#9dc07f'; for (const t of near) g.fill(t.crowns);
    const houses = k => { [HOUSE, OLD, FAMOUS].forEach(([c, e], i) => { g.fillStyle = c; for (const t of near) g.fill(t.houses[i + k], 'evenodd'); if (s > .5) { g.strokeStyle = e; g.lineWidth = Math.max(.35, .7 / s); for (const t of near) g.stroke(t.houses[i + k]); } }); };
    g.fillStyle = 'rgba(56,48,66,.2)'; for (const t of near) g.fill(t.low); houses(0); g.fillStyle = '#eadbcf'; g.fill(under, 'evenodd'); g.fillStyle = 'rgba(56,48,66,.26)'; for (const t of near) g.fill(t.high); houses(3);
    g.fillStyle = 'rgba(205,198,188,.85)'; g.fill(path([[deck]])); g.fillStyle = FAMOUS[0]; const lib = path([[library]]); g.fill(lib); if (s > .5) line(FAMOUS[1], .35, .7, lib);
    for (const p of [sea, water]) { const dry = new Path2D(p); dry.rect(-3e4, -3e4, 6e4, 6e4); g.clip(dry, 'evenodd'); } g.strokeStyle = LAND; for (const [v, a] of [[110, .3], [74, .4], [40, .6], [14, 1]]) { g.globalAlpha = a; g.lineWidth = v; g.stroke(edge); } g.restore();
  }
  return { LAND, around, plan };
}
