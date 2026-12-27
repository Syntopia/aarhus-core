// The sound of the city starts at the first key or click. Web Audio makes
// the engine, surfaces and weather. Small location sounds load on approach.
import { ambience } from './ambience.js';
import { SHOPS, ROOM } from './rooms.js';
import { slipSpeed } from './tyres.js';
import { samples } from './samples.js';
import { PACE } from './alarm.js';
import { asset } from './unpack.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), CATHEDRAL = [155, 111];

// which paving lies under each metre: 0 asphalt, 1 slabs, 2 sett, 3 cobbles, 4 grass, 5 loose ground
export function paving(city) {
  const [x0, y0, x1, y1] = city.frame, w = Math.ceil(x1 - x0), h = Math.ceil(y1 - y0), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, -x0, -y0);
  const fill = (polys, v) => { g.fillStyle = `rgb(${v * 40},0,0)`; for (const p of polys) { g.beginPath(); for (const r of p) { r.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); } g.fill('evenodd'); } }; for (const [k, v] of [['gravel', 5], ['sand', 5], ['slab', 1], ['yard', 1], ['green', 4], ['sett', 2], ['fan', 2], ['settRoad', 2], ['fanroad', 2], ['stone', 1], ['pebble', 3], ['bed', 4]]) fill(city.ground[k] || [], v); for (const [, polys] of city.lanes || []) fill(polys, 3);
  const all = g.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h); for (let i = 0; i < d.length; i++) d[i] = Math.round(all[i * 4] / 40); c.width = c.height = 0; return (x, y) => { const i = Math.floor(x - x0), j = Math.floor(y - y0); return i < 0 || j < 0 || i >= w || j >= h ? 0 : d[j * w + i]; };
}
export const ROUGH = [.06, .16, .6, 1, .75, .06];

const GEARS = [575, 351, 243, 181, 139, 111]; // rpm per metre/second
const STONE = [0, .22, .65, 1, 0, 0], SPACING = [1, .62, .21, .145, 1, 1];

export function sound(S, scene) {
  const { world, city, rail, agents } = scene;
  let ac, N, talk = [], near, scan = 0, clink = 1, bellIn = 40, bellGap = 0;
  let load = 0, rpm = 850, gear = 0, shift = 0, lastV = 0, hit = -1, knock = -1, heel = 1, drip = 0;
  function hearShops() {
    const cafes = SHOPS.filter(s => [ROOM.cafe, ROOM.bar, ROOM.restaurant, ROOM.bakery].includes(s[6]));
    talk = cafes.map(s => [(s[0] + s[2]) / 2 + s[4] * 1.5, (s[1] + s[3]) / 2 + s[5] * 1.5]);
    talk.push(...city.props.tables);
  }
  hearShops();

  // Skip unchanged targets, especially the silent layers and parked vehicles.
  const targets = new WeakMap();
  function set(p, v, t = .08) {
    if (targets.get(p) === v) return;
    targets.set(p, v);
    p.setTargetAtTime(v, ac.currentTime, t);
  }
  function gain(v, to) {
    const g = ac.createGain(); g.gain.value = v; g.connect(to); return g;
  }
  function filter(type, hz, q, to) {
    const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = hz; b.Q.value = q; b.connect(to); return b;
  }
  function panner(to, side = 0) {
    const p = ac.createStereoPanner(); p.pan.value = side; p.connect(to); return p;
  }
  function loop(buffer, to, rate = 1, period = 0) {
    const s = ac.createBufferSource(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rate;
    // A fifth of a second of matching audio at both ends of encoded loops
    // keeps decoder padding outside the seam.
    if (period) { s.loopStart = .2; s.loopEnd = .2 + period; }
    s.connect(to); s.start(ac.currentTime, s.loopStart + Math.random() * (period || buffer.duration)); return s;
  }

  function build() {
    const { white, motor, joints, treadSlip, drops, taps, street, sirenLoop, alarmLoop } = samples(ac);
    const out = ac.createDynamicsCompressor();
    out.threshold.value = -10; out.knee.value = 9; out.ratio.value = 8; out.attack.value = .002; out.release.value = .18;
    // Keep headroom for several nearby impacts in the compressor's attack time.
    const limit = ac.createWaveShaper();
    limit.curve = Float32Array.from({ length: 513 }, (_, i) => {
      const x = (i - 256) / 128, peak = Math.abs(x) - .55;
      return peak <= 0 ? x : Math.sign(x) * (.55 + .4 * Math.tanh(peak / .4));
    });
    out.connect(gain(.5, limit)); limit.connect(ac.destination);
    const master = gain(0, filter('highpass', 28, -3, out));
    // Windows dull the street. The engine mount, roof, wipers and suspension
    // are heard through the body of the car and bypass the window filter.
    const outside = gain(1, master), glass = filter('lowpass', 15000, -4, outside);
    const hall = ac.createConvolver(); hall.buffer = street; hall.connect(gain(1.95, glass));
    const echo = gain(.42, hall);
    function spread(buffer, to, rate) {
      for (const s of [-1, 1]) loop(buffer, panner(to, s * .78), rate * (1 + s * .037));
    }

    // One crankshaft drives the exhaust, the lower body resonance and the intake.
    const eng = gain(0, master), pipe = filter('lowpass', 360, -3, eng);
    const crank = loop(motor, pipe, .47);
    pipe.connect(filter('bandpass', 112, 1.6, gain(.85, eng)));
    eng.connect(gain(.42, echo));
    const intake = gain(0, eng), throat = filter('bandpass', 410, 1.9, intake);
    crank.connect(throat);
    loop(white, gain(.21, throat));
    crank.connect(filter('bandpass', 990, 1.4, gain(.56, intake)));
    const reverse = gain(0, master), whine = ac.createOscillator();
    whine.type = 'triangle'; whine.connect(reverse); whine.start();

    const road = gain(0, glass), tread = filter('bandpass', 700, 1.2, road);
    spread(white, tread, .86);
    const rumble = gain(0, master);
    spread(white, filter('lowpass', 210, -2, rumble), .54);
    const spray = gain(0, glass);
    spread(white, filter('bandpass', 3400, .8, spray), 1);
    road.connect(gain(.22, echo));
    const bumps = gain(0, master), stones = loop(joints, filter('lowpass', 680, -3, bumps));
    stones.connect(filter('bandpass', 129, 1.25, gain(1.7, bumps)));
    const skid = gain(0, glass), squeal = loop(treadSlip, skid);
    const scrub = gain(0, glass), rubber = filter('bandpass', 750, 1.4, scrub);
    const friction = loop(white, rubber);
    const grit = gain(0, glass);
    stones.connect(filter('bandpass', 1350, .7, grit));
    skid.connect(gain(.42, echo)); scrub.connect(gain(.24, echo));
    const brake = gain(0, glass), pads = filter('bandpass', 580, 2.8, brake);
    friction.connect(pads);
    const ring = gain(0, glass);
    friction.connect(filter('bandpass', 1650, 94, ring));
    const creak = gain(0, master);
    friction.connect(filter('bandpass', 159, 9, creak));
    friction.connect(filter('bandpass', 325, 12, gain(.46, creak)));
    brake.connect(gain(.24, echo));

    const air = gain(0, glass), wind = gain(0, glass);
    spread(white, filter('lowpass', 410, -2, air), .53);
    spread(white, filter('bandpass', 480, .65, wind), .72);
    const rain = gain(0, glass), roof = gain(0, master);
    // Distant wash, close splashes and softer taps heard through the roof.
    const wash = filter('lowpass', 540, -5, gain(.82, rain));
    spread(white, wash, .79);
    spread(white, filter('lowpass', 8100, -5, gain(.19, rain)), 1.05);
    spread(drops, gain(1.22, rain), 1);
    const metal = filter('lowpass', 3050, -4, roof);
    metal.connect(filter('bandpass', 815, 1.65, gain(.92, roof)));
    spread(taps, metal, 1);
    const wiper = gain(0, master), blade = filter('bandpass', 800, 1.6, wiper);
    loop(white, blade);

    const talkP = panner(glass), talkG = gain(0, talkP);
    const voices = filter('lowpass', 4300, -3, talkG);
    talkP.connect(gain(.65, echo));

    const cars = [0, 1, 2].map(i => {
      const p = panner(glass), g = gain(0, p), f = filter('bandpass', 700, .7, g);
      const engine = loop(motor, filter('lowpass', 590, -3, g));
      loop(white, gain(.64, f), .79 + i * .1); p.connect(gain(.32, echo));
      return { p, g, f, engine, car: null };
    });
    const tp = panner(glass), tramG = gain(0, tp);
    tp.connect(gain(.4, echo));
    const hum = [1, 2.01, 5.03].map((m, i) => {
      const o = ac.createOscillator(); o.type = i ? 'sine' : 'triangle';
      o.connect(gain([.19, .092, .035][i], tramG)); o.start(); return [o, m];
    });
    const tramN = filter('bandpass', 340, .6, tramG);
    loop(white, tramN);
    N = { white, sirenLoop, alarmLoop, master, outside, glass, echo, eng, pipe, crank, intake, throat, reverse, whine,
      road, tread, rumble, spray, bumps, stones, grit, skid, scrub, rubber, squeal, brake, pads, ring, creak, air, wind, rain, roof, wiper, blade,
      talkG, talkP, voices, cars, tp, tramG, hum, tramN };
    N.ambience = ambience(ac, scene, N, { set, gain, filter, panner, loop, clip, strike, burst });
  }

  function drive(dt, me, v, { surface, wet, inside, rain }) {
    const gas = me.braking ? 0 : me.gas || 0, back = me.v < -.1, idle = 835 + 19 * Math.sin(ac.currentTime * 4.7);
    shift = Math.max(0, shift - dt);
    if (back || v < 1 || me.fresh) gear = shift = 0;
    else if (!shift) {
      if (gear < GEARS.length - 1 && v * GEARS[gear] > 2850 + gas * 1450) {
        gear++; shift = .23;
      } else if (gear && v * GEARS[gear] < 1250 + gas * 550) gear--;
    }
    // Clutch slip when pulling away. Let the revs fall and close the throttle
    // briefly on each upshift. Reverse has its own single gear.
    const wheel = v * (back ? 485 : GEARS[gear]);
    const goal = Math.min(5700, Math.max(idle + gas * 1020, wheel));
    rpm += (goal - rpm) * (1 - Math.exp(-dt * (shift ? 13 : 8)));
    load += ((shift > .065 ? 0 : gas) - load) * (1 - Math.exp(-dt * 17));
    const rev = clamp((rpm - 850) / 3600);
    set(N.crank.playbackRate, rpm / 1800, .025);
    set(N.pipe.frequency, (inside ? 255 : 360) + (inside ? 300 : 600) * load + 180 * rev);
    set(N.eng.gain, me.afoot ? 0 : (.11 + .106 * load + .054 * rev) * (inside ? .85 : 1), .04);
    set(N.throat.frequency, 395 + 355 * rev);
    set(N.intake.gain, (.12 + load) * (inside ? .42 : 1.16));
    set(N.whine.frequency, 170 + 95 * v);
    set(N.reverse.gain, back && !me.afoot ? .014 * clamp(v / 5) : 0);

    const speed = clamp(v / 19), grass = surface === 4, stone = STONE[surface];
    set(N.tread.frequency, (grass ? 790 : 335) + 19 * v);
    set(N.road.gain, (.048 - .022 * stone) * speed);
    set(N.rumble.gain, (.14 + (grass ? .17 : .04 * stone)) * speed);
    set(N.spray.gain, me.covered ? 0 : wet * (.012 + .032 * rain) * speed ** 1.3);
    set(N.stones.playbackRate, clamp(v / SPACING[surface] / 32, .24, 4), .045);
    set(N.bumps.gain, stone * (.19 + .18 * speed) * clamp(v / 3), .05);
    tyres(me, v, surface, me.covered ? 0 : wet);
  }

  let lever = false;
  function tyres(me, v, surface, wet) {
    const rolling = !me.afoot && !me.over;
    const hand = rolling && me.handbrake;
    if (hand && !lever && !me.fresh) {
      burst(N.master, 580, .44, .092);
      burst(N.master, 2300, .13, .064, .028);
      burst(N.master, 1200, .15, .075, .059);
    }
    lever = hand;

    // The pedal also works when slowing down in reverse. Once the wheels
    // lock, the noise moves from the brake discs to the contact patches.
    const pressure = rolling && me.braking ? Math.sqrt(me.pedal) : 0;
    const pad = pressure * clamp((v - .45) / 2.2) * (me.locked ? .24 : 1);
    set(N.brake.gain, .32 * pad, .045);
    if (pad) set(N.pads.frequency, 330 + 23 * v, .04);
    set(N.ring.gain, .29 * pad * clamp((8 - v) / 4), .045);
    set(N.creak.gain, .77 * pressure * clamp((4 - v) / 2.5) * clamp((v - .45) / 1.2), .045);

    const speed = rolling ? Math.hypot(v, me.side) : 0;
    const slip = speed > 1 ? slipSpeed(me) : 0;
    const slide = Math.max(clamp((slip - .7) / 4.5), me.locked ? .86 : 0) * clamp((speed - 1.5) / 6);
    const loose = surface >= 4, stone = STONE[surface];
    const bite = loose ? 0 : slide * (1 - .59 * wet) * (1 - .55 * stone);
    set(N.grit.gain, slide * (surface === 5 ? .86 : .18 * stone), .03);
    set(N.scrub.gain, slide * (loose ? .18 : .144 - .028 * wet), .032);
    set(N.skid.gain, .175 * bite ** 1.25, .055);
    if (slide) {
      set(N.rubber.frequency, (loose ? 260 : 510 + 350 * wet) + 22 * speed, .04);
      const pitch = .76 + .2 * slide + .14 * clamp(speed / 21) + .09 * clamp(slip / 7);
      if (bite) set(N.squeal.playbackRate, pitch - .065 * wet, .065);
    }
  }

  // Partial frequency ratio, relative level and decay in seconds.
  const CHURCH = [
    [.496, .38, 12], [1, .58, 9], [1.194, .48, 7], [1.51, .28, 4], [2, .79, 6],
    [2.67, .24, 3.4], [3.05, .37, 2.6], [3.94, .2, 1.7], [5.36, .17, 1.1], [6.42, .11, .75],
  ];
  const GONG = [[1, .8, 2.2], [1.027, .34, 1.25], [2.73, .62, 1.15], [5.4, .32, .42], [8.9, .18, .16]];
  const GLASS = [[1, 1, .3], [2.7, .5, .16], [5.1, .25, .08]];

  // Short taps, scuffs and crunches share the same noise with a fresh offset.
  function burst(to, hz, level, length, delay = 0, attack = .003, q = .85) {
    const t = ac.currentTime + delay, g = gain(0, to), s = ac.createBufferSource();
    s.buffer = N.white; s.connect(filter('bandpass', hz, q, g));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(.00001, t + length);
    s.start(t, Math.random() * 2); s.stop(t + length);
  }

  function strike(base, parts, level, pan, wet, when = 0, soft = 9000, to = N.glass) {
    const t = ac.currentTime + when, p = panner(to, pan), f = filter('lowpass', soft, -3, p);
    p.connect(gain(wet, N.echo));
    for (const [r, a, s] of parts) {
      // Only a long toll needs the slow beating of neighbouring partials.
      const voices = s > 3 ? 2 : 1;
      for (let i = 0; i < voices; i++) {
        const o = ac.createOscillator(), g = gain(0, f);
        o.frequency.value = base * r + i * .68;
        g.gain.setValueAtTime(0, t);
        const peak = level * a / voices;
        g.gain.linearRampToValueAtTime(peak, t + .003);
        if (s > .4) g.gain.exponentialRampToValueAtTime(peak * .22, t + s * .31);
        g.gain.exponentialRampToValueAtTime(.00001, t + s);
        o.connect(g); o.start(t); o.stop(t + s);
      }
    }
  }

  // steps.mp3 holds 260 ms cuts of walking, running, grass, grit and wet soles.
  const previous = [];
  let room = null; // the echo of the room one is in, when it is not the street's
  function step(surface, wet, speed) {
    if (!N || ac.state !== 'running' || !S.sound) return;
    heel *= -1;
    const bank = clip('steps'), running = speed > 3, soft = surface >= 4;
    const foot = panner(N.master, heel * .09);
    foot.connect(gain(room ? .8 : .34, room || N.echo));
    const level = (.32 + .028 * speed) * (.88 + .24 * Math.random());
    const pitch = .96 + .025 * heel + .12 * (Math.random() - .5);
    if (!bank) {
      burst(foot, 175 * pitch, level, .24, 0, .009, 1.2);
      burst(foot, 980 * pitch, .18 * level, .23, .019, .012);
      return;
    }
    function play(first, count, volume, to = foot) {
      const last = previous[first];
      let cut = Math.floor(Math.random() * (last === undefined ? count : count - 1));
      if (last !== undefined && cut >= last) cut++;
      previous[first] = cut;
      const s = ac.createBufferSource();
      s.buffer = bank;
      s.playbackRate.value = pitch;
      s.connect(gain(level * volume, to));
      s.start(ac.currentTime, (first + cut) * .26, .26);
    }
    // Keep the weight of the shoe under the softer surface sounds.
    play(running ? 5 : 0, 5, soft ? .61 : 1, soft ? filter('lowpass', 480, -3, foot) : foot);
    if (running && !soft) play(0, 5, .28);
    if (surface === 4) play(10, 3, .72);
    else if (surface === 5) play(13, 3, .73);
    else {
      if (surface === 2 || surface === 3) play(13, 3, .24 * STONE[surface]);
      if (wet) play(16, 3, .48 * wet ** 4);
    }
  }

  // Several wheels or limbs can touch together. Keep the strongest tap per
  // material, and don't retrigger it while the car is pushing the same load.
  const contacts = new Map(), touching = new WeakMap(), heard = new Map(), bumped = new Set();
  const isGlass = kind => kind === 'pane' || kind === 'crack' || kind === 'carGlass';
  function impact(kind, speed, x, y, target) {
    if (!S.sound || ac?.state !== 'running') return;
    // Glass comes from a change in visible damage. Don't suppress the metal
    // impact or the thump through the car body from the same collision.
    if (!isGlass(kind)) {
      if (speed < (kind === 'car' ? .25 : .65)) return;
      const now = ac.currentTime, last = touching.get(target);
      touching.set(target, now);
      hit = knock = now;
      if (last !== undefined && last !== now && now - last < .55) return;
      // Keep every driver involved, even when only the loudest impact is played.
      if (kind === 'car' && agents.cars.includes(target)) bumped.add(target);
    }
    if (speed > (contacts.get(kind)?.speed || 0)) contacts.set(kind, { speed, x, y });
  }
  // Let the glass cut through just after the thud of the bodywork.
  function pane(kind, speed, pan, distance) {
    const falls = kind === 'pane', car = kind === 'carGlass';
    const h = Math.sqrt(clamp(speed / 12, .2, 1)) / (1 + (distance / 12) ** 2);
    if (h < .01) return;
    const p = panner(N.glass, pan), bank = clip('glass');
    p.connect(gain(.5, N.echo));
    if (bank) {
      const s = ac.createBufferSource(), t = ac.currentTime + (car ? .042 : falls ? .008 : .023);
      const level = h * (falls ? 1.15 : car ? .96 : .82), g = gain(level, p);
      s.buffer = bank;
      s.playbackRate.value = (falls ? .89 : car ? 1.06 : 1.19) + .1 * Math.random();
      s.connect(g);
      // Only a collapsing shopfront leaves a long trail of bouncing shards.
      s.start(t);
      if (!falls) {
        const end = t + (car ? .64 : .21);
        g.gain.setValueAtTime(level, t + (car ? .29 : .073));
        g.gain.exponentialRampToValueAtTime(.0001, end);
        s.stop(end);
      }
      return;
    }
    burst(p, 3100, .75 * h, .11, 0, .001, .7);
    burst(p, 1250, .5 * h, .16, .004, .002);
    if (!falls) { for (let i = 0; i < 5; i++) burst(p, 4200 + 2600 * Math.random(), .28 * h, .05, .03 + i * .05 * Math.random(), .001, 2); return; }
    burst(p, 5200, .72 * h, .62, .04, .02, .55);
    burst(p, 2600, .5 * h, .5, .16, .03, .6);
    for (let i = 0; i < 8; i++) {
      const t = .1 + 1.25 * Math.random() ** 1.5;
      strike(2300 + 3900 * Math.random(), [[1, 1, .11], [1.62, .6, .07], [2.41, .35, .05]], .034 * h * (1.3 - t * .7), clamp(pan + .5 * (Math.random() - .5), -1, 1), .4, t, 14000);
      if (i % 2) burst(p, 3600 + 3600 * Math.random(), .22 * h * (1.3 - t * .7), .07, t, .001, 1.6);
    }
  }
  function collision(kind, speed, pan) {
    const h = Math.sqrt(clamp(speed / 15)), car = kind === 'car' || kind === 'post', bike = kind === 'bike';
    const pitch = .91 + .18 * Math.random(), p = panner(N.glass, pan);
    p.connect(gain(.42, N.echo));
    // The first knock comes through the bodywork even with the windows up.
    strike((car ? 69 : 92) * pitch, [[1, 1, .38], [1.73, .66, .32], [3.21, .29, .16]],
      (car ? .34 : .26) * h, pan * .4, .26, 0, 1300, N.master);
    burst(N.master, 205, .88 * h, .41, 0, .004);
    if (bike) {
      // Frame, spokes and a lighter clatter as the bike goes down.
      burst(p, 860, .71 * h, .52, .007);
      strike(748 * pitch, [[1, .64, .48], [1.48, .6, .59], [2.78, .35, .63], [4.1, .24, .71]], .14 * h, pan, .51);
      for (let i = 0; i < 8; i++) {
        const t = i * .06 + .036 * Math.random();
        burst(p, 1650 + 2400 * Math.random(), .44 * h / (1 + .26 * i), .24, t, .002, 2.4);
      }
      burst(p, 590, .72 * h, .36, .24);
      strike(537 * pitch, [[1, .6, .46], [2.36, .44, .54], [3.8, .26, .67]], .105 * h, pan, .4, .24);
    } else if (car) {
      // Sheet metal folds in short, uneven bursts after the bumper hits.
      burst(p, 590, .89 * h, .64, .014, .012);
      for (let i = 0; i < 10; i++) {
        const t = .019 + i * .038 + .033 * Math.random();
        burst(p, 850 + 3600 * Math.random(), .54 * h * h / (1 + .14 * i), .28, t, .002, 1.35);
      }
      strike(158 * pitch, [[1, 1, .47], [2.19, .57, .35], [3.46, .32, .33]], .21 * h, pan, .46, .086);
      burst(p, 320, .78 * h, .6, .123);
      burst(p, 1040, .27 * h * h, .65, .25, .075);
      if (speed > 7) strike(1890 * pitch, [[1, .6, .43], [1.71, .45, .51], [2.4, .18, .38]], .052 * h, pan, .4, .32);
    } else {
      burst(p, 420, .68 * h, .43, .004, .008);
      burst(p, 1900, .19 * h, .49, .022);
      burst(p, 236, .93 * h, .52, .088, .014);
      burst(p, 820, .21 * h, .63, .118, .025);
    }
  }

  function impacts(me, inside, side, height) {
    const now = ac.currentTime, change = Math.abs(me.v - lastV);
    let crash = 0;
    if (me.fresh || (me.afoot && horns.length)) clearHorns();
    for (const [kind, c] of contacts) {
      const glass = isGlass(kind), last = heard.get(kind);
      if (last !== undefined && now - last < (glass ? .16 : .09)) continue;
      if (glass) {
        if (kind !== 'pane' && contacts.has('pane')) continue;
        if (kind === 'crack' && contacts.has('carGlass')) continue;
        pane(kind, c.speed, side(c.x, c.y), Math.hypot(me.x - c.x, me.y - c.y, height));
      } else {
        if (me.afoot) continue;
        collision(kind, c.speed, side(c.x, c.y));
        if (kind === 'car' || kind === 'bike' || kind === 'person') crash = Math.max(crash, c.speed);
      }
      heard.set(kind, now);
    }
    contacts.clear();
    if (!me.afoot && !me.fresh && change > 1.4 && now - hit > .25) {
      hit = now;
      const h = clamp(change / 9);
      strike(64, [[1, 1, .34], [1.73, .7, .23], [3.3, .3, .1]], .33 * h, 0, .5, 0, 1600, N.master);
      burst(N.master, 380, .92 * h, .36); burst(N.glass, 1900, .49 * h, .23, .018);
      burst(N.master, 180, .62 * h, .27, .075);
    }
    lastV = me.afoot ? 0 : me.v; me.fresh = false;
    if (me.thump > .08) {
      if (now - knock > .075) {
        knock = now;
        burst(N.master, 114, 1.8 * me.thump, .18, 0, .004, 1.65);
        burst(N.master, 450, .32 * me.thump * (inside ? 1.3 : 1), .1, .014);
      }
      me.thump = 0;
    }
    if (me.clank) {
      strike(310 + 60 * Math.random(), [[1, .8, .16], [2.3, .6, .11], [4.1, .4, .07]], .13 * me.clank, .1, .5, 0, 3200);
      strike(290, [[1, .8, .12], [2.4, .5, .08]], .1 * me.clank, .1, .5, .09, 3000);
      me.clank = 0;
    }
    if (agents.flap > 0) {
      for (let i = 0; i < 12; i++) burst(N.glass, 600 + 900 * Math.random(), .105 * agents.flap * (1 - i / 15), .145, i * (.064 + .012 * Math.random()), .016);
      agents.flap = 0;
    }
    return crash;
  }

  // Single press, double tap and held note in horn.mp3 (offset and length).
  const presses = [[0, .6], [.6, .5], [1.1, .84]], horns = [], maxHorns = 8;
  const differentPress = last => (last + 1 + Math.floor(Math.random() * (presses.length - 1))) % presses.length;
  let quietUntil = 0;
  function clearHorns() {
    for (const h of horns) h.source?.stop(ac.currentTime);
    horns.length = quietUntil = 0;
  }
  // Use nearby traffic before it is cut down to three engine sounds.
  function react(me, nearest, crash) {
    const now = ac.currentTime;
    const crowd = now >= quietUntil && !horns.length;
    let at = now + .24 + .21 * Math.random();
    function reply(car, direct) {
      const choice = Math.random();
      let press = choice < .25 ? 1 : crash > 7 && choice > .55 ? 2 : 0;
      if (press === horns.at(-1)?.press) press = differentPress(press);
      const pitch = car.type === 'bus' ? .76 + .06 * Math.random() :
        car.type === 'van' ? .85 + .06 * Math.random() : .94 + .14 * Math.random();
      const repeats = Math.random() < (direct ? .65 : .22) ? 2 : 1;
      horns.push({ car, direct, press, pitch, repeats, at });
      quietUntil = now + 2.2;
      // Drivers react in quick succession, so the horns overlap in a crowd.
      at += .05 + .19 * Math.random();
    }
    // Physics marks struck cars as hit. Their own drivers still respond, even
    // if the surrounding traffic has just honked for a previous collision.
    for (const car of bumped) {
      if (!car.p || car.call) continue;
      const queued = horns.find(h => h.car === car);
      if (queued) queued.direct = true;
      else if (horns.length < maxHorns) reply(car, true);
    }
    if (!crowd) return;
    for (const { car, d } of nearest) {
      if (horns.length >= maxHorns || d > 28) break;
      if (car.hit || car.call || bumped.has(car)) continue;
      if (!!car.up !== !!me.up && (world.both(car.x, car.y) || world.both(me.x, me.y))) continue;
      reply(car, false);
    }
  }
  function honk(me, side) {
    const now = ac.currentTime;
    for (let i = horns.length - 1; i >= 0; i--) {
      const h = horns[i], { car, at, pitch } = h;
      if (now < at) continue;
      const d = Math.hypot(car.x - me.x, car.y - me.y);
      if (!car.p || car.call || (car.hit && !h.direct) || d > 50 || (!h.source && now - at > .25)) {
        if (h.source) set(h.g.gain, 0, .015);
        horns.splice(i, 1);
        continue;
      }
      if (h.source && now >= h.end) {
        if (!h.repeats) {
          horns.splice(i, 1);
          continue;
        }
        // Keep this driver's pitch but change the rhythm on each reply.
        h.repeats--;
        h.press = differentPress(h.press);
        h.at = now + .06 + .42 * Math.random();
        h.source = null;
        continue;
      }
      const pan = side(car.x, car.y), level = .66 / (1 + (d / 14) ** 2);
      if (!h.p) {
        if (!clip('horn')) continue;
        h.p = panner(N.glass, pan);
        h.p.connect(gain(.56, N.echo));
        h.g = gain(level, h.p);
        h.filter = filter('lowpass', 5900 / (1 + d / 22), -3, h.g);
      } else {
        set(h.p.pan, pan, .04);
        set(h.g.gain, level, .045);
      }
      if (!h.source) {
        const [start, length] = presses[h.press];
        h.source = ac.createBufferSource();
        h.source.buffer = clip('horn');
        h.source.playbackRate.value = pitch;
        h.source.connect(h.filter);
        h.source.start(now, start, length);
        h.end = now + length / pitch;
      }
    }
  }

  // Keep the sirens separate even when two emergency vehicles pass one another.
  const sirens = new Map();
  function siren(car, d, side) {
    let n = sirens.get(car);
    if (!n) {
      const p = panner(N.glass, side(car.x, car.y)), g = gain(0, p);
      const f = filter('lowpass', 2400, -3, g), horn = loop(N.sirenLoop(car.type), f);
      p.connect(gain(.58, N.echo));
      n = { p, g, f, horn, time: ac.currentTime, distance: d };
      sirens.set(car, n);
    }
    const elapsed = ac.currentTime - n.time;
    const closing = elapsed > 0 ? clamp((n.distance - d) / elapsed, -45, 45) : 0;
    n.time = ac.currentTime; n.distance = d; n.active = true;
    // Doppler shifts the whole horn, including the spacing between blasts.
    set(n.horn.playbackRate, 343 / (343 - closing), .065);
    set(n.g.gain, .095 * clamp((170 - d) / 40) / (1 + (d / 21) ** 2), .085);
    set(n.f.frequency, 4100 / (1 + d / 48), .12);
    set(n.p.pan, side(car.x, car.y), .055);
  }
  // Parked cars whose alarm has gone off (alarm.js): the four nearest.
  const alarms = new Map();
  const alarmStarts = [0, PACE[0], PACE[0] + PACE[1]];
  function stopAlarm(n, car) {
    set(n.g.gain, 0, .02);
    n.horn.stop(ac.currentTime + .12);
    alarms.delete(car);
  }
  function alarm(me, side, height) {
    if (!agents.alarms?.size && !alarms.size) return;
    // Start loading during the delay between the knock and the first flash.
    const bank = clip('alarm');
    const near = [];
    for (const [car, a] of agents.alarms || []) if (a.t > 0) near.push({ car, a, d: Math.hypot(a.x - me.x, a.y - me.y, height) });
    near.sort((a, b) => a.d - b.d); near.length = Math.min(4, near.length);
    for (const { car, a, d } of near) {
      let n = alarms.get(car);
      if (n && n.bank !== bank) {
        stopAlarm(n, car);
        n = null;
      }
      if (!n) {
        const p = panner(N.glass, side(a.x, a.y)), g = gain(0, p), f = filter('lowpass', 5200, -3, g);
        p.connect(gain(.5, N.echo));
        const horn = ac.createBufferSource();
        horn.buffer = bank || N.alarmLoop(a.kind);
        horn.loop = true;
        horn.loopStart = bank ? alarmStarts[a.kind] : 0;
        horn.loopEnd = horn.loopStart + PACE[a.kind];
        horn.connect(f);
        horn.start(ac.currentTime, horn.loopStart + a.t % PACE[a.kind]);
        alarms.set(car, n = { p, g, f, horn, bank });
      }
      n.active = true;
      set(n.g.gain, (bank ? .34 : .085) * clamp((150 - d) / 40) / (1 + (d / 16) ** 2), .03);
      set(n.f.frequency, 5600 / (1 + d / 40), .12);
      set(n.p.pan, side(a.x, a.y), .055);
    }
    for (const [car, n] of alarms) {
      if (n.active) { n.active = false; continue; }
      stopAlarm(n, car);
    }
  }
  function traffic(me, side, wet, height, crash) {
    alarm(me, side, height);
    // Keep each sound attached to the same vehicle as their distances cross.
    const nearest = [];
    for (const car of agents.cars) if (car.p) {
      const d = Math.hypot(car.x - me.x, car.y - me.y, height);
      if (car.call && d < 170) siren(car, d, side);
      if (d < 60) nearest.push({ car, d });
    }
    if (agents.mine?.call) siren(agents.mine, 5, side); // one's own
    nearest.sort((a, b) => a.d - b.d);
    if (!me.afoot && nearest.length && !clips.has('horn')) clip('horn');
    if (crash || bumped.size) {
      if (!me.afoot) react(me, nearest, crash);
      bumped.clear();
    }
    if (horns.length) honk(me, side);
    nearest.length = Math.min(nearest.length, N.cars.length);
    for (const n of N.cars) if (!nearest.some(q => q.car === n.car)) n.car = null;
    for (const { car: a, d } of nearest) {
      const n = N.cars.find(n => n.car === a) || N.cars.find(n => !n.car);
      const elapsed = ac.currentTime - n.time;
      const closing = n.car && elapsed > 0 ? clamp((n.distance - d) / elapsed, -45, 45) : 0;
      n.car = a; n.distance = d; n.time = ac.currentTime;
      const bus = a.type === 'bus', van = a.type === 'van', size = bus ? 1.28 : van ? 1.14 : 1;
      const speed = clamp(a.v / 11), doppler = 343 / (343 - closing);
      set(n.g.gain, .24 * size * (.26 + speed) / (1 + (d / 6) ** 2) * (1 + wet * .22), .07);
      set(n.p.pan, side(a.x, a.y), .055);
      set(n.engine.playbackRate, (.48 + .89 * speed) * doppler / (bus ? 1.48 : van ? 1.18 : 1), .07);
      set(n.f.frequency, (230 + a.v * 61 + wet * 440) * doppler, .08);
    }
    for (const n of N.cars) if (!n.car) set(n.g.gain, 0, .15);
    for (const [car, n] of sirens) {
      if (n.active) { n.active = false; continue; }
      set(n.g.gain, 0, .055);
      n.horn.stop(ac.currentTime + .32);
      sirens.delete(car);
    }

    let best = 90, tram;
    for (const t of rail.trams) for (const p of t.pts) {
      const d = Math.hypot(p[0] - me.x, p[1] - me.y, height);
      if (d < best) { best = d; tram = t; }
    }
    if (!tram) return set(N.tramG.gain, 0, .3);
    const { pts, v } = tram, p = pts[pts.length >> 1];
    set(N.tramG.gain, .25 / (1 + (best / 10) ** 2) * (.2 + clamp(v / 9)), .15);
    set(N.tp.pan, side(p[0], p[1]), .1);
    for (const [o, m] of N.hum) set(o.frequency, (48 + v * 13) * m, .15);
    set(N.tramN.frequency, 240 + v * 55, .15);
    const f = pts[0], ahead = Math.hypot(f[0] - me.x, f[1] - me.y) < 32, was = tram.wasStill;
    tram.wasStill = v < .1;
    if (ac.currentTime > bellGap && best < 60 && (was && v >= .1 || ahead && v > 2 && best < 24)) {
      bellGap = ac.currentTime + 11;
      for (const at of was ? [0, .42] : [0, .32]) strike(885, GONG, .105 / (1 + best / 20), side(f[0], f[1]), .75, at);
    }
  }

  // One asynchronous decode per clip, at its own rate even on a 96 kHz device.
  // Optional sounds can be absent offline without interrupting the simulation.
  const clips = new Map(), decoders = new Map();
  function clip(name) {
    if (!clips.has(name)) {
      clips.set(name, null);
      const rate = name === 'cafe' ? 16000 : name === 'cycle' || name === 'park' ? 24000 : 22050;
      fetch(asset('/sound/' + name + '.mp3')).then(async r => {
        if (!r.ok) return;
        if (!decoders.has(rate)) decoders.set(rate, new OfflineAudioContext(1, 1, rate));
        clips.set(name, await decoders.get(rate).decodeAudioData(await r.arrayBuffer()));
      }).catch(() => {});
    }
    return clips.get(name);
  }

  let phrase = 0, table = 1;
  // Overlap short stretches of conversation from different parts of the clip.
  // The clip has .2 s of matching audio at each end to keep MP3 padding outside the loop.
  function conversation(crowd) {
    const t = ac.currentTime, length = 2.8 + .7 * Math.random();
    table = -table;
    const g = gain(0, panner(N.voices, table * (.45 + .35 * Math.random())));
    const s = ac.createBufferSource();
    const pad = .2, period = 5.5;
    s.buffer = crowd; s.loop = true; s.loopStart = pad; s.loopEnd = pad + period;
    s.playbackRate.value = 1 + .065 * table + .08 * (Math.random() - .5);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + .42);
    g.gain.setValueAtTime(1, t + length - .72);
    g.gain.linearRampToValueAtTime(0, t + length);
    s.connect(g); s.start(t, pad + Math.random() * period); s.stop(t + length);
    phrase = t + 1 + .48 * Math.random();
  }

  let toll = 0, hours = 0, next = 0;
  function town(dt, me, side, height, { rain, night }) {
    if ((scan -= dt) <= 0) {
      scan = .2;
      let sum = 0, px = 0, py = 0;
      for (const [x, y] of talk) {
        const d2 = (x - me.x) ** 2 + (y - me.y) ** 2 + height ** 2;
        if (d2 > 2500) continue;
        const g = 1 / (1 + d2 / 30) * (1 - Math.sqrt(d2) / 50);
        sum += g; px += x * g; py += y * g;
      }
      const loud = Math.min(1, sum * .5) * (1 - .25 * night) * (1 - .6 * rain);
      const crowd = loud > .025 && clip('cafe');
      if (crowd && ac.currentTime >= phrase) conversation(crowd);
      set(N.voices.frequency, 1300 + 3000 * loud, .32);
      set(N.talkG.gain, loud * .27, .3);
      if (sum) set(N.talkP.pan, side(px / sum, py / sum) * .7, .3);
      near = sum > .25 ? [px / sum, py / sum, loud] : null;
    }
    if (near && (clink -= dt * near[2]) < 0) {
      clink = 2.5 + 5 * Math.random();
      const pan = side(near[0], near[1]) + .23 * (Math.random() - .5);
      const pitch = 1350 + 1600 * Math.random();
      strike(pitch, GLASS, .009 * near[2], pan, .55);
      burst(panner(N.glass, pan), 2600, .029 * near[2], .13);
      if (Math.random() < .6) strike(pitch * 1.08, GLASS, .005 * near[2], pan, .35, .065 + .08 * Math.random());
    }
    // Schedule just the next bell. The listener may travel a long way during the chimes.
    if ((bellIn -= dt) <= 0) {
      bellIn = 210; toll = 0; hours = new Date().getHours() % 12 || 12; next = ac.currentTime;
    }
    if (hours && ac.currentTime + .12 >= next) {
      const d = Math.hypot(CATHEDRAL[0] - me.x, CATHEDRAL[1] - me.y, height);
      const a = .125 / (1 + (d / 150) ** 2), intro = toll < 8;
      strike(intro ? (toll % 2 ? 196 : 262) : 131, CHURCH, a * (intro ? .62 : 1),
        side(...CATHEDRAL) * .8, .88, Math.max(0, next - ac.currentTime), clamp(5000 - d * 7, 900, 5000));
      next = Math.max(next, ac.currentTime);
      next += toll === 7 ? 3.13 : intro ? .625 : 2.3;
      if (++toll >= 8 + hours) hours = 0;
    }
  }

  function wake() {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (!N && S.sound) build();
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
  }
  addEventListener('keydown', wake);
  addEventListener('pointerdown', wake);
  document.addEventListener('visibilitychange', () => {
    if (ac) document.hidden ? ac.suspend() : ac.resume();
  });

  return {
    room(to) { room = to; }, town(level) { if (N) set(N.outside.gain, level, .2); }, // indoors, see church-sound.js
    hearShops, wake, step, impact, bells() { bellIn = 0; },
    get on() { return ac?.state === 'running'; }, get nodes() { return { ac, ...N }; },
    pause() {
      contacts.clear();
      bumped.clear();
      clearHorns();
      alarms.forEach(stopAlarm);
      if (N) set(N.master.gain, 0, .04);
    },
    tick(dt, me, camera, opts) {
      if (ac?.state !== 'running') return;
      // The volume slider can wake a game that started muted.
      if (!N && S.sound) build();
      if (N) set(N.master.gain, S.sound * 1.5, .065);
      if (!S.sound) {
        contacts.clear();
        bumped.clear();
        clearHorns();
        alarms.forEach(stopAlarm);
        lastV = me.afoot ? 0 : me.v;
        me.thump = me.clank = agents.flap = 0;
        return;
      }
      const { inside, rain, wind = 0, night, wipe = ac.currentTime } = opts;
      const v = me.afoot ? 0 : Math.abs(me.v), e = camera.matrixWorldInverse.elements;
      const height = me.air ? Math.max(0, me.z - world.height(me.x, me.y)) : 0;
      const side = (x, y) => {
        const dx = x - camera.position.x, dz = -y - camera.position.z;
        return .88 * clamp((e[0] * dx + e[8] * dz) / Math.max(3, Math.hypot(dx, dz)), -1, 1);
      };
      const walking = me.afoot && !me.air;
      if (walking) clip('steps');
      if (v > 1 && !clips.has('glass')) clip('glass');
      drive(dt, me, v, opts);
      const crash = impacts(me, inside, side, height);
      set(N.glass.frequency, inside ? 1450 : me.covered ? 3900 : 15000);
      set(N.outside.gain, inside ? .6 : 1);
      N.ambience(dt, me, camera, side, height, opts);
      // On foot, let the surroundings provide the background, including waves at the quay.
      if (walking) {
        set(N.air.gain, 0, .13);
        set(N.wind.gain, 0, .13);
      } else {
        set(N.air.gain, (me.covered ? .028 : .057 - night * .019) / (1 + height / 75), .6);
        set(N.wind.gain, (me.air ? .035 + (me.rush ? .21 : .08) * clamp(me.v / 45) : .038 * clamp(v / 29) ** 2)
          + .057 * Math.max(0, wind) ** 1.5 * (me.covered ? .35 : 1), .42);
      }
      const exposed = me.covered ? 0 : rain, phase = wipe * 2 * Math.PI / 1.45;
      const gust = .74 + .44 * clamp(wind);
      // A few closer drops on the windscreen or just beside the listener.
      if (exposed && (drip -= dt * exposed) <= 0) {
        drip = .09 + .65 * Math.random() ** 2;
        const to = panner(inside ? N.master : N.glass, 1.65 * (Math.random() - .5));
        const hz = (inside ? 1020 : 3100) * (.8 + .98 * Math.random());
        burst(to, hz, exposed * (.092 + .17 * Math.random() ** 2), inside ? .078 : .047, 0, .0008, 2.3);
      }
      set(N.rain.gain, rain * gust * (me.covered ? .055 : .205), .24);
      set(N.roof.gain, inside ? exposed * gust * .175 : 0);
      set(N.wiper.gain, inside ? exposed * .048 * Math.abs(Math.sin(phase)) ** 1.6 : 0, .04);
      if (inside && exposed) set(N.blade.frequency, 685 - 235 * Math.cos(phase));
      traffic(me, side, opts.wet, height, crash);
      town(dt, me, side, height, opts);
    },
  };
}
