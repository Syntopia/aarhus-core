// The railway, crossings, startled pedestrians and harbour share four sources.
// A passing train and tram each need only one continuous loop.
export const STREET_VOICES = 4;
const unit = x => Math.max(0, Math.min(1, x));
const random = Math.random, knocks = [0, .098, .46];

// Compare the first and last wheel paths. Straight tracks have no flange squeal.
export function bend(pts) {
  const n = pts.length;
  if (n < 8) return 0;
  const heading = i => Math.atan2(pts[i + 3][1] - pts[i][1], pts[i + 3][0] - pts[i][0]);
  return unit((1 - Math.cos(heading(0) - heading(n - 4)) - .014) * 9);
}

export function streetSounds(ac, { agents, train, fleet, southFleet }, N, { set, gain, filter, panner, loop, clip, motor }) {
  const active = new Map(), cache = {};
  let lastX, lastY, scan = 0, clickAt = 0, green, gaspAt = 0, lastCut = -1, squealAt = 0;
  let rigAt = 0, engineAt = 0, hornAt = ac.currentTime + 9 + random() * 12;
  function sample(name, seconds, fill) {
    if (cache[name]) return cache[name];
    const rate = 16000, b = ac.createBuffer(1, Math.ceil(rate * seconds), rate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = fill(i / rate);
    return cache[name] = b;
  }

  function play(key, buffer, pan, level, rate, start = 0, length, cutoff = 10000) {
    if (!buffer || active.has(key) || active.size >= STREET_VOICES) return;
    const p = panner(N.glass, pan), g = gain(level, p), f = filter('lowpass', cutoff, -3, g);
    p.connect(gain(.42, N.echo));
    const s = ac.createBufferSource(), t = ac.currentTime;
    s.buffer = buffer; s.playbackRate.value = rate; s.connect(f);
    const duration = length ?? buffer.duration - start;
    s.start(t, start, duration);
    const voice = { s, g, p, end: t + duration / rate };
    active.set(key, voice);
    return voice;
  }

  function rolling(key, speed, distance, pan, level) {
    let v = active.get(key);
    const moving = speed > .35 && level > .001;
    if (!v && moving && active.size < STREET_VOICES) {
      const b = clip('tracks');
      if (!b) return;
      const p = panner(N.glass, pan), g = gain(0, p);
      p.connect(gain(.48, N.echo));
      const s = loop(b, g, .85, 4.4);
      active.set(key, v = { s, p, g });
    }
    if (!v) return;
    if (moving) {
      v.last = ac.currentTime;
      set(v.p.pan, pan, .07);
      set(v.s.playbackRate, (key === 'train' ? .48 : .69) + .053 * speed, .12);
    } else if (ac.currentTime - v.last > .65) {
      v.s.stop(ac.currentTime); active.delete(key); return;
    }
    set(v.g.gain, moving ? level * unit(speed / 5) / (1 + (distance / 15) ** 2) : 0, .09);
  }

  function rails(me, side, height, tram, best) {
    // Blend the three carriage positions. Snapping to the closest centre
    // would send the sound back across the listener at each coupling.
    let d = 115, weight = 0, balance = 0;
    if (train?.v > .35) for (const id of train.cars) {
      const b = train.boxes[id];
      if (b.x < -1140) continue; // the cars disappear beyond the cutting
      const r = Math.hypot(me.x - b.x, me.y - b.y, height);
      if (r >= 115) continue;
      const w = 1 / (1 + (r / 17) ** 2);
      weight += w;
      balance += w * side(b.x, b.y);
      d = Math.min(d, r);
    }
    rolling('train', train?.v, d, weight ? balance / weight : 0, .88 * unit((115 - d) / 35));
    const pts = tram?.pts, mid = pts?.[pts.length >> 1], pan = mid ? side(mid[0], mid[1]) : 0;
    rolling('tram', tram?.v, best, pan, tram ? .42 * unit((70 - best) / 25) : 0);
    const curve = tram && tram.v > 2 && best < 48 ? bend(pts) : 0;
    const loud = .52 * curve * unit((48 - best) / 18) / (1 + (best / 14) ** 2);
    let voice = active.get('flange');
    if (!voice && loud > .015 && ac.currentTime > squealAt) {
      voice = play('flange', clip('flange'), pan, 0, .92 + .16 * random());
      if (voice) squealAt = ac.currentTime + 4 + random() * 3;
    }
    if (voice) { set(voice.g.gain, loud, .12); set(voice.p.pan, pan, .07); }
  }

  function people(now, me, side) {
    if (me.afoot || me.air || now < gaspAt || Math.abs(me.v) < 3.5) return;
    const bank = clip('startle');
    if (!bank) return;
    // life.js has already checked the speed, collision course and street level.
    for (const a of agents.walkers || []) {
      if (!a.p || a.hit || !a.leap || a.leap.t > .25) continue;
      const d = Math.hypot(a.x - me.x, a.y - me.y);
      if (d > 15) continue;
      const cut = (lastCut + 1 + Math.floor(random() * (lastCut < 0 ? 3 : 2))) % 3;
      if (play('gasp', bank, side(a.x, a.y), .74 / (1 + (d / 9) ** 2), .9 + .17 * random(), cut * .48, .48)) {
        gaspAt = now + 2.6 + 2 * random(); lastCut = cut;
      }
      break;
    }
  }

  function crossing(now, me, side, height) {
    if (height > 6) return;
    const lights = agents.lights, post = lights?.speaker?.(me.x, me.y);
    if (!post) { green = undefined; return; }
    const [x, y, , junction, phase] = post;
    const d = Math.hypot(me.x - x, me.y - y, height);
    if (d >= 12) { green = undefined; return; }
    const walk = !!lights.walk(junction, phase);
    if (green !== walk) { green = walk; clickAt = now; }
    if (now < clickAt) return;
    // Danish click signal, ten cycles at 880 Hz with a short decay.
    const click = sample('click', 10 / 880, t => Math.sin(2 * Math.PI * 880 * t) * unit((10 / 880 - t) / .009));
    play('click', click, side(x, y), .31 * unit((12 - d) / 5) / (1 + (d / 4) ** 2), 1);
    clickAt = Math.max(now - .08, clickAt) + (walk ? .4 : 2);
  }

  // The ropes strike a hollow aluminium mast in short, uneven groups.
  function rig(t) {
    let a = 0;
    for (const onset of knocks) {
      const u = t - onset;
      if (u < 0) break;
      const p = 2 * Math.PI * u;
      a += (.25 * Math.sin(465 * p) + .25 * Math.sin(1661 * p) + .12 * Math.sin(2564 * p)) *
        Math.exp(-63 * u) * (onset === .098 ? .3 : 1) + (random() - .5) * Math.exp(-104 * u)
        + .09 * Math.sin(1020 * p) * Math.exp(-22 * u);
    }
    return a;
  }
  function horn(t) {
    const p = 2 * Math.PI * (135 * t - .35 * (1 - Math.exp(-18 * t)));
    const shape = unit(t * 7) * unit((2.3 - t) * 2.5);
    return shape * (.38 * Math.sin(p) + .29 * Math.sin(1.495 * p) + .18 * Math.sin(2.01 * p) + .1 * Math.sin(3 * p));
  }
  function harbour(now, me, side, height) {
    if (height > 65 || me.x < 260) { N.moored = false; return; }
    const docks = N.shore && N.shore.x > 300 && N.shore.d < 75 && me.y > -2110 && me.y < 1150;
    if (docks && now > hornAt) {
      const y = me.y < -1450 ? -1420 : -240, d = Math.hypot(1150 - me.x, y - me.y, height);
      if (d < 1500 && play('ship', sample('ship', 2.3, horn), side(1150, y), .15 / (1 + (d / 950) ** 2), .94 + .1 * random(), 0, undefined, 750)) hornAt = now + 50 + 50 * random();
    }
    N.moored = false;
    if (height > 30 || (me.y > -1500 && me.y < 500)) return;
    const groups = me.y < -1500 ? southFleet?.() : fleet;
    let sail, boat, ds = 34, db = 58;
    for (const group of groups || []) for (const b of group.list) {
      if (Math.abs(b.x - me.x) > 58 || Math.abs(b.y - me.y) > 58) continue;
      const d = Math.hypot(b.x - me.x, b.y - me.y, height);
      if (group.sail) { if (d < ds) { ds = d; sail = b; } }
      else if (d < db) { db = d; boat = b; }
    }
    N.moored = !!(sail || boat);
    if (sail && now > rigAt && play('mast', sample('mast', 1, rig), side(sail.x, sail.y), .22 / (1 + (ds / 11) ** 2), .78 + .38 * random())) rigAt = now + 3 + random() * 7;
    if (boat && now > engineAt) {
      const motorLevel = .31 / (1 + (db / 17) ** 2);
      const v = play('boat', motor, side(boat.x, boat.y), 0, .44 + random() * .1, 0, undefined, 490);
      if (v) {
        const speed = v.s.playbackRate, rpm = speed.value;
        speed.setValueAtTime(rpm * .86, now);
        speed.linearRampToValueAtTime(rpm, now + 1.15);
        v.g.gain.setValueAtTime(0, now);
        v.g.gain.linearRampToValueAtTime(motorLevel, now + .55);
        v.g.gain.setValueAtTime(motorLevel, v.end - 1.3);
        v.g.gain.linearRampToValueAtTime(0, v.end);
        v.s.stop(v.end);
        engineAt = now + 16 + 17 * random();
      }
    }
  }

  return {
    tick(me, side, height, tram, best) {
      const now = ac.currentTime;
      if (Math.abs(me.x - lastX) > 40 || Math.abs(me.y - lastY) > 40) this.clear();
      lastX = me.x; lastY = me.y;
      for (const [k, v] of active) if (v.end <= now) active.delete(k);
      rails(me, side, height, tram, best);
      if (now < scan) return;
      scan = now + .08;
      people(now, me, side);
      crossing(now, me, side, height);
      harbour(now, me, side, height);
    },
    clear() {
      for (const v of active.values()) v.s.stop(ac.currentTime);
      active.clear(); green = undefined;
    },
  };
}
