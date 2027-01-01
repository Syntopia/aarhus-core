// How people on foot keep clear of each other and of what stands on the pavement: shelters, posts, benches, parked bikes. Plain numbers, without three.js, so that it can be tested in node.
// Each looks a few metres ahead and steps aside in good time (steer); whoever is too close all the same is moved apart (part). By rule: distances, pace, and that one keeps to the right when two meet head on.
const hyp = Math.hypot, CELL = 3, key = (x, y) => Math.floor(x / CELL) * 65536 + Math.floor(y / CELL);
export const APART = .5, ROOM = .24; // between two people's middles, and from a person's middle to a thing
// things(x, y): what stands in the cell there, as [x, y, radius, level]. open(x, y, up): metres to the nearest wall. road(x, y): on the roadway
export function manners({ things, open, road }) {
  const grid = new Map(), each = (x, y, fn) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = grid.get(key(x + i * CELL, y + j * CELL)); if (l) for (const b of l) fn(b); } };
  const still = a => !a.p || a.hold && hyp(a.hold[0] - a.x, a.hold[1] - a.y) < .15, level = (b, up) => b === undefined || !!b === !!up;
  // what stands within 5 m; it is looked up anew three times a second
  const around = (a, dt) => { if (a.seen && (a.look2 -= dt) > 0 && hyp(a.x - a.seenX, a.y - a.seenY) < 1.5) return a.seen; a.look2 = .33; a.seenX = a.x; a.seenY = a.y; const l = a.seen = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of things(a.x + i * 6, a.y + j * 6) || []) if (level(b[3], a.up) && hyp(b[0] - a.x, b[1] - a.y) < 5 + b[2]) l.push(b); return l; };
  // may one step to (x, y)? Not into a wall, and not off the kerb
  const fits = (a, x, y) => open(x, y, a.up) > .33 && (a.up || !road(x, y) || road(a.x, a.y));
  return {
    // once for each picture: where everybody is and how they move. lists: of walkers, and of those who stand or sit
    gather(walkers, others, near, dt) { grid.clear(); const put = a => { const k = key(a.x, a.y), l = grid.get(k); l ? l.push(a) : grid.set(k, [a]); };
      for (const a of walkers) if (a.p && !a.hit && a.x !== undefined) { const u = (a.x - (a.lx ?? a.x)) / (dt || 1), v = (a.y - (a.ly ?? a.y)) / (dt || 1), jump = u * u + v * v > 30; a.mx = jump ? 0 : u; a.my = jump ? 0 : v; a.lx = a.x; a.ly = a.y; put(a); }
      for (const l of others) for (const a of l) if (!a.hit && !a.away && !a.roof && Math.abs(a.x - near.x) < 130 && Math.abs(a.y - near.y) < 130) { a.mx = a.my = 0; put(a); } },
    // is somebody or something there already? For those who look for a place to stand
    taken(a, x, y) { let t = false; each(x, y, b => { if (b !== a && b !== a.mate && hyp(b.x - x, b.y - y) < .7) t = true; }); return t || (things(x, y) || []).some(b => level(b[3], a.up) && hyp(b[0] - x, b[1] - y) < b[2] + .25); },
    // (ux, uy): the way one is going. Moves a's own offset from the line it follows (px, py), and returns how much of its pace it keeps
    steer(a, ux, uy, dt) {
      const sp = a.sp, step = (q, rate) => { a.px -= uy * q * Math.min(1, rate * dt / Math.abs(q)); a.py += ux * q * Math.min(1, rate * dt / Math.abs(q)); a.aside = .6; }; let pace = 1;
      // things: those in the way, joined with their neighbours, have two ends; one goes round the nearer that leaves room
      const l = []; for (const b of around(a, dt)) { const X = b[0] - a.x, Y = b[1] - a.y, u = X * ux + Y * uy, w = Y * ux - X * uy, r = b[2] + ROOM + .08; if (u > -r * .7 && u < 3 + r) l.push([w - r, w + r, u]); }
      let lo = 0, hi = 0, far = 0, hit = false; for (let more = true; more;) { more = false; for (const q of l) if (!q.in && q[0] < hi + .02 && q[1] > lo - .02 && (hit || q[0] < -.02 && q[1] > .02)) { q.in = more = hit = true; lo = Math.min(lo, q[0]); hi = Math.max(hi, q[1]); far = far ? Math.min(far, q[2]) : q[2]; } }
      if (hit) { const cost = q => { const f = Math.max(.2, far), x = a.x + ux * f - uy * q, y = a.y + uy * f + ux * q; return Math.abs(q) + (fits(a, x, y) ? 0 : 6) + (open(x, y, a.up) < .25 ? 30 : 0); }; if (!a.veer) a.veer = cost(lo) < cost(hi) ? -1 : 1; step(a.veer < 0 ? lo : hi, sp * 1.1); } else a.veer = 0;
      // people: who will be too close within two seconds or so?
      each(a.x, a.y, b => { if (b === a || b === a.mate || !!b.up !== !!a.up) return; const X = b.x - a.x, Y = b.y - a.y, vx = b.mx - ux * sp, vy = b.my - uy * sp, v2 = vx * vx + vy * vy; if (v2 < .05) return; const t = -(X * vx + Y * vy) / v2; if (t < 0 || t > 2.4) return;
        const cx = X + vx * t, cy = Y + vy * t, w = cy * ux - cx * uy; if (cx * cx + cy * cy > .4) return; let s = Math.abs(w) < .1 ? -1 : -Math.sign(w); const ok = s => fits(a, a.x - uy * s * .45 + ux * .4, a.y + ux * s * .45 + uy * .4); if (!ok(s)) { s = -s; if (!ok(s)) { if (X * ux + Y * uy > 0) pace = Math.min(pace, t < 1 ? .15 : .5); return; } }
        step(s * (.64 - Math.min(.6, w * -s)), .75); if (t < .7 && X * ux + Y * uy > 0) pace = Math.min(pace, .6); });
      return pace; },
    // who stands in somebody or something is moved out, never into a wall or off the kerb
    part(a, dt) { if (still(a)) return; let x = a.x, y = a.y; const out = (bx, by, r, share, rate) => { let X = x - bx, Y = y - by, d = hyp(X, Y); if (d >= r) return; if (d < .01) { X = Math.cos(a.n || 1); Y = Math.sin(a.n || 1); d = 1; r = 1.05; } const m = Math.min((r - d) * share, rate * dt); x += X / d * m; y += Y / d * m; };
      each(a.x, a.y, b => { if (b !== a && b !== a.mate && !!b.up === !!a.up) out(b.x, b.y, APART, still(b) ? 1 : .5, a.red ? .35 : 1.4); }); for (const b of around(a, dt)) out(b[0], b[1], b[2] + ROOM - .02, 1, 2.4);
      if ((x !== a.x || y !== a.y) && fits(a, x, y)) { a.x = x; a.y = y; } },
  };
}
