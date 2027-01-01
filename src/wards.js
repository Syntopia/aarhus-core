// The outer town, out past Ringvejen and west to Gellerupparken: tiles of 512 m ("wards", made by scripts/outer.mjs) that are fetched when somebody comes near and thrown away again, so its size costs nothing at the start.
// Two rings round whoever is followed. Within `near` a tile is there in full: grids, ground, houses, street things, streets for the traffic. Within `sight` it is only what one sees from afar (far.js).
// All of it comes in pieces, and each piece joins the game in a picture of its own (arrive in main.js). Every part of the game that must know of a tile has an add and a remove.
import * as THREE from 'three';
import { fetchFar, fetchWard, TILE } from './tiles.js';
import { meshOf, tilesOf } from './mesh.js';
import { dents } from './repairs.js';
import { each } from './far.js';
const KEEP = 220, FIRST = 10000, EACH = 1000; // metres further out before a tile goes than when it comes; the number of the first house, and room for so many in each tile
export function wards({ scene, city, cells, maps, store, team, arrive, mat, wet, plain, homes, things, alive, world, hits, solid, falling, spans: { near, sight, paved }, changed, failed }) {
  const [X0, Y0] = city.frame, all = city.whole.wards.map(([i, j], n) => ({ i, j, n, k: i + ',' + j, x: X0 + i * TILE, y: Y0 + j * TILE, state: 0, seen: 0, far: null, meshes: [], undo: [] })), by = new Map(all.map(t => [t.k, t]));
  const off = (t, x, y) => Math.hypot(Math.max(0, Math.abs(t.x + 256 - x) - 256), Math.max(0, Math.abs(t.y + 256 - y) - 256)), show = (m, on) => { if (m) m.layers.mask = on ? 1 : 0; };
  let wait = 0, coming = 0, looking = 0, on = false;

  // ---------- from afar ----------
  const lose = t => { for (const m of t.view || []) if (m) { scene.remove(m); m.geometry.dispose(); } t.view = null; t.seen = 0; };
  const views = d => { const t = by.get(d.k); if (!t || t.seen !== 1) return; looking--; if (d.error) { t.seen = 3; return; } t.seen = 2; t.view = [d.land && plain.view(d.land, d.o, true), d.block && plain.view(d.block, d.o)]; for (const m of t.view) if (m) scene.add(m); show(t.view[1], t.state !== 2); };

  // ---------- near by ----------
  // state: 0 away, 1 on its way, 2 here, 3 could not be had (tried again when one comes back)
  const put = (t, m, far) => { scene.add(m); store.keep(m, far); t.meshes.push(m); };
  const PARTS = {
    plan(t, { base, buildings }) { t.buildings = buildings; const list = []; buildings.forEach((b, i) => { list[base + i] = b; }); const s = solid.add(buildings); maps.add(t.i, t.j, buildings); t.undo.push(() => { solid.remove(s); maps.remove(t.i, t.j, buildings); }); t.list = list; },
    streets(t, { roads, junctions, holes }) { t.roads = roads; t.junctions = junctions; t.dent = dents(holes); things.iron.add(holes); t.undo.push(() => things.iron.remove(holes)); },
    soil(t, { land, water }) { const l = tilesOf(land, mat); for (let n = 0; n < l.length; n += 4) arrive(() => { if (t.state === 1) for (const m of l.slice(n, n + 4)) { m.name = 'ground'; put(t, m, paved); } }); if (water?.P?.length !== 0 && water) arrive(() => { if (t.state !== 1) return; const m = meshOf(water, wet); m.renderOrder = 1; m.castShadow = false; m.name = 'water'; put(t, m, Infinity); }); },
    steel(t, { d }) { for (const m of tilesOf(d, mat)) { m.name = 'rails'; put(t, m, 420); } },
    distant(t, { list }) { const names = []; for (let n = 0; n < list.length; n += 5) arrive(() => { if (t.state === 1) for (const d of list.slice(n, n + 5)) { plain.add(d, t.k + ':'); names.push(t.k + ':' + d.key); } }); t.undo.push(() => { for (const k of names) plain.remove(k); }); arrive(() => { if (t.state !== 1) return; homes.add(t.k, t.list); t.undo.push(() => homes.remove(t.k)); }); },
    props(t, { props, strip }) {
      const { steps, take } = things.dress(props, strip, alive.agents.lights.posts); for (const f of steps) arrive(() => { if (t.state === 1) f(); });
      arrive(() => { const d = take(); if (t.state !== 1) return d.gone();
        const cars = alive.grow(t.k, t.n * 977, t.roads, props.cars, props.crossings), block = [...d.block, ...cars.block], items = [...d.items, ...cars.items], lights = t.junctions.length ? alive.agents.lights.add(t.junctions, props.signals, props.men) : null;
        world.block.push(...block); hits.add(block); falling().add(items, block); things.lights.push(...d.lights); t.lamps = props.lamps; t.trees = props.trees; t.crossings = props.crossings;
        t.undo.push(() => { falling().remove(items, block); hits.remove(block); let n = 0; const gone = new Set(block); for (const b of world.block) if (!gone.has(b)) world.block[n++] = b; world.block.length = n; const dark = new Set(d.lights); n = 0; for (const l of things.lights) if (!dark.has(l)) things.lights[n++] = l; things.lights.length = n; if (lights) alive.agents.lights.remove(lights); alive.shrink(t.k, props.crossings); cars.gone(); d.gone(); }); });
      arrive(() => { if (t.state !== 1) return; t.state = 2; coming--; show(t.view?.[1], false); t.list = null; changed(t); });
    },
  };
  const parts = d => { const t = by.get(d.k); if (!t || t.state !== 1 || t.turn !== d.turn) return; if (d.error) return fail(t, d.error); arrive(() => { if (t.state === 1) PARTS[d.part](t, d); }); };
  const fail = (t, why) => { console.warn('Could not get the tile', t.k, why); drop(t); t.state = 3; t.late = performance.now(); failed(t); };
  const drop = t => { if (t.state === 1) coming--; t.state = 0; for (const f of t.undo.splice(0).reverse()) f(); for (const m of t.meshes.splice(0)) { scene.remove(m); store.forget(m); } cells.remove(t.i, t.j); team.unward(t.k); t.buildings = t.roads = t.junctions = t.dent = t.list = t.lamps = t.trees = null; show(t.view?.[1], true); changed(t); };
  const load = async t => { const turn = (t.turn || 0) + 1, gone = () => t.state !== 1 || t.turn !== turn; t.state = 1; t.turn = (t.turn || 0) + 1; coming++; try { const [text, ...blocks] = await fetchWard(t.i, t.j); if (gone()) return; await cells.add(t.i, t.j, blocks); if (gone()) return t.state ? 0 : cells.remove(t.i, t.j); team.ward({ k: t.k, turn: t.turn, base: FIRST + t.n * EACH, box: [t.x, t.y], text }, parts); } catch (e) { if (!gone()) fail(t, e.message); } };

  const out = { all, far: null,
    // the houses of the start stand: from now on tiles may come. told: the far view is known, for the map
    async begin(told) { on = true; try { const bytes = await fetchFar(); team.far(bytes, l => { if (l.error) return console.warn('The far view of the outer town is missing:', l.error); for (const d of l) { const t = by.get(d.k); if (t) t.far = d; } out.far = l; told(); }); } catch (e) { console.warn(e); } },
    // p: where one is; to: where one is about to go, whose tiles come first, and then those here
    // A cut can cross the whole town. Retire the last district before the new shot opens.
    tick(p, to, changing = false) { if (!on || (!changing && wait-- > 0)) return; wait = 6; let next = null, best = to ? near * 3 : near, look = null, b2 = sight; for (const t of all) { const o = off(t, p.x, p.y), q = to ? off(t, to.x, to.y) : 1e9, r = to?.then ? off(t, to.then.x, to.then.y) : 1e9, d = Math.min(o, q, r), first = !to ? d : q < near ? q : o < near ? o + near : r < 300 ? r + near * 2 : 1e9; if (t.state === 0 || t.state === 3 && performance.now() - t.late > 15000) { if (first < best) { best = first; next = t; } } else if (t.state !== 3 && d > near + KEEP) drop(t); if (!t.far) continue; if (t.seen === 0) { if (d < b2) { b2 = d; look = t; } } else if (t.seen > 1 && d > sight + 300) lose(t); }
      if (next && coming < 2) load(next); if (look && looking < 2) { look.seen = 1; looking++; team.view({ k: look.k, x: look.x, y: look.y, d: look.far }, d => arrive(() => views(d))); wait = 0; } },
    at: (x, y) => by.get(Math.floor((x - X0) / TILE) + ',' + Math.floor((y - Y0) / TILE)),
    // is everything there within r metres?
    ready: (x, y, r = 70) => !all.some(t => t.state !== 2 && off(t, x, y) < r), lost: (x, y) => all.some(t => t.state === 3 && off(t, x, y) < 5),
    get here() { return all.filter(t => t.state === 2); }, get busy() { return coming; },
    dent(x, y) { const t = out.at(x, y); return t?.dent ? t.dent.dent(x, y) : 0; }, iron(x, y) { return out.at(x, y)?.dent?.hit.iron || 0; },
    // lamps and trees whose light or shade falls on the square of 256 m with the corner x, y
    shine(x, y) { const lamps = [], trees = []; for (const t of all) if (t.lamps && t.x < x + 276 && t.x + 532 > x && t.y < y + 276 && t.y + 532 > y) { lamps.push(...t.lamps.filter(l => l[0] > x - 20 && l[0] < x + 276 && l[1] > y - 20 && l[1] < y + 276)); trees.push(...t.trees.filter(l => l[0] > x - 20 && l[0] < x + 276 && l[1] > y - 20 && l[1] < y + 276)); } return { lamps, trees }; },
    // the nearest street to a point, also where nothing is loaded yet: [x, y, heading, up, name]
    street(x, y, most = 80) { let best = most, hit = null; for (const t of all) if (t.far && off(t, x, y) < most) each(t.far.r, 3, t.x, t.y, (g, [n, w]) => { if (w < 6) return; for (let i = 1; i < g.length; i++) { const [a, b] = [g[i - 1], g[i]], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u); if (d < best) { best = d; hit = [a[0] + dx * u, a[1] + dy * u, Math.atan2(dy, dx), undefined, t.far.n[n]]; } } }); return hit; },
  };
  return out;
}
