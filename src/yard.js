// Local gatherings are built alongside their furniture. They share the town's people and animations.
import { rnd } from './shapes.js';

export function yard() {
  const locals = [];
  function guest([x, y], z, h, sit = false, roof = false) {
    const a = { x, y, z, h, sit, roof, ph: rnd(x, y), hide: 1 };
    locals.push(a);
    return a;
  }
  function table(g, z, offset, spacing, i, occupied) {
    // At least one pair facing across the table, sometimes joined by friends.
    for (const side of [-1, 1]) for (const seat of [-1, 1]) {
      if (seat === 1 && rnd(i, side) < .48) continue;
      const p = g(spacing * seat + .08 * (rnd(i, seat + side) - .5), offset * side);
      if (!occupied?.(...p)) guest(p, z, g.a - side * Math.PI / 2, true);
    }
  }
  function chat(x, y, h, z = .1, third = false) {
    const dx = .68 * Math.cos(h), dy = .68 * Math.sin(h);
    guest([x - dx, y - dy], z, h);
    guest([x + dx, y + dy], z, h + Math.PI);
    if (third) guest([x - 1.03 * dy / .68, y + 1.03 * dx / .68], z, h - Math.PI / 2);
  }
  // The paths stay inside the yards or on the folded roof. Pause and turn at either end.
  function stroll(from, to, floor = () => .1, roof = false) {
    const [x, y] = from, dx = to[0] - x, dy = to[1] - y, length = Math.hypot(dx, dy), h = Math.atan2(dy, dx);
    const speed = .89 + .42 * rnd(x, y);
    let u = rnd(y, x), dir = 1, rest = 0;
    const a = guest([x + dx * u, y + dy * u], floor(u), h, false, roof);
    a.stroll = (dt, stride, me) => {
      if (rest > 0) { rest -= dt; return false; }
      const turn = h + (dir < 0 ? Math.PI : 0) - a.h;
      a.h += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 7);
      if (Math.cos(turn) < .86 || (!roof && me.afoot && Math.hypot(me.x - a.x - .65 * Math.cos(h) * dir, me.y - a.y - .65 * Math.sin(h) * dir) < .72)) return false;
      const next = Math.max(0, Math.min(1, u + dir * speed * dt / length));
      a.ph += Math.abs(next - u) * length / stride;
      u = next; a.x = x + dx * u; a.y = y + dy * u; a.z = floor(u);
      if (u === 0 || u === 1) { dir *= -1; rest = 2 + rnd(x, u) * 5; }
      return true;
    };
  }
  return { locals, guest, table, chat, stroll };
}
