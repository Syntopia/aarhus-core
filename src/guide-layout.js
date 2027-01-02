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
// A courtyard ends the house. target.deep is how far its own house reaches: City Vest is 180 m long, and with the same
// 55 m for all its name showed only from high above.
export function visible(eye, target, distance, solid, rise) {
  const most = Math.min(130, Math.max(55, target.deep || 0));
  const count = Math.ceil(distance / 3);
  let onHouse = true, own = 0, gap = 0; // own: the height of its own roof, by which the house is known again behind a notch in its wall
  for (let i = 1; i < count; i++) {
    const t = i / count, x = target.x + (eye.x - target.x) * t, y = target.y + (eye.y - target.y) * t;
    const z = target.aim + (eye.z - target.aim) * t;
    if (i % 3 === 1 && rise(x, y) > z + 1) return false;
    const roof = solid(x, y, z);
    if (roof && roof === own && gap <= 12) onHouse = true;
    own ||= roof;
    gap = roof ? 0 : gap + 3;
    if (!roof) onHouse = false;
    else if (!onHouse || roof > target.z + 5 || i * 3 > most) return false;
  }
  return true;
}

// The list often knows only the eaves, or a low wing: TRÆ stood at 34 m in a house of 78, so its label sat inside
// the tower and was never seen. The roof that really stands there counts. A bridge has none.
export function onRoof(p, solid) {
  if (p.kind === 'Bro') return p.z;
  let z = p.z;
  for (let i = 0, roof; i < 8 && (roof = solid(p.x, p.y, z + .05)) > z; i++) z = roof;
  return z > p.z + 5 ? z : p.z;
}

// How far a label is seen, in metres, by the place's rank.
export const RANGE = [0, 200, 400, 540];

// Keep the names and stems apart, including the controls. Prefer the current set on a near tie.
// A name in the way slides aside along its own stem, which stays on the building; p.shift says how far.
export function layout(candidates, blocks, limit, clear) {
  const hits = (l, r, t, b) => blocks.some(q => l < q.r && r > q.l && t < q.b && b > q.t);
  candidates.sort((a, b) => a.score - b.score);
  const chosen = [];
  for (const p of candidates) {
    if (chosen.length >= limit) break;
    const t = p.top - 60, b = p.top - 17, half = p.width / 2 + 2, most = p.width / 2 - 8;
    if (hits(p.left - 8, p.left + 8, b, p.top + 6)) continue;
    // Just clear of each thing beside it, the shortest way first, and on the side where it already is.
    const ways = [0];
    for (const q of blocks) if (t < q.b && b > q.t) ways.push(q.r - p.left + half, q.l - p.left - half);
    const cost = s => Math.abs(s) + (s * (p.shift || 0) < 0 ? 30 : 0);
    const shift = ways.filter(s => Math.abs(s) <= most).sort((a, b) => cost(a) - cost(b))
      .find(s => !hits(p.left + s - half, p.left + s + half, t, b));
    if (shift === undefined || !clear(p)) continue;
    p.shift = shift;
    blocks.push({ l: p.left + shift - half, r: p.left + shift + half, t, b }, { l: p.left - 8, r: p.left + 8, t: b, b: p.top + 6 });
    chosen.push(p);
  }
  return chosen;
}

export const symbol = p => /Kunst|Monument/.test(p.kind) ? 'art' : /[Kk]irke/.test(p.kind) ? 'church'
  : /Museum|Kultur|Teater|Slot|Uddannelse|Rådhus|Bibliotek/.test(p.kind) ? 'hall' : 'house';

// Indoor coordinates are local to the room. Map them to their host building.
export function directory(all, homes, card, lang = 'da') {
  return all.map(p => {
    const site = p.room ? homes[p.room] : p;
    const info = lang === 'en' ? { ...p, ...p.en } : p;
    const alias = p.en?.name && (lang === 'en' ? p.name : p.en.name);
    const terms = [alias, p.by, p.address, p.kind, p.en?.by, p.en?.address, p.en?.kind];
    return { x: site.x, y: site.y, name: info.name, kind: 'house', alias, also: terms.filter(Boolean).join(' '),
      detail: info.address, icon: symbol(p), rank: p.rank || 1, story: !!p.story,
      read() { card(p); } };
  }).sort((a, b) => b.rank - a.rank || b.story - a.story);
}
