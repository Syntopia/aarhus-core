// The houses near whoever is being followed. A tile of 110 m is made by a worker (build.js) when it comes within `reach`, and thrown away beyond it; the plain ones (distant.js) stand there instead.
// The start asks for all that are within reach at once, nearest first.
import { meshOf } from './mesh.js';
import { plots } from './buildings.js';
import { SHOPS } from './rooms.js';
import { TILE } from './tiles.js';
const AWAY = 80; // metres further out before a tile goes than when it comes
export function homes({ scene, city, count: [nx, ny], mat, store, team, arrive, plain, crowns, reach, near, home, added, removed, uncrown }) {
  const [x0, y0] = city.frame, which = c => Math.max(0, Math.min(ny - 1, Math.floor((c[1] - y0) / TILE))) * nx + Math.max(0, Math.min(nx - 1, Math.floor((c[0] - x0) / TILE)));
  const plan = (city, near, of = '') => [...plots(city)].map(([key, list]) => { const [i, j] = key.split(',').map(Number); return { key: of + key, list, near: near(list), o: [i * 110, -(j + 1) * 110], x: (i + .5) * 110, y: (j + .5) * 110, state: 0, mesh: null, known: false, of }; }), all = plan(city, list => [...new Set(list.map(b => which(city.buildings[b].c)))]), by = new Map(all.map(t => [t.key, t]));
  const off = (t, x, y) => Math.hypot(Math.max(0, Math.abs(t.x - x) - 55), Math.max(0, Math.abs(t.y - y) - 55)), job = ({ key, list, near, o }) => ({ key, list, near, o });
  let asked = 0, wait = 0, closeBy, allUp; const standing = new Promise(ok => { closeBy = ok; }), every = new Promise(ok => { allUp = ok; }), first = all.map(t => [off(t, home.x, home.y), t]).filter(e => e[0] < reach).sort((a, b) => a[0] - b[0]), close = new Set(first.filter(e => e[0] < near).map(e => e[1].key)), start = new Set(first.map(e => e[1].key));
  const drop = t => { t.state = 0; plain.real(t.key, false); if (t.mesh) { removed(t.mesh); scene.remove(t.mesh); store.forget(t.mesh); t.mesh = null; } };
  // state: 0 the plain ones stand there, 1 asked for, 2 here, 3 could not be made: the plain ones stay, and it is tried again when one comes back
  const settled = d => { if (close.delete(d.key) && !close.size) closeBy(); if (start.delete(d.key) && !start.size) allUp(); out.told?.(first.length - start.size, first.length); };
  const take = d => { const t = by.get(d.key); if (!t || t.state !== 1) return; asked--; if (t.gone) { by.delete(t.key); return; } if (d.error) { t.state = 3; return settled(d); } t.state = 2; if (d.mesh) { t.mesh = meshOf(d.mesh, mat); t.mesh.name = 'houses ' + d.key; scene.add(t.mesh); store.keep(t.mesh, Infinity); if (!t.of) added(t.mesh); } plain.real(t.key, true);
    // shops and the small things on the roofs are light, so they stay once they are known
    if (!t.known) { t.known = true; SHOPS.push(...d.shops); t.shops = d.shops; t.bits = crowns(d.bits, d.shops.length ? t : null); } settled(d); };
  const out = { standing, every, all,
    // the houses of a tile of the outer town: buildings with gaps, as numbered. k: the name the worker knows the tile by
    add(k, buildings) { for (const t of plan({ buildings }, () => [k], k + ':')) { all.push(t); by.set(t.key, t); } },
    remove(k) { const of = k + ':', gone = new Set(); for (let i = all.length - 1; i >= 0; i--) { const t = all[i]; if (t.of !== of) continue; all.splice(i, 1); if (t.state === 1) t.gone = true; else by.delete(t.key); if (t.mesh) drop(t); if (t.known) { for (const s of t.shops) gone.add(s); uncrown(t.bits); } } if (gone.size) { let n = 0; for (const s of SHOPS) if (!gone.has(s)) SHOPS[n++] = s; SHOPS.length = n; } }, told: null, get waiting() { return asked; }, get here() { return all.filter(t => t.state === 2).length; },
    begin(data) { for (const [, t] of first) t.state = 1; asked = first.length; team.houses(data, first.map(e => job(e[1])), d => arrive(() => take(d))); },
    // is one of the houses' tiles within r metres still missing?
    lacks: (x, y, r) => all.some(t => t.state < 2 && off(t, x, y) < r),
    // to: where one is about to go, and to.then where after that. What stands close to those two comes before what is further off here
    tick(x, y, to) { if (start.size || wait-- > 0) return; wait = 8; let next = null, best = reach; for (const t of all) { if (t.state === 1) continue; const o = off(t, x, y), a = to ? off(t, to.x, to.y) : 1e9, b = to?.then ? off(t, to.then.x, to.then.y) : 1e9; if (t.state > 1) { if (Math.min(o, a, b) > reach + AWAY) drop(t); continue; } const d = o < 220 ? o - 900 : a < 220 ? a - 600 : b < 220 ? b - 300 : Math.min(o, a + reach * .4); if (d < best) { best = d; next = t; } } if (next && asked < 3) { next.state = 1; asked++; team.house(job(next)); wait = 0; } } };
  return out;
}
