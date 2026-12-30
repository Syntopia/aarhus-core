// What a movable thing weighs (kg) and the simple shapes that stand for it in the physics: box = half sizes and middle, cyl and cone = half height, radius and middle.
// Metres, y up, from the middle of its foot. Weights are judged. What stands on the ground must be 10 cm thick or more, or it sinks in a little.
const table = [[5, 'cyl', .015, .34, 0, .735, 0], [1.5, 'cyl', .35, .035, 0, .37, 0], [9, 'cyl', .05, .21, 0, .051, 0]];
// a car: body and cabin, and a ball at each wheel that skids over kerbs. t: its measures in cars.js
export const carShape = (t, mass) => { const low = t.r * .7, mid = t.big ? t.H - .3 : t.belt, w = t.W / 2 - .03; return [[mass * .8, 'box', t.L / 2 - .04, (mid - low) / 2, w, 0, (mid + low) / 2, 0], ...t.big ? [] : [[mass * .06, 'box', t.L * (t.van ? .4 : .26), (t.H - mid) / 2, w - .14, -t.L * (t.van ? .08 : .07), (t.H + mid) / 2, 0]], ...[t.f, t.b].flatMap(x => [1, -1].map(s => [mass * .035, 'ball', t.r, x, t.r, s * (w - .1)]))]; };
export const WEIGHTS = { small: 1000, hatch: 1250, estate: 1450, saloon: 1550, suv: 1700, van: 2000, ambu: 2900, poli: 1850, bus: 11000, fire: 13500, ladder: 15000 };
// half length and half width on the ground, to tell when somebody is about to touch it
export const FEET = { bike: [.9, .3], rider: [.9, .35], walker: [.3, .3], table: [.35, .35], parasol: [.35, .35], folding: [.37, .32], chair: [.24, .22], picnic: [.92, .72], bin: [.27, .27], board: [.32, .22], tub: [.24, .24], heater: [.26, .26], closed: [.42, .42], bench: [.92, .34], sign: [.05, .05], stop: [.06, .2], bollard: [.1, .1], name: [.55, .05], planter: [.75, .4] };
// Do two rectangles touch? [x, y, heading, half length, half width]; dx, dy from the first to the second
export const apart = (a, b, dx, dy, gap = .04) => { for (const h of [a[2], a[2] + 1.5708, b[2], b[2] + 1.5708]) { const c = Math.cos(h), s = Math.sin(h), r = o => Math.abs(Math.cos(o[2]) * c + Math.sin(o[2]) * s) * o[3] + Math.abs(Math.cos(o[2]) * s - Math.sin(o[2]) * c) * o[4]; if (Math.abs(dx * c + dy * s) > r(a) + r(b) + gap) return true; } return false; };
// a tree of this height, in steps of half a metre ('tree:8.5'): a trunk, and a crown that is mostly air
export const treeShape = name => { const h = +name.split(':')[1], m = 200 * (h / 8) ** 2.4; return [[m * .75, 'cyl', h * .45, Math.max(.06, h / 72), 0, h * .455, 0], [m * .25, 'ball', h * .16, 0, h * .66, 0]]; };
export const SHAPES = {
  walker: [[40, 'box', .13, .4, .21, 0, 1.33, 0], [32, 'box', .12, .43, .17, 0, .48, 0]],
  bench: [[20, 'box', .9, .03, .24, 0, .45, 0], [10, 'box', .9, .13, .03, 0, .7, -.28], [6, 'box', .05, .22, .22, .75, .221, 0], [6, 'box', .05, .22, .22, -.75, .221, 0]],
  sign: [[9, 'cyl', 1.37, .05, 0, 1.38, 0], [3, 'box', .03, .33, .34, 0, 2.42, 0]], stop: [[14, 'cyl', 1.45, .06, 0, 1.46, 0], [4, 'box', .04, .3, .28, 0, 2.7, .2], [3, 'box', .04, .35, .21, 0, 1.45, .06]],
  bollard: [[24, 'cyl', .47, .09, 0, .48, 0]], name: [[10, 'box', .55, .18, .04, 0, .74, 0], [4, 'cyl', .47, .04, .5, .47, 0], [4, 'cyl', .47, .04, -.5, .47, 0]],
  bike: [[10, 'box', .84, .29, .03, 0, .35, 0], [2, 'box', .24, .06, .15, -.05, .062, 0], [1.5, 'box', .08, .03, .3, .12, 1.08, 0], [1.5, 'box', .14, .03, .07, -.33, .92, 0]], // stands on its stand
  rider: [[45, 'box', .15, .42, .2, -.28, 1.3, 0], [30, 'box', .22, .3, .16, -.08, .62, 0]], // as one sits on a bike
  table, folding: [[4, 'box', .36, .013, .31, 0, .73, 0], [4, 'box', .28, .355, .24, 0, .36, 0]],
  parasol: [...table, [2.5, 'cyl', 1, .03, 0, 1.75, 0], [1.5, 'cone', .25, 1.4, 0, 2.55, 0]],
  chair: [[3.2, 'box', .2, .23, .2, 0, .235, 0], [1.2, 'box', .025, .2, .2, .21, .68, 0]], // its back towards +x
  picnic: [[18, 'box', .9, .02, .36, 0, .74, 0], [7, 'box', .9, .02, .12, 0, .45, .68], [7, 'box', .9, .02, .12, 0, .45, -.68], [8, 'box', .04, .215, .7, .7, .22, 0], [8, 'box', .04, .215, .7, -.7, .22, 0]],
  bin: [[17, 'cyl', .515, .25, 0, .516, 0]], board: [[6, 'box', .31, .2, .2, 0, .201, 0], [3, 'box', .3, .32, .09, 0, .73, 0]], tub: [[14, 'cyl', .21, .21, 0, .211, 0], [1, 'cyl', .17, .22, 0, .6, 0]],
  // what breaks off when a car runs into it (posts.js)
  rack: [[2.5, 'box', .02, .36, .02, -.2, .36, .24], [2.5, 'box', .02, .36, .02, .35, .36, .24], [2, 'box', .295, .02, .02, .075, .72, .24]],
  lamp: [[62, 'cyl', 2.6, .07, 0, 2.62, 0], [9, 'cyl', .16, .3, 0, 5.2, 0]], light: [[34, 'cyl', 1.75, .06, 0, 1.77, 0], [14, 'box', .1, .46, .15, .02, 3, 0]], man: [[25, 'cyl', 1.37, .055, 0, 1.39, 0], [8, 'box', .09, .3, .14, .02, 2.42, 0]],
  hut: [[90, 'box', .82, .06, 2, .1, 2.42, 0], [120, 'box', .06, 1.15, 1.9, -.6, 1.2, 0], [45, 'box', .6, 1, .05, .02, 1.33, -1.85], [55, 'box', .62, .95, .06, .02, 1.3, 1.85]], shed: [[180, 'box', 1.25, .97, .95, 0, .98, 0], [50, 'box', 1.35, .15, .7, 0, 2.15, 0]], planter: [[380, 'box', .75, .3, .4, 0, .301, 0]],
  heater: [[16, 'cyl', .425, .23, 0, .426, 0], [2, 'cyl', .55, .04, 0, 1.4, 0], [2, 'cyl', .07, .4, 0, 2.2, 0]], closed: [[26, 'cyl', .1, .41, 0, .101, 0], [2, 'cyl', .33, .03, 0, .43, 0], [6, 'cyl', 1.35, .2, 0, 2.1, 0]],
};
