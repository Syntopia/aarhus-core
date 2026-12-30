// Short, shared Web Audio buffers. Only the street reflections need the device's sample rate.
// Wrap the tails of individual sounds onto the start so the loops need no fade or silent gap.
import { PACE } from './alarm.js';
const random = Math.random, noise = () => 2 * random() - 1, tau = 2 * Math.PI;

export function samples(ac) {
  function make(rate, seconds, channels, fill) {
    const b = ac.createBuffer(channels, Math.round(rate * seconds), rate);
    for (let i = 0; i < channels; i++) fill(b.getChannelData(i), rate);
    return b;
  }

  const white = make(24000, 2.7, 1, d => {
    for (let i = 0; i < d.length; i++) d[i] = noise();
  });

  // One four-cylinder cycle takes 1/15 s at 1800 rpm. The firing order repeats,
  // but the charge, timing and rush of gas past the exhaust valves vary a little.
  const motor = make(24000, 24 / 15, 1, (d, rate) => {
    const strength = [1, .84, .94, .8], spacing = rate / 60;
    const firing = new Float32Array(spacing);
    for (let j = 0; j < spacing; j++) {
      const t = j / spacing;
      const pulse = (1 - 14 * t) * Math.exp(-10 * t) * Math.min(1, t * 38);
      const tail = Math.sin(tau * (2.7 * t - .65 * t * t)) * (1 - t) ** 3;
      firing[j] = pulse + .39 * tail;
    }
    let air = 0;
    for (let i = 0; i < 96; i++) {
      const start = Math.round((i + .06 + .024 * noise() + .015 * Math.sin(i * .31)) * spacing);
      const power = strength[i % 4] * (1 + .13 * noise());
      for (let j = 0; j < spacing; j++) {
        const t = j / spacing;
        air += .32 * (noise() - air);
        d[(start + j) % d.length] += power * (firing[j] + air * (.72 - .62 * t));
      }
    }
  });

  // A pair of tyre tracks. Playback speed sets the number of joints crossed per
  // second. The suspension and tyre resonances are filters at fixed frequencies.
  const joints = make(12000, 2, 2, d => {
    for (let i = 0; i < 64; i++) {
      const start = Math.floor((i + .38 * noise() + 1) * d.length / 64), a = .2 + random() ** 2;
      for (let j = 0; j < 80; j++) {
        const t = j / 80;
        d[(start + j) % d.length] += a * (1 - t) ** 3 * (Math.sin(tau * t) + .55 * noise());
      }
    }
  });

  // The two tyres chatter at slightly different pitches. Small, irregular
  // changes in grip disturb both the pitch and the overtones.
  const treadSlip = make(12000, 1.6, 1, (d, rate) => {
    const overlap = 600;
    for (const hz of [902, 1018]) {
      let p = 0, grip = 0;
      for (let i = 0; i < d.length + overlap; i++) {
        grip += .012 * (noise() - grip);
        p += tau * (hz + 720 * grip + 148 * noise()) / rate;
        const wave = Math.sin(p) + (.32 + grip) * Math.sin(2 * p) + .13 * Math.sin(3 * p);
        d[i % d.length] += .42 * wave * Math.min(1, i / overlap, (d.length + overlap - i) / overlap);
      }
    }
  });

  // The very short high transients that stand out above distant rain.
  // Some drops break up and hit a second time just after the first.
  const drops = make(24000, 3.7, 1, (d, rate) => {
    for (let i = 0; i < 165; i++) {
      const start = random() * d.length | 0, size = random() ** 3;
      const length = rate * (.002 + .008 * size), a = .13 + .36 * size;
      const pitch = (3100 + 4200 * random() - 1200 * size) * tau / rate;
      let y = 0;
      for (let j = 0; j < length; j++) {
        const t = j / length, x = noise();
        y += (.8 - .55 * size) * (x - y);
        const tap = Math.sin(pitch * j * (1 + .21 * t));
        d[(start + j) % d.length] += a * (1 - t) * (1 - t) * (y + .32 * tap) * Math.min(1, j / 3);
      }
      if (size > .6) {
        const at = start + Math.round(rate * (.008 + .022 * random()));
        for (let j = 0; j < 140; j++) d[(at + j) % d.length] += .092 * noise() * (1 - j / 140);
      }
    }
  });

  // Drops on the roof have a short low knock and a little bright tick.
  // The metal rings at its own pitch, regardless of the size of the drop.
  const taps = make(12000, 3.6, 1, (d, rate) => {
    for (let i = 0; i < 330; i++) {
      const start = random() * d.length | 0, size = random() ** 2;
      const a = .075 + .24 * size, length = rate * (.003 + .01 * size);
      let body = 0;
      for (let j = 0; j < length; j++) {
        const t = 1 - j / length, x = noise();
        body += .28 * (x - body);
        d[(start + j) % d.length] += a * t * t * (body + .49 * x * t);
      }
    }
  });

  const street = make(ac.sampleRate, .54, 2, (d, rate) => {
    const decay = Math.exp(-11 / rate);
    let level = 1, y = 0;
    for (let i = Math.floor(.015 * rate); i < d.length; i++) {
      y += .28 * (noise() - y);
      d[i] = y * level;
      level *= decay;
    }
  });

  // The striker and the beating modes of a small metal dome. Bake both
  // taps into one buffer so even a double ring takes one playback voice.
  const bells = [];
  function bikeBell(double) {
    return bells[+double] ??= make(22050, 1.4, 1, (d, rate) => {
      const gap = Math.round(.15 * rate);
      for (let i = 0; i < d.length; i++) {
        const t = i / rate, p = tau * 1550 * t;
        const ring = (.42 * Math.sin(p) + .25 * Math.sin(1.007 * p)) * Math.exp(-5 * t)
          + .28 * Math.sin(2.36 * p) * Math.exp(-10 * t) + .18 * Math.sin(3.79 * p) * Math.exp(-26 * t);
        const tap = ring * Math.min(1, t * 850) + (.36 * noise() + .2 * Math.sin(.41 * p)) * Math.exp(-175 * t);
        d[i] += tap;
        if (double && i + gap < d.length) d[i + gap] += .72 * tap;
      }
    });
  }

  // One high-low cycle per service, shared by all vehicles of that type.
  // The next horn starts as the previous one dies away, even across the seam.
  const horns = {};
  function sirenLoop(type) {
    const police = type === 'poli', beat = police ? .305 : .505;
    return horns[type] ??= make(16000, 2 * beat, 1, (d, rate) => {
      const tones = police ? [620, 825] : [414, 553];
      for (let j = 0; j < 2; j++) {
        const start = j * d.length / 2;
        for (let i = 0; i < (beat + .06) * rate; i++) {
          const t = i / rate, attack = 1 - Math.exp(-t / .009);
          const env = attack * Math.exp(-Math.max(0, t - beat + .009) / .012);
          // A slight rise as the horn opens, stronger on the ambulance.
          const p = tau * tones[j] * (t - (police ? .00022 : .00083) * attack);
          const body = Math.sin(p) + (police ? .13 : .72) * Math.sin(2 * p - .7);
          const buzz = Math.sin(3 * p) + .4 * Math.sin(5 * p);
          const brass = police ? .57 * buzz : .45 * buzz + .34 * Math.sin(4 * p + .5);
          const edge = .9 + .66 * Math.exp(-t / .05) + .10 * Math.sin(tau * 12 * t);
          d[(start + i) % d.length] += (j ? .54 : .59) * env * (body + edge * brass);
        }
      }
    });
  }
  // Car alarms: the car's own horn, a rising wail, and two quick notes in turn.
  const alarms = [];
  function alarmLoop(kind) {
    const length = PACE[kind];
    return alarms[kind] ??= make(22050, length, 1, (d, rate) => {
      let p = 0, p2 = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / rate;
        if (!kind) {
          const env = (1 - Math.exp(-t / .006)) * Math.exp(-Math.max(0, t - .4) / .014);
          let y = 0;
          for (const hz of [418, 512]) for (let k = 1; k < 9; k++) y += Math.sin(tau * hz * k * t + k * k) / k ** .8;
          d[i] = env * .5 * Math.tanh(.62 * y);
        } else if (kind === 1) {
          const u = t / length, edge = Math.min(1, u * 40, (1 - u) * 40);
          p += tau * (720 + 1050 * u * u) / rate;
          d[i] = edge * .5 * Math.tanh(1.8 * Math.sin(p) + .5 * Math.sin(3 * p));
        } else {
          const u = t % .16, edge = Math.min(1, u / .004, (.16 - u) / .006);
          p2 += tau * (Math.floor(t / .16) % 2 ? 1180 : 1560) / rate;
          d[i] = edge * .46 * Math.tanh(1.9 * Math.sin(p2) + .4 * Math.sin(2 * p2));
        }
      }
    });
  }
  return { white, motor, joints, treadSlip, drops, taps, street, sirenLoop, alarmLoop, bikeBell };
}
