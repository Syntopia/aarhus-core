// Squares, streets and districts have no single facade. Keep them in the directory.
const areas = new Set(['Byrum', 'Havn', 'Bymiljø', 'Park', 'Marked', 'Plads']);
export const isMarker = p => !areas.has(p.kind);

// Test depth before the perspective divide. With reversed depth, points behind
// the camera can also project into the usual [-1, 1] screen coordinates.
export function projectAnchor(v, camera, p) {
  v.set(p.x, p.aim, -p.y).applyMatrix4(camera.matrixWorldInverse);
  if (v.z >= -camera.near || v.z <= -camera.far) return false;
  v.applyMatrix4(camera.projectionMatrix);
  return Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1;
}

// Inputs are metres east, north and above sea-level in the same frame as the player.
// Walk from the anchor towards the eye so the building containing it may hide its own roof.
export function visible(eye, target, distance, solid, rise) {
  const count = Math.ceil(distance / 3);
  let onHouse = true;
  for (let i = 1; i < count; i++) {
    const t = i / count, x = target.x + (eye.x - target.x) * t, y = target.y + (eye.y - target.y) * t;
    const z = target.aim + (eye.z - target.aim) * t;
    if (i % 3 === 1 && rise(x, y) > z + 1) return false;
    const roof = solid(x, y, z);
    if (!roof) onHouse = false;
    else if (!onHouse || roof > target.z + 5 || i * 3 > 55) return false;
  }
  return true;
}

// Keep the names and stems apart, including the controls. Prefer the current set on a near tie.
export function layout(candidates, blocks, limit, clear) {
  candidates.sort((a, b) => a.score - b.score);
  const chosen = [];
  for (const p of candidates) {
    if (chosen.length >= limit) break;
    const l = p.left - p.width / 2 - 5, r = l + p.width + 10, t = p.top - 63, b = p.top + 6;
    if (blocks.some(q => l < q.r && r > q.l && t < q.b && b > q.t) || !clear(p)) continue;
    blocks.push({ l, r, t, b });
    chosen.push(p);
  }
  return chosen;
}

export const symbol = p => /Kunst|Monument/.test(p.kind) ? 'art' : /[Kk]irke/.test(p.kind) ? 'church'
  : /Museum|Kultur|Teater|Slot|Uddannelse|Rådhus|Bibliotek/.test(p.kind) ? 'hall' : 'house';

// Indoor coordinates are local to the room. Map them to their host building.
export function directory(all, homes, card) {
  return all.map(p => {
    const site = p.room ? homes[p.room] : p;
    return { x: site.x, y: site.y, name: p.name, kind: 'house', also: [p.by, p.address, p.kind].join(' '),
      detail: p.address, icon: symbol(p), rank: p.rank || 1, story: !!p.story,
      read() { card(p); } };
  }).sort((a, b) => b.rank - a.rank || b.story - a.story);
}
