// The person behind the camera: an unsteady hand, a swing round corners, and the dolly zoom.
// The car keeps its size in the picture while the camera moves in and the lens opens (speeding up), or moves out and the lens closes (braking).
import * as THREE from 'three';
const noise = (t, k) => { const i = Math.floor(t), f = t - i, s = f * f * f * (f * (f * 6 - 15) + 10), h = n => { const v = Math.sin((n + k * 57.3) * 127.1) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }; return h(i) + (h(i + 1) - h(i)) * s; };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), tan = d => Math.tan(d * Math.PI / 360);
export function operator(S) {
  let T = 0, swing = 0, rate = 0, push = 0, bank = 0, lead = 0, last = 0, jolt = 0; const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  return {
    get swing() { return swing; }, get lead() { return lead; }, get push() { return push; },
    // before the camera is placed: h = heading, v = speed, yaw = turning speed
    follow(dt, me, snap) {
      dt = Math.min(dt, .05); if (snap) { swing = me.h; rate = push = bank = lead = jolt = 0; last = me.v; }
      const acc = dt > 0 ? (me.v - last) / dt : 0; last = me.v; if (Math.abs(acc) > 25) jolt = Math.min(1, jolt + Math.abs(acc) * .004); jolt *= Math.exp(-dt * 5);
      // a spring that is slow to start, then hurries after the car and settles; a stiffer one when the setting is low
      const loose = S.camSwing, w = 5.4 - 1.5 * Math.min(1.6, loose), z = 1 - .24 * Math.min(1.6, loose); let left = dt; while (left > 1e-5) { const s = Math.min(left, .008), d = wrap(me.h - swing); rate += (d * w * w - (rate - me.yaw * .35) * 2 * z * w) * s; swing += rate * s; left -= s; }
      const off = wrap(swing - me.h), most = 1.15; if (Math.abs(off) > most) { swing = me.h + Math.sign(off) * most; rate = me.yaw; }
      lead += (clamp(me.yaw * Math.min(1, Math.abs(me.v) / 6), -1.4, 1.4) * loose - lead) * (1 - Math.exp(-dt * 3.2)); bank += (clamp(me.yaw * me.v / 9, -1, 1) * .03 * loose - bank) * (1 - Math.exp(-dt * 3));
      // braking bites faster than speeding up
      const want = clamp(acc > 0 ? acc / 5.5 : acc / 8.5, -1, 1) * Math.sign(me.v || 1) * Math.min(1, Math.abs(me.v) / 2.5); push += (want - push) * (1 - Math.exp(-dt * (Math.abs(want) > Math.abs(push) ? 2.6 : 1.7)));
    },
    // lens angle for this moment, and how much nearer or farther the camera must stand to keep the car the same size
    lens(v) { const calm = S.fov + Math.min(10, Math.abs(v) * .4), fov = clamp(calm + (push > 0 ? 17 : 15) * push * S.dolly, 24, 105); return { fov, dolly: tan(calm) / tan(fov) }; },
    // after it has been aimed: rough = how uneven the paving is, 0..1
    hold(dt, camera, me, rough) {
      T += dt; const v = Math.abs(me.v), k = S.camShake; if (k <= 0 && !bank) return; const go = Math.min(1, v / 14), slow = (.0022 + .0062 * go + .02 * jolt) * k, step = (.0004 + .0016 * go) * k, shake = (.0010 * go + .0026 * rough * Math.min(1, v / 7) + .012 * jolt) * k;
      e.set(noise(T * .75, 1) * slow + noise(T * 2.3, 2) * step * 2 + noise(T * 13, 3) * shake, noise(T * .62, 4) * slow * 1.25 + noise(T * 1.9, 5) * step * 2 + noise(T * 11, 6) * shake * .7, noise(T * .5, 7) * slow * .9 + noise(T * 9, 8) * shake * .5 - bank); camera.quaternion.multiply(q.setFromEuler(e));
      const p = (.012 + .035 * go) * k; camera.position.x += noise(T * .9, 10) * p; camera.position.y += (noise(T * 1.3, 11) * p + noise(T * 12, 12) * shake * 1.6); camera.position.z += noise(T * .8, 13) * p;
    },
  };
}
