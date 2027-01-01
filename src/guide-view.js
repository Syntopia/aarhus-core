// The map and the lucky key use the same camera. Angles below point from
// the subject towards the camera, in radians east through north.
// [angle, distance, eye height, aim height, optional centre x, y].
// Heights are above the ground at the subject. Some label points are on
// towers or entrances, while the best view takes in the whole building.
const views = {
  'Aarhus Brandstation': [-.62, 38, 12, 9, -280, 588],
  'Aarhus Domkirke': [-2.6, 128, 45, 42, 167, 107],
  'Aarhus H': [1.79, 56, 18, 11],
  'Aarhus Hovedpolitistation': [-.6, 31, 10, 9, 214, -364],
  'Aarhus Rutebilstation': [.4, 69, 46, 3],
  'Aarhus Rådhus': [-2.64, 99, 45, 28, -280, -442],
  'Aarhus Skøjtehal': [2.28, 88, 36, 7],
  'Aarhus Stadion': [-1.9, 106, 104, 4, -678, -2685],
  'Aarhus Street Food': [2.7, 37, 13, 4],
  'Aarhus Teater': [2.07, 38, 9, 11, 209, 19],
  'Aarhus Universitet · Universitetsparken': [-1.05, 165, 104, 7],
  'Aarhus Universitetshospital': [-.8, 175, 118, 19],
  'AARhus': [-2.3, 145, 47, 25],
  'Aarhus Kollegiet': [-.78, 84, 36, 10, -4593, 531],
  'Aarhusgaarden': [.42, 60, 15, 12, -86, 45],
  'ARoS Kunstmuseum': [-.88, 98, 54, 25],
  'Arosgården': [-2.36, 64, 42, 12],
  'As Seen Below – The Dome': [-.62, 36, 15, 5],
  'Aulaen -392.4': [-1.3, 73, 18, 9],
  'Badehusene': [-1.84, 34, 12, 3],
  'Ballehage Søbad': [.75, 55, 24, 2],
  'Banegårdspladsen': [2.95, 55, 37, 3, -190, -598],
  'Bazar Vest': [-1.4, 75, 22, 6, -4580, 787],
  'Bindesbøll Byen': [2.87, 139, 73, 12],
  'Bogtårnet': [2.6, 78, 35, 20],
  'Botanisk Have': [-.32, 132, 90, 6, -819, 492],
  'Bruuns Bro': [1.67, 55, 38, 1, -268, -695],
  'Byauditoriet': [-1.4, 38, 21, 7],
  'Christian X på Bispetorvet': [-2.3, 10, 4, 3.2],
  'Clemensborg': [-1.23, 54, 39, 15],
  'Den Gamle By': [-1.1, 81, 58, 6, -950, 364],
  'Den Permanente': [-.9, 97, 50, 3],
  'Den Uendelige Bro': [.37, 106, 65, 1],
  'Djurslands Bank Arena': [1.32, 99, 26, 7, -855, -2663],
  'Dokk1': [.42, 136, 55, 13],
  'Domen': [-1.93, 34, 11, 5],
  'Endless Connection': [-.93, 22, 10, 1],
  'Filmbyen': [.12, 85, 49, 11, 343, -584],
  'Folkestedet': [-.88, 39, 13, 5, -861, -119],
  'Forfatterbusterne': [-1.25, 4, 2.2, 1.2],
  'Fugletårnet ved Brabrand Sø': [.94, 24, 12, 6],
  'Gellerupparken': [-.8, 158, 95, 14],
  'Godsbanen': [-.87, 100, 54, 10],
  'Havnebadet': [-1.25, 72, 49, 2, 1096, 853],
  'Havnekranen': [-2.1, 67, 29, 21],
  'Hejmdal': [-.95, 35, 13, 6, 255, 1069],
  'Hipsterhøjen': [2.35, 18, 10, 1],
  'Hotel Ritz': [-2.65, 26, 10, 9, -262, -551],
  'Hotel Royal': [-1.94, 37, 10, 10, 130, 144],
  'Ingerslevs Boulevard': [-.4, 97, 49, 2],
  'Institut for (X)': [-.9, 68, 44, 4],
  'Isbjerget': [-.75, 115, 59, 20],
  'Jydsk Væddeløbsbane': [1.2, 128, 83, 4],
  'Katolsk Vor Frue Kirke': [-.16, 62, 24, 21, -179, -500],
  'Kryptkirken': [-1.1, 44, 16, 8, -144, 231],
  'Kulbroen': [1.7, 49, 30, 7, 222, -806],
  'Kunsthal Aarhus': [-.9, 54, 24, 6],
  'KØN': [-1.1, 38, 15, 9, 243, 137],
  'Lighthouse': [.42, 184, 82, 69],
  'Magasin': [-.72, 54, 17, 11, -50, 93],
  'Markedshallen': [-1.63, 21, 5, 5, 954, 952],
  'Marselisborg Lystbådehavn': [-1, 145, 69, 4],
  'Marselisborg Slot': [.81, 52, 16, 9, -289, -3137],
  'Marselisborgmonumentet': [-1.11, 48, 19, 3],
  'Mejlen': [.1, 24, 12, 5],
  'Musikhuset Aarhus': [-.75, 96, 30, 11, -534, -337],
  'Mølleparken': [-1.67, 68, 51, 2],
  'Møllestien': [.22, 23, 5, 2, -356, 67.5],
  'Møntmestergården': [-2.6, 30, 7, 5, -915, 375],
  'Navitas': [-.38, 145, 44, 14],
  'Ringgadebroen': [-.34, 111, 56, 9],
  'Rådhusparken': [-2.1, 82, 57, 4],
  'Rømerhus': [-2.32, 34, 12, 10, 56, 35],
  'Salling Rooftop': [-.8, 41, 43, 22],
  'Salling Tårnet': [-2.3, 27, 11, 7],
  'Salling': [1.86, 90, 43, 13],
  'Sankt Clemens Bro': [-.59, 26, 10, 1, 59, -4],
  'Sankt Johannes Kirke': [-2.4, 64, 25, 17],
  'SHiP': [2.62, 103, 53, 10, 1167, 1286],
  'Snake': [-.62, 6, 3.2, 1.8],
  'Steno Museet': [1.83, 58, 28, 7],
  'Storcenter Nord': [-1.6, 93, 30, 10, -1159, 1507],
  'Telefonkiosk': [-1.7, 9, 4, 2.4],
  'Teatret Gruppe 38': [-2.04, 49, 12, 4, 1236, 783],
  'Tivoli Friheden': [1, 118, 79, 10],
  'Toldboden 346': [.13, 66, 19, 10, 350, -47],
  'Torvenes Brøndsløjfe': [-1.45, 10, 4.5, 1.4],
  'Tropehuset': [-1.6, 48, 23, 8, -880, 442],
  'TRÆ': [-.9, 114, 48, 39],
  'Træskibshavnen': [1.8, 95, 55, 3],
  'Tuesbøl Mølle': [-1.9, 24, 9, 7],
  'Universitetsparken': [-1.28, 116, 56, 4],
  'Vesterbro Torv': [2.65, 64, 47, 3],
  'Vor Frue Kirke': [-1.1, 62, 24, 15, -144, 238],
  'Væksthusene': [-2.36, 73, 28, 8, -880, 448],
  'Wormhus': [-2.85, 37, 13, 10, 87, 17],
  'Your rainbow panorama': [-1.17, 58, 60, 42, -487, -240],
};

export function luckyPlace(places, previous, random = Math.random) {
  const choices = places.filter(p => p.model && p.story && !p.room && p !== previous);
  return choices[Math.floor(random() * choices.length)];
}

// The footprint matters as much as the height, particularly for halls,
// courtyards and small houses in Den Gamle By.
function building(p, tiles) {
  let nearest = 24, house;
  for (const tile of tiles) for (const b of tile.buildings) {
    if (b.gone === 1 || b.open) continue;
    const dx = b.c[0] - p.x, dy = b.c[1] - p.y;
    if (Math.abs(dx) > nearest || Math.abs(dy) > nearest) continue;
    const d = Math.hypot(dx, dy) + Math.abs(b.H - p.h) * .2;
    if (d >= nearest) continue;
    nearest = d;
    house = b;
  }
  const height = house ? Math.max(p.h, house.H + (house.roof.flat ? 0 : 2)) : p.h;
  const span = house ? Math.min(64, Math.max(...house.r[0].map(([x, y]) => Math.hypot(x - p.x, y - p.y)))) : 13;
  let front = -1.02, longest = 0;
  // Inner-town walls carry a flag for street frontage.
  for (const [ax, ay, bx, by, , street] of house?.w || []) {
    const length = Math.hypot(bx - ax, by - ay);
    if (street && length > longest) {
      longest = length;
      front = Math.atan2(ax - bx, by - ay) + .28;
    }
  }
  return [Math.max(18, height * 1.48 + Math.min(span * .6, 22), span * 1.85), height, front];
}

export function guideView(p, tiles, solid, rise, fov, aspect) {
  // Use the easting to distinguish names shared by different places.
  const preset = views[p.name] || views[p.name + ' ' + p.x];
  const [angle, distance, eye, aim, tx = p.x, ty = p.y] = preset || [];
  // The wide shots sometimes include a neighbouring wing or a whole
  // square. Keep the guide point near the middle on a narrow screen.
  const wide = Math.min(1, aspect);
  const x = p.x + (tx - p.x) * wide, y = p.y + (ty - p.y) * wide;
  const [size, height, front] = preset ? [distance, p.h] : building(p, tiles);
  const base = rise(x, y), z = base + (aim ?? height * .59);
  // Pull back for a narrow lens or a portrait screen, keeping towers prominent.
  const scale = Math.max(.85, Math.tan(29 * Math.PI / 180) / Math.tan(fov * Math.PI / 360));
  const width = Math.min(1.32, size / height * .57);
  const r = Math.min(195, size * scale * Math.min(1.7, Math.max(1, width / aspect)));
  const start = z + (eye === undefined ? height * .28 + size * .31 : eye - aim) * r / size;
  const trees = [];
  for (const tile of tiles) for (const [tx, ty, h] of tile.trees) {
    if (Math.abs(tx - x) <= r + 10 && Math.abs(ty - y) <= r + 10)
      trees.push([tx - x, ty - y, rise(tx, ty) + h, h * .25]);
  }

  // Look back from the target along each bearing. Ignore its own walls,
  // then raise the eye just enough to see over intervening roofs and trees.
  let best, score = Infinity;
  for (let i = 0; i < 24; i++) {
    const turn = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI / 12;
    const a = (angle ?? front) + turn, c = Math.cos(a), s = Math.sin(a);
    let up = start, wall = true, depth = 0;
    const step = r / Math.ceil(r / 1.25);
    for (let d = preset ? Math.max(step, r * .27) : step; d < r; d += step) {
      const u = x + d * c, v = y + d * s, ground = rise(u, v);
      const roof = solid(u, v, Math.max(ground + 1, z + (up - z) * d / r));
      if (wall && roof && d < r * .52) { depth = d; continue; }
      wall = false;
      up = Math.max(up, z + (Math.max(roof, ground) + .7 - z) * r / d);
    }
    for (const [dx, dy, top, radius] of trees) {
      const d = c * dx + s * dy;
      if (d <= depth || d <= (preset ? .22 * r : 1) || d > r + radius || Math.abs(c * dy - s * dx) > radius + .6) continue;
      up = Math.max(up, z + (top + 1 - z) * r / Math.min(d, r));
    }
    const ex = x + c * r, ey = y + s * r;
    up = Math.max(Math.min(up, z + r * 1.15), rise(ex, ey) + 3);
    for (let roof; (roof = solid(ex, ey, up));) up = roof + 3;
    // A neighbouring block can still cut across a corner of the picture.
    // Probe the lower foreground on either side as well as the centre.
    const tilt = Math.atan2(z - up, preset ? r : r - depth * .45);
    const slope = Math.tan(tilt);
    let cost = up - start + depth * (preset ? 0 : .19) + Math.abs(turn) * r * (preset ? .7 : .05);
    for (const side of [0, -.26, .26]) {
      for (let d = 1; d < r * .52; d += 1.5) {
        const roof = solid(ex - d * (c + side * s), ey - d * (s - side * c), up + d * slope);
        if (roof) { cost += (r - d) * (side ? .26 : 2); break; }
      }
    }
    if (cost < score) {
      score = cost;
      best = { x: ex, y: ey, z: up, h: Math.atan2(-s, -c), tilt };
      if (!cost) break;
    }
  }
  return best;
}
