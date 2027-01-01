// The railway cutting at Aarhus H, and the raised tracks further east. Used by the map builder and by the game. Metres, x = east, y = north.
// The real tracks lie level, while the town falls from the station square towards the harbour (measured in the 2006 model: square 5.6 m above the rails,
// Spanien 4 m below them). Our town is flat here, so the tracks lie in a cutting at the station and climb eastwards onto their bank and the bridge over Spanien.
export const FLOOR = -5.6, BRIDGE = 4.6, PLAT = .9;
const soft = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const run = l => x => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x < l[i][0]) { const a = l[i - 1], b = l[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return l.at(-1)[1]; };
export const WEST = -812, EAST = 30, ROADEND = -66;
// every edge is a line from west to east, so that one y for each x says it all: the cutting's own edges, the feet of its slopes, and the fence between tracks and Værkmestergade
export const NORTH = [[WEST, -704], [-730, -712], [-690, -713], [-640, -711.4], [-566, -710.6], [-550, -709.6], [-478, -701.5], [-430, -696.8], [-396, -692.6], [-372, -688], [-331, -679.6], [-300, -673], [-286.9, -670], [-263.6, -664.7], [-248.8, -660.7], [-233.2, -656.3], [-199.7, -646.2], [-182.5, -641.3], [-150.3, -633], [-129.1, -627], [-108.1, -621.6], [EAST, -586.2]];
export const SOUTH = [[WEST, -789], [-751, -789], [-700, -791], [-620, -797], [-560, -799], [-400, -797], [-372, -794], [-345, -785.5], [-330, -779.5], [-322, -777], [-300, -770.5], [-278, -764.3], [-165.5, -732.5], [-110.5, -713.3], [-79.5, -694.3], [ROADEND, -686], [ROADEND + .01, -659.7], [-61, -656], [-34, -640.5], [-18, -633], [-1.7, -621], [EAST, -604]];
export const FENCE = [[WEST, -770.5], [-751, -770.6], [-628, -775.6], [-564, -777.8], [-515, -778.7], [-450, -778], [-397, -777.4], [-367, -775], [-340, -770.8], [-310.3, -762.3], [-256.7, -744.1], [-165.5, -719.1], [-124.6, -698.1], [-89, -675.5], [ROADEND, -660.5]];
const N = run(NORTH), S = run(SOUTH), G = run(FENCE);
const NF = run([[WEST, -709], [-730, -716], [-640, -718], [-566, -720], [-478, -717], [-430, -709], [-396, -703], [-372, -695.5], [-331, -681.5], [-300, -673]]), SF = run([[WEST, -779], [-751, -778.6], [-628, -783.6], [-515, -786.8], [-450, -786], [-397, -785.5], [-367, -783], [-345, -779.9], [-330, -778.8], [-322, -777]]);
export const edges = x => ({ n: N(x), nf: x < -345 ? Math.min(N(x), NF(x)) : N(x), g: x < ROADEND ? G(x) : S(x), sf: x < -345 ? Math.max(S(x), SF(x)) : S(x), s: S(x) });
export const near = (x, y) => x > WEST && x < EAST && y > -801 && y < -585;
export const inCut = (x, y) => near(x, y) && y < N(x) && y > S(x);
// rails, and Værkmestergade beside them, which is up at street level by the roundabout
export const track = x => x < -640 ? FLOOR * (1 - soft((-640 - x) / 170)) : x < -105 ? FLOOR : FLOOR + (BRIDGE - FLOOR) * soft((x + 105) / 255);
export const road = x => x < -175 ? track(x) : FLOOR * soft((ROADEND - x) / 109);
export const bed = (x, y) => { const e = edges(x), h = y < e.g ? road(x) : track(x); if (y > e.nf) return h * soft((e.n - y) / (e.n - e.nf)); if (y < e.sf) return h * soft((y - e.s) / (e.sf - e.s)); return h; };
// the height of the tram's track where it is not simply the street: in the cutting, on the bank and on the bridge over Spanien
export const BANK = 352; export const railAt = (x, y) => x > WEST && x < BANK && y < -425 ? x < 160 ? track(x) : BRIDGE * (1 - soft((x - 205) / 140)) : null;
// platforms: the edge the map has, which side of it the platform lies on, and its width measured between the rails: [x, width]. The two short ones at the east end are outlines
const EDGES = [
  { g: [[-508.9, -766.1], [-474.1, -768.4], [-435.2, -766.9], [-404.2, -764.9], [-387.3, -763.2], [-366.1, -760.3], [-351.4, -758.2], [-336.6, -755.7], [-321, -752.6], [-306.3, -749.3], [-290.6, -744.8], [-278.5, -741.6], [-163.6, -709]], side: 1, w: [[-509, 3.4], [-479, 5.4], [-435, 6.8], [-404, 7.9], [-351, 8.9], [-306, 9.7], [-250, 9.3]] },
  { g: [[-514.3, -754.3], [-484.8, -754.9], [-454.3, -753.7], [-429.2, -751.5], [-412, -749.2], [-389.1, -745.2], [-361.8, -741], [-337.8, -736.4], [-310.2, -729.6], [-280.8, -721.4], [-248.1, -712], [-181.1, -692.4], [-169.2, -689]], side: 1, w: [[-514, 3.5], [-485, 5.7], [-455, 6.5], [-389, 6], [-338, 7.4], [-281, 7.3], [-219, 6.8], [-181, 6.4]] },
  { g: [[-517.2, -733.6], [-484.2, -733.7], [-449.4, -730.9], [-418.6, -726.3], [-393.7, -721.9], [-373.7, -717.8], [-354.7, -713.6], [-329.4, -707.2], [-283.9, -694.5], [-176.3, -663.9]], side: -1, w: [[-517, 3.8], [-479, 4.9], [-449, 5.7], [-419, 6.6], [-374, 7.9], [-329, 8.8], [-250, 9]] },
];
export const PLATFORMS = EDGES.map(e => { const w = run(e.w), g = e.g.map((p, i) => { const a = e.g[Math.max(0, i - 1)], b = e.g[Math.min(e.g.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = w(p[0]) / 2 * e.side; return [p[0] - (b[1] - a[1]) / l * h, p[1] + (b[0] - a[0]) / l * h, Math.abs(h)]; }); return { g }; }); // centre line, with half the width at each point
export const ENDS_EAST = [[[-174, -671.8], [-171.9, -671.2], [-123.7, -657.3], [-125.9, -649.7], [-176.3, -663.9]], [[-169.2, -689], [-167.2, -688.4], [-126.7, -676.6], [-116.5, -673.2], [-118.1, -667.9], [-168.9, -682.3], [-170.9, -682.9]]];
const seg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u); };
const inside = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const onPlatform = (x, y) => x > -520 && x < -116 && y > -772 && y < -649 && (PLATFORMS.some(p => x > p.g[0][0] && x < p.g.at(-1)[0] && p.g.some((b, i) => i && x < b[0] + 3 && x > p.g[i - 1][0] - 3 && seg(x, y, p.g[i - 1], b) < p.g[i - 1][2] + (b[2] - p.g[i - 1][2]) * Math.max(0, Math.min(1, (x - p.g[i - 1][0]) / (b[0] - p.g[i - 1][0]))))) || ENDS_EAST.some(r => inside(x, y, r)));
// what one stands on down there. On the bank the floor ends in the slopes
export const floor = (x, y) => bed(x, y) + (onPlatform(x, y) ? PLAT : 0);

// ---------- the two bridges ----------
// M.P. Bruuns Gade: from the shops' fronts in the east to the covered walk in the west, with three stairs down to the platforms. Frederiks Allé: plain
export const STAIRS = [[[-283.7, -698.7], [-292.8, -701.1]], [[-281.6, -718], [-290.9, -720.4]], [[-279.4, -736.9], [-288.5, -739.1]]], STAIR = 1.3;
const stair = STAIRS.map(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]], at = (u, v) => [a[0] + d[0] * u + n[0] * v, a[1] + d[1] * u + n[1] * v]; return { a, b, l, d, n, at, r: [at(-.4, -STAIR), at(l, -STAIR), at(l, STAIR), at(-.4, STAIR)], foot: [at(l - .1, -STAIR), at(l + 1.5, -STAIR), at(l + 1.5, STAIR), at(l - .1, STAIR)] }; });
export const stairs = stair;
export const DECKS = [
  { name: 'M.P. Bruuns Gade', r: [[-264.4, -658.5], [-263.6, -666.8], [-254.7, -738.8], [-252.2, -766], [-251.6, -770.5], [-273.4, -772.5], [-277, -756.1], [-279.3, -736.9], [-281.5, -718], [-283.6, -698.7], [-285, -686.2], [-287.2, -663.5]], open: [4, 11] },
  { name: 'Frederiks Allé', r: [[-554.7, -701.7], [-625.5, -809], [-611.4, -809] /* set below */, [-1, -1]], open: [1, 3] },
];
{ const a = [-564.1, -707.1], b = [-624.2, -801.4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * 11.6, (b[0] - a[0]) / l * 11.6]; DECKS[1].r = [[a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]]]; DECKS[1].open = [0, 2]; }
for (const d of DECKS) { const X = d.r.map(p => p[0]), Y = d.r.map(p => p[1]); d.box = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; }
const deckAt = (x, y, m = 0) => DECKS.find(d => x > d.box[0] - m && x < d.box[2] + m && y > d.box[1] - m && y < d.box[3] + m && (m || inside(x, y, d.r))), stairAt = (x, y) => x > -295 && x < -278 && stair.find(s => inside(x, y, s.r));
export const onDeck = (x, y) => near(x, y) && !!deckAt(x, y), onBridge = (x, y) => x > -640 && x < -245 && y > -815 && y < -650 && !!(deckAt(x, y) || stairAt(x, y));
export const atFoot = (x, y) => x > -296 && x < -285 && y > -745 && y < -695 && stair.some(s => inside(x, y, s.foot));
// where whoever comes along is on the street's level: the ground around the bridges' ends, and the foot of a stair
export const comingUp = (x, y) => x > -650 && x < -235 && y > -825 && y < -640 && (atFoot(x, y) || !inCut(x, y) && !!deckAt(x, y, 14));
export const deckHeight = (x, y) => { if (deckAt(x, y)) return 0; const s = stairAt(x, y); if (!s) return 0; const u = (x - s.a[0]) * s.d[0] + (y - s.a[1]) * s.d[1]; return Math.min(0, (FLOOR + PLAT) * Math.max(0, Math.min(1, u / s.l))); };
// how far to the railings, inside positive. The gaps at the stairs and the ends of the bridges are open
const rails = []; for (const d of DECKS) d.r.forEach((a, i) => { if (d.open.includes(i)) return; const b = d.r[(i + 1) % d.r.length]; let cut = [[a, b]]; if (d === DECKS[0]) for (const s of stair) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (s.a[0] - a[0]) * e[0] + (s.a[1] - a[1]) * e[1]; if (seg(...s.a, a, b) < 1 && u > 0 && u < l) cut = cut.flatMap(([p, q]) => { const at = t => [a[0] + e[0] * t, a[1] + e[1] * t], t0 = (p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1], t1 = (q[0] - a[0]) * e[0] + (q[1] - a[1]) * e[1]; return u - STAIR > t0 && u + STAIR < t1 ? [[p, at(u - STAIR)], [at(u + STAIR), q]] : u + STAIR >= t1 && u - STAIR < t1 ? [[p, at(u - STAIR)]] : u - STAIR <= t0 && u + STAIR > t0 ? [[at(u + STAIR), q]] : [[p, q]]; }); } rails.push(...cut); });
export const railings = rails.slice();
for (const s of stair) rails.push([s.at(0, -STAIR), s.at(s.l + .5, -STAIR)], [s.at(0, STAIR), s.at(s.l + .5, STAIR)]);
export const deckDist = (x, y) => { let d = 1e9; for (const [a, b] of rails) d = Math.min(d, seg(x, y, a, b)); return onBridge(x, y) ? d : -d; };

// raised track: banks one cannot drive through, and the bridges one can drive under
export const SPUR = [[147.1, -588], [156.1, -589.7], [165.8, -591.6], [179.2, -595.5], [190.6, -599.6], [204.1, -605.5], [218.3, -613.8], [230.9, -621.9], [255.5, -638.1], [267.4, -646.8], [277.2, -655.8], [288.1, -666.6], [296.6, -676.9], [306.1, -689.7], [312.2, -699.7], [319.2, -713.3], [325, -726.8], [328.7, -736.4], [332.5, -755], [335, -780], [334.5, -801], [331, -830], [326, -850], [318, -872]], SPUREND = 18; // points up to SPUREND are a bridge
export const SPAN = [158, 196]; // the bridge over Spanien, between these x: where nothing is blocked in the map
// one deck for all tracks, as the map has it: south-west, north-west, north-east, south-east. The bank ends at the lines across its ends
export const DECK = [[157, -569.7], [160.4, -553.1], [194.7, -543.1], [190.8, -558.9]], SPURHALF = 3.7;
const past = (a, b, x, y) => (b[1] - a[1]) * (x - a[0]) - (b[0] - a[0]) * (y - a[1]) > 0;
export const inSpan = (x, y) => y > -580 && past(DECK[0], DECK[1], x, y) && past(DECK[2], DECK[3], x, y);
// what is built by hand here: everything whose middle lies inside this outline
export const BLOCK = [[-265.5, -652], [-190, -628], [-170, -620], [-134, -612], [-134, -594], [-115.5, -589.5], [-107, -622], [-128, -628], [-139, -640], [-130, -693], [-148, -703], [-85, -698], [-68, -713], [-66, -732], [-98, -741], [-109, -800], [-143, -826], [-226, -848], [-228, -770], [-250, -768], [-256, -739], [-264.5, -667]];
// the top of a rail, .2 above the ballast; where the track comes back to the street it sinks into it
export const railTop = (x, y) => { const h = railAt(x, y); return h === null ? null : h + .2 * Math.min(1, Math.abs(h) / .6) + (x < -780 ? .12 * soft((-780 - x) / 32) : 0); };
// a point on a track that does not lie where the street is
export const apart = (x, y) => { const h = railAt(x, y); return h !== null && Math.abs(h) > .12; };
// Below the deck over Spanien: u metres from its western end, v 0 at the southern edge and 1 at the northern (more or less outside it)
const [dSW, dNW, dNE, dSE] = DECK, DECKW = Math.hypot(dSE[0] - dSW[0], dSE[1] - dSW[1]);
export const below = (u, v) => { const t = u / DECKW, a = [dSW[0] + (dSE[0] - dSW[0]) * t, dSW[1] + (dSE[1] - dSW[1]) * t], b = [dNW[0] + (dNE[0] - dNW[0]) * t, dNW[1] + (dNE[1] - dNW[1]) * t]; return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; };
// what stands there, [from, to, half its thickness]: the western end with its walls of steel piles, the wall beside the way for people, the one between the two ways for cars. Then the round columns. The map's grids, the traffic and src/railway.js all read this
export const WALLS = [[below(6.7, -.5), below(6.7, 1.95), .3], [below(10.7, .01), below(10.7, .99), .35], [below(19.575, .01), below(19.575, 1.12), .225]], COLUMNS = Array.from({ length: 6 }, (_, i) => below(28.75, .04 + .92 * i / 5));
// the grass beside the bridge's western end rises from the street's side to the piles: nobody drives or walks in there. Only the map builder needs these
export const SLOPES = [[-.5, -.02], [1.02, 1.95]].flatMap(([a, b]) => Array.from({ length: 13 }, (_, i) => [below(.4 + i * .5, a), below(.4 + i * .5, b), .35]));
// the freight track's own bridge stands on pairs, this far along it and to either side
export const PAIRS = { s: [14.6, 34.3], o: 1.45 }; for (const s of PAIRS.s) { let l = s, i = 1; for (; i < SPUR.length; i++) { const d = Math.hypot(SPUR[i][0] - SPUR[i - 1][0], SPUR[i][1] - SPUR[i - 1][1]); if (l <= d) { const [a, b] = [SPUR[i - 1], SPUR[i]], x = (b[0] - a[0]) / d, y = (b[1] - a[1]) / d; for (const o of [-PAIRS.o, PAIRS.o]) COLUMNS.push([a[0] + x * l - y * o, a[1] + y * l + x * o]); break; } l -= d; } }
