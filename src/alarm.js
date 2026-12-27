// The alarm of a parked car that is hit: its warning lights blink and it makes itself heard (sound.js reads `on`), until it gives up. How long, how hard a knock it takes and which of three sounds a car has are by rule.
// One blink per cut in alarm.mp3. The horn, low sweep and double chirp run back to back.
export const PACE = [.84, .74, .64];
const FAR = 200;
export const KNOCK = 1.1; // m/s
export function alarms() {
  const on = new Map(), hush = o => { o.own.light(0); on.delete(o); };
  return { on,
    // o: a parked car (life.js), hit at v m/s. One more knock while it sounds only makes it last longer
    start(o, v) { if (!o?.own?.light || v < KNOCK) return; const a = on.get(o); if (a) a.end = Math.max(a.end, a.t + 9); else on.set(o, { t: -.18, end: 17 + o.own.seed * 7, kind: Math.floor(o.own.seed * 2.999) }); },
    tick(dt, me) { for (const [o, a] of on) { const p = o.at || o; a.t += dt; a.x = p.x; a.y = p.y; if (a.t > a.end || Math.hypot(p.x - me.x, p.y - me.y) > FAR) hush(o); else o.own.light(a.t > 0 && a.t % PACE[a.kind] < PACE[a.kind] * .5 ? 3 : 0); } },
    clear() { for (const o of [...on.keys()]) hush(o); } };
}
