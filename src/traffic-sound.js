// Fixed voices for ordinary passing traffic. Horns and emergency calls have
// their own queues so a collision can still be heard in a traffic jam.
export const CAR_VOICES = 4;
const pitch = { small: 1.16, hatch: 1.04, estate: .96, suv: .9, van: .82, bus: .68, ambu: .83, fire: .66, ladder: .64 };

// Measure the change in range to include the listener's movement. Ignore
// discontinuities after a jump, a long pause or a change of vehicle.
export function doppler(previous, distance, elapsed) {
  if (!(elapsed > 0 && elapsed < .25)) return 1;
  const closing = (previous - distance) / elapsed;
  return Math.abs(closing) <= 80 ? 343 / (343 - closing) : 1;
}

export function passingCars(voices, nearby, now, side, wet, set) {
  // Moving traffic carries farther than idling engines. Prefer an existing
  // voice in a close tie so two cars abreast don't keep trading places.
  for (const q of nearby) {
    const { car, d } = q;
    const heavy = /^(bus|van|fire|ladder)$/.test(car.type);
    const speed = Math.min(1, car.v / 11);
    q.level = car.hit ? 0 : (.051 + .4 * speed) * (heavy ? 1.24 : 1) / (1 + (d / 6.4) ** 2);
    q.rank = q.level * (voices.some(n => n.car === car) ? 1.2 : 1);
  }
  nearby.sort((a, b) => b.rank - a.rank);
  nearby.length = Math.min(nearby.length, voices.length);
  for (const n of voices) if (!nearby.some(q => q.car === n.car && q.level)) n.car = null;
  for (const { car, d, level } of nearby) {
    if (!level) continue;
    const n = voices.find(n => n.car === car) || voices.find(n => !n.car);
    const shift = n.car ? doppler(n.distance, d, now - n.time) : 1;
    n.car = car; n.distance = d; n.time = now;
    const speed = Math.min(1.3, car.v / 11);
    const tune = (pitch[car.type] || 1) * (1 + .014 * ((car.no ?? 3) % 7 - 3));
    const rate = (.47 + .77 * speed) * tune * shift;
    set(n.engine.playbackRate, rate, .035);
    // More of the high mechanical note reaches us on approach. The
    // exhaust dominates behind the vehicle as it recedes.
    const approach = Math.min(1, Math.max(0, .5 + 13 * (shift - 1)));
    set(n.pipe.frequency, (350 + (530 + 420 * approach) * speed) * shift / (1 + d / 24), .055);
    set(n.body.frequency, 300 * rate, .035);
    set(n.tread.gain, speed * (.92 + .67 * wet + .65 * approach) / (1 + d / 16), .05);
    set(n.g.gain, level, .045);
    set(n.p.pan, side(car.x, car.y), .028);
  }
  for (const n of voices) if (!n.car) set(n.g.gain, 0, .08);
}
