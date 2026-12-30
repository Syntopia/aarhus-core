// The same places and moving objects as the picture. Measure the surroundings
// a few times a second, but follow a passing bike or calling gull every frame.
const unit = x => Math.max(0, Math.min(1, x)), random = Math.random;
const SONG = [[0, 1.9], [1.9, 2.4], [4.3, 2.2], [6.5, 1.5]];
const CRY = [[0, .86], [.86, 1.22], [1.47, 2.82], [0, 4.3]];

// Nearest point on the uncut banks, including quays and islands. The tiled
// water surface also has edges in the middle of the harbour.
function bank(rings, x, y) {
  let d2 = 95 * 95, east, north;
  for (const ring of rings) {
    let a = ring[ring.length - 1];
    for (const b of ring) {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const t = unit(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1));
      const u = a[0] + t * dx, v = a[1] + t * dy, d = (x - u) ** 2 + (y - v) ** 2;
      if (d < d2) { east = u; north = v; d2 = d; }
      a = b;
    }
  }
  return east === undefined ? null : { x: east, y: north, d: Math.sqrt(d2) };
}

export function ambience(ac, { city, world, solid, agents, flock, floor }, N, { set, gain, filter, panner, loop, clip, bikeBell }) {
  // Early reflections arrive from either side before the shared diffuse tail.
  // Keep the tap times fixed so driving past a doorway doesn't bend the pitch.
  const sides = [-1, 1].map(s => {
    const delay = ac.createDelay(.1), level = gain(0, panner(N.glass, s * .79));
    delay.delayTime.value = s < 0 ? .018 : .032;
    N.echo.connect(delay); delay.connect(filter('lowpass', 3500, -4, level));
    return level.gain;
  });
  const calls = gain(1, N.glass);
  calls.connect(gain(.37, N.echo));
  let scan = 0, shore, trees = [], green = 0, gullIn = .9, songIn = 1.2, lastSong = -1;
  let calling, ripples, waves, bike, bell, ringAfter = 0, casualAfter = ac.currentTime + 3 + random() * 5;

  function surroundings(me, camera, height) {
    const { x, y } = me, ear = world.height(x, y, me.up) + height + 1.6;
    const e = camera.matrixWorldInverse.elements;
    let left = 0, right = 0, grass = 0;
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, u = Math.cos(a), v = Math.sin(a);
      if (floor(x + 19 * u, y + 19 * v) === 4) grass++;
      for (const r of [3, 6, 10, 16, 24, 32]) {
        if (!solid(x + u * r, y + v * r, ear)) continue;
        const side = e[0] * u - e[8] * v, strength = (1 - r / 40) / 12;
        left += (1 - side) * strength; right += (1 + side) * strength;
        break;
      }
    }
    const walls = (left + right) / 2;
    set(N.echo.gain, me.covered ? 1.38 : .14 + 1.07 * walls, .27);
    set(sides[0], me.covered ? .45 : left * .54, .22);
    set(sides[1], me.covered ? .39 : right * .54, .22);
    set(calls.gain, me.covered ? .34 : 1, .22);

    shore = bank(city.river, x, y);
    N.shore = shore;
    trees.length = 0;
    if (grass && height < 55) for (const p of city.props.trees) {
      if ((x - p[0]) ** 2 + (y - p[1]) ** 2 < 45 ** 2) trees.push(p);
    }
    green = unit(trees.length / 12) * unit(grass / 5) * (1 - walls) / (1 + (height / 18) ** 2);
  }

  // Fade a loop out when leaving its source and release it after the tail.
  function bed(node, name, period, rate, volume, pan) {
    if (volume > .001 && !node) {
      const b = clip(name);
      if (!b) return;
      const p = panner(N.glass, pan), level = gain(0, p);
      node = { p, level, s: loop(b, level, rate, period) };
    }
    if (node) {
      set(node.level.gain, volume, .29);
      set(node.s.playbackRate, rate, .95);
      set(node.p.pan, pan, .23);
      if (!volume) { node.s.stop(ac.currentTime + 1.7); return; }
    }
    return node;
  }

  function water(me, side, height, wind) {
    const d = shore ? Math.hypot(shore.d, height) : 95;
    const near = unit(1 - d / 42) ** 2 * (me.covered ? .45 : 1);
    const pan = shore ? side(shore.x, shore.y) : 0;
    const sea = shore && shore.x > 250;
    ripples = bed(ripples, 'quay', 7.5, .89 + .12 * unit(wind), near * (sea ? .21 : .13), pan * .72);
    waves = bed(waves, 'swell', 6.8, .91 + .23 * unit(wind), sea ? near * (.16 + .3 * unit(wind)) * (N.moored ? .35 : 1) : 0, pan * .4);
  }

  function call(b, [offset, duration], pan, level, rate) {
    const t = ac.currentTime, end = t + duration / rate;
    const p = panner(calls, pan), g = gain(0, p), s = ac.createBufferSource();
    s.buffer = b; s.playbackRate.value = rate; s.connect(g);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + .055);
    g.gain.setValueAtTime(level, end - .12);
    g.gain.linearRampToValueAtTime(0, end);
    s.start(t, offset); s.stop(end);
    return { p, end };
  }

  function birds(dt, me, side, height, { rain, night, dawn }) {
    if (calling) {
      if (ac.currentTime >= calling.end) calling = null;
      else set(calling.p.pan, side(calling.bird.x, calling.bird.y), .07);
    }
    const daylight = unit(1 - night);
    if (!daylight || me.covered) return;
    if (shore && shore.x > 250 && height < 85) {
      const b = clip('gull');
      gullIn -= dt * (1 - .6 * rain) * daylight;
      if (b && gullIn <= 0) {
        gullIn = .5;
        let bird, best = 140;
        const ear = world.height(me.x, me.y) + height + 1.6;
        for (const g of flock.gulls) {
          const d = Math.hypot(g.x - me.x, g.y - me.y, g.z - ear);
          if (d < best) { best = d; bird = g; }
        }
        if (bird) {
          const level = .23 * unit(1 - shore.d / 105) / (1 + best / 40);
          calling = call(b, CRY[random() * CRY.length | 0], side(bird.x, bird.y), level, .88 + .19 * random());
          calling.bird = bird;
          gullIn = 8 + random() * 18;
        }
      }
    }
    if (green > .16 && rain < .85) {
      const b = clip('park');
      songIn -= dt * (.35 + .65 * green) * (dawn ? 1.85 : daylight) * (1 - rain);
      if (b && songIn <= 0) {
        const [x, y] = trees[random() * trees.length | 0];
        lastSong = (lastSong + 1 + (random() * (SONG.length - 1) | 0)) % SONG.length;
        const level = (.062 + .17 * green) / (1 + Math.hypot(x - me.x, y - me.y) / 32);
        call(b, SONG[lastSong], side(x, y), level, .87 + .2 * random());
        songIn = 4.6 + 7 * random();
      }
    }
  }

  function bicycles(me, side, height, wet) {
    const now = ac.currentTime;
    let rider, distance = 22;
    for (const a of agents.bikes) {
      if (!a.p || a.left || a.hit || a.v < .3) continue;
      const d = Math.hypot(a.x - me.x, a.y - me.y, height);
      if (d < distance) { rider = a; distance = d; }
    }
    // A ringing bell stays with its cyclist even if a different bike passes closer.
    if (bell) {
      if (now >= bell.end) bell = null;
      else set(bell.p.pan, side(bell.rider.x, bell.rider.y), .04);
    }
    if (!rider) {
      if (bike) {
        set(bike.level.gain, 0, .08);
        if (now - bike.last > .55) { bike.wheel.stop(now); bike = null; }
      }
      return;
    }
    const { x, y, v, h } = rider, pan = side(x, y);
    const speed = unit(v / 5.5), close = 1 / (1 + (distance / 4.1) ** 2);
    const b = clip('cycle');
    if (b && !bike) {
      const p = panner(N.glass, pan), level = gain(0, p);
      p.connect(gain(.36, N.echo));
      bike = { p, level, wheel: loop(b, level, 1, 2.4) };
    }
    if (bike) {
      const coasting = rider === bike.rider && v < bike.speed - .01;
      set(bike.wheel.playbackRate, .38 + .68 * speed, .07);
      set(bike.p.pan, pan, .055);
      set(bike.level.gain, (coasting ? .46 : .3) * speed * close * (1 + wet * .22), .09);
      bike.rider = rider; bike.speed = v; bike.last = now;
    }

    // A close approach warrants a warning. Other passing riders ring
    // occasionally, with one shared cooldown even in a crowd.
    if (now < ringAfter || v < 2 || distance > 13) return;
    const ahead = (me.x - x) * Math.cos(h) + (me.y - y) * Math.sin(h);
    const warning = v > 3 && ahead > 4 && distance < 10 && distance - ahead < .65;
    if (!warning && (now < casualAfter || ahead < 0)) return;
    const p = panner(N.glass, pan), s = ac.createBufferSource();
    s.buffer = bikeBell(warning || random() < .38);
    s.playbackRate.value = .92 + .21 * random();
    s.connect(gain((warning ? .32 : .23) * Math.sqrt(close), p));
    p.connect(gain(.44, N.echo));
    s.start(now);
    bell = { rider, p, end: now + s.buffer.duration / s.playbackRate.value };
    ringAfter = now + 7 + 4 * random();
    casualAfter = now + 14 + 12 * random();
  }

  return (dt, me, camera, side, height, opts) => {
    if ((scan -= dt) <= 0) {
      scan = .2;
      surroundings(me, camera, height);
      water(me, side, height, opts.wind || 0);
    }
    birds(dt, me, side, height, opts);
    bicycles(me, side, height, opts.wet);
  };
}
