// What one sees through the windows of cars and buses: seats, people, a steering wheel, poles and lamps, none of which exist.
// The body's shader follows the line of sight in through the pane and walks along it until it meets something. x forward, y up, z right, as in cars.js.
// Only panes near by cost anything, and nothing on Low. The bus is after one photo from the user: dark seats with a red pattern, yellow poles. Who sits where, and what they wear, is by rule.
import { Vector4 } from 'three';
import { W } from './weather.js';
export const CABIN = { on: { value: 1 } }; // "Rooms behind windows" in the graphics panel
// seats: where the front seats stand, how high one sits, and where the rear ones are (0: none). room: the inside of the car, from the tail to the windscreen, up to the roof and out to the side
export const cabinUniforms = t => { const [a = .9, b = 0] = t.ws || [], x = b - .3, hip = Math.min((t.H || 1.5) - .88, (t.belt || .95) - .3); return { cabinOn: CABIN.on, skyTop: W.wTop, skyLow: W.wLow, crew: { value: 1 } /* 0: nobody at the wheel */, seats: { value: new Vector4(x, hip, t.van ? 0 : x - .82, a - .1) }, cabinBox: { value: t.bus ? new Vector4(-5.75, 5.85, 2.52, 1.2) : new Vector4(t.van ? x - .45 : (t.rw?.[0] ?? -1.9) + .1, a + .05, (t.H || 1.5) - .06, t.W / 2 - .13) } }; };
export const EYE = `{ mat4 M = modelMatrix;
#ifdef USE_INSTANCING
M = modelMatrix * instanceMatrix;
#endif
vEye = (cameraPosition - M[3].xyz) * mat3(M); // the camera, as the car sees it
vSeed = 5.;
#ifdef USE_INSTANCING_COLOR
vSeed = floor(dot(vColor.rgb, vec3(37., 61., 83.)) + .5);
#endif
if (isBus) vSeed += floor(vExtra.y + .5) * 7.; }`; // a bus's sign tells one from the other. On an ambulance or a police car the same number is the lamp that is lit: with it the people changed at every flash
export const INTERIOR = `
vec4 gBody; vec3 gFace; // the last figure: its own numbers, and where on its head
float some(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float block(vec3 p, vec3 h, float r) { vec3 q = abs(p) - h; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float limb(vec3 p, vec3 a, vec3 b, float r0, float r1) { vec3 q = p - a, d = b - a; float t = clamp(dot(q, d) / dot(d, d), 0., 1.); return length(q - d * t) - mix(r0, r1, t); }
float egg(vec3 p, vec3 r) { float k = length(p / r); return k < .01 ? -r.z : k * (k - 1.) / length(p / (r * r)); }
// somebody, from the hips: p.x forward, p.y up. pose 0 sits, 1 drives, 2 stands. Returns how far it is, and 2 top, 6 trousers, 3 skin, 7 hair
vec2 figure(vec3 p, float who, float pose) {
  float low = pose > 1.5 ? -.9 : -.42, far1 = length(vec3(p.x - (pose > 1.5 ? 0. : .14), p.y - clamp(p.y, low + .3, .45), p.z)) - .42; if (far1 > .1) return vec2(far1, 0.);
  vec4 h = vec4(who, fract(who * 17.3), fract(who * 41.7), fract(who * 93.1)); float s = .92 + .13 * h.y; p /= s; p.xz += vec2(.03, .05 * (h.z - .5)) * smoothstep(0., .5, p.y); // nobody sits quite straight
  vec3 m = vec3(p.xy, abs(p.z)); float broad = mix(.94, 1.12, h.w), lift = p.z > 0. ? h.z : h.w;
  float body = limb(vec3(p.x * 1.12, p.y, p.z * .74 / broad), vec3(-.02, .05, 0.), vec3(-.035, .37, 0.), .125, .128); body = melt(body, limb(m, vec3(-.04, .46, .02), vec3(-.045, .425, .15 * broad), .055, .062), .09);
  vec3 elbow, hand; if (pose > .5 && pose < 1.5) { elbow = vec3(.12, .2, .23); hand = vec3(.37, .33, .15); } else if (pose > 1.5) { elbow = vec3(-.03, .14, .24); hand = vec3(.1, -.08, .22); if (p.z > 0. && h.y > .4) { elbow = vec3(.12, .42, .27); hand = vec3(.2, .66, .2); } } else { elbow = vec3(.02, .15, .23); hand = lift > .72 ? vec3(.27, .3, .07) : vec3(.25, .1, .07); }
  body = melt(body, limb(m, vec3(-.045, .42, .17 * broad), elbow, .055, .045), .04); body = melt(body, limb(m, elbow, hand, .045, .032), .025);
  vec3 knee = pose > 1.5 ? vec3(.02, -.44, .1) : vec3(.42, .05, .11), foot = pose > 1.5 ? vec3(-.02 + .08 * sign(p.z) * h.x, -.86, .1) : vec3(.44, -.36, .11); float legs = melt(limb(m, vec3(0., .02, .085), knee, .088, .062), limb(m, knee, foot, .06, .045), .03);
  float turn = (h.z - .5) * (pose > .5 && pose < 1.5 ? .3 : 1.5), nod = (h.w - .35) * .35, ct = cos(turn), st = sin(turn); vec3 f = p - vec3(.0, .665, 0.); f = vec3(ct * f.x + st * f.z, f.y, ct * f.z - st * f.x); f = vec3(f.x * cos(nod) - f.y * sin(nod), f.y * cos(nod) + f.x * sin(nod), f.z);
  float skin = egg(f, vec3(.092, .112, .074)); skin = melt(skin, length((f - vec3(.032, -.066, 0.)) * vec3(1., 1., 1.1)) - .047, .05); skin = melt(skin, limb(f, vec3(.088, .012, 0.), vec3(.103, -.022, 0.), .006, .013), .02); skin = melt(skin, length(vec3(f.xy - vec2(-.004, -.012), abs(f.z) - .074)) - .015, .01); skin = melt(skin, limb(p, vec3(-.035, .44, 0.), vec3(-.012, .6, 0.), .054, .048), .03); skin = min(skin, length((m - hand - vec3(.03, .0, 0.)) * vec3(.8, 1., 1.2)) - .036);
  float hair = max(egg(f - vec3(-.014, .022, 0.), vec3(.104, .112 + .012 * h.y, .087)), .78 * f.x - .62 * f.y - .006 - .012 * h.w + .007 * sin(f.z * 75. + h.y * 9.)); if (h.y > .48) hair = melt(hair, limb(vec3(f.xy, f.z * .8), vec3(-.05, .02, 0.), vec3(-.075, -.17 * h.w - .05, 0.), .07, .04), .04); if (h.x * 7. - floor(h.x * 7.) < .07) hair = 9.;
  vec2 r = vec2(body, 2.); if (legs < r.x) r = vec2(legs, 6.); if (skin < r.x) r = vec2(skin, 3.); if (hair < r.x) r = vec2(hair, 7.); if (r.x < .02) { gBody = h; gFace = f; } return r * vec2(s * .9, 1.);
}
vec2 nearer(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
// how far it is to the nearest thing in a bus, and which: 1 seat, 4 pole, 5 dark things, and those of a figure. Rows of .78 m, two seats on either side
vec2 inBus(vec3 p, float seed, float full) {
  float k = floor(p.x / .78), u = p.x - (k + .5) * .78, row = (k + .5) * .78, side = sign(p.z), az = abs(p.z), j = step(.67, az), v = az - mix(.45, .88, j), y = p.y - .4 - step(row, -2.) * .22; vec2 r = vec2(.45 - abs(u), 0.); // no further than into the next row
  bool driver = row > 4.2 && row < 5. && side < 0., seat = driver || (row > -5.4 && row < 3.8 && !(abs(row - .8) < .9) && !(side > 0. && abs(row + 4.2) < .85)); if (driver) v = az - .62; float who = some(vec3(k, side * (j + 1.), seed));
  if (seat) { r = nearer(r, vec2(min(block(vec3(u + .27 + (y - .5) * .13, y - .72, v), vec3(.015, .31, .15), .04), block(vec3(u + .04, y - .41, v), vec3(.17, .02, .15), .045)), 1.)); if (full > .5 && (driver || who < .46)) r = nearer(r, figure(vec3(u + .1, y - .53, v * side), fract(who * 53.7), driver ? 1. : 0.)); }
  else if (full > .5 && row < 4. && some(vec3(k, side, seed + 7.)) < .5) r = nearer(r, figure(vec3((u + .05) * (who < .5 ? 1. : -1.), y - .95, p.z - side * .5), fract(who * 53.7), 2.));
  if (row < 4.2 && mod(k + step(0., u), 2.) < .5) r = nearer(r, vec2(length(vec2(abs(u) - .39, az - .27)) - .017, 4.));
  if (row > 4.2) r = nearer(r, vec2(block(p - vec3(5.62, .7, 0.), vec3(.2, .42, 1.1), .06), 5.));
  return r;
}
vec2 inCar(vec3 p, float seed, float full) {
  vec3 q = vec3(p.x - seats.x, p.y - seats.y, abs(p.z) - .36), w = vec3(q.x + .23 + q.y * .22, q.y, q.z); float side = sign(p.z);
  vec2 r = vec2(min(min(block(w - vec3(0., .23, 0.), vec3(.035, .24, .16), .05), block(w - vec3(.03, .62, 0.), vec3(.02, .055, .09), .04)), block(q - vec3(.05, -.13, 0.), vec3(.2, .03, .18), .05)), 5.);
  if (seats.z != 0.) { vec3 b = vec3(p.x - seats.z, q.yz); vec3 c = vec3(b.x + .2 + b.y * .25, b.yz); r = nearer(r, vec2(min(min(block(vec3(c.x, c.y - .2, p.z), vec3(.03, .22, .56), .05), block(c - vec3(.02, .52, 0.), vec3(.02, .04, .09), .035)), block(vec3(b.x - .05, b.y + .13, p.z), vec3(.2, .03, .56), .05)), 5.)); float back = some(vec3(side, 3., seed)); if (full > .5 && back < .2) r = nearer(r, figure(vec3(b.xy, b.z * side), back * 5., 0.)); }
  float who = some(vec3(side, 1., seed)); if (full > .5 && (side < 0. || who < .38)) r = nearer(r, figure(vec3(q.xy, q.z * side), fract(who * 53.7), side < 0. ? 1. : 0.));
  if (side < 0.) { vec3 c = q - vec3(.41, .33, 0.); c.xy = vec2(c.x * .9 + c.y * .436, c.y * .9 - c.x * .436); r = nearer(r, vec2(min(length(vec2(length(c.yz) - .175, c.x)) - .014, block(c, vec3(.004, .02, .16), .012)), 5.)); }
  return nearer(r, vec2(block(p - vec3(seats.w, belt - .1, 0.), vec3(.16, .07, cabinBox.w - .1), .06), 5.));
}
// p: where on the pane, full: somebody is in it, lights: the lamps in the ceiling are lit, night: how dark it is out there
vec3 inside(vec3 p, float seed, float full, float lights, float night) {
  vec3 d = normalize(p - vEye), at = p + d * .015, lo = vec3(cabinBox.x, isBus ? .38 : .3, -cabinBox.w), hi = cabinBox.yzw, sky = mix(skyLow, skyTop, .4), day = sky * mix(isBus ? .62 : .8, .5, night), lamp = isBus ? vec3(1., .93, .8) * lights * mix(.05, .8, night) : vec3(.085, .066, .045) * night;
  vec3 far3 = (mix(lo, hi, step(0., d)) - at) / (d + step(abs(d), vec3(1e-5)) * 1e-4), bent = vec3(0.); float end = max(0., min(far3.x, min(far3.y, far3.z))), t = 0., what = 0., probe = 0.; vec3 q = at;
  for (int i = 0; i < 44; i++) { // to the first thing, then four looks round it for the way its surface faces: one loop, so that the driver has little to compile
    vec3 e = probe < .5 ? vec3(0.) : probe < 1.5 ? vec3(1., -1., -1.) : probe < 2.5 ? vec3(-1., -1., 1.) : probe < 3.5 ? vec3(-1., 1., -1.) : vec3(1.), s = at + d * t + e * .004; vec2 h = isBus ? inBus(s, seed, full) : inCar(s, seed, full);
    if (probe > .5) { bent += e * h.x; probe += 1.; if (probe > 4.5) break; } else if (h.x < .004 && h.y > .5) { what = h.y; probe = 1.; } else { t += max(h.x * .86, .008); if (t > end || i > 38) break; } }
  vec4 me = gBody; vec3 f = gFace, c; q = at + d * min(t, end);
  if (what > .5) { vec3 n = normalize(bent + 1e-6); float y = q.y, fold = .9 + .1 * sin(q.y * 34. + sin(q.x * 23. + me.x * 9.) * 1.7 + sin(q.z * 19.) * 1.4);
    if (what < 1.5) c = mix(vec3(.035, .04, .06), vec3(.36, .06, .085), step(.76, some(floor(vec3(q.x * 1.2, q.y * 42., q.z * 42.)))) * .6);
    else if (what < 2.5) { c = me.z < .22 ? vec3(.05, .055, .07) : me.z < .4 ? vec3(.10, .13, .19) : me.z < .52 ? vec3(.30, .29, .27) : me.z < .64 ? vec3(.12, .15, .10) : me.z < .74 ? vec3(.33, .09, .08) : me.z < .86 ? vec3(.17, .25, .33) : vec3(.42, .34, .23); c *= fold * (.8 + .4 * me.x); if (me.w > .7) c *= .72 + .5 * step(.5, fract(q.y * 13.)); }
    else if (what < 3.5) { c = mix(vec3(.56, .36, .26), vec3(.24, .13, .085), me.w > .86 ? 1. : me.w * .3); float az = abs(f.z); if (f.x > .03) { c *= 1. - .62 * smoothstep(.013, .005, length(vec2((az - .031) * .75, f.y - .012))) - .3 * smoothstep(.006, .002, abs(f.y - .033)) * step(abs(az - .031), .018); c = mix(c, vec3(.42, .16, .14), .55 * smoothstep(.007, .002, abs(f.y + .062)) * step(az, .024)); } }
    else if (what < 4.5) c = vec3(.75, .5, .02);
    else if (what < 5.5) c = isBus ? vec3(.03) : vec3(.045, .046, .05) * (.85 + .3 * some(floor(q * 90.)));
    else if (what < 6.5) c = mix(vec3(.05, .07, .12), vec3(.10, .09, .085), step(.5, me.y)) * fold;
    else c = (me.y < .3 ? vec3(.035, .025, .02) : me.y < .6 ? vec3(.13, .075, .04) : me.y < .91 ? vec3(.33, .23, .12) : vec3(.36, .35, .34)) * (.86 + .16 * some(floor(vec3(f.x * 60., f.y * 14., f.z * 160.))) + .25 * max(0., f.y - .04) * 6.);
    float rim = max(0., 1. + dot(n, d)); c = c * (lamp * (.45 + .6 * n.y) + day * (.42 + .3 * n.y + .55 * abs(n.z) + (isBus ? 0. : .35 * max(n.x, 0.)))) * (1. - .35 * rim * rim);
  } else if (end == far3.y) c = d.y < 0. ? vec3(.05, .05, .054) * (.8 + .4 * some(floor(q * 60.))) * (lamp * .7 + day) : isBus ? vec3(.42, .42, .4) * (lamp * .45 + day * .5) + step(abs(abs(q.z) - .62), .07) * step(.06, fract(q.x / 1.3)) * vec3(1., .94, .82) * lights * mix(.35, 1.2, night) : vec3(.3, .29, .27) * day * .35; // floor or ceiling, in a bus with two rows of lamps
  else { // the other side: through its windows one sees out again. The sheet knows where they are
    bool flank = end == far3.z; vec2 tot = vec2(span.x + span.z, 3. * span.y), s = flank ? (q.z > 0. ? vec2(q.x + span.x * .5, span.y - q.y) : vec2(span.x * .5 - q.x, 2. * span.y - q.y)) : q.x > 0. ? vec2(span.x + span.z * .5 - q.z, span.y - q.y) : vec2(span.x + span.z * .5 + q.z, 2. * span.y - q.y);
    float glass = smoothstep(.8, .95, textureLod(sheetM, vec2(s.x / tot.x, 1. - s.y / tot.y), 0.).g) * (isBus ? 1. : step(belt, q.y)); vec3 beyond = mix(mix(vec3(.16, .15, .14), vec3(.34, .31, .28), smoothstep(-.12, .02, d.y)) * sky, sky, smoothstep(.12, .3, d.y)) * .62;
    c = mix(isBus ? vec3(.09, .09, .095) * (lamp * .6 + day * .4) * (q.y > 1.1 ? .3 : .45 + .5 * q.y) : vec3(.05) * day, beyond, glass); }
  return c;
}`;
