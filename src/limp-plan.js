// A body that falls: eleven parts and the joints between them. Shared by the figures (people.js), the physics (physics-work.js) and what draws them (limp.js), so no three.js here.
// Axes of the figure: x forward, y up, z to its right. The pose somebody is hit in is where the parts start, all unturned; a part's turn is measured from there.
export const JOINTS = ['Pelvis', 'Spine1', 'Neck', 'Head', 'L UpperArm', 'L Forearm', 'L Hand', 'R UpperArm', 'R Forearm', 'R Hand', 'L Thigh', 'L Calf', 'L Foot', 'R Thigh', 'R Calf', 'R Foot'];
// name, from joint, to joint, thickness, weight, hangs on which part
export const PARTS = [['pelvis', 0, 1, .125, 14], ['chest', 1, 2, .14, 26, 0], ['head', 3, 3, .1, 5.5, 1], ['armL', 4, 5, .05, 2.4, 1], ['foreL', 5, 6, .042, 2, 3], ['armR', 7, 8, .05, 2.4, 1], ['foreR', 8, 9, .042, 2, 5], ['thighL', 10, 11, .075, 9, 0], ['shinL', 11, 12, .055, 4.5, 7], ['thighR', 13, 14, .075, 9, 0], ['shinR', 14, 15, .055, 4.5, 9]];
export const N = PARTS.length, WEIGHT = PARTS.reduce((s, p) => s + p[4], 0);
// which part a bone of the figure belongs to, by the nearest of its ancestors that has a name here
export const OWNER = { Pelvis: 0, Spine: 0, Spine1: 1, Spine2: 1, 'L Clavicle': 1, 'R Clavicle': 1, Neck: 2, Head: 2, 'L UpperArm': 3, 'L Forearm': 4, 'L Hand': 4, 'R UpperArm': 5, 'R Forearm': 6, 'R Hand': 6, 'L Thigh': 7, 'L Calf': 8, 'L Foot': 8, 'R Thigh': 9, 'R Calf': 10, 'R Foot': 10 };
// j: 16 joints as x, y, z in metres. Gives for each part its ends a and b, its middle c and the joint it hangs in (at)
export function bodyOf(j) {
  const at = i => [j[i * 3], j[i * 3 + 1], j[i * 3 + 2]], out = (a, b, l) => { const d = b.map((v, i) => v - a[i]), n = Math.hypot(...d) || 1; return b.map((v, i) => v + d[i] / n * l); };
  return PARTS.map(([name, p, q, r, m, up], k) => { let a = at(p), b = at(q); if (k === 2) { b = out(at(2), a, .15); a = out(at(2), a, .03); } else if (/^fore/.test(name)) b = out(a, b, .1); else if (/^shin/.test(name)) b = out(a, b, .04); return { a, b, c: a.map((v, i) => (v + b[i]) / 2), at: k === 2 ? at(2) : at(p), r, m, up }; });
}
