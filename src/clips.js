// The Tour (key O): short clips with a cut between them, some flown, some driven, some walked, and at the end the town in figures (ending.js).
// The user directs it: they name a place and show where a clip begins or ends, and the rest is filled in here. Salling Rooftop and Domkirken are after their pictures; the other clips are our own.
// While one clip runs, the houses, shapes and tiles of the next are fetched (`next`, followed in main.js). Between them the picture is black until the new place stands there.
import * as THREE from 'three';
import { clamp, curve, noise, panel, smooth, soft } from './tour.js';
import { inward, toChurch, toTown as inChurch } from './church.js';
import { HALLS } from './halls.js';
import { DOME as DOMEN, RING, RINGZ, toTown as inHall } from './aros-plan.js';
import { DECK, DLG, DOME, toTown as onBridge } from './sydhavn-plan.js';
import { toTown as onRoof } from './rooftop-plan.js';
import { ARCHED } from './marks/plan.js';
// Ringgadebroen: metres along the bridge, and across it (the yard of Volume Village lies on the minus side)
const arched = (u, v) => { const c = Math.cos(ARCHED.a), s = Math.sin(ARCHED.a); return [ARCHED.at[0] + c * u - s * v, ARCHED.at[1] + s * u + c * v]; };
const nave = (u, w, z, ...more) => [...inChurch(u, w), z, ...more], round = (a, r = 24.4) => [RING[0] + r * Math.cos(a), RING[1] + r * Math.sin(a)];
// how: fly   keys: [x, y, height, where to look, pace]. Where to look: a point [x, y, z], or [heading, tilt]. Pace: how fast here compared with the other keys; all of it is fitted to `secs`
//      drive path along the street, v from and to in m/s, lane: metres to the right of it, view as with key C, or film: where a camera stands that follows the car
//      stop: it brakes evenly and stands still after so many seconds. tram: { line, s, v } leads a tram along line 0 or 1 of tram.js from s metres on; lights: [x, y, phase] has green when the clip begins
//      walk  path, v, floor: its height where the map does not know it, look: a point, [turned from the way, tilt], or a list of [seconds, heading, tilt]
// ride: which car one drives, as in rides.js, with its colour, blue lights (call) or a bus's sign; without it the red hatchback
// bank: the camera leans into its turns, so far at most to the left and to the right. sky: [time, weather], time: 0 day, 1 evening, 2 night, 3 sunrise; weather: 0 overcast, 1 rain, 2 clear, 3 clear with wet roads. into: the room it goes into, through its door
// a still: seen from r metres away in the direction a (0 = east, a quarter turn = north), z above the ground there, looking at a point e above it. It drifts a little, so that it is no photo
const still = (name, on, a, r, z, e, sky, secs = 1.6, more) => ({ name, how: 'fly', secs, sky, on, keys: [[0, 1], [.05, .955]].map(([d, k]) => [on[0] + r * k * Math.cos(a + d), on[1] + r * k * Math.sin(a + d), z, [...on, e], 1]), ...more });
// the same in a room, in its own coordinates
const indoors = (name, room, at, from, to, sky, secs = 1.8, more) => { const t = at(...to), [x, y, z] = at(...from); return { name, how: 'fly', secs, sky, into: room, room: true, keys: [0, .05].map(k => [x + (t[0] - x) * k, y + (t[1] - y) * k, z + (t[2] - z) * k, t, 1]), ...more }; };
const spotIn = id => { const h = HALLS.find(h => h.id === id); return (u, w, z) => [...h.toTown(u, w), h.base + z]; }, inAros = (s, t, z) => [...inHall(s, t), z];
export const CLIPS = [
  // through the user's three pictures: in over Åen, past the corner with the poster, the clock and the name, and round until the cathedral stands behind the cafés
  { name: 'Magasin', how: 'fly', secs: 7.8, sky: [0, 3], keys: [[8.96, 62.66, 19, [2.558, -.266], 1], [-31.1, 76.1, 13, [1.857, -.087], .9], [-58.3, 74.4, 14.3, [.588, -.218], .8], [-76, 66.5, 16.5, [-35, 89.8, 8.6], .75]] },
  { name: 'Park Allé', how: 'drive', secs: 5.6, sky: [0, 3], path: [[-276, -540], [-274, -531], [-264, -493], [-256, -465], [-247, -432], [-228, -364]], lane: 2, v: [11, 16], view: 0, cars: [{ type: 'bus', path: [[-228, -364], [-247, -432], [-256, -465], [-264, -493], [-274, -531], [-276, -540]], lane: 2, from: 45, v: 8 }] },
  // from the user's first picture to the second: over the plaza and the stage, turning to the right all the way, with the roof always in sight
  { name: 'Salling Rooftop', how: 'fly', secs: 5.8, sky: [0, 3], keys: [[-28.3, -225, 30, [1.68, -.236], .7], [...onRoof(66, 10), 31.5, [1.0, -.36], 1.1], [...onRoof(50, -4), 32, [-.1, -.46], 1.1], [-51.2, -154.2, 30.4, [-1.231, -.453], .6]] },
  // from the user's picture over Store Torv, down to the west door, up the nave to the left, the right and the left of the chandeliers, and over the choir screen towards the altar
  { name: 'Domkirken', how: 'fly', secs: 8, sky: [0, 3], bank: [.16, .16], ease: 28, into: 'cathedral', keys: [[70.9, 149.45, 27, [-.405, -.478], .9], nave(-47, 6.6, 14, nave(4, 0, 3), 1.25), nave(-20, .3, 3.7, nave(12, 0, 2.6), 1.05), nave(-6, 0, 1.75, [inward, .02], .9), nave(3, 0, 1.6, [inward, .06], .75), nave(10, 1.2, 2.5, [inward + .02, .1], .65), nave(20, 2.4, 4.4, nave(40, -.6, 6), .62), nave(31, -2.4, 5, nave(52, .6, 6.2), .62), nave(43, .4, 5.6, nave(62, 1.4, 6.4), .62), nave(55, 2.8, 6.1, nave(80, .6, 6.2), .55), nave(66.5, 1.9, 5.5, nave(84, 0, 6), .3)] },
  // from the user's picture above Sydhavnsgade: down past Mindet, close over the five gables, and hard round to the left just before the tower, leaning into it
  { name: 'Mindet and De Fem Søstre', how: 'fly', secs: 8.4, sky: [0, 2], bank: [.55, .2], keys: [[412.2, -732.2, 93, [1.014, -.176], 75], [504, -606, 56, [...DLG.at(60, 8), 22], 85], [...DLG.at(14, 7), 26, [...DLG.at(90, 9), 32], 50], [...DLG.at(44, 7.5), 24.2, [...DLG.at(92, 14), 33], 34], [...DLG.at(63, 21), 27, [...DLG.at(84, 62), 31], 30], [...DLG.at(69, 48), 31, [...DLG.at(62, 130), 30], 34], [...DLG.at(63, 84), 35, [425, -268, 20], 44], [542, -366, 35.5, [425, -268, 16], 40], [507, -298, 34, [425, -268, 14], 34]] },
  // low over the lake in the park, up the slope between the trees and over the grass theatre to the glass gable of the Aula
  { name: 'Aarhus Universitet', how: 'fly', secs: 7, sky: [0, 2], keys: [[-312, 1500, 43, [-393, 1610, 57], 1], [-334, 1526, 45.5, [-394, 1614, 59], 1], [-356, 1550, 47.6, [-395, 1616, 60.5], .9], [-373, 1571, 51.5, [-397, 1622, 62], .6]] },
  // from the user's picture by the canal: a look to the right, and over to the street of the 1970s
  { name: 'Den Gamle By', how: 'walk', secs: 5.9, sky: [0, 3], path: [[-943, 262.4], [-938.5, 263.9], [-934.5, 265.9], [-930.5, 266.9], [-928, 266]], v: [.5, 3.3], look: [[0, 1.8, .02], [.5, 1.74, .02], [2.5, .12, .06], [3.6, -.12, .07], [5.9, -.86, .03]] },
  // from the user's picture over the platforms: down along the middle one, under Bruuns Bro beside the stairs, and in under the red arches
  { name: 'Aarhus H', how: 'fly', secs: 6, sky: [0, 2], keys: [[-451.7, -748.6, 13.5, [.248, -.089], 1], [-385, -738.8, 6, [-290, -714, -1.5], 1.2], [-325, -727, -1.6, [-262, -710, -2.6], 1.1], [-291, -717.9, -2.7, [-238, -703, -1.9], .8], [-281, -715.75, -2.7, [-232, -702, -1.6], .7], [-269.5, -712.9, -2.7, [-222, -699, -.9], .65], [-257, -709.8, -2.5, [-212, -696, 0], .6], [-236, -703.6, -1.9, [-196, -688, 1.6], .5], [-218, -698.2, -1.5, [-176, -677, 2.4], .4]] },
  { name: 'Experience typical Danish weather', how: 'drive', secs: 5.6, sky: [2, 1], path: [[29.1, -28.2], [39.6, -42.5], [51, -58.2], [74, -87.9], [97, -117.5], [115.3, -134], [163.9, -163.9]], lane: -.75, from: 6, v: [11, 14], empty: 35, view: 2 },
  { name: 'Your rainbow panorama', how: 'walk', secs: 5.4, sky: [1, 2], floor: RINGZ, ledge: 'ring', path: Array.from({ length: 12 }, (_, i) => round(-.46 + i * .07, 24.1)), v: 2.2, look: [-.32, -.05] },
  { name: 'Aarhus Stadion', how: 'fly', secs: 6.7, sky: [0, 2], on: [-680, -2688], keys: [[-744, -2724, 21, [-676, -2690, 5], 1], [-716, -2723, 12.5, [-664, -2688, 5.5], 1], [-683, -2716, 10.4, [-666, -2687, 7.6], .8]] },
  // from the user's picture: waiting in the rain at Nørreport beside a bus, while the tram crosses in front on its way north past Navitas; another bus waits on the far side
  { name: 'Letbanen at Navitas', how: 'drive', secs: 8.4, sky: [1, 1], path: [[363.2, 487.77], [405.48, 466.07], [422.71, 457.24]], from: 48, lane: -2.2, v: [9, 0], stop: 2, view: 0, empty: 50, tram: { line: 1, s: 2966, v: 11.3 }, lights: [433.06, 463.59, 1],
    cars: [{ type: 'bus', path: [[363.2, 487.77], [405.48, 466.07], [422.71, 457.24]], from: 62, lane: 2.3, v: 0, stop: 0 }, { type: 'bus', path: [[495.88, 473.39], [481.13, 471.04], [475.54, 470.52], [468.65, 470.34], [463.2, 470.74], [445.89, 472.88]], from: 22, lane: 2, v: 0, stop: 0 }, { type: 'estate', path: [[495.88, 473.39], [481.13, 471.04], [475.54, 470.52], [468.65, 470.34], [463.2, 470.74], [445.89, 472.88]], from: 24, lane: -2.2, v: 0, stop: 0 }] },
  { name: 'Den Uendelige Bro', how: 'fly', secs: 5.6, sky: [3, 2], keys: [[790, -3400, 5, [695, -3471, 1], 1.2], [745, -3432, 3.4, [695, -3471, 2], 1], [715, -3440, 9, [680, -3480, 1], .8]] },
  { name: 'Dokk1', how: 'fly', secs: 6.4, sky: [0, 2], keys: [[478, -381, 24, [2.25, -.05], 1], [530, -290, 22, [428, -262, 15], 1.1], [490, -178, 19, [425, -262, 15], 1.1], [400, -160, 20, [420, -262, 16], 1.1], [335, -225, 25, [430, -270, 15], .9]] },
  // from the user's picture: past the museum by night, in the rain; then its rooms, and the Dome
  { name: 'ARoS', how: 'drive', secs: 5, sky: [2, 1], path: [[-300, -307], [-325, -296], [-352, -281], [-393.8, -258.5], [-420, -243], [-445, -219], [-463, -194], [-479, -167], [-485, -152], [-487, -120], [-493, -91]], lane: 2, from: 5, v: [11, 30], view: 0 },
  indoors('Inside ARoS', 'aros', inAros, [19, 9, 6.5], [14, 26, 14], [0, 2], 3),
  indoors('Inside ARoS', 'aros', inAros, [18.6, 24.5, 5.6], [14.6, 24.8, 24], [0, 2], 3),
  // half round below the opening while the one colour glides into the other
  { name: 'The Dome at ARoS', how: 'fly', secs: 6, sky: [0, 2], into: 'aros', room: true, tone: 2.53, keys: [[-12, -9, 7, 5], [-3, -14.2, 2, 7.5], [8, -12, -5, 7]].map(([a, b, c, d]) => [...inAros(DOMEN.c[0] + a, DOMEN.c[1] + b, -2.8), inAros(DOMEN.c[0] + c, DOMEN.c[1] + d, 6.5), 1]) },
  { name: 'Lighthouse and Isbjerget', how: 'fly', secs: 6.6, sky: [1, 2], keys: [[1413.4, 891.8, 19.6, [1.514, .169], 1], [1440, 944, 20, [1.12, .2], 1], [1474, 996, 38, [1512, 1066, 66], 1], [1500, 1024, 64, [1514, 1068, 92], 1.1], [1556, 1050, 105, [1500, 1068, 118], 1.1], [1545, 1115, 148, [1380, 1010, 30], .9]] },
  // from the user's pictures: an ambulance on call over the canal, seen from high behind, then a bus out of the bus station by Sønder Allé at night
  { name: 'You can drive all cars', how: 'drive', secs: 5.6, sky: [0, 3], ride: { type: 'ambu', colour: '#e8ee12', call: true }, view: 3, path: [[739.04, 686.51], [711.06, 715.12], [679.55, 748.04], [660.95, 767.55], [626.54, 803.08], [608.46, 821.04], [589.73, 840.19], [576.73, 850.47], [562.31, 858.12]], from: 92, lane: -1.4, v: [14, 20], empty: 9, cars: [{ type: 'bus', path: [[552.33, 853.08], [578.16, 839.46], [591.52, 828.09], [612.78, 804.67], [646.56, 769.61], [673.02, 741.68], [698.65, 715.4]], lane: 1.5, from: 12, v: 9 }] },
  { name: 'You can drive all cars', how: 'drive', secs: 8.4, sky: [2, 3], ride: { type: 'bus', colour: '#f2b21b', sign: 2 }, view: 3, path: [[100, -454.6], [90, -451.3], [80.8, -448.3], [74.5, -446.6], [68.5, -447.4], [62.5, -450.6], [55, -451.8], [47.5, -449.6], [41.5, -445.6], [38.4, -439.6], [38.8, -432.5], [42.3, -421], [46, -410.2]], from: 13, lane: 0, v: [7, 6.2], empty: 9 }, // bay 15, where no bus is parked
  { name: '... but drive carefully!', how: 'drive', secs: 5.2, sky: [0, 3], wide: 10, path: [[-550.2, 1674], [-558.4, 1633], [-562.6, 1612]], lane: 0, v: [15, 22], view: 0, real: { keys: ['KeyW'], after: ['KeyS'], slow: [.17, .7] }, round: { r: 6.4, high: 1.5, from: 2.5, turn: .7 },
    cars: [{ type: 'poli', call: true, path: [[-516, 1651], [-540.3, 1641.8], [-556.5, 1635.3], [-572.8, 1628.6], [-625, 1605.7]], v: 9, secs: 9, meet: [-557.6, 1634.9] }, { type: 'ambu', call: true, path: [[-497, 1658], [-516, 1651], [-540.3, 1641.8], [-556.5, 1635.3]], from: 8, v: [14, 1] }] },
  { name: 'Kulbroen and TRÆ', how: 'walk', secs: 8.4, sky: [0, 2], floor: DECK, ledge: 'kulbro', path: [onBridge(88, -2.2), onBridge(80, -2.3)], v: .8, look: [[0, -2.2, .04], [1.6, -2, .03], [3.1, -1.8, 1.05], [4.1, -1.8, 1.05], [5.6, -1.9, -.42], [5.9, -1.9, -.42], [7.5, -.3, -.07], [8.4, -.3, -.07]] },
  // by night: along the red arches, over the traffic on the bridge between two masts, down over the yard, and round to look back at the house and the arches
  { name: 'Ringgadebroen and Volume Village', how: 'fly', secs: 8.4, sky: [2, 3], bank: [.1, .1], on: [-1424, -732], keys: [[...arched(22, 62), 14, [...arched(62, 0), 6], 1], [...arched(56, 36), 13, [...arched(92, 0), 6], 1], [...arched(85, 4), 20.5, [...arched(108, -40), 1], 1.1], [...arched(108, -44), 13, [...arched(118, -30), 2], 1], [...arched(112, -59), 5.6, [...arched(124, -30), 2.4], .8], [...arched(121, -60), 3.2, [...arched(118, -18), 3.4], .6], [...arched(127, -52.5), 3.2, [...arched(112, -8), 4], .5]] },
  still('Aarhus Teater', [230, -30], 2.07, 75, 5, 13, [1, 2]),
  still('Aarhus Brandstation', [-276, 585], -.62, 24, 3.4, 6.5, [0, 3], 2),
  still('Rådhuset', [-281, -383], 2.35, 92, 15, 30, [0, 2]),
  still('Badeanstalten Spanien', [208, -481], 2.6, 13, 2.2, 4.2, [2, 3], 2.4), // by night, for the neon over the doors
  still('Aarhus Street Food', [108, -512], 2.7, 34, 6, 3, [1, 3], 2),
  still('Vor Frue Kirke, Ryesgade', [-177, -500], -.16, 58, 22, 26, [3, 2]),
  still('Politigården', [214, -364], -.6, 24, 3, 9, [0, 1], 2),
  still('Musikhuset', [-530, -345], -.75, 120, 12, 9, [1, 2]),
  still('Vor Frue Kirke', [-140, 238], -1.1, 52, 14, 16, [3, 2], 2),
  still('ARoS and the Dome', [-470, -265], -.9, 150, 55, 22, [1, 2]),
  still('Navitas', [494, 285], -.38, 150, 12, 14, [3, 2]),
  still('Scandinavian Center', [-600, -392], -.95, 60, 3, 12, [1, 1], 2),
  still('AARhus', [1292, 775], -2.3, 190, 22, 30, [0, 2]),
  still('Salling Tårnet', [996, 902], -2.3, 36, 4, 8, [1, 2]),
  still('The greenhouses', [-880, 442], -2.36, 64, 11, 7, [0, 2]),
  still('Kampanilen', [1211, 886], 2.17, 66, 4, 33, [1, 2], 2),
  still('The post mill', [-864, 384], -1.9, 21, 3, 7, [0, 2]),
  still('Møntmestergården', [-915, 375], -2.6, 30, 3, 8, [0, 3]),
  still('Retten i Aarhus', [-414, -210], -2.3, 50, 5, 11, [1, 2], 2),
  still('The water tower on Randersvej', [-712, 3050], -1.0, 86, 5, 26, [0, 2]),
  still('Marselisborg Slot', [-287, -3136], 2.15, 46, 5, 8, [0, 2]),
  still('Ole Rømer Observatoriet', [-888, -3150], 3, 28, 3.4, 5, [3, 2], 2),
  still('Mindeparken', [63.1, -2916.8], -1.11, 46, 5, 3, [0, 2]),
  still('Marselisborg Havn', [540, -1900], -1, 170, 22, 4, [3, 2]),
  still('Jydsk Væddeløbsbane', [-862, -3004], 1.2, 62, 8, 7, [0, 2], 2),
  still('Varna Palæet', [538, -3476], -.31, 55, 6, 7, [3, 2]),
  still('Dyrehaven', [594, -3930], 1.6, 24, 2.4, 1, [0, 2]),
  still('Storcenter Nord', [-1159, 1492], -1.6, 75, 7, 9, [0, 2]),
  still('INCUBA Next', [-1280, 1815], -1.4, 125, 30, 32, [0, 2]),
  still('City Vest', [-4494, -172], -2.98, 95, 12, 7, [0, 2]),
  still('Bazar Vest', [-4580.3, 772.2], -1.4, 56, 5, 7, [0, 2]),
  still('Brabrand Sø', [-4720, -1170], .6, 130, 8, 1, [1, 2]),
  still('Domen on Pier 2', [...DOME.at], -1.93, 35, 2.3, 4.5, [2, 2]),
  indoors('Inside Rådhuset', 'raadhus', spotIn('raadhus'), [15.5, 0, 2.6], [18, -44, 6], [0, 2]),
  indoors('Inside Musikhuset', 'foyer', spotIn('foyer'), [6, 6, 2.2], [8, -30, 5], [0, 2]),
  // the end: slowly past Magasin, as in the middle of the first clip, with the name and the town in figures over it (ending.js)
  { name: 'Aarhus – Core Model', how: 'fly', secs: 8.5, sky: [0, 3], card: true, keys: [[-29, 75.7, 13.2, [1.86, -.09], 1], [-33.5, 76.2, 13.1, [1.77, -.1], 1], [-38, 76.5, 13, [1.67, -.11], 1]] },
];
const STEP = .02, DIP = .24, EYE = 1.68, LONGEST = 8, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// a clip as positions and directions at even steps of time, so that it can be tested without playing it
export function shoot(c) {
  const X = [], Y = [], Z = [], I = [], at = [0], n = Math.round(c.secs / STEP) + 1, P = c.keys ? c.keys.map(k => k.slice(0, 3)) : c.path.map(p => [...p, 0]), L = P.length, pace = i => c.keys ? c.keys[i][4] : 1;
  let t = 0; for (let i = 0; i < L - 1; i++) for (let k = 0; k < 200; k++) { const p = curve(P, i, k / 200), q = curve(P, i, (k + 1) / 200); X.push(p[0]); Y.push(p[1]); Z.push(p[2]); I.push(i + k / 200); at.push(t += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / (pace(i) + (pace(i + 1) - pace(i)) * soft(k / 200))); } const e = P[L - 1]; X.push(e[0]); Y.push(e[1]); Z.push(e[2]); I.push(L - 1);
  const [v0, v1] = [].concat(c.v ?? 0, c.v ?? 0), whole = v => c.stop !== undefined ? (c.from || 0) + v0 * (Math.min(v, c.stop) - (c.stop && Math.min(v, c.stop) ** 2 / c.stop / 2)) : (c.from || 0) + v0 * v + (v1 - v0) * v * v / c.secs / 2; // metres after v seconds
  const o = { x: [], y: [], z: [], i: [], n, length: c.secs }, along = []; /* the way the path itself runs, for what stands still */ let j = 0; for (let k = 0; k < n; k++) { const s = c.keys ? t * k / (n - 1) : Math.min(t, whole(k * STEP)); while (j < X.length - 2 && at[j + 1] < s) j++; const f = clamp((s - at[j]) / (at[j + 1] - at[j] || 1), 0, 1); for (const [a, b] of [[X, 'x'], [Y, 'y'], [Z, 'z'], [I, 'i']]) o[b].push(a[j] + (a[j + 1] - a[j]) * f); along.push(Math.atan2(Y[j + 1] - Y[j], X[j + 1] - X[j])); }
  const on = (a, k) => a[clamp(k, 0, a.length - 1)]; for (const a of c.keys ? ['x', 'y', 'z'] : ['x', 'y']) o[a] = smooth(o[a], 8); const straight = l => { for (let k = 1; k < l.length; k++) l[k] = l[k - 1] + wrap(l[k] - l[k - 1]); return l; };
  const way = smooth(straight(o.x.map((_, k) => { const dx = on(o.x, k + 2) - on(o.x, k - 2), dy = on(o.y, k + 2) - on(o.y, k - 2); return c.stop !== undefined && Math.hypot(dx, dy) < .02 ? along[k] : Math.atan2(dy, dx); })), 8); o.v = smooth(o.x.map((_, k) => Math.hypot(on(o.x, k + 1) - on(o.x, k - 1), on(o.y, k + 1) - on(o.y, k - 1), on(o.z, k + 1) - on(o.z, k - 1)) / STEP / (k && k < n - 1 ? 2 : 1)), 6);
  if (c.lane) o.x = o.x.map((x, k) => { o.y[k] -= Math.cos(way[k]) * c.lane; return x + Math.sin(way[k]) * c.lane; });
  const to = (l, k) => l.length === 3 ? [Math.atan2(l[1] - o.y[k], l[0] - o.x[k]), Math.atan2(l[2] - (c.keys ? o.z[k] : (c.floor || 0) + EYE), Math.hypot(l[0] - o.x[k], l[1] - o.y[k]))] : l;
  if (c.keys) { const h = [], tilt = []; for (let k = 0; k < n; k++) { const i = Math.min(L - 2, Math.floor(o.i[k])), w = soft(o.i[k] - i), a = to(c.keys[i][3], k), b = to(c.keys[i + 1][3], k); h.push(a[0] + wrap(b[0] - a[0]) * w); tilt.push(a[1] + (b[1] - a[1]) * w); } o.h = smooth(straight(h), 14); o.tilt = smooth(tilt, 14); }
  else if (Array.isArray(c.look?.[0])) { const l = c.look, h = straight(l.map(a => a[1])), at = k => { const t = k * STEP, i = Math.max(0, Math.min(l.length - 2, l.findLastIndex(a => a[0] <= t))); return [i, soft(clamp((t - l[i][0]) / (l[i + 1][0] - l[i][0]), 0, 1))]; }; o.h = smooth(o.x.map((_, k) => { const [i, w] = at(k); return h[i] + (h[i + 1] - h[i]) * w; }), 12); o.tilt = smooth(o.x.map((_, k) => { const [i, w] = at(k); return l[i][2] + (l[i + 1][2] - l[i][2]) * w; }), 12); }
  else { const l = c.look || [0, 0]; o.h = way.map((q, k) => l.length === 3 ? to(l, k)[0] : q + l[0]); o.tilt = way.map((_, k) => to(l, k)[1]); }
  { const l = o.x.map((_, k) => clamp((on(way, k + 1) - on(way, k - 1)) / STEP / 2 * o.v[k] / 9.8 * .9, -(c.bank?.[1] || 0), c.bank?.[0] || 0) * soft(clamp(k * STEP - 1.5, 0, 1))); if (c.ease) l.forEach((v, k) => { l[k] = v * soft(clamp((n - 1 - k) * STEP / 1.2, 0, 1)); }); o.lean = c.bank ? smooth(l, c.ease || 16) : l.fill(0); }
  o.way = way; o.turn = smooth(way.map((_, k) => (on(way, k + 1) - on(way, k - 1)) / STEP / 2), 8); return o;
}
// where a camera stands that follows the car: [x, y, height above the ground, or true height with a fifth value], and what it looks at
// others: the cars near by, for the one that goes round it
const lens = (c, o, T, me, hit, floor, others) => {
  if (hit >= 0 && c.round) { const { r, high, from, turn } = c.round, a = from + turn * (T - hit), ex = Math.cos(a) * r, ey = Math.sin(a) * r; /* a car that was hit may roll in front of the camera or into it: then the camera goes up and looks over it */ let up = 0; for (const b of others()) { const k = clamp(((b.x - me.x) * ex + (b.y - me.y) * ey) / r / r, .55, 1), d = Math.hypot(b.x - me.x - ex * k, b.y - me.y - ey * k); up = Math.max(up, 2.9 * soft(clamp((6.2 - d) / 3.4, 0, 1))); } return { eye: [me.x + ex, me.y + ey, floor(me.x, me.y) + high + up], see: [me.x, me.y, floor(me.x, me.y) + .7] }; }
  if (c.film) { const [x, y, z, sure] = c.film; return { eye: [x, y, sure ? z : floor(x, y) + z], see: [me.x, me.y, me.z + .8] }; }
  return null; };
// env: mode(name, view, car), sky(a), ready(x, y), clear(shot), stir(), build(id), state(id), enter(id, spot), leave(), floor(x, y), tread(dt), cars(list), others(), hit(); rail(list), lights(at): trams that are led, and green; card(on): the name and the figures at the end; begin and end(where it was left, or nothing): what is lent and given back
export function reel({ p, me, S, env, begin, end }) {
  const { box, name, help, dark, say } = panel(), calm = matchMedia('(prefers-reduced-motion: reduce)'), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), film = CLIPS.map(() => null), shot = i => film[i] ??= shoot(CLIPS[i]);
  let on = false, i = 0, want = -1, hit = -1, T = 0, black = -1, tick = 0, paused = false, inside = false; addEventListener('mousemove', () => { if (on) tick = Math.min(tick, 5); });
  const veil = v => { dark.style.transition = `opacity ${DIP}s linear`; dark.style.opacity = v; }, c = () => CLIPS[i], floor = env.floor, first = k => { const o = shot(k); return { x: o.x[0], y: o.y[0], z: CLIPS[k].keys ? o.z[0] : 2 }; };
  const put = dt => { const o = shot(i), k = clamp(T / STEP, 0, o.n - 1.001), j = Math.floor(k), f = k - j, g = a => a[j] + (a[j + 1] - a[j]) * f, v = paused ? 0 : g(o.v), x = g(o.x), y = g(o.y);
    if (c().how === 'drive') { if (c().real && black < 0) return; /* the game's own driving has the car */ Object.assign(p, { x, y }); const w = g(o.turn); Object.assign(me, { x, y, h: g(o.way), up: undefined, acc: dt > 0 ? (v - me.v) / dt : 0, v, side: 0, w: 0, yaw: w, gas: .5, over: null, steer: Math.atan(w * 2.6 / Math.max(3, v)), braking: false }); return; }
    const z = c().keys ? g(o.z) + (c().on ? env.floor(...c().on) : 0) : (c().floor ?? floor(x, y)) + EYE; Object.assign(p, { x, y, z, h: g(o.h), tilt: g(o.tilt), v, rush: c().how === 'fly', roll: g(o.lean), air: c().how === 'fly', up: undefined, vx: 0, vy: 0, vz: 0 }); if (c().how === 'walk' && !paused) env.tread(dt); };
  // a car that is to be hit: where it must be now, so that it stands in the way when mine gets there
  const meets = (q, o) => { q.when ??= o.x.reduce((b, x, k) => { const d = Math.hypot(x - q.meet[0], o.y[k] - q.meet[1]); return d < b[0] ? [d, k] : b; }, [1e9])[1] * STEP; return Math.max(0, q.when - (Math.hypot(me.x - q.meet[0], me.y - q.meet[1]) - 2.9) / Math.max(5, me.v)); };
  const cast = () => { env.cars((c().cars || []).map(q => { const o = q.shot ||= shoot({ how: 'drive', secs: c().secs, ...q }), /* once hit, one that was to meet the car rolls on from where it was until the physics has it: going by the clock instead, it was suddenly somewhere else */ at = !q.meet || black >= 0 ? T : hit < 0 ? q.now = meets(q, o) : (q.now ?? T) + Math.min(.4, T - hit), k = clamp(Math.round(at / STEP), 0, o.n - 1); return { type: q.type, call: q.call, x: o.x[k], y: o.y[k], h: o.way[k], v: black < 0 ? o.v[k] : 0, w: o.turn[k] }; })); env.rail(c().tram ? [{ line: c().tram.line, s: c().tram.s + c().tram.v * T, v: black < 0 && !paused ? c().tram.v : 0 }] : []); if (black >= 0 && c().lights) env.lights(c().lights); };
  const seat = k => { if (inside && !CLIPS[k].cut) { env.leave(); inside = false; } i = k; T = 0; hit = -1; black = 0; env.card(false); if (!c().cut) name.style.opacity = 0; env.mode(c().how, c().view ?? 0, c().ride); put(0); env.sky(c().sky); if (c().into) env.build(c().into); cast(); if (c().cut) { env.clear(shot(i), c()); black = -1; veil(0); } };
  // is one through the door in the picture about to be drawn? Judged by where one will be then: a picture too late shows the wall from behind
  let gone = 0; const within = () => { if (!c().into) return false; if (c().room) return true; const o = shot(i), k = clamp(Math.round((T + (paused || black >= 0 ? 0 : gone)) / STEP), 0, o.n - 1); return toChurch(o.x[k], o.y[k])[0] > .4; };
  const finish = where => { if (!on) return; if (inside) { env.leave(); where = null; } env.cars([]); env.rail([]); env.card(false); on = inside = false; want = -1; box.hidden = true; dark.style.transition = ''; dark.style.opacity = 0; document.body.classList.remove('touring', 'tourhelp'); p.roll = 0; p.rush = false; end(where, c().how); };
  return {
    clips: CLIPS, shot, get on() { return on; }, get paused() { return paused; }, get time() { return T; }, set time(t) { T = t; }, get clip() { return i; }, get black() { return black >= 0; }, get sky() { return c().sky; }, get next() { if (!on || i + 1 >= CLIPS.length) return null; return { ...first(i + 1), then: i + 2 < CLIPS.length ? first(i + 2) : null }; }, get film() { return lens(c(), shot(i), T, me, hit, floor, env.others); }, get wild() { return !!c().real; }, get real() { return black < 0 && !paused ? c().real : null; }, press: keys => c().real && (hit < 0 ? c().real.keys : c().real.after).some(k => keys.includes(k)) ? 1 : 0, get pace() { return hit < 0 || paused ? 1 : T - hit < .1 ? 1 : T - hit < c().real.slow[1] ? c().real.slow[0] : 1; }, get ledge() { return c().ledge || CLIPS[i + 1]?.ledge; }, get inward() { return !!c().into && !c().room && black < 0; },
    start(k = 0) { paused = false; tick = 0; if (!on) { on = true; begin(); } box.hidden = false; document.body.classList.add('touring'); say(false, 'clips'); dark.style.transition = 'none'; dark.style.opacity = 1; seat(k); },
    pause() { paused = !paused; say(paused, 'clips'); help.style.opacity = 1; tick = 0; },
    jump(d) { let k = d < 0 && T > 1.5 && !c().cut ? i : i + d; while (CLIPS[k]?.cut) k += d; want = clamp(k, 0, CLIPS.length - 1); dark.style.transition = 'none'; dark.style.opacity = 1; },
    free(stay) { finish(stay ? p : null); },
    // before each picture: the changes of place and scene
    turn() { if (want >= 0) { const k = want; want = -1; if (k >= CLIPS.length) return finish(null); seat(k); return; } const now = within(); if (now && !inside && (black < 0 || c().room && black > .1 && env.ready(p.x, p.y, c().into))) { inside = true; env.enter(c().into, { x: p.x, y: p.y, z: c().room ? p.z - EYE : .12, h: p.h, tilt: p.tilt }, c()); } else if (inside && !now) { inside = false; env.leave(); } },
    step(dt) {
      tick += dt; gone = dt; const h = paused || tick < 6; help.style.opacity = h ? 1 : 0; document.body.classList.toggle('tourhelp', h);
      if (black >= 0) { put(0); black += dt; env.clear(shot(i), c()); env.stir(); const { x, y } = first(i); cast(); if (black > .15 && (c().room ? inside : env.ready(x, y, c().into)) && env.painted()) { black = -1; veil(0); name.textContent = c().name; name.style.opacity = c().card ? 0 : 1; if (c().card) env.card(true); } else if (black > LONGEST) want = i + 1; /* it cannot be had: on to the next */ return; }
      if (!paused) T += dt; if (c().real && hit < 0 && env.hit()) { hit = T; env.cut(); } put(dt); cast(); if (T > c().secs - DIP && !paused && !CLIPS[i + 1]?.cut) veil(1); if (T >= c().secs) want = i + 1; for (const d of [1, 2, 3]) if (CLIPS[i + d]?.into) env.build(CLIPS[i + d].into);
    },
    // a hand that holds the camera, when it is not the car's own
    hold(camera, t) { const k = calm.matches ? 0 : S.camShake * (paused ? .5 : 1); e.set(noise(t * .5, 1) * .004 * k, noise(t * .43, 3) * .005 * k, (calm.matches ? 0 : p.roll) + noise(t * .37, 5) * .006 * k); camera.quaternion.multiply(q.setFromEuler(e)); },
  };
}
